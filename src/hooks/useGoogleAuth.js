import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase, GOOGLE_CLIENT_ID, isSupabaseConfigured } from '../lib/supabase';
import { LEGAL_TERMS_ACCEPTED_KEY } from '../config/legal';

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const SIGNED_OUT_FLAG = 'rukh_explicit_signout';
export const ADMIN_EMAIL = 'voroncakvasil724@gmail.com';

let gsiLoadPromise = null;
function loadGoogleGsiScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.google?.accounts?.id) return Promise.resolve(true);
  if (gsiLoadPromise) return gsiLoadPromise;

  gsiLoadPromise = new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.google?.accounts?.id)), {
        once: true,
      });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(Boolean(window.google?.accounts?.id));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

/**
 * Generates [rawNonce, sha256HexNonce] per official Supabase Google One Tap spec:
 * - Pass hashedNonce to Google Identity Services
 * - Pass rawNonce to supabase.auth.signInWithIdToken
 */
async function generateGoogleNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const rawNonce = btoa(String.fromCharCode(...bytes));
  const encoded = new TextEncoder().encode(rawNonce);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  const hashedNonce = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return [rawNonce, hashedNonce];
}

function safeHttpsUrl(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.href : '';
  } catch {
    return '';
  }
}

export function extractUserProfile(user, dbProfile = null) {
  if (!user) return null;
  const meta = user.user_metadata || {};
  const email = (dbProfile?.email || user.email || '').trim();
  const fullName =
    dbProfile?.full_name ||
    meta.full_name ||
    meta.name ||
    (email ? email.split('@')[0] : 'Водій РУХ');
  const firstName = fullName.trim().split(/\s+/)[0] || fullName;
  const avatarUrl = safeHttpsUrl(dbProfile?.avatar_url || meta.avatar_url || meta.picture || '');

  const isAdmin =
    dbProfile?.role === 'admin' || email.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const rawStatus = dbProfile?.status || 'active';
  const restrictedUntil = dbProfile?.restricted_until || null;
  const restrictedUntilMs = restrictedUntil ? new Date(restrictedUntil).getTime() : 0;
  const restrictionActive = rawStatus === 'restricted' && restrictedUntilMs > Date.now();
  const effectiveStatus =
    rawStatus === 'banned' ? 'banned' : restrictionActive ? 'restricted' : 'active';
  const isBlocked = !isAdmin && (effectiveStatus === 'banned' || effectiveStatus === 'restricted');

  return {
    id: user.id,
    email,
    name: fullName,
    firstName,
    avatarUrl,
    emailVerified: Boolean(user.email_confirmed_at || meta.email_verified),
    role: isAdmin ? 'admin' : 'user',
    isAdmin,
    status: effectiveStatus,
    restrictedUntil: restrictionActive ? restrictedUntil : null,
    moderationReason: effectiveStatus === 'active' ? '' : dbProfile?.moderation_reason || '',
    moderatedAt: dbProfile?.moderated_at || null,
    isBlocked,
  };
}

/**
 * Manages Supabase Auth session + DB account profile (admin role & ban/restriction status)
 * + 1-click Google One Tap + Personalized Sign in with Google button + OAuth redirect fallback.
 */
export function useGoogleAuth() {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [dbProfile, setDbProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(isSupabaseConfigured));
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [gisReady, setGisReady] = useState(false);

  const rawNonceRef = useRef(null);
  const gisInitializedRef = useRef(false);
  const oneTapPromptedRef = useRef(false);

  // Fetch server-enforced profile (role, active/restricted/banned status, reason, restricted_until)
  const refreshAccountProfile = useCallback(async () => {
    if (!supabase) return null;
    try {
      const { data, error } = await supabase.rpc('get_my_account_profile');
      if (!error && data) {
        setDbProfile(data);
        return data;
      }
    } catch {
      // ignore transient network errors
    }
    return null;
  }, []);

  // 1. Hydrate Supabase session & subscribe to live auth state changes
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError(error.message);
        } else {
          setSession(data.session ?? null);
          setUser(data.session?.user ?? null);
        }
        setAuthLoading(false);
      })
      .catch(() => {
        if (mounted) setAuthLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      setAuthLoading(false);
      setAuthBusy(false);
      if (nextSession?.user) {
        setAuthError(null);
        try {
          sessionStorage.removeItem(SIGNED_OUT_FLAG);
        } catch {}
      } else {
        setDbProfile(null);
      }
    });

    return () => {
      mounted = false;
      sub?.subscription?.unsubscribe();
    };
  }, []);

  // Hydrate & periodically re-check account status (detects bans/restrictions & auto-expiry live)
  useEffect(() => {
    if (!user?.id || !supabase) {
      setDbProfile(null);
      return;
    }
    refreshAccountProfile();

    const onFocus = () => {
      if (!document.hidden) refreshAccountProfile();
    };
    const intervalId = setInterval(() => {
      if (!document.hidden) refreshAccountProfile();
    }, 45000);

    document.addEventListener('visibilitychange', onFocus);
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onFocus);
      window.removeEventListener('focus', onFocus);
    };
  }, [user?.id, refreshAccountProfile]);

  // 2. Initialize Google Identity Services (One Tap + Personalized 1-Click Button)
  const initGis = useCallback(async (forceReinit = false) => {
    if (!supabase || !GOOGLE_CLIENT_ID) return false;
    const host = window.location.hostname;
    const gisOriginSupported =
      window.location.protocol === 'https:' || host === 'localhost';
    if (!gisOriginSupported) return false;

    const loaded = await loadGoogleGsiScript();
    if (!loaded || !window.google?.accounts?.id) return false;

    if (gisInitializedRef.current && !forceReinit) {
      setGisReady(true);
      return true;
    }

    const [rawNonce, hashedNonce] = await generateGoogleNonce();
    rawNonceRef.current = rawNonce;

    const wasSignedOut = (() => {
      try {
        return sessionStorage.getItem(SIGNED_OUT_FLAG) === '1';
      } catch {
        return false;
      }
    })();

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      nonce: hashedNonce,
      auto_select: !wasSignedOut,
      cancel_on_tap_outside: true,
      itp_support: true,
      use_fedcm_for_prompt: true,
      callback: async (response) => {
        if (!response?.credential || !supabase) return;
        setAuthBusy(true);
        setAuthError(null);
        try {
          const { error } = await supabase.auth.signInWithIdToken({
            provider: 'google',
            token: response.credential,
            nonce: rawNonceRef.current || undefined,
          });
          if (error) {
            setAuthError(error.message || 'Не вдалося увійти через Google One Tap');
          } else {
            try {
              sessionStorage.removeItem(SIGNED_OUT_FLAG);
            } catch {}
          }
        } catch (err) {
          setAuthError(err?.message || 'Помилка авторизації через Google');
        } finally {
          setAuthBusy(false);
        }
      },
    });

    gisInitializedRef.current = true;
    setGisReady(true);
    return true;
  }, []);

  // Trigger automatic 1-click Google One Tap ONLY if the user previously accepted Terms & Privacy
  // (Brand-new visitors must explicitly check the mandatory unchecked consent box in the sign-in modal)
  useEffect(() => {
    if (authLoading || user || !isSupabaseConfigured || !GOOGLE_CLIENT_ID) return;
    if (oneTapPromptedRef.current) return;
    try {
      if (
        sessionStorage.getItem(SIGNED_OUT_FLAG) === '1' ||
        localStorage.getItem(LEGAL_TERMS_ACCEPTED_KEY) !== '1'
      ) {
        oneTapPromptedRef.current = true;
        return;
      }
    } catch {
      oneTapPromptedRef.current = true;
      return;
    }
    oneTapPromptedRef.current = true;

    let cancelled = false;
    initGis().then((ok) => {
      if (!ok || cancelled) return;
      try {
        window.google.accounts.id.prompt();
      } catch {
        // Silent fallback
      }
    });

    return () => {
      cancelled = true;
    };
  }, [authLoading, user, initGis]);

  const renderGoogleButton = useCallback(
    async (containerEl) => {
      if (!containerEl || !GOOGLE_CLIENT_ID) return false;
      const ok = await initGis();
      if (!ok || !window.google?.accounts?.id) return false;
      containerEl.replaceChildren();
      try {
        window.google.accounts.id.renderButton(containerEl, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          locale: 'uk',
          width: 320,
          logo_alignment: 'left',
        });
        return true;
      } catch {
        return false;
      }
    },
    [initGis]
  );

  const signInWithGoogleOAuth = useCallback(async () => {
    if (!supabase) {
      setAuthError('Хмарна авторизація не налаштована.');
      return;
    }
    try {
      sessionStorage.removeItem(SIGNED_OUT_FLAG);
    } catch {}
    setAuthBusy(true);
    setAuthError(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}${window.location.pathname}`,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (error) {
        setAuthError(error.message || 'Не вдалося запустити вхід через Google');
        setAuthBusy(false);
      }
    } catch (err) {
      setAuthError(err?.message || 'Помилка підключення до Google');
      setAuthBusy(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      try {
        sessionStorage.setItem(SIGNED_OUT_FLAG, '1');
      } catch {}
      oneTapPromptedRef.current = true;
      window.google?.accounts?.id?.cancel?.();
      window.google?.accounts?.id?.disableAutoSelect?.();
      await supabase.auth.signOut();
      setDbProfile(null);
      gisInitializedRef.current = false;
    } catch (err) {
      setAuthError(err?.message || 'Не вдалося вийти з акаунта');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  return {
    session,
    user,
    profile: extractUserProfile(user, dbProfile),
    authLoading,
    authBusy,
    authError,
    clearAuthError: () => setAuthError(null),
    gisReady,
    isSupabaseConfigured,
    refreshAccountProfile,
    renderGoogleButton,
    signInWithGoogleOAuth,
    signOut,
  };
}
