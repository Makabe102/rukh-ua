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
  ChevronRight,
  Motorbike,
  Car,
  Truck,
  Bus,
  Caravan,
  TramFront,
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
  const catCleanSubtitle = activeCat.fullName.replace(/^Категорі[яї][^—]+—\s*/, '');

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

  const masteredPct =
    telemetry.total > 0 ? Math.min(100, Math.round((telemetry.mastered / telemetry.total) * 100)) : 0;
  const examPasses = Math.min(3, telemetry.examPassStreak || 0);

  return (
    <div className="m-home mobile-only">
      {/* 1. Compact Editorial Greeting + Single-Row Vehicle Category Strip */}
      <section className="m-hero-stage" aria-label="Головний екран ПДР">
        <div className="m-hero-head-row">
          <div className="m-hero-heading-block">
            <h1 className="m-hero-title" tabIndex={-1} id="m-view-heading">
              {profile?.firstName ? `Привіт, ${profile.firstName}` : 'Склади іспит ПДР'}
            </h1>
            <p className="m-hero-sub">
              {activeCat.code} · {catCleanSubtitle} · {telemetry.total.toLocaleString('uk-UA')} пит.
            </p>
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

      {/* 2. Precision Mobile Driver Instrument Cluster (Zero nested boxes, zero eyebrow clutter) */}
      <section className="m-cockpit-card" aria-label="Статус підготовки та швидкий старт">
        <button
          type="button"
          className="m-gauge-trigger"
          onClick={() => onNavigate('analytics')}
          aria-label="Детальна аналітика готовності"
        >
          <div className="m-gauge-top">
            <div className="m-gauge-readout">
              <span className="m-gauge-pct font-mono">{telemetry.readinessDisplay}</span>
              <span className="m-gauge-status">{readinessLabel}</span>
            </div>

            <div className="m-gauge-right">
              <div
                className="m-lamps-dots"
                aria-label={`Складено ${examPasses} з 3 іспитів підряд`}
              >
                {[1, 2, 3].map((step) => (
                  <span
                    key={step}
                    className={`m-lamp ${
                      telemetry.examBonusUnlocked || examPasses >= step ? 'is-lit' : ''
                    }`}
                  />
                ))}
              </div>
              <span className="m-row-chevron-wrap" aria-hidden="true">
                <ChevronRight size={15} />
              </span>
            </div>
          </div>

          {/* 80/20 Split Gauge Bar */}
          <div className="m-gauge-bar" aria-hidden="true">
            <div
              className="m-gauge-bar-fill"
              style={{
                width: `${
                  telemetry.questionsPct > 0 ? Math.max(telemetry.questionsPct, 1.5) : 0
                }%`,
              }}
            />
            {telemetry.examBonusUnlocked && (
              <div className="m-gauge-bar-bonus" style={{ width: '20%' }} />
            )}
            <span className="m-gauge-bar-tick" />
          </div>

          <div className="m-gauge-formula font-mono">
            <span>
              База <strong>{telemetry.questionsPctDisplay}</strong> / 80%
            </span>
            <span className={telemetry.examBonusUnlocked ? 'text-emerald' : ''}>
              Іспити <strong>{examPasses}/3</strong> ({telemetry.examBonusUnlocked ? '+20% ✓' : '+20%'})
            </span>
          </div>
        </button>

        {/* Clean Hairline-Separated 3-Column Metrics */}
        <div className="m-metrics-strip">
          <div className="m-metric-cell">
            <strong className="font-mono">
              {telemetry.mastered.toLocaleString('uk-UA')}
              <small>/{telemetry.total.toLocaleString('uk-UA')}</small>
            </strong>
            <span>Зараховано</span>
          </div>
          <div className="m-metric-cell">
            <strong className="font-mono">{telemetry.accuracyPct}%</strong>
            <span>Точність</span>
          </div>
          <button
            type="button"
            className="m-metric-cell m-metric-btn"
            onClick={onStartMistakes}
            disabled={telemetry.mistakes === 0}
          >
            <strong className={`font-mono ${telemetry.mistakes > 0 ? 'text-crimson' : ''}`}>
              {telemetry.mistakes}
            </strong>
            <span>Помилки</span>
          </button>
        </div>

        {/* Signature Matte Forest Pine Exam CTA + Official 20-Q Composition Bar */}
        <div className="m-exam-launch-group">
          <button type="button" className="m-cta-primary" onClick={onStartOfficialExam}>
            <span className="m-cta-left">
              <ShieldCheck size={20} strokeWidth={2.3} aria-hidden="true" />
              <span>Офіційний іспит ГСЦ</span>
            </span>
            <span className="m-cta-badge font-mono">20 · 20 хв</span>
          </button>

          <div className="m-exam-blueprint" aria-label="Склад білета: 10 ПДР, 4 Безпека, 4 Будова, 2 Медицина">
            <div className="m-bp-bar" aria-hidden="true">
              <span className="bp-seg is-pdr" style={{ flex: 10 }} />
              <span className="bp-seg is-safety" style={{ flex: 4 }} />
              <span className="bp-seg is-tech" style={{ flex: 4 }} />
              <span className="bp-seg is-med" style={{ flex: 2 }} />
            </div>
            <div className="m-bp-legend font-mono">
              <span><i className="bp-dot is-pdr" />10 ПДР</span>
              <span><i className="bp-dot is-safety" />4 Безпека</span>
              <span><i className="bp-dot is-tech" />4 Будова</span>
              <span><i className="bp-dot is-med" />2 Мед</span>
            </div>
          </div>
        </div>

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

      {/* 3. Mastery Duo (Topics & Marathon with Real Live Progress Bars) */}
      <section className="m-section" aria-labelledby="m-core-heading">
        <div className="m-section-head">
          <h2 id="m-core-heading">Навчання</h2>
          <span className="m-section-sub font-mono">{activeCat.age}</span>
        </div>

        <div className="m-mastery-duo">
          <button
            type="button"
            className="m-mastery-tile"
            onClick={() => onNavigate('topics')}
          >
            <div className="m-bento-top">
              <span className="m-tile-ic is-cyan">
                <BookOpen size={18} strokeWidth={2.2} />
              </span>
              <span className="m-bento-pill font-mono">{topicCount} тем</span>
            </div>
            <strong>Теми ПДР</strong>
            <span className="m-bento-desc">Розділи та спецблоки</span>
            <div className="m-tile-progress">
              <div className="m-bento-bar" aria-hidden="true">
                <span
                  className="m-bento-bar-fill is-cyan"
                  style={{
                    width: `${Math.max(telemetry.coveragePct, telemetry.solved > 0 ? 4 : 0)}%`,
                  }}
                />
              </div>
              <span className="m-tile-pct font-mono">{telemetry.coveragePct}%</span>
            </div>
          </button>

          <button type="button" className="m-mastery-tile" onClick={onStartMarathon}>
            <div className="m-bento-top">
              <span className="m-tile-ic is-emerald">
                <InfinityIcon size={18} strokeWidth={2.2} />
              </span>
              <span className="m-bento-pill font-mono">
                {telemetry.total.toLocaleString('uk-UA')}
              </span>
            </div>
            <strong>Марафон</strong>
            <span className="m-bento-desc">Усі питання {activeCat.code} підряд</span>
            <div className="m-tile-progress">
              <div className="m-bento-bar" aria-hidden="true">
                <span
                  className="m-bento-bar-fill is-emerald"
                  style={{ width: `${Math.max(masteredPct, telemetry.mastered > 0 ? 4 : 0)}%` }}
                />
              </div>
              <span className="m-tile-pct font-mono">{masteredPct}%</span>
            </div>
          </button>
        </div>
      </section>

      {/* 4. Unified Hairline Tools & Modes Ledger (Vertical thumb ergonomics, zero awkward swipe) */}
      <section className="m-section" aria-labelledby="m-tools-heading">
        <div className="m-section-head">
          <h2 id="m-tools-heading">Інструменти та режими</h2>
        </div>

        <div className="m-ledger-card">
          <button
            type="button"
            className="m-ledger-row"
            onClick={() => onNavigate('regulator')}
          >
            <span className="m-ledger-ic is-amber" aria-hidden="true">
              <Compass size={18} strokeWidth={2.2} />
            </span>
            <div className="m-ledger-copy">
              <strong>Тренажер регулювальника</strong>
              <span>Офіційні фото ГСЦ, жести та напрямки</span>
            </div>
            <span className="m-ledger-tag font-mono">п. 8.8</span>
            <ChevronRight size={16} className="m-ledger-arrow" aria-hidden="true" />
          </button>

          <button
            type="button"
            className="m-ledger-row"
            onClick={() => onNavigate('cheatsheet')}
          >
            <span className="m-ledger-ic is-violet" aria-hidden="true">
              <FileText size={18} strokeWidth={2.2} />
            </span>
            <div className="m-ledger-copy">
              <strong>Шпаргалка «Ключові цифри»</strong>
              <span>Швидкості, метри, протектор, штрафи</span>
            </div>
            <span className="m-ledger-tag font-mono">5 хв</span>
            <ChevronRight size={16} className="m-ledger-arrow" aria-hidden="true" />
          </button>

          <button type="button" className="m-ledger-row" onClick={onStartInstructorExam}>
            <span className="m-ledger-ic is-amber" aria-hidden="true">
              <Award size={18} strokeWidth={2.2} />
            </span>
            <div className="m-ledger-copy">
              <strong>Іспит викладача</strong>
              <span>Посилений тест · до 2 помилок</span>
            </div>
            <span className="m-ledger-tag font-mono">30 · 25 хв</span>
            <ChevronRight size={16} className="m-ledger-arrow" aria-hidden="true" />
          </button>

          <button type="button" className="m-ledger-row" onClick={() => onNavigate('search')}>
            <span className="m-ledger-ic is-cyan" aria-hidden="true">
              <Search size={18} strokeWidth={2.2} />
            </span>
            <div className="m-ledger-copy">
              <strong>Пошук по базі PDF</strong>
              <span>Швидкий пошук за будь-яким словом</span>
            </div>
            <span className="m-ledger-tag font-mono">
              {totalBankCount.toLocaleString('uk-UA')}
            </span>
            <ChevronRight size={16} className="m-ledger-arrow" aria-hidden="true" />
          </button>

          <button
            type="button"
            className="m-ledger-row"
            onClick={onStartBookmarks}
            disabled={telemetry.bookmarks === 0}
          >
            <span className="m-ledger-ic is-cyan" aria-hidden="true">
              <Bookmark size={18} strokeWidth={2.2} />
            </span>
            <div className="m-ledger-copy">
              <strong>Обрані питання</strong>
              <span>
                {telemetry.bookmarks > 0
                  ? 'Ваша добірка складних питань'
                  : 'Зберігайте складні питання у тесті'}
              </span>
            </div>
            <span className="m-ledger-tag font-mono">{telemetry.bookmarks}</span>
            <ChevronRight size={16} className="m-ledger-arrow" aria-hidden="true" />
          </button>

          <button type="button" className="m-ledger-row" onClick={onStartExpress20}>
            <span className="m-ledger-ic is-emerald" aria-hidden="true">
              <Zap size={18} strokeWidth={2.2} />
            </span>
            <div className="m-ledger-copy">
              <strong>Експрес-розминка</strong>
              <span>20 питань без таймера</span>
            </div>
            <span className="m-ledger-tag font-mono">20 пит.</span>
            <ChevronRight size={16} className="m-ledger-arrow" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
