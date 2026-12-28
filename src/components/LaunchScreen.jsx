import React, { useEffect, useState, useRef } from 'react';

/**
 * Precision Automotive Ignition Splash Screen for РУХ ПДР.
 * Covers startup data hydration AND YouTube video buffering/HUD-autohide so
 * the user NEVER sees YouTube clickbait thumbnails or startup pause icons —
 * only a sleek authored brand entrance dissolving straight into live 4K Kyiv road.
 */
export function LaunchScreen({ dataReady, bgMode, bgReady, theme = 'dark' }) {
  const [progress, setProgress] = useState(14);
  const [exiting, setExiting] = useState(false);
  const [unmounted, setUnmounted] = useState(false);
  const [showSkip, setShowSkip] = useState(false);
  const mountTimeRef = useRef(Date.now());
  const dismissedRef = useRef(false);

  const needsVideoWait = bgMode === 'video';
  const fullyReady = dataReady && (!needsVideoWait || bgReady);

  const triggerExit = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    setProgress(100);
    setTimeout(() => setExiting(true), 160);
    setTimeout(() => setUnmounted(true), 700);
  };

  // Smooth, realistic telemetry progression across startup milestones
  useEffect(() => {
    if (unmounted || exiting) return;
    const id = setInterval(() => {
      setProgress((prev) => {
        if (fullyReady) return 100;
        const targetCap = !dataReady ? 62 : 94;
        if (prev >= targetCap) return prev;
        const step = Math.max(0.8, (targetCap - prev) * 0.12);
        return Math.min(targetCap, prev + step);
      });
    }, 80);
    return () => clearInterval(id);
  }, [dataReady, fullyReady, exiting, unmounted]);

  // Trigger clean exit as soon as data + video are ready (minimum 750ms brand beat for smoothness)
  useEffect(() => {
    if (!fullyReady || dismissedRef.current) return;
    const elapsed = Date.now() - mountTimeRef.current;
    const minBeat = needsVideoWait ? 900 : 700;
    const delay = Math.max(0, minBeat - elapsed);
    const t = setTimeout(triggerExit, delay);
    return () => clearTimeout(t);
  }, [fullyReady, needsVideoWait]);

  // Safety cap: never trap a visitor on slow 3G/blocked YouTube (show Skip at 2.6s, auto-enter at 4.8s)
  useEffect(() => {
    const skipTimer = setTimeout(() => setShowSkip(true), 2600);
    const maxTimer = setTimeout(triggerExit, 4900);
    return () => {
      clearTimeout(skipTimer);
      clearTimeout(maxTimer);
    };
  }, []);

  if (unmounted) return null;

  const roundedPct = Math.min(100, Math.round(progress));
  const statusText =
    roundedPct >= 100
      ? 'Готово до старту'
      : !dataReady
      ? 'Завантаження офіційної бази ГСЦ МВС'
      : needsVideoWait
      ? 'Підготовка фонового відео 4K'
      : 'Налаштування кокпіту';

  return (
    <div
      className={`launch-screen ${theme === 'light' ? 'is-light' : 'is-dark'} ${
        exiting ? 'is-exiting' : ''
      }`}
      role="status"
      aria-live="polite"
      aria-label="Завантаження платформи РУХ ПДР"
    >
      {/* Architectural Perspective Highway Horizon Grid (subtle etched geometry) */}
      <svg
        className="launch-horizon-svg"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="launch-ambient-glow" cx="50%" cy="46%" r="48%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="launch-lane-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
            <stop offset="55%" stopColor="currentColor" stopOpacity="0.16" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#launch-ambient-glow)" />
        {/* Horizon line */}
        <line
          x1="120"
          y1="470"
          x2="1320"
          y2="470"
          stroke="currentColor"
          strokeOpacity="0.07"
          strokeWidth="1"
        />
        {/* Perspective highway guide lines radiating from vanishing point */}
        <line x1="720" y1="470" x2="180" y2="900" stroke="url(#launch-lane-fade)" strokeWidth="1" />
        <line x1="720" y1="470" x2="460" y2="900" stroke="url(#launch-lane-fade)" strokeWidth="1" />
        <line x1="720" y1="470" x2="980" y2="900" stroke="url(#launch-lane-fade)" strokeWidth="1" />
        <line x1="720" y1="470" x2="1260" y2="900" stroke="url(#launch-lane-fade)" strokeWidth="1" />
        {/* Center dashed road axis */}
        <line
          x1="720"
          y1="520"
          x2="720"
          y2="900"
          stroke="#f59e0b"
          strokeOpacity="0.22"
          strokeWidth="1.5"
          strokeDasharray="10 16"
          className="launch-center-dash"
        />
      </svg>

      <div className="launch-core">
        {/* Choreographed Precision Brand Emblem */}
        <div className="launch-mark-wrap">
          <svg
            className="launch-mark-svg"
            width="68"
            height="68"
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="launch-gold-apex"
                x1="18"
                y1="14"
                x2="18"
                y2="31"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="52%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#EA580C" />
              </linearGradient>
            </defs>
            <path
              className="launch-wing-left"
              d="M3.5 29.5L16.2 5.4C17 3.9 19 3.9 19.8 5.4L22.2 10L12.1 28.4C11.6 29.1 10.9 29.5 10.1 29.5H3.5Z"
              fill="currentColor"
            />
            <path
              className="launch-wing-right"
              d="M24.4 14.2L32.5 29.5H26C25.1 29.5 24.3 29 23.9 28.2L20.4 21.5L24.4 14.2Z"
              fill="currentColor"
              fillOpacity="0.88"
            />
            <path
              className="launch-apex"
              d="M18 16.4L22.6 29.5L18 26.6L13.4 29.5L18 16.4Z"
              fill="url(#launch-gold-apex)"
            />
          </svg>
        </div>

        {/* Monumental Architectural Wordmark */}
        <div className="launch-brand-row">
          <span className="launch-wordmark">РУХ</span>
          <span className="launch-divider" aria-hidden="true" />
          <span className="launch-tag font-mono">ПДР</span>
        </div>

        {/* Precision Instrument Telemetry Progress Rail */}
        <div className="launch-meter">
          <div className="launch-rail" aria-hidden="true">
            <div className="launch-rail-fill" style={{ width: `${roundedPct}%` }} />
          </div>
          <div className="launch-telemetry">
            <span className="launch-status">{statusText}</span>
            <span className="launch-pct font-mono">{roundedPct}%</span>
          </div>
        </div>

        {showSkip && !exiting && (
          <button type="button" className="launch-skip-btn" onClick={triggerExit}>
            Пропустити
          </button>
        )}
      </div>
    </div>
  );
}
