import React, { useEffect, useState, useRef } from 'react';

/**
 * Ultra-minimal Precision Automotive Launch Screen for РУХ ПДР.
 * Emblem + wordmark + sleek telemetry rail only (zero text clutter, zero skip button).
 */
export function LaunchScreen({ dataReady, bgMode, bgReady, theme = 'dark' }) {
  const [progress, setProgress] = useState(16);
  const [exiting, setExiting] = useState(false);
  const [unmounted, setUnmounted] = useState(false);
  const mountTimeRef = useRef(Date.now());
  const dismissedRef = useRef(false);

  const needsVideoWait = bgMode === 'video';
  const fullyReady = dataReady && (!needsVideoWait || bgReady);

  const triggerExit = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    setProgress(100);
    setTimeout(() => setExiting(true), 150);
    setTimeout(() => setUnmounted(true), 690);
  };

  useEffect(() => {
    if (unmounted || exiting) return;
    const id = setInterval(() => {
      setProgress((prev) => {
        if (fullyReady) return 100;
        const targetCap = !dataReady ? 62 : 94;
        if (prev >= targetCap) return prev;
        const step = Math.max(0.9, (targetCap - prev) * 0.14);
        return Math.min(targetCap, prev + step);
      });
    }, 75);
    return () => clearInterval(id);
  }, [dataReady, fullyReady, exiting, unmounted]);

  useEffect(() => {
    if (!fullyReady || dismissedRef.current) return;
    const elapsed = Date.now() - mountTimeRef.current;
    // Keep a smooth ~1.5s cinematic beat so the live moving road glides behind the frosted splash
    const minBeat = needsVideoWait ? 1550 : 650;
    const delay = Math.max(0, minBeat - elapsed);
    const t = setTimeout(triggerExit, delay);
    return () => clearTimeout(t);
  }, [fullyReady, needsVideoWait]);

  // Automatic safety cap so slow connections never stall on splash
  useEffect(() => {
    const maxTimer = setTimeout(triggerExit, 4200);
    return () => clearTimeout(maxTimer);
  }, []);

  if (unmounted) return null;

  const roundedPct = Math.min(100, Math.round(progress));

  return (
    <div
      className={`launch-screen ${theme === 'light' ? 'is-light' : 'is-dark'} ${
        exiting ? 'is-exiting' : ''
      }`}
      role="status"
      aria-live="polite"
      aria-label="Завантаження РУХ ПДР"
    >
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
        <line
          x1="120"
          y1="470"
          x2="1320"
          y2="470"
          stroke="currentColor"
          strokeOpacity="0.07"
          strokeWidth="1"
        />
        <line x1="720" y1="470" x2="180" y2="900" stroke="url(#launch-lane-fade)" strokeWidth="1" />
        <line x1="720" y1="470" x2="460" y2="900" stroke="url(#launch-lane-fade)" strokeWidth="1" />
        <line x1="720" y1="470" x2="980" y2="900" stroke="url(#launch-lane-fade)" strokeWidth="1" />
        <line x1="720" y1="470" x2="1260" y2="900" stroke="url(#launch-lane-fade)" strokeWidth="1" />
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

        <div className="launch-brand-row">
          <span className="launch-wordmark">РУХ</span>
          <span className="launch-divider" aria-hidden="true" />
          <span className="launch-tag font-mono">ПДР</span>
        </div>

        {/* Sleek Fastback Car Driving Along an Asphalt Road Progress Track */}
        <div className="launch-road-loader" aria-hidden="true">
          {/* Moving car anchored to live progress (clamped smoothly inside track) */}
          <div
            className="launch-car-rig"
            style={{ left: `${Math.max(15, Math.min(96, roundedPct))}%` }}
          >
            {/* Forward LED Headlight Beam Cone */}
            <span className="launch-headlight-cone" />

            {/* Sculpted Modern Fastback Silhouette SVG */}
            <svg
              className="launch-car-svg"
              width="52"
              height="22"
              viewBox="0 0 52 22"
              fill="none"
            >
              {/* Soft road underbody shadow */}
              <ellipse cx="26" cy="20.2" rx="20" ry="1.6" fill="currentColor" fillOpacity="0.28" />

              {/* Aerodynamic fastback body */}
              <path
                d="M4.5 14.8L5.4 11.4C5.8 10 7 9.1 8.5 8.9L14.2 8.2L20.6 4.1C22.1 3.2 23.9 2.8 25.8 2.8H32.2C34.4 2.8 36.5 3.7 38 5.2L41.8 8.7L46.9 9.7C48.4 10 49.5 11.3 49.5 12.8V15.1C49.5 15.9 48.9 16.5 48.1 16.5H44.6C44.1 13.9 41.9 12.1 39.2 12.1C36.5 12.1 34.3 13.9 33.8 16.5H18.4C17.9 13.9 15.7 12.1 13 12.1C10.3 12.1 8.1 13.9 7.6 16.5H5.8C5 16.5 4.3 15.7 4.5 14.8Z"
                fill="currentColor"
              />

              {/* Dark sculpted greenhouse window */}
              <path
                d="M16.2 8.4L21.4 5.1C22.4 4.5 23.7 4.2 25 4.2H31.8C33.4 4.2 35 4.8 36.2 5.9L39 8.5L16.2 8.4Z"
                className="launch-car-glass"
              />
              {/* Crisp B-pillar divider */}
              <line
                x1="28.2"
                y1="4.2"
                x2="27.3"
                y2="8.5"
                stroke="currentColor"
                strokeWidth="1.15"
              />

              {/* Glowing crimson LED taillight */}
              <rect x="4.6" y="10.8" width="3" height="1.8" rx="0.9" fill="#ef4444" />
              {/* Crisp LED DRL headlight */}
              <path
                d="M46.2 11.1L49.1 11.6C49.3 11.7 49.4 12.3 49 12.5L45.9 12.2C45.5 12.1 45.7 11 46.2 11.1Z"
                fill="#fde68a"
              />

              {/* Rear Wheel */}
              <g className="launch-wheel launch-wheel-rear">
                <circle cx="13" cy="16.4" r="3.6" className="launch-wheel-tire" />
                <circle cx="13" cy="16.4" r="1.9" className="launch-wheel-rim" />
                <line x1="13" y1="14.7" x2="13" y2="18.1" className="launch-wheel-spoke" />
                <line x1="11.3" y1="16.4" x2="14.7" y2="16.4" className="launch-wheel-spoke" />
              </g>

              {/* Front Wheel */}
              <g className="launch-wheel launch-wheel-front">
                <circle cx="39.2" cy="16.4" r="3.6" className="launch-wheel-tire" />
                <circle cx="39.2" cy="16.4" r="1.9" className="launch-wheel-rim" />
                <line x1="39.2" y1="14.7" x2="39.2" y2="18.1" className="launch-wheel-spoke" />
                <line x1="37.5" y1="16.4" x2="40.9" y2="16.4" className="launch-wheel-spoke" />
              </g>
            </svg>
          </div>

          {/* Asphalt Road Strip with Moving Center Dashes & Illuminated Wake Trail */}
          <div className="launch-road-strip">
            <div className="launch-road-dashes" />
            <div
              className="launch-road-wake"
              style={{ width: `calc(${Math.max(15, Math.min(96, roundedPct))}% - 12px)` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
