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
} from 'lucide-react';
import { DRIVING_CATEGORIES } from '../data/pdrReference';

export function MobileDashboard({
  category,
  onSelectCategory,
  telemetry,
  streak,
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

  // SVG circular readiness ring geometry
  const ringR = 23;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset =
    ringCirc *
    (1 - (telemetry.readinessPct > 0 ? Math.max(telemetry.readinessPct, 2.5) : 0) / 100);

  return (
    <div className="m-home mobile-only">
      {/* 1. Open Cinema Sky Header + Thumb-Swipeable Category Pills */}
      <section className="m-hero-stage" aria-label="Головний екран ПДР">
        <div className="m-hero-kicker font-mono">
          <span className="live-dot" aria-hidden="true" />
          <span>ГСЦ МВС 2025 · {totalBankCount.toLocaleString('uk-UA')} ПИТАНЬ</span>
        </div>

        <h1 className="m-hero-title">
          Склади іспит ПДР
          <br />
          <span className="stage-title-accent">з першої спроби</span>
        </h1>

        {/* Single-Row Thumb-Scrollable Category Selector */}
        <div className="m-cat-strip" role="tablist" aria-label="Категорія ПДР">
          {DRIVING_CATEGORIES.map((cat) => {
            const active = cat.id === category;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`m-cat-pill ${active ? 'is-active' : ''}`}
                onClick={() => onSelectCategory(cat.id)}
              >
                <span className="m-cat-pill-code font-mono">{cat.code}</span>
                <span className="m-cat-pill-name">{cat.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Native App Cockpit Card: Readiness Ring + Big Thumb CTA + Duo Actions */}
      <section className="m-cockpit-card glass-panel" aria-label="Статус підготовки та швидкий старт">
        <button
          type="button"
          className="m-readiness-row"
          onClick={() => onNavigate('analytics')}
          aria-label="Детальна аналітика готовності"
        >
          <div className="m-ring-wrap">
            <svg width="58" height="58" viewBox="0 0 58 58" aria-hidden="true">
              <circle className="m-ring-track" cx="29" cy="29" r={ringR} strokeWidth="4.5" fill="none" />
              <circle
                className="m-ring-fill"
                cx="29"
                cy="29"
                r={ringR}
                strokeWidth="4.5"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                transform="rotate(-90 29 29)"
              />
            </svg>
            <span className="m-ring-pct font-mono">{telemetry.readinessDisplay}</span>
          </div>

          <div className="m-readiness-info">
            <div className="m-readiness-top">
              <span className="m-readiness-cat">{activeCat.code} · {activeCat.name}</span>
              <span className="m-streak-chip font-mono">
                <Flame size={12} aria-hidden="true" />
                {streak.count || 0} дн.
              </span>
            </div>
            <div className="m-readiness-status">{readinessLabel}</div>
            <div className="m-readiness-metrics font-mono">
              <span>{telemetry.mastered}/{telemetry.total} вірно</span>
              <span>·</span>
              <span className={telemetry.examBonusUnlocked ? 'text-emerald' : ''}>
                Іспит {Math.min(3, telemetry.examPassStreak)}/3
                {telemetry.examBonusUnlocked ? ' (+20%)' : ''}
              </span>
            </div>
          </div>

          <ChevronRight size={18} className="m-row-chevron" aria-hidden="true" />
        </button>

        {/* Primary Thumb-Zone Launch CTA */}
        <button type="button" className="m-cta-primary" onClick={onStartOfficialExam}>
          <span className="m-cta-left">
            <ShieldCheck size={20} aria-hidden="true" />
            <span>Офіційний іспит ГСЦ</span>
          </span>
          <span className="m-cta-badge font-mono">20 · 20 хв</span>
        </button>

        {/* Secondary 2-Column Tactile Duo */}
        <div className="m-cta-duo">
          <button type="button" className="m-cta-sec" onClick={onStartSmartMix}>
            <Sparkles size={16} className="text-amber" aria-hidden="true" />
            <span>Розумний мікс</span>
          </button>

          {telemetry.mistakes > 0 ? (
            <button type="button" className="m-cta-sec is-alert" onClick={onStartMistakes}>
              <AlertTriangle size={16} className="text-crimson" aria-hidden="true" />
              <span>Помилки</span>
              <span className="m-mini-count font-mono">{telemetry.mistakes}</span>
            </button>
          ) : (
            <button type="button" className="m-cta-sec" onClick={onStartExpress20}>
              <Zap size={16} className="text-amber" aria-hidden="true" />
              <span>Експрес 20</span>
            </button>
          )}
        </div>
      </section>

      {/* 3. Native 2×2 App Bento Grid (Zero Tall Desktop Text Cards!) */}
      <section className="m-section" aria-labelledby="m-core-heading">
        <div className="m-section-head">
          <h2 id="m-core-heading">Навчання та інструменти</h2>
          <span className="m-section-sub font-mono">{activeCat.age}</span>
        </div>

        <div className="m-bento-2x2">
          <button type="button" className="m-bento-tile glass-panel" onClick={() => onNavigate('topics')}>
            <div className="m-bento-top">
              <span className="m-tile-ic is-cyan">
                <BookOpen size={19} />
              </span>
              <span className="m-bento-pill font-mono">{topicCount}</span>
            </div>
            <strong>Теми ПДР</strong>
            <span>Усі розділи та спецблоки</span>
          </button>

          <button type="button" className="m-bento-tile glass-panel" onClick={onStartMarathon}>
            <div className="m-bento-top">
              <span className="m-tile-ic is-emerald">
                <InfinityIcon size={19} />
              </span>
              <span className="m-bento-pill font-mono">{telemetry.total}</span>
            </div>
            <strong>Марафон</strong>
            <span>Усі питання {activeCat.code} підряд</span>
          </button>

          <button type="button" className="m-bento-tile glass-panel" onClick={() => onNavigate('regulator')}>
            <div className="m-bento-top">
              <span className="m-tile-ic is-amber">
                <Compass size={19} />
              </span>
              <span className="m-bento-pill font-mono">п. 8.8</span>
            </div>
            <strong>Регулювальник</strong>
            <span>Офіційні фото ГСЦ + тест</span>
          </button>

          <button type="button" className="m-bento-tile glass-panel" onClick={() => onNavigate('cheatsheet')}>
            <div className="m-bento-top">
              <span className="m-tile-ic is-emerald">
                <FileText size={19} />
              </span>
              <span className="m-bento-pill font-mono">5 хв</span>
            </div>
            <strong>Шпаргалка</strong>
            <span>Швидкості, метри, штрафи</span>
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
          <button type="button" className="m-carousel-card glass-panel" onClick={onStartInstructorExam}>
            <div className="m-bento-top">
              <span className="m-tile-ic is-amber">
                <Award size={18} />
              </span>
              <span className="m-bento-pill font-mono">30 · 25 хв</span>
            </div>
            <strong>Іспит викладача</strong>
            <span>Посилений тест на 30 питань із лімітом 2 помилки</span>
          </button>

          <button type="button" className="m-carousel-card glass-panel" onClick={onStartExpress20}>
            <div className="m-bento-top">
              <span className="m-tile-ic is-amber">
                <Zap size={18} />
              </span>
              <span className="m-bento-pill font-mono">20 пит.</span>
            </div>
            <strong>Експрес-розминка</strong>
            <span>20 випадкових питань без таймера та стресу</span>
          </button>

          <button
            type="button"
            className="m-carousel-card glass-panel"
            onClick={onStartBookmarks}
            disabled={telemetry.bookmarks === 0}
          >
            <div className="m-bento-top">
              <span className="m-tile-ic is-cyan">
                <Bookmark size={18} />
              </span>
              <span className="m-bento-pill font-mono">{telemetry.bookmarks}</span>
            </div>
            <strong>Обрані питання</strong>
            <span>
              {telemetry.bookmarks > 0
                ? 'Ваша добірка складних питань'
                : 'Зберігайте складні питання в тесті'}
            </span>
          </button>

          <button type="button" className="m-carousel-card glass-panel" onClick={() => onNavigate('search')}>
            <div className="m-bento-top">
              <span className="m-tile-ic is-cyan">
                <Search size={18} />
              </span>
              <span className="m-bento-pill font-mono">{totalBankCount}</span>
            </div>
            <strong>Пошук по базі</strong>
            <span>Знайдіть будь-яке питання PDF за словом</span>
          </button>

          <button type="button" className="m-carousel-card glass-panel" onClick={() => onNavigate('analytics')}>
            <div className="m-bento-top">
              <span className="m-tile-ic is-emerald">
                <BarChart3 size={18} />
              </span>
              <span className="m-bento-pill font-mono">{telemetry.readinessPct}%</span>
            </div>
            <strong>Детальна аналітика</strong>
            <span>Теплова карта слабких тем та історія іспитів</span>
          </button>
        </div>
      </section>
    </div>
  );
}
