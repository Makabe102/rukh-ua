import React from 'react';

export function BrandLogo({ compact = false }) {
  return (
    <div className="brand-logo" aria-label="РУХ ПДР — Тренажер ПДР України">
      <svg
        className="brand-mark"
        width={compact ? 32 : 38}
        height={compact ? 32 : 38}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="rukh-gold-nav" x1="18" y1="14" x2="18" y2="31" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
        </defs>
        {/* Left kinetic highway wing — solid precision geometric blade */}
        <path
          d="M3.5 29.5L16.2 5.4C17 3.9 19 3.9 19.8 5.4L22.2 10L12.1 28.4C11.6 29.1 10.9 29.5 10.1 29.5H3.5Z"
          fill="currentColor"
        />
        {/* Right split aerodynamic wing — creates crisp asymmetric Polestar-style gap */}
        <path
          d="M24.4 14.2L32.5 29.5H26C25.1 29.5 24.3 29 23.9 28.2L20.4 21.5L24.4 14.2Z"
          fill="currentColor"
          fillOpacity="0.88"
        />
        {/* Sculpted sunset-gold GPS navigation apex nestled cleanly between lanes */}
        <path
          d="M18 16.4L22.6 29.5L18 26.6L13.4 29.5L18 16.4Z"
          fill="url(#rukh-gold-nav)"
        />
      </svg>

      <div className="brand-wordmark">
        <div className="brand-name-row">
          <span className="brand-name">РУХ</span>{' '}
          <span className="brand-divider" aria-hidden="true" />{' '}
          <span className="brand-tag">ПДР</span>
        </div>
        {!compact && <span className="brand-sub">РУХ ПДР · Незалежний тренажер</span>}
      </div>
    </div>
  );
}