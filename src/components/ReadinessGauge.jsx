import React, { useMemo } from 'react';

/**
 * Precision Automotive Instrument Telemetry Arc (Polestar × Porsche PCM craft).
 * Renders a calibrated 220° radial arc split visibly into:
 *   - 0% → 80%  : Official GTSC question bank mastery (Signal Amber / Carbon-Gold)
 *   - 80% → 100%: 3 consecutive official exams bonus (Signal Emerald)
 * Includes 40 razor-fine instrument tick marks and an explicit 80% threshold notch.
 */
export function ReadinessGauge({
  readinessPct = 0,
  readinessDisplay = '0%',
  questionsPct = 0,
  examBonusUnlocked = false,
  label = 'Старт підготовки',
  size = 'md', // 'sm' | 'md' | 'lg'
  className = '',
}) {
  const dims =
    size === 'sm'
      ? { box: 112, r: 45, stroke: 6, tickInner: 37.5, tickOuter: 40, tickCount: 28 }
      : size === 'lg'
      ? { box: 212, r: 86, stroke: 9, tickInner: 73, tickOuter: 77.5, tickCount: 44 }
      : { box: 168, r: 67, stroke: 7.5, tickInner: 56.5, tickOuter: 60, tickCount: 40 };

  const cx = dims.box / 2;
  const cy = dims.box / 2;
  const startDeg = 160;
  const sweepDeg = 220;

  const clampedQ = Math.max(0, Math.min(80, Number(questionsPct) || 0));
  const clampedTotal = Math.max(0, Math.min(100, Number(readinessPct) || 0));

  const polar = (deg, radius) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const describeArc = (fromPct, toPct, radius) => {
    const a0 = startDeg + (fromPct / 100) * sweepDeg;
    const a1 = startDeg + (toPct / 100) * sweepDeg;
    if (a1 <= a0 + 0.1) return '';
    const p0 = polar(a0, radius);
    const p1 = polar(a1, radius);
    const largeArc = a1 - a0 > 180 ? 1 : 0;
    return `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  };

  const ticks = useMemo(() => {
    const arr = [];
    for (let i = 0; i <= dims.tickCount; i++) {
      const pct = (i / dims.tickCount) * 100;
      const deg = startDeg + (pct / 100) * sweepDeg;
      const isMajor = i % 5 === 0;
      const isThreshold = Math.abs(pct - 80) < 100 / dims.tickCount / 1.5;
      const pIn = polar(deg, isThreshold ? dims.tickInner - 1.5 : isMajor ? dims.tickInner - 0.6 : dims.tickInner + 0.6);
      const pOut = polar(deg, isThreshold ? dims.tickOuter + 1.5 : dims.tickOuter);
      arr.push({
        i,
        x1: pIn.x,
        y1: pIn.y,
        x2: pOut.x,
        y2: pOut.y,
        isMajor,
        isThreshold,
        lit: pct <= clampedQ || (examBonusUnlocked && pct >= 80),
        isBonusZone: pct >= 80,
      });
    }
    return arr;
  }, [dims.tickCount, dims.tickInner, dims.tickOuter, clampedQ, examBonusUnlocked, cx, cy]);

  const trackPath = describeArc(0, 100, dims.r);
  const basePath = clampedQ > 0 ? describeArc(0, Math.max(clampedQ, 1.5), dims.r) : '';
  const bonusPath = examBonusUnlocked ? describeArc(80.6, 100, dims.r) : '';
  const tipAngle = startDeg + ((examBonusUnlocked ? 100 : Math.max(clampedQ, 0)) / 100) * sweepDeg;
  const tipPos = polar(tipAngle, dims.r);

  return (
    <div
      className={`telemetry-gauge is-${size} ${examBonusUnlocked ? 'is-unlocked' : ''} ${className}`}
      role="img"
      aria-label={`Готовність ${readinessDisplay} (${label})`}
    >
      <svg
        width={dims.box}
        height={Math.round(dims.box * 0.78)}
        viewBox={`0 0 ${dims.box} ${Math.round(dims.box * 0.78)}`}
        className="telemetry-gauge-svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`tg-base-${size}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--gauge-start, #38bdf8)" />
            <stop offset="58%" stopColor="var(--gauge-mid, #f59e0b)" />
            <stop offset="100%" stopColor="var(--gauge-end, #fbbf24)" />
          </linearGradient>
          <linearGradient id={`tg-bonus-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>

        {/* Fine precision calibration tick marks */}
        <g className="tg-ticks">
          {ticks.map((t) => (
            <line
              key={t.i}
              x1={t.x1.toFixed(2)}
              y1={t.y1.toFixed(2)}
              x2={t.x2.toFixed(2)}
              y2={t.y2.toFixed(2)}
              className={[
                'tg-tick',
                t.isMajor ? 'is-major' : '',
                t.isThreshold ? 'is-threshold' : '',
                t.lit ? 'is-lit' : '',
                t.isBonusZone ? 'is-bonus-zone' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            />
          ))}
        </g>

        {/* Base calibrated rail */}
        <path
          d={trackPath}
          fill="none"
          strokeWidth={dims.stroke}
          strokeLinecap="round"
          className="tg-track"
        />

        {/* Active Base Mastery Arc (0-80%) */}
        {basePath && (
          <path
            d={basePath}
            fill="none"
            stroke={`url(#tg-base-${size})`}
            strokeWidth={dims.stroke}
            strokeLinecap="round"
            className="tg-arc-base"
          />
        )}

        {/* Active +20% 3-Exam Bonus Arc (80-100%) */}
        {bonusPath && (
          <path
            d={bonusPath}
            fill="none"
            stroke={`url(#tg-bonus-${size})`}
            strokeWidth={dims.stroke}
            strokeLinecap="round"
            className="tg-arc-bonus"
          />
        )}

        {/* Precision glowing pointer dot at current value */}
        {clampedTotal > 0 && (
          <circle
            cx={tipPos.x.toFixed(2)}
            cy={tipPos.y.toFixed(2)}
            r={size === 'sm' ? 4 : 5}
            className={`tg-tip ${examBonusUnlocked ? 'is-emerald' : ''}`}
          />
        )}
      </svg>

      <div className="telemetry-gauge-readout">
        <span className="telemetry-gauge-pct font-mono">{readinessDisplay}</span>
        {size !== 'sm' && <span className="telemetry-gauge-lbl">{label}</span>}
      </div>
    </div>
  );
}
