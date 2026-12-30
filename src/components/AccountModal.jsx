import React, { useEffect, useRef, useMemo, useState } from 'react';
import {
  X,
  Cloud,
  CloudOff,
  CheckCircle2,
  LogOut,
  ShieldCheck,
  Shield,
  Flame,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { DRIVING_CATEGORIES } from '../data/pdrReference';
import { computeCategoryTelemetry } from '../utils/examBuilder';
import { LEGAL_TERMS_ACCEPTED_KEY } from '../config/legal';

function GoogleLogoSvg({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.14-4.06 1.14-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.29v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l4 3.1c.94-2.84 3.59-4.95 6.71-4.95z"
      />
    </svg>
  );
}

export { GoogleLogoSvg };

export function AccountModal({
  dialogRef,
  openTick,
  onDialogClose,
  profile,
  authBusy,
  authError,
  theme,
  syncStatus,
  lastSyncedAt,
  category,
  onSelectCategory,
  telemetry,
  streak,
  questions,
  topics,
  progress,
  examHistory,
  onRenderGoogleButton,
  onSignInOAuth,
  onSignOut,
  onOpenAdmin,
  onNavigateLegal,
}) {
  const gisBtnRef = useRef(null);
  const consentCheckboxRef = useRef(null);
  const [gisMounted, setGisMounted] = useState(false);
  // Mandatory unchecked checkbox by default (GDPR & Ukrainian Law compliance)
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [consentPromptError, setConsentPromptError] = useState(false);
  const activeCat = DRIVING_CATEGORIES.find((c) => c.id === category) || DRIVING_CATEGORIES[0];

  // Reset unchecked consent state cleanly each time the sign-in modal opens while signed out
  useEffect(() => {
    if (!profile && openTick) {
      setLegalAccepted(false);
      setConsentPromptError(false);
    }
  }, [profile, openTick]);

  const requireConsent = () => {
    if (!legalAccepted) {
      setConsentPromptError(true);
      consentCheckboxRef.current?.focus();
      return false;
    }
    try {
      localStorage.setItem(LEGAL_TERMS_ACCEPTED_KEY, '1');
    } catch {}
    setConsentPromptError(false);
    return true;
  };

  // Re-render personalized 1-click Google button whenever the modal opens while signed out
  useEffect(() => {
    if (profile || !openTick) return;
    const el = gisBtnRef.current;
    if (!el) return;
    let alive = true;
    onRenderGoogleButton?.(el, theme)?.then((ok) => {
      if (alive) setGisMounted(Boolean(ok));
    });
    return () => {
      alive = false;
    };
  }, [profile, openTick, theme, onRenderGoogleButton]);

  // Compute all-6-category breakdown ONLY while Account dialog is actually open
  const allCategoryStats = useMemo(() => {
    if (!openTick || !profile || !questions?.length) return [];
    return DRIVING_CATEGORIES.map((cat) => {
      const t = computeCategoryTelemetry(questions, topics, cat.id, progress, examHistory);
      return {
        cat,
        readinessPct: t.readinessPct,
        readinessDisplay: t.readinessDisplay,
        mastered: t.mastered,
        total: t.total,
        examPassStreak: t.examPassStreak,
        examBonusUnlocked: t.examBonusUnlocked,
      };
    });
  }, [openTick, profile, questions, topics, progress, examHistory]);

  const syncLabel =
    syncStatus === 'syncing'
      ? 'Автосинхронізація...'
      : syncStatus === 'synced'
      ? lastSyncedAt
        ? `Автосинхронізація · о ${new Date(lastSyncedAt).toLocaleTimeString('uk-UA', {
            hour: '2-digit',
            minute: '2-digit',
          })}`
        : 'Автосинхронізація активна'
      : syncStatus === 'error'
      ? 'Тимчасова помилка мережі (повторимо автоматично)'
      : 'Локально в браузері';

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog account-dialog"
      closedby="any"
      aria-labelledby="account-dlg-title"
      onClose={() => onDialogClose?.()}
      onClick={(e) => {
        if (e.target === dialogRef.current) dialogRef.current?.close();
      }}
    >
      <div className="modal-header">
        <h1 id="account-dlg-title" className="modal-title">
          {profile ? 'Ваш акаунт РУХ ПДР' : 'Вхід через Google'}
        </h1>
        <form method="dialog">
          <button type="submit" className="icon-btn" aria-label="Закрити вікно акаунта">
            <X size={18} />
          </button>
        </form>
      </div>

      {!profile ? (
        <div className="account-signin-stack">
          <div className="account-pitch-card">
            <div className="account-pitch-head">
              <Sparkles size={18} className="text-amber" aria-hidden="true" />
              <strong>Увійдіть в 1 клік без пароля</strong>
            </div>
            <p className="account-pitch-desc">
              Ваш Google-акаунт миттєво верифікує профіль і зберігатиме всю підготовку в хмарі:
            </p>
            <ul className="account-benefits">
              <li>
                <CheckCircle2 size={15} className="text-emerald" aria-hidden="true" />
                <span>Шкала готовності (80% база + 20% іспити) на телефоні й ПК</span>
              </li>
              <li>
                <CheckCircle2 size={15} className="text-emerald" aria-hidden="true" />
                <span>Історія іспитів ГСЦ, серія 3/3 (+20%), помилки та закладки</span>
              </li>
              <li>
                <CheckCircle2 size={15} className="text-emerald" aria-hidden="true" />
                <span>Усі результати прив’язуються до вашого акаунта — без входу прогрес 0</span>
              </li>
            </ul>
          </div>

          {/* Mandatory unchecked legal consent checkbox before account sign-in/registration */}
          <label
            className={`account-consent-box ${consentPromptError ? 'has-error' : ''}`}
            htmlFor="account-legal-consent"
          >
            <input
              ref={consentCheckboxRef}
              id="account-legal-consent"
              type="checkbox"
              checked={legalAccepted}
              onChange={(e) => {
                setLegalAccepted(e.target.checked);
                if (e.target.checked) {
                  setConsentPromptError(false);
                  try {
                    localStorage.setItem(LEGAL_TERMS_ACCEPTED_KEY, '1');
                  } catch {}
                }
              }}
            />
            <span>
              Я погоджуюся з{' '}
              <a
                href="/terms"
                className="legal-inline-link"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateLegal?.('terms');
                }}
              >
                Умовами користування
              </a>{' '}
              та{' '}
              <a
                href="/privacy"
                className="legal-inline-link"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateLegal?.('privacy');
                }}
              >
                Політикою конфіденційності
              </a>
            </span>
          </label>

          {consentPromptError && (
            <div className="account-error-box" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>
                Щоб увійти або створити акаунт, поставте галочку згоди з Умовами користування та
                Політикою конфіденційності.
              </span>
            </div>
          )}

          {authError && (
            <div className="account-error-box" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          {/* Native 1-Click Personalized Google Sign-In Pill (guarded until consent checkbox is checked!) */}
          <div
            className={`account-gis-wrap ${!legalAccepted ? 'is-consent-locked' : ''}`}
            style={{ display: gisMounted ? 'flex' : 'none' }}
          >
            <div className="account-gis-pill">
              <div ref={gisBtnRef} className="account-gis-slot" />
              {!legalAccepted && (
                <button
                  type="button"
                  className="account-gis-guard"
                  aria-label="Спочатку підтвердіть згоду з Умовами користування та Політикою конфіденційності"
                  onClick={() => requireConsent()}
                />
              )}
            </div>
          </div>

          {gisMounted ? (
            <button
              type="button"
              className="account-oauth-link"
              onClick={() => {
                if (requireConsent()) onSignInOAuth();
              }}
              disabled={authBusy}
            >
              {authBusy ? 'Підключення Google...' : 'Або обрати інший Google-акаунт →'}
            </button>
          ) : (
            <button
              type="button"
              className={`btn btn-primary account-oauth-btn ${!legalAccepted ? 'is-consent-muted' : ''}`}
              onClick={() => {
                if (requireConsent()) onSignInOAuth();
              }}
              disabled={authBusy}
            >
              <GoogleLogoSvg size={18} />
              <span>{authBusy ? 'Підключення Google...' : 'Продовжити з Google'}</span>
            </button>
          )}

          <p className="account-footnote">
            Продовжуючи вхід, ви погоджуєтеся з{' '}
            <a
              href="/terms"
              className="legal-inline-link"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLegal?.('terms');
              }}
            >
              Умовами користування
            </a>{' '}
            та{' '}
            <a
              href="/privacy"
              className="legal-inline-link"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLegal?.('privacy');
              }}
            >
              Політикою конфіденційності
            </a>
            . Без спаму і паролів — використовується лише ваше ім’я, аватар і пошта Google для
            прив’язки результатів ПДР.
          </p>
        </div>
      ) : (
        <div className="account-profile-stack">
          {/* Verified Google Identity Card */}
          <div className="account-id-card">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                className="account-avatar-lg"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="account-avatar-fallback">{profile.firstName.charAt(0).toUpperCase()}</div>
            )}

            <div className="account-id-meta">
              <div className="account-id-name-row">
                <strong>{profile.name}</strong>
                <span className="pill pill-emerald account-verified-pill">
                  <ShieldCheck size={12} aria-hidden="true" /> Google
                </span>
                {profile.isAdmin && (
                  <span className="pill pill-amber account-verified-pill">
                    <Shield size={12} aria-hidden="true" /> Адмін
                  </span>
                )}
              </div>
              <span className="account-id-email font-mono">{profile.email}</span>
              <div
                className={`account-sync-row font-mono ${
                  syncStatus === 'error'
                    ? 'text-crimson'
                    : syncStatus === 'synced'
                    ? 'text-emerald'
                    : 'text-secondary'
                }`}
              >
                {syncStatus === 'error' ? (
                  <CloudOff size={13} aria-hidden="true" />
                ) : (
                  <Cloud size={13} aria-hidden="true" />
                )}
                <span>{syncLabel}</span>
              </div>
            </div>
          </div>

          {/* Active Category Readiness Spotlight (80% Base + 20% 3x Exam Streak) */}
          <div className="account-readiness-box">
            <div className="account-ready-top">
              <div>
                <span className="eyebrow">ГОТОВНІСТЬ ДО ІСПИТУ · {activeCat.code}</span>
                <div className="account-ready-sub">
                  {telemetry.mastered} / {telemetry.total} питань зараховано · Серія{' '}
                  <Flame size={12} className="inline-icon-amber" aria-hidden="true" />
                  {streak.count || 0} дн.
                </div>
              </div>
              <span className="account-ready-pct font-mono">{telemetry.readinessDisplay}</span>
            </div>

            <div className="cockpit-bar cockpit-bar-split">
              <div
                className="cockpit-bar-fill"
                style={{
                  width: `${
                    telemetry.questionsPct > 0 ? Math.max(telemetry.questionsPct, 1.5) : 0
                  }%`,
                }}
              />
              {telemetry.examBonusUnlocked && (
                <div className="cockpit-bar-bonus" style={{ width: '20%' }} />
              )}
              <span className="cockpit-bar-tick" aria-hidden="true" />
            </div>

            <div className="cockpit-formula-row font-mono">
              <span>
                База: <strong>{telemetry.questionsPctDisplay}</strong> / 80%
              </span>
              <span className={telemetry.examBonusUnlocked ? 'text-emerald' : ''}>
                3 іспити підряд: <strong>{Math.min(3, telemetry.examPassStreak)}/3</strong>{' '}
                ({telemetry.examBonusUnlocked ? '+20% ✓' : '+20%'})
              </span>
            </div>
          </div>

          {/* All 6 Categories Readiness Mini-Grid */}
          <div className="account-cats-section">
            <span className="setting-label">Готовність по всіх категоріях</span>
            <div className="account-cats-grid">
              {allCategoryStats.map((item) => {
                const isActive = item.cat.id === category;
                return (
                  <button
                    key={item.cat.id}
                    type="button"
                    className={`account-cat-chip ${isActive ? 'is-active' : ''}`}
                    onClick={() => onSelectCategory(item.cat.id)}
                  >
                    <div className="account-cat-top font-mono">
                      <strong>{item.cat.code}</strong>
                      <span className={item.readinessPct >= 80 ? 'text-emerald' : 'text-amber'}>
                        {item.readinessDisplay}
                      </span>
                    </div>
                    <div className="mini-bar">
                      <div
                        className={`mini-bar-fill ${item.readinessPct >= 80 ? 'is-emerald' : ''}`}
                        style={{ width: `${Math.min(100, item.readinessPct)}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {authError && (
            <div className="account-error-box" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          <div className="account-footer-actions">
            {profile.isAdmin && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  dialogRef.current?.close();
                  onOpenAdmin?.();
                }}
              >
                <Shield size={14} className="text-amber" aria-hidden="true" />
                <span>Адмін-панель</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-ghost btn-sm text-crimson"
              onClick={async () => {
                await onSignOut();
                dialogRef.current?.close();
              }}
              disabled={authBusy}
            >
              <LogOut size={14} aria-hidden="true" />
              <span>Вийти</span>
            </button>

            <form method="dialog" style={{ marginInlineStart: 'auto' }}>
              <button type="submit" className="btn btn-primary btn-sm">
                Готово
              </button>
            </form>
          </div>
        </div>
      )}
    </dialog>
  );
}
