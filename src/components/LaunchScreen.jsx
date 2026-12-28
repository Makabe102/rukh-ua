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

        <div className="launch-meter">
          <div className="launch-rail" aria-hidden="true">
            <div className="launch-rail-fill" style={{ width: `${roundedPct}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
