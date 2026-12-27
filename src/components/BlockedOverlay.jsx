import React, { useEffect, useState } from 'react';
import { ShieldBan, Clock, RefreshCw, LogOut, MessageSquareWarning } from 'lucide-react';

function formatCountdown(ms) {
  if (ms <= 0) return '00с';
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const parts = [];
  if (days > 0) parts.push(`${days}д`);
  if (hours > 0 || days > 0) parts.push(`${String(hours).padStart(2, '0')}г`);
  parts.push(`${String(mins).padStart(2, '0')}хв`);
  parts.push(`${String(secs).padStart(2, '0')}с`);
  return parts.join(' ');
}

export function BlockedOverlay({ profile, onRefreshStatus, onSignOut, authBusy }) {
  const isBanned = profile.status === 'banned';
  const untilMs = profile.restrictedUntil ? new Date(profile.restrictedUntil).getTime() : 0;
  const [remainingMs, setRemainingMs] = useState(() => Math.max(0, untilMs - Date.now()));
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (isBanned || !untilMs) return;
    const tick = () => {
      const left = Math.max(0, untilMs - Date.now());
      setRemainingMs(left);
      if (left === 0) {
        onRefreshStatus?.();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [isBanned, untilMs, onRefreshStatus]);

  const handleCheck = async () => {
    setChecking(true);
    try {
      await onRefreshStatus?.();
    } finally {
      setChecking(false);
    }
  };

  return (
    <section className="blocked-stage" role="alert" aria-live="polite">
      <div className={`blocked-card glass-panel ${isBanned ? 'is-banned' : 'is-restricted'}`}>
        <div className={`blocked-icon-wrap ${isBanned ? 'is-crimson' : 'is-amber'}`}>
          {isBanned ? <ShieldBan size={34} /> : <Clock size={34} />}
        </div>

        <span className={`eyebrow ${isBanned ? 'text-crimson' : ''}`}>
          {isBanned ? 'АКАУНТ ЗАБЛОКОВАНО АДМІНІСТРАТОРОМ' : 'ТИМЧАСОВЕ ОБМЕЖЕННЯ ДОСТУПУ'}
        </span>

        <h1 className="blocked-title" id="view-heading" tabIndex={-1}>
          {isBanned ? 'Ваш акаунт заблоковано' : 'Доступ тимчасово обмежено'}
        </h1>

        <p className="blocked-email font-mono">{profile.email}</p>

        {!isBanned && untilMs > 0 && (
          <div className="blocked-timer-box">
            <div className="blocked-timer-row">
              <span className="blocked-timer-lbl">Залишилось до розблокування</span>
              <strong className="blocked-timer-val font-mono">
                {formatCountdown(remainingMs)}
              </strong>
            </div>
            <div className="blocked-until font-mono">
              Доступ відновиться:{' '}
              {new Date(untilMs).toLocaleString('uk-UA', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
          </div>
        )}

        <div className="blocked-reason-box">
          <div className="blocked-reason-head">
            <MessageSquareWarning size={16} aria-hidden="true" />
            <strong>Причина від адміністратора</strong>
          </div>
          <p className="blocked-reason-text">
            {profile.moderationReason?.trim()
              ? profile.moderationReason
              : isBanned
              ? 'Порушення правил користування платформою РУХ ПДР.'
              : 'Тимчасове обмеження доступу адміністратором.'}
          </p>
        </div>

        <div className="blocked-actions">
          {!isBanned && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleCheck}
              disabled={checking}
            >
              <RefreshCw size={15} className={checking ? 'spin-icon' : ''} aria-hidden="true" />
              <span>Перевірити статус</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={onSignOut}
            disabled={authBusy}
          >
            <LogOut size={15} aria-hidden="true" />
            <span>Вийти з акаунта</span>
          </button>
        </div>
      </div>
    </section>
  );
}
