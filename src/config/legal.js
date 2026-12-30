/**
 * Центральна юридична конфігурація платформи РУХ ПДР.
 * Замініть LEGAL_CONTACT_EMAIL на вашу актуальну публічну пошту для звернень
 * користувачів, правовласників (DMCA) та запитів щодо персональних даних.
 */
export const LEGAL_CONTACT_EMAIL = 'voroncakvasil724@gmail.com';
export const LEGAL_CONTROLLER_NAME = 'Ворончак Василь Васильович';
export const LEGAL_LAST_UPDATED = '30 грудня 2026 року';
export const LEGAL_SERVICE_NAME = 'РУХ ПДР';

export const COOKIE_CONSENT_KEY = 'rukh_cookie_consent_v1';
export const COOKIE_CONSENT_VERSION = 1;
export const LEGAL_TERMS_ACCEPTED_KEY = 'rukh_legal_accepted_v1';

export function isConfiguredEmail(email = LEGAL_CONTACT_EMAIL) {
  return (
    typeof email === 'string' &&
    email.includes('@') &&
    !email.includes('[') &&
    !email.includes(']')
  );
}

/**
 * Читає збережений вибір користувача щодо cookies.
 * Повертає null, якщо користувач ще не зробив вибір (потрібно показати банер).
 */
export function readCookieConsent() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (Number(parsed.version) !== COOKIE_CONSENT_VERSION) return null;
    return {
      version: COOKIE_CONSENT_VERSION,
      necessary: true,
      analytics: Boolean(parsed.analytics),
      updatedAt: Number(parsed.updatedAt) || Date.now(),
    };
  } catch {
    return null;
  }
}

/**
 * Зберігає вибір cookies у localStorage та сповіщає будь-які опціональні модулі.
 * Аналітичні скрипти дозволяється активувати ТІЛЬКИ коли consent.analytics === true.
 */
export function saveCookieConsent({ analytics = false } = {}) {
  const record = {
    version: COOKIE_CONSENT_VERSION,
    necessary: true,
    analytics: Boolean(analytics),
    updatedAt: Date.now(),
  };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(record));
    } catch {}
    window.__rukhCookieConsent = record;
    window.dispatchEvent(new CustomEvent('rukh-cookie-consent-change', { detail: record }));
  }
  return record;
}

export function hasAnalyticsConsent() {
  const c = readCookieConsent();
  return Boolean(c && c.analytics === true);
}
