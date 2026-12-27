import React from 'react';
import {
  ShieldCheck,
  Sparkles,
  BookOpen,
  Compass,
  FileText,
  AlertTriangle,
  Bookmark,
  Flame,
  Zap,
  Award,
  Infinity as InfinityIcon,
  Search,
  BarChart3,
  ChevronRight,
  Motorbike,
  Car,
  Truck,
  Bus,
  Caravan,
  TramFront,
  CheckCircle2,
} from 'lucide-react';
import { DRIVING_CATEGORIES } from '../data/pdrReference';

const CATEGORY_ICONS = {
  A: Motorbike,
  B: Car,
  C: Truck,
  D: Bus,
  E: Caravan,
  T: TramFront,
};

export function MobileDashboard({
  category,
  onSelectCategory,
  telemetry,
  streak,
  profile,
  topicCount,
  totalBankCount,
  onStartOfficialExam,
  onStartInstructorExam,
  onStartSmartMix,
  onStartExpress20,
  onStartMarathon,
  onStartMistakes,
  onStartBookmarks,
  onNavigate,
}) {
  const activeCat = DRIVING_CATEGORIES.find((c) => c.id === category) || DRIVING_CATEGORIES[0];

  const readinessLabel =
    telemetry.readinessPct >= 100
      ? 'Ідеальна готовність'
      : telemetry.readinessPct >= 80
      ? 'Готові до ТСЦ'
      : telemetry.readinessPct >= 45
      ? 'Впевнений темп'
      : telemetry.mastered > 0 || telemetry.examBonusUnlocked
      ? 'Набір темпу'
      : 'Старт підготовки';

  const catCleanSubtitle = activeCat.fullName.replace(/^Категорія[^—]+—\s*/, '');

  // Elevated 68×68 dual-gradient SVG readiness ring
  const ringSize = 68;
  const ringR = 27;
  const ringCirc = 2 * Math.PI * ringR;
  const ringProgress =
    telemetry.readinessPct > 0 ? Math.max(telemetry.readinessPct, 3) : 0;
  const ringOffset = ringCirc * (1 - ringProgress / 100);

  const masteredPct =
    telemetry.total > 0 ? Math.min(100, Math.round((telemetry.mastered / telemetry.total) * 100)) : 0;

  return (
    <div className="m-home mobile-only">
      {/* 1. Compact Native App Top Stage: Status Row + Personal Greeting + Vehicle Category Strip */}
      <section className="m-hero-stage" aria-label="Головний екран ПДР">
        <div className="m-hero-toprow">
          <div className="m-live-chip font-mono">
            <span className="m-live-dot" aria-hidden="true" />
            <span>ГСЦ 2025 · {totalBankCount.toLocaleString('uk-UA')} пит.</span>
          </div>

          <div
            className="m-streak-pill font-mono"
            title="Серія днів: скидається до 0, якщо не заходити 7 днів"
            aria-label={`Серія навчання ${streak.count || 0} днів (скидання після 7 днів без візиту)`}
          >
            <Flame size={13} aria-hidden="true" />
            <span>{streak.count || 0} дн.</span>
          </div>
        </div>

        <div className="m-hero-heading-block">
          <h1 className="m-hero-title" tabIndex={-1} id="m-view-heading">
            {profile?.firstName ? (
              <>
                Привіт, <span className="m-accent-gold">{profile.firstName}</span>
              </>
            ) : (
              <>
                Склади іспит <span className="m-accent-gold">ПДР</span>
              </>
            )}
          </h1>
          <p className="m-hero-sub">
            {activeCat.code} · {catCleanSubtitle} · {telemetry.total} пит.
          </p>
        </div>

        {/* Single-Row Tactile Vehicle Category Pills */}
        <div className="m-cat-strip" role="tablist" aria-label="Категорія ПДР">
          {DRIVING_CATEGORIES.map((cat) => {
            const active = cat.id === category;
            const CatIcon = CATEGORY_ICONS[cat.id] || Car;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`m-cat-pill ${active ? 'is-active' : ''}`}
                onClick={() => onSelectCategory(cat.id)}
              >
                <CatIcon size={15} className="m-cat-pill-ic" aria-hidden="true" />
                <span className="m-cat-pill-code font-mono">{cat.code}</span>
                <span className="m-cat-pill-name">{cat.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Flagship Cockpit Card: Dual-Gradient Readiness Ring + 80/20 Split Telemetry + Solar CTA */}
      <section className="m-cockpit-card" aria-label="Статус підготовки та швидкий старт">
        <button
          type="button"
          className="m-readiness-row"
          onClick={() => onNavigate('analytics')}
          aria-label="Детальна аналітика готовності"
        >
          <div className="m-ring-wrap">
            <svg width={ringSize} height={ringSize} viewBox="0 0 68 68" aria-hidden="true">
              <defs>
                <linearGradient id="m-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={telemetry.readinessPct >= 100 ? '#6ee7b7' : '#fde047'} />
                  <stop offset="55%" stopColor={telemetry.readinessPct >= 100 ? '#34d399' : '#f59e0b'} />
                  <stop offset="100%" stopColor={telemetry.readinessPct >= 100 ? '#10b981' : '#ea580c'} />
                </linearGradient>
              </defs>
              <circle
                className="m-ring-track"
                cx="34"
                cy="34"
                r={ringR}
                strokeWidth="5.5"
                fill="none"
              />
              <circle
                className="m-ring-fill"
                cx="34"
                cy="34"
                r={ringR}
                stroke="url(#m-ring-grad)"
                strokeWidth="5.5"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                transform="rotate(-90 34 34)"
              />
            </svg>
            <span className="m-ring-pct font-mono">{telemetry.readinessDisplay}</span>
          </div>

          <div className="m-readiness-info">
            <span className="m-readiness-eyebrow font-mono">
              ГОТОВНІСТЬ · {activeCat.code}
            </span>
            <div className="m-readiness-status">{readinessLabel}</div>

            <div className="m-tele-pills font-mono">
              <span className="m-tele-chip">
                <span className="m-chip-dot is-amber" aria-hidden="true" />
                База {telemetry.questionsPctDisplay}/80%
              </span>
              <span className={`m-tele-chip ${telemetry.examBonusUnlocked ? 'is-unlocked' : ''}`}>
                {telemetry.examBonusUnlocked ? (
                  <CheckCircle2 size={11} aria-hidden="true" />
                ) : (
                  <span className="m-chip-dot is-muted" aria-hidden="true" />
                )}
                Іспити {Math.min(3, telemetry.examPassStreak)}/3
              </span>
            </div>
          </div>

          <span className="m-row-chevron-wrap" aria-hidden="true">
            <ChevronRight size={16} />
          </span>
        </button>

        {/* Split 80% + 20% Readiness Progress Bar */}
        <div className="m-split-meter">
          <div className="m-split-track" aria-hidden="true">
            <div
              className="m-split-fill-base"
              style={{
                width: `${telemetry.questionsPct > 0 ? Math.max(telemetry.questionsPct, 2) : 0}%`,
              }}
            />
            {telemetry.examBonusUnlocked && (
              <div className="m-split-fill-bonus" style={{ width: '20%' }} />
            )}
            <span className="m-split-tick" />
          </div>
          <div className="m-split-meta font-mono">
            <span>
              <strong>{telemetry.mastered}</strong>/{telemetry.total} вірно
            </span>
            <span>Точність {telemetry.accuracyPct}%</span>
          </div>
        </div>

        {/* Signature Solar Gold Primary Exam Launch Button */}
        <button type="button" className="m-cta-primary" onClick={onStartOfficialExam}>
          <span className="m-cta-left">
            <ShieldCheck size={20} strokeWidth={2.4} aria-hidden="true" />
            <span>Офіційний іспит ГСЦ</span>
          </span>
          <span className="m-cta-badge font-mono">20 · 20 хв</span>
        </button>

        {/* Secondary 2-Column Tactile Actions */}
        <div className="m-cta-duo">
          <button type="button" className="m-cta-sec" onClick={onStartSmartMix}>
            <Sparkles size={16} className="m-ic-amber" aria-hidden="true" />
            <span>Розумний мікс</span>
          </button>

          {telemetry.mistakes > 0 ? (
            <button type="button" className="m-cta-sec is-alert" onClick={onStartMistakes}>
              <AlertTriangle size={16} className="m-ic-crimson" aria-hidden="true" />
              <span>Помилки</span>
              <span className="m-mini-count font-mono">{telemetry.mistakes}</span>
            </button>
          ) : (
            <button type="button" className="m-cta-sec" onClick={onStartExpress20}>
              <Zap size={16} className="m-ic-amber" aria-hidden="true" />
              <span>Експрес 20</span>
            </button>
          )}
        </div>
      </section>

      {/* 3. Jewel-Like 2×2 Action Bento Grid with Live Micro-Progress */}
      <section className="m-section" aria-labelledby="m-core-heading">
        <div className="m-section-head">
          <h2 id="m-core-heading">Навчання та інструменти</h2>
          <span className="m-section-sub font-mono">{activeCat.age}</span>
        </div>

        <div className="m-bento-2x2">
          <button
            type="button"
            className="m-bento-tile is-glow-cyan"
            onClick={() => onNavigate('topics')}
          >
            <div className="m-bento-top">
              <span className="m-tile-ic is-cyan">
                <BookOpen size={19} strokeWidth={2.2} />
              </span>
              <span className="m-bento-pill font-mono">{topicCount} тем</span>
            </div>
            <strong>Теми ПДР</strong>
            <span className="m-bento-desc">Розділи та спецблоки</span>
            <div className="m-bento-bar" aria-hidden="true">
              <span
                className="m-bento-bar-fill is-cyan"
                style={{ width: `${Math.max(telemetry.coveragePct, telemetry.solved > 0 ? 4 : 0)}%` }}
              />
            </div>
          </button>

          <button
            type="button"
            className="m-bento-tile is-glow-emerald"
            onClick={onStartMarathon}
          >
            <div className="m-bento-top">
              <span className="m-tile-ic is-emerald">
                <InfinityIcon size={19} strokeWidth={2.2} />
              </span>
              <span className="m-bento-pill font-mono">{telemetry.total}</span>
            </div>
            <strong>Марафон</strong>
            <span className="m-bento-desc">Усі питання {activeCat.code} підряд</span>
            <div className="m-bento-bar" aria-hidden="true">
              <span
                className="m-bento-bar-fill is-emerald"
                style={{ width: `${Math.max(masteredPct, telemetry.mastered > 0 ? 4 : 0)}%` }}
              />
            </div>
          </button>

          <button
            type="button"
            className="m-bento-tile is-glow-amber"
            onClick={() => onNavigate('regulator')}
          >
            <div className="m-bento-top">
              <span className="m-tile-ic is-amber">
                <Compass size={19} strokeWidth={2.2} />
              </span>
              <span className="m-bento-pill font-mono">п. 8.8</span>
            </div>
            <strong>Регулювальник</strong>
            <span className="m-bento-desc">Офіційні фото ГСЦ + тест</span>
          </button>

          <button
            type="button"
            className="m-bento-tile is-glow-violet"
            onClick={() => onNavigate('cheatsheet')}
          >
            <div className="m-bento-top">
              <span className="m-tile-ic is-violet">
                <FileText size={19} strokeWidth={2.2} />
              </span>
              <span className="m-bento-pill font-mono">5 хв</span>
            </div>
            <strong>Шпаргалка</strong>
            <span className="m-bento-desc">Швидкості, метри, штрафи</span>
          </button>
        </div>
      </section>

      {/* 4. Horizontal Swipeable Carousel for Extra Modes */}
      <section className="m-section" aria-labelledby="m-extra-heading">
        <div className="m-section-head">
          <h2 id="m-extra-heading">Додаткові режими</h2>
          <span className="m-section-sub">Свайп →</span>
        </div>

        <div className="m-carousel">
          <button type="button" className="m-carousel-card" onClick={onStartInstructorExam}>
            <div className="m-bento-top">
              <span className="m-tile-ic is-amber">
                <Award size={18} strokeWidth={2.2} />
              </span>
              <span className="m-bento-pill font-mono">30 · 25 хв</span>
            </div>
            <strong>Іспит викладача</strong>
            <span className="m-carousel-desc">
              Посилений тест на 30 питань із лімітом 2 помилки
            </span>
          </button>

          <button type="button" className="m-carousel-card" onClick={onStartExpress20}>
            <div className="m-bento-top">
              <span className="m-tile-ic is-amber">
                <Zap size={18} strokeWidth={2.2} />
              </span>
              <span className="m-bento-pill font-mono">20 пит.</span>
            </div>
            <strong>Експрес-розминка</strong>
            <span className="m-carousel-desc">
              20 випадкових питань без таймера та стресу
            </span>
          </button>

          <button
            type="button"
            className="m-carousel-card"
            onClick={onStartBookmarks}
            disabled={telemetry.bookmarks === 0}
          >
            <div className="m-bento-top">
              <span className="m-tile-ic is-cyan">
                <Bookmark size={18} strokeWidth={2.2} />
              </span>
              <span className="m-bento-pill font-mono">{telemetry.bookmarks}</span>
            </div>
            <strong>Обрані питання</strong>
            <span className="m-carousel-desc">
              {telemetry.bookmarks > 0
                ? 'Ваша добірка складних питань'
                : 'Зберігайте складні питання в тесті'}
            </span>
          </button>

          <button type="button" className="m-carousel-card" onClick={() => onNavigate('search')}>
            <div className="m-bento-top">
              <span className="m-tile-ic is-cyan">
                <Search size={18} strokeWidth={2.2} />
              </span>
              <span className="m-bento-pill font-mono">{totalBankCount}</span>
            </div>
            <strong>Пошук по базі</strong>
            <span className="m-carousel-desc">
              Знайдіть будь-яке питання PDF за словом
            </span>
          </button>

          <button type="button" className="m-carousel-card" onClick={() => onNavigate('analytics')}>
            <div className="m-bento-top">
              <span className="m-tile-ic is-emerald">
                <BarChart3 size={18} strokeWidth={2.2} />
              </span>
              <span className="m-bento-pill font-mono">{telemetry.readinessDisplay}</span>
            </div>
            <strong>Детальна аналітика</strong>
            <span className="m-carousel-desc">
              Теплова карта слабких тем та історія іспитів
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
