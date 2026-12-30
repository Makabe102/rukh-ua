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
  ArrowUpRight,
  Database,
  Image as ImageIcon,
  Check,
  Motorbike,
  Car,
  Truck,
  Bus,
  Caravan,
  TramFront,
  Clock,
} from 'lucide-react';
import { DRIVING_CATEGORIES } from '../data/pdrReference';
import { MobileDashboard } from '../components/MobileDashboard';
import { ReadinessGauge } from '../components/ReadinessGauge';

const CATEGORY_ICONS = {
  A: Motorbike,
  B: Car,
  C: Truck,
  D: Bus,
  E: Caravan,
  T: TramFront,
};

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
  const catCleanSubtitle = activeCat.fullName.replace(/^Категорія[^—]+—\s*/, '');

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
        {/* ===================================================================
            1. OPEN-ROAD EDITORIAL STAGE + PRECISION DRIVER INSTRUMENT CLUSTER
            =================================================================== */}
        <section className="stage-hero">
          <div className="stage-hero-left">
            <h1 className="stage-title hero-choreo-lead" tabIndex={-1} id="view-heading">
              Склади іспит ПДР
              <span className="stage-title-sub">з першої спроби</span>
            </h1>

            <p className="stage-lead hero-choreo-support">
              Актуальна офіційна база ГСЦ МВС на 2027 рік — оригінальні ілюстрації, реалістичний
              симулятор іспиту та інтерактивний тренажер регулювальника.
            </p>

            <div className="stage-actions hero-choreo-actions">
              <button
                type="button"
                className="btn btn-hero-primary btn-lg"
                onClick={onStartOfficialExam}
              >
                <ShieldCheck size={19} aria-hidden="true" />
                <span>Офіційний іспит ГСЦ</span>
                <span className="btn-hero-tag font-mono">20 · 20 хв</span>
              </button>

              <button type="button" className="btn btn-hero-glass btn-lg" onClick={onStartSmartMix}>
                <Sparkles size={18} aria-hidden="true" />
                <span>Розумне тренування</span>
              </button>
            </div>

            {/* Precision Optical Glass HUD Telemetry Dock (Interactive quick-jump cells) */}
            <div
              className="stage-hud-dock glass-panel spotlight-card hero-choreo-spec"
              role="group"
              aria-label="Показники бази ПДР та швидкі переходи"
            >
              <button
                type="button"
                className="stage-hud-cell is-sky"
                onClick={() => onNavigate('search')}
                title="Пошук по всіх питаннях офіційної бази ГСЦ"
              >
                <span className="stage-hud-top">
                  <span className="stage-hud-icon" aria-hidden="true">
                    <Database size={14} />
                  </span>
                  <ArrowUpRight size={13} className="stage-hud-arrow" aria-hidden="true" />
                </span>
                <strong className="stage-hud-val font-mono">
                  {totalBankCount.toLocaleString('uk-UA')}
                </strong>
                <span className="stage-hud-lbl">питань ГСЦ</span>
              </button>

              <button
                type="button"
                className="stage-hud-cell is-emerald"
                onClick={() => onNavigate('topics')}
                title="Перейти до всіх 65 розділів ПДР"
              >
                <span className="stage-hud-top">
                  <span className="stage-hud-icon" aria-hidden="true">
                    <BookOpen size={14} />
                  </span>
                  <ArrowUpRight size={13} className="stage-hud-arrow" aria-hidden="true" />
                </span>
                <strong className="stage-hud-val font-mono">65</strong>
                <span className="stage-hud-lbl">розділів ПДР</span>
              </button>

              <button
                type="button"
                className="stage-hud-cell is-slate"
                onClick={() => onNavigate('cheatsheet')}
                title="Візуальна шпаргалка, дорожні знаки та таблиці"
              >
                <span className="stage-hud-top">
                  <span className="stage-hud-icon" aria-hidden="true">
                    <ImageIcon size={14} />
                  </span>
                  <ArrowUpRight size={13} className="stage-hud-arrow" aria-hidden="true" />
                </span>
                <strong className="stage-hud-val font-mono">1 168</strong>
                <span className="stage-hud-lbl">ілюстрацій</span>
              </button>

              <button
                type="button"
                className={`stage-hud-cell is-amber ${streak.count > 0 ? 'has-streak' : ''}`}
                onClick={() => onNavigate('analytics')}
                title="Серія днів: скидається до 0, якщо не заходити 7 днів · Відкрити аналітику"
              >
                <span className="stage-hud-top">
                  <span className="stage-hud-icon" aria-hidden="true">
                    <Flame size={14} />
                  </span>
                  <ArrowUpRight size={13} className="stage-hud-arrow" aria-hidden="true" />
                </span>
                <strong className="stage-hud-val font-mono">{streak.count || 0} дн.</strong>
                <span className="stage-hud-lbl">серія</span>
              </button>
            </div>
          </div>

          {/* RIGHT: Precision Automotive Instrument Cluster (Calibrated Telemetry Arc + 3x2 Selector) */}
          <aside
            className="cockpit-card glass-panel spotlight-card hero-choreo-cluster"
            aria-label="Вибір категорії та статус підготовки"
          >
            <div className="cockpit-card-head">
              <div className="cockpit-head-copy">
                <h2 className="cockpit-cat-title">{activeCat.code} — {activeCat.name}</h2>
                <div className="cockpit-cat-subtitle">
                  {catCleanSubtitle} · {activeCat.age}
                </div>
              </div>
              <span className="cockpit-q-count font-mono">
                {telemetry.total.toLocaleString('uk-UA')} пит.
              </span>
            </div>

            {/* 3 × 2 Vehicle-Icon Category Selector */}
            <div className="cat-grid-3x2" role="tablist" aria-label="Категорії ПДР">
              {DRIVING_CATEGORIES.map((cat) => {
                const active = cat.id === category;
                const CatIcon = CATEGORY_ICONS[cat.id] || Car;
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
                      <CatIcon size={15} className="cat-cell-ic" aria-hidden="true" />
                      <span className="cat-cell-code font-mono">{cat.code}</span>
                      {active && <Check size={13} className="cat-cell-check" aria-hidden="true" />}
                    </div>
                    <span className="cat-cell-name">{cat.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Signature Calibrated Automotive Telemetry Dial (0-80% Base + 20% 3-Exam Bonus) */}
            <div className="cockpit-dial-stage">
              <ReadinessGauge
                readinessPct={telemetry.readinessPct}
                readinessDisplay={telemetry.readinessDisplay}
                questionsPct={telemetry.questionsPct}
                examBonusUnlocked={telemetry.examBonusUnlocked}
                label={readinessLabel}
                size="md"
              />

              <div className="cockpit-dial-meta">
                <div className="cockpit-dial-row font-mono">
                  <span>База ГСЦ</span>
                  <strong>{telemetry.questionsPctDisplay} / 80%</strong>
                </div>

                <div
                  className="cockpit-dial-row font-mono"
                  title={`Складіть офіційний іспит 3 рази підряд для +20% готовності (зараз ${examPasses}/3)`}
                >
                  <span>3 іспити</span>
                  <div className="cockpit-lamps-dots" aria-label={`Складено ${examPasses} з 3 іспитів підряд`}>
                    {[1, 2, 3].map((step) => (
                      <span
                        key={step}
                        className={`cockpit-lamp ${
                          telemetry.examBonusUnlocked || examPasses >= step ? 'is-lit' : ''
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="cockpit-dial-row font-mono">
                  <span>Бонус</span>
                  <strong className={telemetry.examBonusUnlocked ? 'text-emerald' : ''}>
                    {telemetry.examBonusUnlocked ? '+20% ✓' : `${examPasses}/3 (+20%)`}
                  </strong>
                </div>
              </div>
            </div>

            <div className="cockpit-stats-row">
                <div className="cockpit-stat">
                  <span className="cockpit-stat-val font-mono">
                    {telemetry.mastered.toLocaleString('uk-UA')}
                    <small>/{telemetry.total.toLocaleString('uk-UA')}</small>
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
                  <span
                    className={`cockpit-stat-val font-mono ${
                      telemetry.mistakes > 0 ? 'text-crimson' : ''
                    }`}
                  >
                    {telemetry.mistakes}
                  </span>
                  <span className="cockpit-stat-lbl">Помилки</span>
                </button>
              </div>

            {/* Crisp 3-Action Footer Dock */}
            <div className="cockpit-quick-links">
              <button type="button" className="cockpit-link-btn" onClick={() => onNavigate('topics')}>
                <BookOpen size={15} aria-hidden="true" />
                <span>{topicCount} тем</span>
              </button>
              <button type="button" className="cockpit-link-btn" onClick={onStartMarathon}>
                <InfinityIcon size={15} aria-hidden="true" />
                <span>Марафон</span>
              </button>
              <button
                type="button"
                className="cockpit-link-btn"
                onClick={() => onNavigate('analytics')}
              >
                <BarChart3 size={15} aria-hidden="true" />
                <span>Аналітика</span>
              </button>
            </div>
          </aside>
        </section>

        {/* ===================================================================
            2. ASYMMETRIC TRAINING COMMAND BENTO (Distinct Hierarchy, Zero Grid Slop)
            =================================================================== */}
        <section aria-labelledby="modes-heading" className="home-section">
          <div className="section-head section-head-cinema">
            <h2 id="modes-heading" className="section-title-cinema">
              Формати підготовки
            </h2>
            <span className="section-hint font-mono">Клавіші 1–5 · Enter · ← / →</span>
          </div>

          {/* Row A: Flagship TSC Exam Spotlight (1.38fr) + Adaptive Personal Focus Rail (1fr) */}
          <div className="command-bento-top">
            <article className="bento-exam-spotlight glass-panel spotlight-card">
              <div className="bento-exam-head">
                <div className="bento-exam-title-group">
                  <span className="mode-icon is-amber" aria-hidden="true">
                    <ShieldCheck size={21} />
                  </span>
                  <div>
                    <h3>Офіційний симулятор іспиту ТСЦ МВС</h3>
                    <p>
                      Точна структура екзамену категорії {activeCat.code} з офіційним таймером і
                      суворим лімітом помилок.
                    </p>
                  </div>
                </div>
                <span className="pill pill-amber font-mono">
                  <Clock size={12} aria-hidden="true" />
                  20 хв · ≤ 2 пом.
                </span>
              </div>

              {/* Real 20-Question Official Distribution Bar */}
              <div className="exam-blueprint">
                <div className="exam-blueprint-bar" aria-hidden="true">
                  <span className="bp-seg is-pdr" style={{ flex: 10 }} />
                  <span className="bp-seg is-safety" style={{ flex: 4 }} />
                  <span className="bp-seg is-tech" style={{ flex: 4 }} />
                  <span className="bp-seg is-med" style={{ flex: 2 }} />
                </div>
                <div className="exam-blueprint-legend font-mono">
                  <span>
                    <i className="bp-dot is-pdr" /> 10 ПДР
                  </span>
                  <span>
                    <i className="bp-dot is-safety" /> 4 Безпека
                  </span>
                  <span>
                    <i className="bp-dot is-tech" /> 4 Будова
                  </span>
                  <span>
                    <i className="bp-dot is-med" /> 2 Медицина
                  </span>
                </div>
              </div>

              <div className="bento-exam-foot">
                <span className="bento-exam-note">
                  Складіть 3 рази підряд — розблокуєте фінальні +20% готовності
                </span>
                <button type="button" className="btn btn-primary" onClick={onStartOfficialExam}>
                  <span>Почати іспит</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </article>

            {/* Unified Personal Focus Rail (Hairline-divided rows, zero nested cards!) */}
            <div className="bento-focus-rail glass-panel spotlight-card" role="group" aria-label="Персональні тренування">
              <button type="button" className="focus-rail-row" onClick={onStartSmartMix}>
                <span className="focus-rail-ic is-cyan" aria-hidden="true">
                  <Sparkles size={17} />
                </span>
                <div className="focus-rail-copy">
                  <strong>Розумне тренування</strong>
                  <span>Автопідбір слабких і непройдених питань</span>
                </div>
                <ChevronRight size={16} className="focus-rail-arrow" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="focus-rail-row"
                onClick={onStartMistakes}
                disabled={telemetry.mistakes === 0}
              >
                <span className="focus-rail-ic is-crimson" aria-hidden="true">
                  <AlertTriangle size={17} />
                </span>
                <div className="focus-rail-copy">
                  <strong>Робота над помилками</strong>
                  <span>
                    {telemetry.mistakes > 0
                      ? 'Питання зникає після правильної відповіді'
                      : 'Помилок зараз немає — чудова робота'}
                  </span>
                </div>
                <span
                  className={`pill font-mono ${telemetry.mistakes > 0 ? 'pill-crimson' : ''}`}
                >
                  {telemetry.mistakes}
                </span>
              </button>

              <button
                type="button"
                className="focus-rail-row"
                onClick={onStartBookmarks}
                disabled={telemetry.bookmarks === 0}
              >
                <span className="focus-rail-ic is-amber" aria-hidden="true">
                  <Bookmark size={17} />
                </span>
                <div className="focus-rail-copy">
                  <strong>Обрані питання</strong>
                  <span>
                    {telemetry.bookmarks > 0
                      ? 'Збережені складні питання (клавіша B)'
                      : 'Додавайте підступні питання у закладки'}
                  </span>
                </div>
                <span className="pill font-mono">{telemetry.bookmarks}</span>
              </button>

              <button type="button" className="focus-rail-row" onClick={onStartExpress20}>
                <span className="focus-rail-ic is-emerald" aria-hidden="true">
                  <Zap size={17} />
                </span>
                <div className="focus-rail-copy">
                  <strong>Експрес 20 випадкових</strong>
                  <span>Швидка розминка без таймера</span>
                </div>
                <ChevronRight size={16} className="focus-rail-arrow" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Row B: 3 Structured Mastery Tracks with Live Progress Telemetry */}
          <div className="bento-mastery-row">
            <button
              type="button"
              className="mastery-tile glass-panel spotlight-card"
              onClick={() => onNavigate('topics')}
            >
              <div className="mastery-tile-top">
                <span className="mode-icon is-cyan" aria-hidden="true">
                  <BookOpen size={19} />
                </span>
                <span className="pill font-mono">{topicCount} тем</span>
              </div>
              <h3>Навчання за темами</h3>
              <p>Розділи ПДР та спецблоки категорії {activeCat.code} з фільтром непройдених.</p>
              <div className="mastery-tile-foot">
                <div className="mini-bar">
                  <div
                    className="mini-bar-fill is-cyan"
                    style={{
                      width: `${Math.max(telemetry.coveragePct, telemetry.solved > 0 ? 3 : 0)}%`,
                    }}
                  />
                </div>
                <div className="mastery-tile-meta font-mono">
                  <span>Охоплення {telemetry.coveragePct}%</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </div>
              </div>
            </button>

            <button type="button" className="mastery-tile glass-panel spotlight-card" onClick={onStartMarathon}>
              <div className="mastery-tile-top">
                <span className="mode-icon is-emerald" aria-hidden="true">
                  <InfinityIcon size={19} />
                </span>
                <span className="pill font-mono">{telemetry.total.toLocaleString('uk-UA')} пит.</span>
              </div>
              <h3>Марафон по всій базі</h3>
              <p>Послідовне проходження всіх питань категорії без повторів для 80% бази.</p>
              <div className="mastery-tile-foot">
                <div className="mini-bar">
                  <div
                    className="mini-bar-fill is-emerald"
                    style={{ width: `${Math.max(masteredPct, telemetry.mastered > 0 ? 3 : 0)}%` }}
                  />
                </div>
                <div className="mastery-tile-meta font-mono">
                  <span>
                    {telemetry.mastered.toLocaleString('uk-UA')} /{' '}
                    {telemetry.total.toLocaleString('uk-UA')} вірно
                  </span>
                  <ArrowRight size={14} aria-hidden="true" />
                </div>
              </div>
            </button>

            <button
              type="button"
              className="mastery-tile glass-panel spotlight-card"
              onClick={onStartInstructorExam}
            >
              <div className="mastery-tile-top">
                <span className="mode-icon is-amber" aria-hidden="true">
                  <Award size={19} />
                </span>
                <span className="pill pill-amber font-mono">30 пит · 25 хв</span>
              </div>
              <h3>Іспит викладача</h3>
              <p>Посилений стрес-тест на 30 питань із тим самим суворим лімітом у 2 помилки.</p>
              <div className="mastery-tile-foot">
                <div className="mini-bar" aria-hidden="true">
                  <div className="mini-bar-fill" style={{ width: '100%', opacity: 0.45 }} />
                </div>
                <div className="mastery-tile-meta font-mono">
                  <span>Перевірка на максимум</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </div>
              </div>
            </button>
          </div>
        </section>

        {/* ===================================================================
            3. UNIFIED ARCHITECTURAL WORKBENCH SLAB (3 Hairline-Separated Tools)
            =================================================================== */}
        <section aria-labelledby="tools-heading" className="home-section">
          <div className="section-head section-head-cinema">
            <h2 id="tools-heading" className="section-title-cinema">
              Інструменти розуміння правил
            </h2>
          </div>

          <div className="workbench-slab glass-panel spotlight-card">
            <button
              type="button"
              className="workbench-col"
              onClick={() => onNavigate('regulator')}
            >
              <div className="workbench-col-head">
                <span className="mode-icon is-amber" aria-hidden="true">
                  <Compass size={20} />
                </span>
                <span className="pill font-mono">п. 8.8 ПДР</span>
              </div>
              <h3>Тренажер регулювальника</h3>
              <p>
                Справжні ілюстрації ГСЦ з-за керма, перемикання жестів і сторін під’їзду, дозволені
                напрямки авто й трамваїв та міні-іспит.
              </p>
              <span className="workbench-cta">
                Відкрити тренажер <ArrowRight size={15} aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              className="workbench-col"
              onClick={() => onNavigate('cheatsheet')}
            >
              <div className="workbench-col-head">
                <span className="mode-icon is-emerald" aria-hidden="true">
                  <FileText size={20} />
                </span>
                <span className="pill font-mono">5 хв до іспиту</span>
              </div>
              <h3>Шпаргалка «Ключові цифри»</h3>
              <p>
                Усі ліміти швидкості (20–130 км/год), метри зупинки й стоянки, висота протектора
                шин, медицина та умови Європротоколу.
              </p>
              <span className="workbench-cta">
                Відкрити шпаргалку <ArrowRight size={15} aria-hidden="true" />
              </span>
            </button>

            <button type="button" className="workbench-col" onClick={() => onNavigate('search')}>
              <div className="workbench-col-head">
                <span className="mode-icon is-cyan" aria-hidden="true">
                  <Search size={20} />
                </span>
                <span className="pill font-mono">{totalBankCount.toLocaleString('uk-UA')} пит.</span>
              </div>
              <h3>Миттєвий пошук по базі</h3>
              <p>
                Знайдіть будь-яке питання з офіційного PDF за ключовим словом і запустіть цільове
                тренування лише за знайденими.
              </p>
              <span className="workbench-cta">
                Шукати в базі <ArrowRight size={15} aria-hidden="true" />
              </span>
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
