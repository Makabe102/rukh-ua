import React from 'react';
import {
  ShieldCheck,
  Sparkles,
  BookOpen,
  AlertTriangle,
  Bookmark,
  Flame,
  Zap,
  Compass,
  FileText,
  Search,
  BarChart3,
  ChevronRight,
  Award,
  Infinity as InfinityIcon,
  ArrowRight,
  Check,
} from 'lucide-react';
import { DRIVING_CATEGORIES } from '../data/pdrReference';
import { MobileDashboard } from '../components/MobileDashboard';

export function DashboardView({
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

  return (
    <>
    <MobileDashboard
      category={category}
      onSelectCategory={onSelectCategory}
      telemetry={telemetry}
      streak={streak}
      profile={profile}
      topicCount={topicCount}
      totalBankCount={totalBankCount}
      onStartOfficialExam={onStartOfficialExam}
      onStartInstructorExam={onStartInstructorExam}
      onStartSmartMix={onStartSmartMix}
      onStartExpress20={onStartExpress20}
      onStartMarathon={onStartMarathon}
      onStartMistakes={onStartMistakes}
      onStartBookmarks={onStartBookmarks}
      onNavigate={onNavigate}
    />
    <div className="view-stack home-cinematic-stack desktop-only">
      {/* =====================================================================
          ASYMMETRIC OPEN-ROAD CINEMA STAGE
          Left: Pure uncluttered white-on-cinema headline + 2 sleek actions
          Center: Wide-open unobstructed 4K winding canyon highway!
          Right: Sculpted Apple Liquid-Glass Launchpad Card (3×2 Categories + HUD)
          ===================================================================== */}
      <section className="stage-hero">
        {/* LEFT: Pure Editorial Cinema Copy (ZERO grey sticker clutter!) */}
        <div className="stage-hero-left">
          <div className="stage-eyebrow">
            <span className="live-dot" aria-hidden="true" />
            <span>Офіційна база ГСЦ МВС · {totalBankCount.toLocaleString('uk-UA')} питань</span>
          </div>

          <h1 className="stage-title" tabIndex={-1} id="view-heading">
            Склади іспит ПДР
            <br />
            <span className="stage-title-accent">з першої спроби</span>
          </h1>

          <p className="stage-lead">
            Актуальна база 2025 року з оригінальними ілюстраціями, реалістичним симулятором ТСЦ МВС
            та інтерактивним тренажером регулювальника.
          </p>

          <div className="stage-actions">
            <button type="button" className="btn btn-hero-primary btn-lg" onClick={onStartOfficialExam}>
              <ShieldCheck size={19} aria-hidden="true" />
              <span>Офіційний іспит ГСЦ</span>
              <span className="btn-hero-tag font-mono">20 · 20 хв</span>
            </button>

            <button type="button" className="btn btn-hero-glass btn-lg" onClick={onStartSmartMix}>
              <Sparkles size={18} aria-hidden="true" />
              <span>Розумне тренування</span>
            </button>
          </div>

          {/* Minimalist floating stats line directly beneath actions */}
          <div className="stage-micro-stats font-mono">
            <span>
              <strong>65</strong> офіційних розділів
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong>1 168</strong> ілюстрацій з PDF
            </span>
            <span aria-hidden="true">·</span>
            <span title="Серія днів: скидається до 0, якщо не заходити 7 днів">
              <Flame size={14} className="inline-icon-amber" aria-hidden="true" />
              Серія: <strong>{streak.count || 0} дн.</strong>
            </span>
          </div>
        </div>

        {/* RIGHT: Sculpted True Liquid-Glass Cockpit Launchpad Card */}
        <aside className="cockpit-card glass-panel" aria-label="Вибір категорії та статус підготовки">
          <div className="cockpit-card-head">
            <div>
              <span className="eyebrow">КАТЕГОРІЯ ПОСВІДЧЕННЯ</span>
              <div className="cockpit-cat-subtitle">
                {activeCat.fullName.replace(/^Категорія[^—]+—\s*/, '')} · {activeCat.age}
              </div>
            </div>
            <span className="cockpit-q-count font-mono">{telemetry.total} пит.</span>
          </div>

          {/* Symmetrical 3 × 2 Architectural Category Grid (Zero ragged rows!) */}
          <div className="cat-grid-3x2" role="tablist" aria-label="Категорії ПДР">
            {DRIVING_CATEGORIES.map((cat) => {
              const active = cat.id === category;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`cat-cell ${active ? 'is-active' : ''}`}
                  onClick={() => onSelectCategory(cat.id)}
                >
                  <div className="cat-cell-top">
                    <span className="cat-cell-code">{cat.code}</span>
                    {active && <Check size={14} className="cat-cell-check" aria-hidden="true" />}
                  </div>
                  <span className="cat-cell-name">{cat.name}</span>
                </button>
              );
            })}
          </div>

          {/* Sleek Embedded Telemetry Strip (80% Category Mastery + 20% 3x Consecutive Exam Bonus) */}
          <div className="cockpit-telemetry">
            <div className="cockpit-tele-row">
              <span className="cockpit-tele-lbl">
                Готовність · <strong>{readinessLabel}</strong>
              </span>
              <span className="cockpit-tele-pct font-mono">{telemetry.readinessDisplay}</span>
            </div>

            <div
              className="cockpit-bar cockpit-bar-split"
              title={`Питання категорії ${activeCat.code}: ${telemetry.questionsPctDisplay} із 80% · 3 іспити підряд: +${telemetry.examBonusPct}%`}
            >
              <div
                className="cockpit-bar-fill"
                style={{
                  width: `${
                    telemetry.questionsPct > 0 ? Math.max(telemetry.questionsPct, 1.2) : 0
                  }%`,
                }}
              />
              {telemetry.examBonusUnlocked && (
                <div className="cockpit-bar-bonus" style={{ width: '20%' }} />
              )}
              <span className="cockpit-bar-tick" aria-hidden="true" />
            </div>

            <div className="cockpit-formula-row font-mono">
              <span>
                База: <strong>{telemetry.questionsPctDisplay}</strong> / 80%
              </span>
              <span className={telemetry.examBonusUnlocked ? 'text-emerald' : ''}>
                3 іспити підряд: <strong>{Math.min(3, telemetry.examPassStreak)}/3</strong>{' '}
                ({telemetry.examBonusUnlocked ? '+20% ✓' : '+20%'})
              </span>
            </div>

            <div className="cockpit-stats-row">
              <div className="cockpit-stat">
                <span className="cockpit-stat-val font-mono">
                  {telemetry.mastered}
                  <small>/{telemetry.total}</small>
                </span>
                <span className="cockpit-stat-lbl">Зараховано</span>
              </div>
              <div className="cockpit-stat">
                <span className="cockpit-stat-val font-mono">{telemetry.accuracyPct}%</span>
                <span className="cockpit-stat-lbl">Точність</span>
              </div>
              <button
                type="button"
                className="cockpit-stat cockpit-stat-btn"
                onClick={onStartMistakes}
                disabled={telemetry.mistakes === 0}
              >
                <span className={`cockpit-stat-val font-mono ${telemetry.mistakes > 0 ? 'text-amber' : ''}`}>
                  {telemetry.mistakes}
                </span>
                <span className="cockpit-stat-lbl">Помилки</span>
              </button>
            </div>
          </div>

          {/* Crisp 3-Tile Quick Jump Footer */}
          <div className="cockpit-quick-links">
            <button type="button" className="cockpit-link-btn" onClick={() => onNavigate('topics')}>
              <BookOpen size={15} aria-hidden="true" />
              <span>{topicCount} тем</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
            <button type="button" className="cockpit-link-btn" onClick={onStartMarathon}>
              <InfinityIcon size={15} aria-hidden="true" />
              <span>Марафон</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
            <button type="button" className="cockpit-link-btn" onClick={() => onNavigate('analytics')}>
              <BarChart3 size={15} aria-hidden="true" />
              <span>Аналітика</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </aside>
      </section>

      {/* =====================================================================
          BELOW THE FOLD — True Liquid Glass Modes & Tools
          ===================================================================== */}
      <section aria-labelledby="modes-heading" className="home-section">
        <div className="section-head section-head-cinema">
          <div>
            <span className="section-eyebrow-light">РЕЖИМИ ПІДГОТОВКИ</span>
            <h2 id="modes-heading" className="section-title-cinema">
              Обирайте формат під ваш етап навчання
            </h2>
          </div>
          <span className="section-hint">Клавіші 1–5 · Enter · ←/→ у всіх тестах</span>
        </div>

        <div className="modes-grid">
          <button type="button" className="mode-card glass-panel" onClick={onStartOfficialExam}>
            <div className="mode-icon is-amber">
              <ShieldCheck size={20} />
            </div>
            <div className="mode-body">
              <div className="mode-top">
                <h3>Іспит як у ТСЦ МВС</h3>
                <span className="pill pill-amber font-mono">20 хв · ≤2 пом.</span>
              </div>
              <p>
                Реальний розподіл питань (10 ПДР · 4 безпека · 4 будова · 2 медицина) та офіційний
                таймер сервісного центру.
              </p>
            </div>
            <span className="mode-arrow" aria-hidden="true">
              <ChevronRight size={17} />
            </span>
          </button>

          <button type="button" className="mode-card glass-panel" onClick={() => onNavigate('topics')}>
            <div className="mode-icon is-cyan">
              <BookOpen size={20} />
            </div>
            <div className="mode-body">
              <div className="mode-top">
                <h3>Навчання за темами</h3>
                <span className="pill font-mono">{topicCount} тем</span>
              </div>
              <p>
                Усі розділи ПДР та спецблоки категорії {activeCat.code} з прогресом і фільтром
                непройдених питань.
              </p>
            </div>
            <span className="mode-arrow" aria-hidden="true">
              <ChevronRight size={17} />
            </span>
          </button>

          <button type="button" className="mode-card glass-panel" onClick={onStartMarathon}>
            <div className="mode-icon is-emerald">
              <InfinityIcon size={20} />
            </div>
            <div className="mode-body">
              <div className="mode-top">
                <h3>Марафон по всій базі</h3>
                <span className="pill font-mono">{telemetry.total} пит.</span>
              </div>
              <p>
                Послідовне проходження всіх питань категорії {activeCat.code} без повторів для
                закриття 80% шкали готовності.
              </p>
            </div>
            <span className="mode-arrow" aria-hidden="true">
              <ChevronRight size={17} />
            </span>
          </button>

          <button
            type="button"
            className="mode-card glass-panel"
            onClick={onStartMistakes}
            disabled={telemetry.mistakes === 0}
          >
            <div className="mode-icon is-crimson">
              <AlertTriangle size={20} />
            </div>
            <div className="mode-body">
              <div className="mode-top">
                <h3>Робота над помилками</h3>
                <span className={`pill font-mono ${telemetry.mistakes > 0 ? 'pill-crimson' : ''}`}>
                  {telemetry.mistakes} пит.
                </span>
              </div>
              <p>
                {telemetry.mistakes > 0
                  ? 'Автоматично зібрані питання, де ви помилились. Питання зникає після правильної відповіді.'
                  : 'Чудово! Зараз у вас немає активних помилок для повторення.'}
              </p>
            </div>
            <span className="mode-arrow" aria-hidden="true">
              <ChevronRight size={17} />
            </span>
          </button>

          <button type="button" className="mode-card glass-panel" onClick={onStartInstructorExam}>
            <div className="mode-icon is-amber">
              <Award size={20} />
            </div>
            <div className="mode-body">
              <div className="mode-top">
                <h3>Іспит викладача</h3>
                <span className="pill font-mono">30 пит · 25 хв</span>
              </div>
              <p>
                Посилений стрес-тест на 30 питань із лімітом лише 2 помилки — гарантія впевненості на
                іспиті.
              </p>
            </div>
            <span className="mode-arrow" aria-hidden="true">
              <ChevronRight size={17} />
            </span>
          </button>

          <button
            type="button"
            className="mode-card glass-panel"
            onClick={onStartBookmarks}
            disabled={telemetry.bookmarks === 0}
          >
            <div className="mode-icon is-cyan">
              <Bookmark size={20} />
            </div>
            <div className="mode-body">
              <div className="mode-top">
                <h3>Обрані (Закладки)</h3>
                <span className="pill font-mono">{telemetry.bookmarks} пит.</span>
              </div>
              <p>
                {telemetry.bookmarks > 0
                  ? 'Ваша персональна колекція підступних питань для швидкого повторення перед тестом.'
                  : 'Зберігайте складні питання кнопкою закладки (клавіша B) під час проходження.'}
              </p>
            </div>
            <span className="mode-arrow" aria-hidden="true">
              <ChevronRight size={17} />
            </span>
          </button>
        </div>

        <div className="quick-launch-strip">
          <button type="button" className="quick-chip glass-panel" onClick={onStartExpress20}>
            <Zap size={17} className="inline-icon-amber" aria-hidden="true" />
            <div>
              <strong>Експрес 20 випадкових</strong>
              <span>Швидка розминка без таймера</span>
            </div>
            <ChevronRight size={16} aria-hidden="true" />
          </button>

          <button type="button" className="quick-chip glass-panel" onClick={onStartSmartMix}>
            <Sparkles size={17} className="inline-icon-cyan" aria-hidden="true" />
            <div>
              <strong>Розумне тренування</strong>
              <span>Автопідбір ваших слабких і непройдених питань</span>
            </div>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Exclusive Interactive Tools */}
      <section aria-labelledby="tools-heading" className="home-section">
        <div className="section-head section-head-cinema">
          <div>
            <span className="section-eyebrow-light">ІНТЕРАКТИВНІ ІНСТРУМЕНТИ РУХ</span>
            <h2 id="tools-heading" className="section-title-cinema">
              Розумійте правила, а не просто зубріть
            </h2>
          </div>
        </div>

        <div className="tools-grid">
          <button type="button" className="tool-card glass-panel" onClick={() => onNavigate('regulator')}>
            <div className="tool-badge">ОФІЦІЙНІ ІЛЮСТРАЦІЇ ГСЦ МВС</div>
            <div className="tool-head">
              <Compass size={22} className="inline-icon-amber" aria-hidden="true" />
              <h3>Тренажер регулювальника</h3>
            </div>
            <p>
              Справжні екзаменаційні ілюстрації з-за керма, перемикання жестів і сторін під’їзду,
              наочні напрямки авто й трамваїв та міні-іспит.
            </p>
            <span className="tool-cta">
              Відкрити тренажер <ChevronRight size={15} />
            </span>
          </button>

          <button type="button" className="tool-card glass-panel" onClick={() => onNavigate('cheatsheet')}>
            <div className="tool-badge">5 ХВИЛИН ДО ІСПИТУ</div>
            <div className="tool-head">
              <FileText size={22} className="inline-icon-emerald" aria-hidden="true" />
              <h3>Шпаргалка «Ключові цифри»</h3>
            </div>
            <p>
              Усі обмеження швидкості (20–130 км/год), метри зупинки й стоянки, протектор шин,
              домедична допомога та умови Європротоколу.
            </p>
            <span className="tool-cta">
              Відкрити шпаргалку <ChevronRight size={15} />
            </span>
          </button>

          <button type="button" className="tool-card glass-panel" onClick={() => onNavigate('search')}>
            <div className="tool-badge">МИТТЄВИЙ ПОШУК</div>
            <div className="tool-head">
              <Search size={22} className="inline-icon-cyan" aria-hidden="true" />
              <h3>Пошук по всіх {totalBankCount} питаннях</h3>
            </div>
            <p>
              Знайдіть будь-яке питання з офіційного PDF за ключовим словом і запустіть цільовий
              тест лише за знайденими.
            </p>
            <span className="tool-cta">
              Шукати в базі <ChevronRight size={15} />
            </span>
          </button>
        </div>
      </section>
    </div>
    </>
  );
}