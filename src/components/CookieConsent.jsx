import React, { useEffect, useRef, useState } from 'react';
import { Cookie, ShieldCheck, SlidersHorizontal, X, Check } from 'lucide-react';
import { saveCookieConsent } from '../config/legal';

export function CookieConsent({
  consent,
  modalOpen,
  onCloseModal,
  onOpenModal,
  onConsentChange,
  onNavigatePrivacy,
  hideBanner = false,
}) {
  const dialogRef = useRef(null);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(Boolean(consent?.analytics));

  useEffect(() => {
    setAnalyticsEnabled(Boolean(consent?.analytics));
  }, [consent?.analytics, modalOpen]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (modalOpen && !dlg.open) {
      dlg.showModal();
    } else if (!modalOpen && dlg.open) {
      dlg.close();
    }
  }, [modalOpen]);

  const applyChoice = (analytics) => {
    const saved = saveCookieConsent({ analytics });
    onConsentChange?.(saved);
    onCloseModal?.();
  };

  const showBanner = !consent && !modalOpen && !hideBanner;

  return (
    <>
      {showBanner && (
        <aside
          className="cookie-banner glass-panel"
          role="region"
          aria-label="Повідомлення про використання файлів cookie"
        >
          <div className="cookie-banner-body">
            <span className="cookie-banner-icon" aria-hidden="true">
              <Cookie size={20} />
            </span>
            <div className="cookie-banner-copy">
              <strong>Cookies та локальне сховище</strong>
              <p>
                Ми використовуємо необхідні cookies і локальне сховище для роботи тестів, сесії
                входу, налаштувань теми та фонового відео. Аналітичні cookies вимкнені за
                замовчуванням і активуються лише за вашою згодою.{' '}
                <a
                  href="/privacy"
                  className="legal-inline-link"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePrivacy?.();
                  }}
                >
                  Політика конфіденційності
                </a>
              </p>
            </div>
          </div>

          <div className="cookie-banner-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => applyChoice(true)}
            >
              <Check size={14} aria-hidden="true" />
              <span>Прийняти всі</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => applyChoice(false)}
            >
              <span>Лише необхідні</span>
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onOpenModal}
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>Налаштувати</span>
            </button>
          </div>
        </aside>
      )}

      <dialog
        ref={dialogRef}
        className="modal-dialog cookie-dialog"
        closedby="any"
        aria-labelledby="cookie-dlg-title"
        onClose={() => onCloseModal?.()}
        onClick={(e) => {
          if (e.target === dialogRef.current) onCloseModal?.();
        }}
      >
        <div className="modal-header">
          <h1 id="cookie-dlg-title" className="modal-title">
            Налаштування cookies
          </h1>
          <button
            type="button"
            className="icon-btn"
            aria-label="Закрити налаштування cookies"
            onClick={() => onCloseModal?.()}
          >
            <X size={18} />
          </button>
        </div>

        <div className="cookie-modal-stack">
          <p className="cookie-modal-intro">
            Оберіть категорії cookies, які ви дозволяєте використовувати. Необхідні файли завжди
            активні для коректної роботи тестів, авторизації та фонового відео. Рекламні й
            маркетингові трекери на сайті відсутні.
          </p>

          <div className="cookie-cat-card">
            <div className="cookie-cat-head">
              <div className="cookie-cat-title">
                <ShieldCheck size={17} className="text-emerald" aria-hidden="true" />
                <strong>Необхідні</strong>
              </div>
              <span className="cookie-always-badge font-mono">Завжди увімкнені</span>
            </div>
            <p className="cookie-cat-desc">
              Забезпечують базову роботу сайту, сесію Google/Supabase, збереження прогресу тестів,
              вибрану категорію, тему оформлення, прозорість панелі та налаштування фонового відео.
              Вимкнути цю категорію неможливо.
            </p>
          </div>

          <label className="cookie-cat-card is-toggleable">
            <div className="cookie-cat-head">
              <div className="cookie-cat-title">
                <SlidersHorizontal size={17} className="text-sky" aria-hidden="true" />
                <strong>Аналітичні</strong>
              </div>
              <span className="cookie-toggle-wrap">
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  aria-label="Увімкнути аналітичні cookies"
                />
              </span>
            </div>
            <p className="cookie-cat-desc">
              Вимкнені за замовчуванням. Дозволяють збирати знеособлену статистику відвідувань і
              швидкодії для покращення тренажера (скрипти статистики активуються лише після вашої
              явної згоди).
            </p>
          </label>

          <p className="cookie-modal-foot">
            Ви можете змінити цей вибір у будь-який момент через кнопку «Налаштування cookies» у
            нижній частині сайту. Детальніше — у{' '}
            <a
              href="/privacy"
              className="legal-inline-link"
              onClick={(e) => {
                e.preventDefault();
                onCloseModal?.();
                onNavigatePrivacy?.();
              }}
            >
              Політиці конфіденційності
            </a>
            .
          </p>

          <div className="cookie-modal-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => applyChoice(false)}
            >
              Лише необхідні
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => applyChoice(analyticsEnabled)}
            >
              Зберегти вибір
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => applyChoice(true)}
            >
              Прийняти всі
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
