import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { sanitizeCustomYoutubeBg, sanitizeVideoQuality } from '../utils/youtube';

const LEGACY_STORAGE_KEY = 'rukh_pdr_state_v1';
const UI_PREFS_KEY = 'rukh_pdr_ui_prefs_v1';
const ACCT_CACHE_PREFIX = 'rukh_pdr_acct_v1_';
const DEFAULT_BG_REV = 3; // v3: Clean dark studio background without video by default

function acctCacheKey(userId) {
  return `${ACCT_CACHE_PREFIX}${userId}`;
}

const DEFAULT_STATE = {
  category: 'B',
  progress: {}, // { [questionId]: { attempts, correct, wrong, lastWrong, bookmarked, lastSeen } }
  examHistory: [], // [{ id, mode, category, date, total, correct, wrong, durationSec, passed }]
  ticketStatus: {},
  streak: { count: 0, lastDay: null, solvedToday: 0 },
  settings: {
    theme: 'dark', // 'dark' | 'light' | 'system'
    bgMode: 'off', // 'off' | 'video' | '3d'
    bgIntensity: 'balanced', // 'soft' | 'balanced' | 'vivid'
    bgQuality: 'hd1080', // 'auto' | 'highres' | 'hd1440' | 'hd1080' | 'hd720' | 'large' | 'medium'
    quizPanelOpacity: 75, // 15..100 (% opacity of quiz panels)
    bgVideoSound: false, // OFF by default on initial load
    bgVideoVolume: 50, // 0..100 (% volume when sound enabled)
    customYoutubeBg: null, // null -> built-in Kyiv 4K (02:00-21:00); or { videoId, startSec, endSec?, url }
    bgDefaultRev: DEFAULT_BG_REV,
    settingsUpdatedAt: 0,
    scene3d: 'active', // 'active' | 'calm' | 'off'
    sound: true,
    strictExamStop: true,
    autoAdvance: false,
  },
};

export const STREAK_RESET_DAYS = 7;

function todayKey(now = Date.now()) {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseDayKeyUtc(key) {
  if (typeof key !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return Date.UTC(y, mo - 1, d);
}

export function diffCalendarDays(fromKey, toKey) {
  const a = parseDayKeyUtc(fromKey);
  const b = parseDayKeyUtc(toKey);
  if (a === null || b === null) return null;
  return Math.round((b - a) / 86400000);
}

/**
 * Applies the 7-day inactivity reset rule without mutating an active day:
 * - If >= 7 calendar days elapsed since lastDay, streak resets to 0.
 * - If a new day started (< 7 days gap), solvedToday resets to 0 while count is preserved.
 */
export function evaluateStreakExpiry(rawStreak, today = todayKey()) {
  const s = sanitizePlainObject(rawStreak);
  const count = Math.max(0, Number(s.count) || 0);
  const lastDay = typeof s.lastDay === 'string' && parseDayKeyUtc(s.lastDay) !== null ? s.lastDay : null;
  const solvedToday = Math.max(0, Number(s.solvedToday) || 0);

  if (!lastDay || count <= 0) {
    return { count: 0, lastDay: null, solvedToday: 0 };
  }

  const gap = diffCalendarDays(lastDay, today);
  if (gap === null || gap >= STREAK_RESET_DAYS) {
    return { count: 0, lastDay: null, solvedToday: 0 };
  }

  if (gap === 0) {
    return { count, lastDay, solvedToday };
  }

  // Visited within 1..6 days (or slight backward clock skew): keep streak intact, reset today's solved counter
  return { count, lastDay, solvedToday: 0 };
}

/**
 * Evaluates streak when the user opens/visits the site on `today`:
 * - >= 7 days absent -> resets immediately to 0 ("начинаєш з 0").
 * - 1..6 days since last visit -> keeps streak alive and increments by +1 day.
 * - Same day -> keeps exact state.
 */
export function evaluateStreakOnVisit(rawStreak, today = todayKey()) {
  const base = evaluateStreakExpiry(rawStreak, today);
  if (!base.lastDay || base.count <= 0) {
    return base;
  }
  const gap = diffCalendarDays(base.lastDay, today);
  if (gap !== null && gap >= 1 && gap < STREAK_RESET_DAYS) {
    return { count: base.count + 1, lastDay: today, solvedToday: 0 };
  }
  return base;
}

export function getEffectiveStreakCount(rawStreak, today = todayKey()) {
  return evaluateStreakExpiry(rawStreak, today).count;
}

const VALID_CATEGORIES = new Set(['A', 'B', 'C', 'D', 'E', 'T']);
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizePlainObject(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  const out = Object.create(null);
  for (const [k, v] of Object.entries(obj)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    out[k] = v;
  }
  return { ...out };
}

function sanitizeCategory(cat) {
  return VALID_CATEGORIES.has(cat) ? cat : 'B';
}

function sanitizeQuizOpacity(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 75;
  return Math.max(15, Math.min(100, Math.round(n)));
}

function sanitizeVideoVolume(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function normalizeSettings(rawSettings) {
  const parsedSettings = sanitizePlainObject(rawSettings);
  const needsBgUpgrade = (Number(parsedSettings.bgDefaultRev) || 0) < DEFAULT_BG_REV;
  return {
    ...DEFAULT_STATE.settings,
    ...parsedSettings,
    bgMode: needsBgUpgrade ? 'off' : parsedSettings.bgMode || 'off',
    bgQuality: sanitizeVideoQuality(parsedSettings.bgQuality),
    quizPanelOpacity: sanitizeQuizOpacity(parsedSettings.quizPanelOpacity),
    // Always start muted at the beginning of a visit (user opts in per session)
    bgVideoSound: false,
    bgVideoVolume: sanitizeVideoVolume(parsedSettings.bgVideoVolume),
    customYoutubeBg: sanitizeCustomYoutubeBg(parsedSettings.customYoutubeBg),
    bgDefaultRev: DEFAULT_BG_REV,
    settingsUpdatedAt: needsBgUpgrade
      ? Date.now()
      : Math.max(0, Number(parsedSettings.settingsUpdatedAt) || 0),
  };
}

/**
 * Loads ONLY guest device UI preferences (category + theme/bg settings).
 * Guest / signed-out state ALWAYS starts strictly at 0 progress, 0 exams, 0 streak.
 */
function loadGuestState() {
  try {
    // Purge legacy unscoped progress cache so signed-out visitors never see old account data
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return DEFAULT_STATE;
    return {
      ...DEFAULT_STATE,
      category: sanitizeCategory(parsed.category),
      progress: {},
      examHistory: [],
      ticketStatus: {},
      streak: { count: 0, lastDay: null, solvedToday: 0 },
      settings: normalizeSettings(parsed.settings),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function loadAccountCache(userId, fallbackUiState) {
  if (!userId) return loadGuestState();
  try {
    const raw = localStorage.getItem(acctCacheKey(userId));
    if (!raw) {
      return {
        ...DEFAULT_STATE,
        category: sanitizeCategory(fallbackUiState?.category),
        settings: normalizeSettings(fallbackUiState?.settings),
      };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        ...DEFAULT_STATE,
        category: sanitizeCategory(fallbackUiState?.category),
        settings: normalizeSettings(fallbackUiState?.settings),
      };
    }
    return {
      ...DEFAULT_STATE,
      category: sanitizeCategory(parsed.category),
      progress: sanitizePlainObject(parsed.progress),
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory.slice(0, 60) : [],
      ticketStatus: {},
      streak: evaluateStreakOnVisit(parsed.streak),
      settings: normalizeSettings(parsed.settings),
    };
  } catch {
    return {
      ...DEFAULT_STATE,
      category: sanitizeCategory(fallbackUiState?.category),
      settings: normalizeSettings(fallbackUiState?.settings),
    };
  }
}

/**
 * Hydrates authoritative per-account state directly from that user's Supabase row.
 * Strictly isolated per account: NEVER merges guest or another account's local progress!
 * - If cloudRow is null (brand-new account), returns clean 0 progress/exams/streak.
 * - If cloudRow exists, restores exact progress, exam_history, streak (with 7-day reset),
 *   category, and settings for this account.
 */
function buildAccountStateFromCloud(cloudRow, currentSettings, preserveLocalAudioOn = false) {
  if (!cloudRow) {
    return {
      ...DEFAULT_STATE,
      category: DEFAULT_STATE.category,
      progress: {},
      examHistory: [],
      ticketStatus: {},
      streak: { count: 0, lastDay: null, solvedToday: 0 },
      settings: {
        ...normalizeSettings(currentSettings),
        bgVideoSound: Boolean(preserveLocalAudioOn),
      },
    };
  }

  const cloudProgress = sanitizePlainObject(cloudRow.progress);
  const cloudExams = Array.isArray(cloudRow.exam_history)
    ? cloudRow.exam_history
        .filter(Boolean)
        .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime())
        .slice(0, 60)
    : [];

  const today = todayKey();
  const cloudStreak = evaluateStreakOnVisit(evaluateStreakExpiry(cloudRow.streak, today), today);

  const cloudCfg = sanitizePlainObject(cloudRow.settings);
  const cloudHasCfg = Object.keys(cloudCfg).length > 0;
  const cloudRev = Number(cloudCfg.bgDefaultRev) || 0;
  const cloudTs =
    Math.max(0, Number(cloudCfg.settingsUpdatedAt) || 0) ||
    (cloudHasCfg && cloudRow.updated_at ? Date.parse(cloudRow.updated_at) || 1 : 0);

  const resolvedSettings = cloudHasCfg
    ? {
        ...DEFAULT_STATE.settings,
        ...cloudCfg,
        bgMode: cloudRev < DEFAULT_BG_REV ? 'off' : cloudCfg.bgMode || 'off',
        bgQuality: sanitizeVideoQuality(cloudCfg.bgQuality),
        quizPanelOpacity: sanitizeQuizOpacity(cloudCfg.quizPanelOpacity),
        bgVideoSound: Boolean(preserveLocalAudioOn),
        bgVideoVolume: sanitizeVideoVolume(cloudCfg.bgVideoVolume),
        customYoutubeBg: sanitizeCustomYoutubeBg(cloudCfg.customYoutubeBg),
        bgDefaultRev: DEFAULT_BG_REV,
        settingsUpdatedAt: cloudRev < DEFAULT_BG_REV ? Date.now() : cloudTs,
      }
    : {
        ...normalizeSettings(currentSettings),
        bgVideoSound: Boolean(preserveLocalAudioOn),
      };

  return {
    ...DEFAULT_STATE,
    category: sanitizeCategory(cloudRow.category),
    progress: cloudProgress,
    examHistory: cloudExams,
    ticketStatus: {},
    streak: cloudStreak,
    settings: resolvedSettings,
  };
}

export function applyThemePreference(pref) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const sup = document.querySelector('meta[name="supported-color-schemes"]');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  let resolved = 'dark';
  if (pref === 'light' || pref === 'dark') {
    resolved = pref;
    try {
      localStorage.setItem('rukh-color-scheme', pref);
    } catch {}
  } else {
    resolved = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    try {
      localStorage.setItem('rukh-color-scheme', 'system');
    } catch {}
  }
  /* Keep meta color-scheme="light dark" so Android Chrome Auto-Dark, Samsung Internet &
     Telegram Custom Tabs see native dark-theme support and NEVER invert Light Theme pixels */
  if (meta) meta.setAttribute('content', 'light dark');
  if (sup) sup.setAttribute('content', 'light dark');
  if (themeMeta) themeMeta.setAttribute('content', resolved === 'light' ? '#edf1f7' : '#07090d');
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved === 'dark' ? 'dark' : 'light dark';
  return resolved;
}

export function usePdrStore(user = null, isBlocked = false) {
  const [state, setState] = useState(loadGuestState);
  const [resolvedTheme, setResolvedTheme] = useState(() =>
    applyThemePreference(loadGuestState().settings.theme)
  );
  const [syncStatus, setSyncStatus] = useState('local'); // 'local' | 'syncing' | 'synced' | 'error'
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const stateRef = useRef(state);
  stateRef.current = state;

  const activeUserIdRef = useRef(user?.id || null);
  activeUserIdRef.current = user?.id || null;

  const prevUserIdRef = useRef(null);
  const hydratedUserIdRef = useRef(null);
  const skipNextPushRef = useRef(false);
  const saveTimerRef = useRef(null);
  const dirtyRef = useRef(false);
  const lastPullRef = useRef(0);
  const backoffUntilRef = useRef(0);

  // Keep streak accurate across midnight / returning after days away (signed-in accounts only)
  useEffect(() => {
    const syncVisitStreak = () => {
      if (document.hidden || !activeUserIdRef.current) return;
      setState((s) => {
        const next = evaluateStreakOnVisit(s.streak);
        if (
          next.count === s.streak.count &&
          next.lastDay === s.streak.lastDay &&
          next.solvedToday === s.streak.solvedToday
        ) {
          return s;
        }
        return { ...s, streak: next };
      });
    };
    window.addEventListener('focus', syncVisitStreak);
    document.addEventListener('visibilitychange', syncVisitStreak);
    return () => {
      window.removeEventListener('focus', syncVisitStreak);
      document.removeEventListener('visibilitychange', syncVisitStreak);
    };
  }, []);

  // Persist UI preferences globally, and persist progress ONLY scoped to the currently signed-in account
  useEffect(() => {
    try {
      localStorage.setItem(
        UI_PREFS_KEY,
        JSON.stringify({
          category: state.category,
          settings: {
            ...state.settings,
            bgVideoSound: false,
          },
        })
      );
      if (user?.id && hydratedUserIdRef.current === user.id) {
        localStorage.setItem(acctCacheKey(user.id), JSON.stringify(state));
      }
    } catch {}
  }, [state, user?.id]);

  // Apply color scheme and listen for OS changes when in system mode
  useEffect(() => {
    setResolvedTheme(applyThemePreference(state.settings.theme));
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const handler = () => {
      if (state.settings.theme === 'system') {
        setResolvedTheme(applyThemePreference('system'));
      }
    };
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, [state.settings.theme]);

  const pushStateToCloud = useCallback(async (userId, snapshot) => {
    if (!supabase || !userId || isBlocked) return false;
    if (Date.now() < backoffUntilRef.current) return false;
    setSyncStatus('syncing');
    try {
      const { error } = await supabase.from('user_pdr_state').upsert(
        {
          user_id: userId,
          category: sanitizeCategory(snapshot.category),
          progress: snapshot.progress,
          exam_history: Array.isArray(snapshot.examHistory)
            ? snapshot.examHistory.slice(0, 60)
            : [],
          streak: snapshot.streak,
          settings: snapshot.settings,
        },
        { onConflict: 'user_id' }
      );
      if (error) {
        if (error.code === 'P0001' || String(error.message || '').includes('Забагато')) {
          backoffUntilRef.current = Date.now() + 20000;
        }
        throw error;
      }
      dirtyRef.current = false;
      setSyncStatus('synced');
      setLastSyncedAt(Date.now());
      return true;
    } catch {
      setSyncStatus('error');
      return false;
    }
  }, [isBlocked]);

  // Authoritative per-account cloud sync: pulls ONLY this user's cloud row and replaces state.
  // Never leaks guest or previous-account results into another account!
  const syncFromCloud = useCallback(
    async (userId, isInitial = false) => {
      if (!supabase || !userId) return;
      if (!isInitial && dirtyRef.current && !isBlocked) {
        await pushStateToCloud(userId, stateRef.current);
      }
      lastPullRef.current = Date.now();
      if (isInitial) setSyncStatus('syncing');
      try {
        const { data, error } = await supabase
          .from('user_pdr_state')
          .select('category, progress, exam_history, streak, settings, updated_at')
          .eq('user_id', userId)
          .maybeSingle();

        if (error) throw error;
        // Abort if the user signed out or switched accounts while the request was in flight
        if (activeUserIdRef.current !== userId) return;

        const nextState = buildAccountStateFromCloud(
          data,
          stateRef.current.settings,
          Boolean(stateRef.current.settings?.bgVideoSound)
        );

        const cloudSnapshot = data
          ? JSON.stringify({
              c: sanitizeCategory(data.category),
              p: sanitizePlainObject(data.progress),
              e: Array.isArray(data.exam_history) ? data.exam_history : [],
              s: data.streak,
              cfg: data.settings,
            })
          : '';
        const nextSnapshot = JSON.stringify({
          c: sanitizeCategory(nextState.category),
          p: nextState.progress,
          e: nextState.examHistory,
          s: nextState.streak,
          cfg: nextState.settings,
        });

        const localChanged = JSON.stringify(stateRef.current) !== JSON.stringify(nextState);
        hydratedUserIdRef.current = userId;
        if (localChanged) {
          skipNextPushRef.current = true;
          setState(nextState);
        }

        if (!isBlocked && (!data || nextSnapshot !== cloudSnapshot)) {
          await pushStateToCloud(userId, nextState);
        } else {
          setSyncStatus('synced');
          setLastSyncedAt(Date.now());
        }
      } catch {
        setSyncStatus('error');
      }
    },
    [isBlocked, pushStateToCloud]
  );

  // 1. Account lifecycle:
  //    - Signed out (!user?.id): IMMEDIATELY reset all progress/exams/streak to 0 and purge account cache!
  //    - Signed in (user.id): Load ONLY this account's cache/cloud row & keep synced across devices!
  useEffect(() => {
    const prevUid = prevUserIdRef.current;
    const nextUid = user?.id || null;
    prevUserIdRef.current = nextUid;

    if (!nextUid || !supabase) {
      clearTimeout(saveTimerRef.current);
      hydratedUserIdRef.current = null;
      dirtyRef.current = false;
      setSyncStatus('local');
      setLastSyncedAt(null);
      try {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
        if (prevUid) localStorage.removeItem(acctCacheKey(prevUid));
      } catch {}
      // Reset results strictly to 0 whenever there is no active signed-in account
      setState((s) => {
        const hasAnyData =
          Object.keys(s.progress || {}).length > 0 ||
          (s.examHistory || []).length > 0 ||
          (s.streak?.count || 0) > 0 ||
          (s.streak?.solvedToday || 0) > 0;
        if (!hasAnyData) return s;
        return {
          ...DEFAULT_STATE,
          category: s.category,
          progress: {},
          examHistory: [],
          ticketStatus: {},
          streak: { count: 0, lastDay: null, solvedToday: 0 },
          settings: s.settings,
        };
      });
      return;
    }

    if (hydratedUserIdRef.current !== nextUid) {
      clearTimeout(saveTimerRef.current);
      dirtyRef.current = false;
      // Immediately switch UI to this specific account's cache (or clean 0) before cloud responds
      skipNextPushRef.current = true;
      setState((s) => loadAccountCache(nextUid, s));
      syncFromCloud(nextUid, true);
    }

    const pullIfStale = () => {
      if (document.hidden || !navigator.onLine) return;
      if (Date.now() - lastPullRef.current < 2500) return;
      syncFromCloud(nextUid, false);
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (dirtyRef.current && !isBlocked) {
          clearTimeout(saveTimerRef.current);
          pushStateToCloud(nextUid, stateRef.current);
        }
      } else {
        pullIfStale();
      }
    };

    const onOnline = () => {
      if (dirtyRef.current && !isBlocked) {
        pushStateToCloud(nextUid, stateRef.current);
      } else {
        syncFromCloud(nextUid, false);
      }
    };

    const intervalId = setInterval(pullIfStale, 15000);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', pullIfStale);
    window.addEventListener('online', onOnline);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', pullIfStale);
      window.removeEventListener('online', onOnline);
    };
  }, [user?.id, isBlocked, syncFromCloud, pushStateToCloud]);

  // 2. Debounced auto-save to Supabase on every local answer/exam/bookmark/setting update
  useEffect(() => {
    if (!user?.id || !supabase || isBlocked) return;
    if (hydratedUserIdRef.current !== user.id) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }

    dirtyRef.current = true;
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      pushStateToCloud(user.id, stateRef.current);
    }, 450);

    return () => clearTimeout(saveTimerRef.current);
  }, [state, user?.id, isBlocked, pushStateToCloud]);

  const setCategory = useCallback((category) => {
    setState((s) => ({ ...s, category: sanitizeCategory(category) }));
  }, []);

  const updateSettings = useCallback((patch) => {
    const hasSyncedChange = Object.keys(patch || {}).some((k) => k !== 'bgVideoSound');
    setState((s) => ({
      ...s,
      settings: {
        ...s.settings,
        ...patch,
        ...(hasSyncedChange ? { settingsUpdatedAt: Date.now() } : {}),
      },
    }));
  }, []);

  const recordAnswer = useCallback((questionId, isCorrect) => {
    // Only record persistent answers & streak for signed-in accounts (guest results stay 0)
    if (!activeUserIdRef.current) return;
    setState((s) => {
      const prev = s.progress[questionId] || {
        attempts: 0,
        correct: 0,
        wrong: 0,
        lastWrong: false,
        bookmarked: false,
        lastSeen: 0,
      };
      const updatedQ = {
        ...prev,
        attempts: prev.attempts + 1,
        correct: prev.correct + (isCorrect ? 1 : 0),
        wrong: prev.wrong + (isCorrect ? 0 : 1),
        lastWrong: !isCorrect,
        lastSeen: Date.now(),
      };

      const today = todayKey();
      const base = evaluateStreakExpiry(s.streak, today);
      let streak;
      if (base.lastDay === today) {
        streak = {
          count: Math.max(1, base.count || 0),
          lastDay: today,
          solvedToday: (base.solvedToday || 0) + 1,
        };
      } else if (base.lastDay && base.count > 0) {
        // Returning within < 7 days of last visit: continue streak +1
        streak = { count: base.count + 1, lastDay: today, solvedToday: 1 };
      } else {
        // Fresh start from 0 (first visit or reset after >= 7 days without visiting)
        streak = { count: 1, lastDay: today, solvedToday: 1 };
      }

      return {
        ...s,
        progress: { ...s.progress, [questionId]: updatedQ },
        streak,
      };
    });
  }, []);

  const toggleBookmark = useCallback((questionId) => {
    // Bookmarks belong strictly to the signed-in account
    if (!activeUserIdRef.current) return;
    setState((s) => {
      const prev = s.progress[questionId] || {
        attempts: 0,
        correct: 0,
        wrong: 0,
        lastWrong: false,
        bookmarked: false,
        lastSeen: 0,
      };
      return {
        ...s,
        progress: {
          ...s.progress,
          [questionId]: { ...prev, bookmarked: !prev.bookmarked },
        },
      };
    });
  }, []);

  const recordExamResult = useCallback((result) => {
    // Exam history belongs strictly to the signed-in account
    if (!activeUserIdRef.current) return;
    setState((s) => ({
      ...s,
      examHistory: [
        { ...result, id: `ex_${Date.now()}`, date: new Date().toISOString() },
        ...s.examHistory,
      ].slice(0, 60),
    }));
  }, []);

  const exportProgress = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rukh-pdr-backup-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state]);

  const importProgress = useCallback((jsonText) => {
    if (!activeUserIdRef.current) return false;
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object') return false;
      setState({
        ...DEFAULT_STATE,
        ...parsed,
        settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
        streak: evaluateStreakOnVisit(parsed.streak),
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetProgress = useCallback(() => {
    setState((s) => ({
      ...DEFAULT_STATE,
      category: s.category,
      settings: s.settings,
    }));
  }, []);

  return {
    state,
    resolvedTheme,
    syncStatus,
    lastSyncedAt,
    setCategory,
    updateSettings,
    recordAnswer,
    toggleBookmark,
    recordExamResult,
    exportProgress,
    importProgress,
    resetProgress,
  };
}
