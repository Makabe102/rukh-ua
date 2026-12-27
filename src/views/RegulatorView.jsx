import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Compass,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Ban,
  Car,
  TrainFront,
  ZoomIn,
  ArrowUp,
  ArrowRight,
  ArrowLeft,
  Undo2,
  X,
  ChevronLeft,
  ChevronRight,
  Table2,
  ShieldCheck,
  Footprints,
  Lightbulb,
} from 'lucide-react';
import { REGULATOR_STANCES, REGULATOR_QUIZ } from '../data/pdrReference';

// Verified 100% official GSC MVS illustrated traffic-controller questions from Section 8.1 PDF
const OFFICIAL_REG_NUMS = new Set([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28,
  29, 30, 31, 32, 33, 34, 35, 36, 41, 42, 43, 44, 45, 46, 47, 48,
]);

const GESTURE_VISUALS = {
  arms_side: {
    thumb: '/images/q_8_1_19_1.webp',
    shortTitle: 'Руки в сторони / опущені',
    hint: 'З боків — прямо й праворуч',
  },
  right_forward: {
    thumb: '/images/q_8_1_34_1.webp',
    shortTitle: 'Права рука вперед',
    hint: 'Ліворуч — усе · Груди — праворуч',
  },
  arm_up: {
    thumb: '/images/q_8_1_43_1.webp',
    shortTitle: 'Рука піднята вгору',
    hint: 'Увага — рух заборонено всім',
  },
};

const APPROACHES = [
  { id: 'left', label: 'Лівий бік', short: 'З лівого боку' },
  { id: 'front', label: 'Груди', short: 'З боку грудей' },
  { id: 'right', label: 'Правий бік', short: 'З правого боку' },
  { id: 'back', label: 'Спина', short: 'З боку спини' },
];

const DIR_META = [
  { id: 'straight', label: 'Прямо', icon: ArrowUp },
  { id: 'right', label: 'Праворуч', icon: ArrowRight },
  { id: 'left', label: 'Ліворуч', icon: ArrowLeft },
  { id: 'uturn', label: 'Розворот', icon: Undo2 },
];

function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function ManeuverRow({ label, Icon, allowed, accent }) {
  const blocked = allowed.length === 0;
  return (
    <div className="reg2-maneuver-block">
      <div className="reg2-maneuver-head">
        <span className="reg2-veh-badge">
          <Icon
            size={15}
            className={accent === 'cyan' ? 'text-cyan' : 'text-emerald'}
            aria-hidden="true"
          />
          <span>{label}</span>
        </span>
        <span className={`reg2-maneuver-state font-mono ${blocked ? 'is-stop' : `is-${accent}`}`}>
          {blocked ? 'СТОП' : `${allowed.length} з 4`}
        </span>
      </div>

      {blocked ? (
        <div className="reg2-blocked-strip">
          <Ban size={15} aria-hidden="true" />
          <span>Рух у всіх напрямках заборонено</span>
        </div>
      ) : (
        <div className="reg2-dir-grid">
          {DIR_META.map((d) => {
            const ok = allowed.includes(d.id);
            const DirIcon = d.icon;
            return (
              <div
                key={d.id}
                className={`reg2-dir-tile ${ok ? `is-on-${accent}` : 'is-off'}`}
              >
                <DirIcon size={17} strokeWidth={2.3} aria-hidden="true" />
                <span>{d.label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function RegulatorView({ allQuestions = [] }) {
  const [tab, setTab] = useState('sim'); // 'sim' | 'matrix' | 'quiz'
  const [stanceId, setStanceId] = useState('right_forward');
  const [approachId, setApproachId] = useState('left');
  const [galleryIdx, setGalleryIdx] = useState(0);
  const [lightboxImg, setLightboxImg] = useState(null);

  // Build real official GSC MVS Section 8.1 regulator quiz pool (fallback to REGULATOR_QUIZ if empty)
  const officialPool = useMemo(() => {
    const matched = allQuestions.filter(
      (q) => q.topicCode === '8.1' && OFFICIAL_REG_NUMS.has(q.num) && q.images?.length > 0
    );
    if (matched.length >= 12) {
      return matched.map((q) => ({
        id: q.id,
        image: q.images[0],
        page: q.page,
        num: q.num,
        question: q.text,
        options: q.options,
        correct: q.correctIndex,
        tip: `Правильний варіант №${q.correctIndex + 1}: «${q.options[q.correctIndex]}». Норма: п. 8.8 ПДР України (Розділ 8.1 · Стор. ${q.page} PDF).`,
      }));
    }
    return REGULATOR_QUIZ.map((r, i) => ({ ...r, id: `fallback_${i}`, page: 50, num: i + 1 }));
  }, [allQuestions]);

  const [quizDeck, setQuizDeck] = useState([]);
  const [qIdx, setQIdx] = useState(0);
  const [pick, setPick] = useState(null);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const startFreshQuiz = useCallback(() => {
    setQuizDeck(shuffle(officialPool).slice(0, Math.min(12, officialPool.length)));
    setQIdx(0);
    setPick(null);
    setScore(0);
    setQuizDone(false);
  }, [officialPool]);

  useEffect(() => {
    if (officialPool.length > 0 && quizDeck.length === 0) {
      startFreshQuiz();
    }
  }, [officialPool, quizDeck.length, startFreshQuiz]);

  const lightboxRef = useRef(null);

  const stance = REGULATOR_STANCES.find((s) => s.id === stanceId) || REGULATOR_STANCES[0];
  const scenario = stance.approaches[approachId];
  const gallery = scenario.gallery || [];
  const activeSlide = gallery[galleryIdx] || gallery[0];
  const isAllowed = scenario.carAllowed.length > 0;

  useEffect(() => {
    setGalleryIdx(0);
  }, [stanceId, approachId]);

  useEffect(() => {
    const dlg = lightboxRef.current;
    if (!dlg) return;
    if (lightboxImg && !dlg.open) dlg.showModal();
    else if (!lightboxImg && dlg.open) dlg.close();
  }, [lightboxImg]);

  const quizItem = quizDeck[qIdx];

  const answerQuiz = useCallback(
    (optIdx) => {
      if (pick !== null || !quizItem) return;
      setPick(optIdx);
      if (optIdx === quizItem.correct) setScore((s) => s + 1);
    },
    [pick, quizItem]
  );

  const nextQuiz = useCallback(() => {
    if (qIdx < quizDeck.length - 1) {
      setQIdx((i) => i + 1);
      setPick(null);
    } else {
      setQuizDone(true);
    }
  }, [qIdx, quizDeck.length]);

  // Keyboard shortcuts in Quiz tab (1-5, Enter)
  useEffect(() => {
    if (tab !== 'quiz' || quizDone || !quizItem || lightboxImg) return;
    const onKey = (e) => {
      if (e.key >= '1' && e.key <= '6' && pick === null) {
        const idx = Number(e.key) - 1;
        if (idx < quizItem.options.length) {
          e.preventDefault();
          answerQuiz(idx);
        }
      } else if (e.key === 'Enter' && pick !== null) {
        e.preventDefault();
        nextQuiz();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, quizDone, quizItem, lightboxImg, pick, answerQuiz, nextQuiz]);

  const cycleSlide = (dir) => {
    if (gallery.length <= 1) return;
    setGalleryIdx((i) => (i + dir + gallery.length) % gallery.length);
  };

  return (
    <div className="view-stack reg2-stack">
      {/* Slim Single-Row Studio Topbar (Zero giant prose box eating screen height!) */}
      <header className="reg2-topbar glass-panel">
        <div className="reg2-topbar-title">
          <h1 className="reg2-heading" id="view-heading" tabIndex={-1}>
            Тренажер регулювальника
          </h1>
          <span className="pill pill-amber font-mono">п. 8.8 ПДР</span>
        </div>

        <div className="reg2-tabs" role="tablist" aria-label="Режим тренажера">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'sim'}
            className={`reg2-tab ${tab === 'sim' ? 'is-active' : ''}`}
            onClick={() => setTab('sim')}
          >
            <Compass size={15} aria-hidden="true" />
            <span>Симулятор</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'matrix'}
            className={`reg2-tab ${tab === 'matrix' ? 'is-active' : ''}`}
            onClick={() => setTab('matrix')}
          >
            <Table2 size={15} aria-hidden="true" />
            <span>Шпаргалка 3×4</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'quiz'}
            className={`reg2-tab ${tab === 'quiz' ? 'is-active' : ''}`}
            onClick={() => setTab('quiz')}
          >
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Тест ГСЦ ({Math.min(12, officialPool.length)})</span>
          </button>
        </div>
      </header>

      {/* =====================================================================
          TAB 1: INTERACTIVE VISUAL REGULATOR STUDIO (100% fits above the fold!)
          ===================================================================== */}
      {tab === 'sim' && (
        <>
          {/* Top 3 Visual Gesture Cards with Real Official GSC MVS Previews */}
          <div className="reg2-gesture-strip" role="tablist" aria-label="Жести регулювальника">
            {REGULATOR_STANCES.map((s) => {
              const vis = GESTURE_VISUALS[s.id];
              const active = s.id === stanceId;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`reg2-gesture-card glass-panel ${active ? 'is-active' : ''}`}
                  onClick={() => setStanceId(s.id)}
                >
                  <div className="reg2-gesture-thumb">
                    <img src={vis.thumb} alt={vis.shortTitle} />
                  </div>
                  <div className="reg2-gesture-info">
                    <span className="reg2-gesture-pdr font-mono">{s.pdr}</span>
                    <strong>{vis.shortTitle}</strong>
                    <span>{vis.hint}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Main 2-Column Interactive Stage */}
          <section className="reg2-stage-grid">
            {/* LEFT: Seamless Edge-to-Edge Official GSC MVS Photo Theater */}
            <div className="reg2-theater glass-panel">
              {activeSlide && (
                <div className="reg2-viewport">
                  <img
                    src={activeSlide.src}
                    alt={activeSlide.caption}
                    className="reg2-photo"
                    onClick={() => setLightboxImg(activeSlide.src)}
                  />

                  {/* Floating Live Status Badge */}
                  <div className={`reg2-status-pill ${isAllowed ? 'is-go' : 'is-stop'}`}>
                    {isAllowed ? (
                      <>
                        <CheckCircle2 size={15} aria-hidden="true" />
                        <span>Рух дозволено</span>
                      </>
                    ) : (
                      <>
                        <Ban size={15} aria-hidden="true" />
                        <span>Рух заборонено</span>
                      </>
                    )}
                  </div>

                  {/* Floating Zoom Button */}
                  <button
                    type="button"
                    className="reg2-zoom-btn"
                    onClick={() => setLightboxImg(activeSlide.src)}
                    aria-label="Збільшити офіційну ілюстрацію"
                    title="Збільшити на весь екран"
                  >
                    <ZoomIn size={16} aria-hidden="true" />
                  </button>

                  {/* Prev / Next Gallery Arrows */}
                  {gallery.length > 1 && (
                    <>
                      <button
                        type="button"
                        className="reg2-nav-arrow is-prev"
                        onClick={() => cycleSlide(-1)}
                        aria-label="Попередній ракурс"
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <button
                        type="button"
                        className="reg2-nav-arrow is-next"
                        onClick={() => cycleSlide(1)}
                        aria-label="Наступний ракурс"
                      >
                        <ChevronRight size={18} />
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* Integrated Filmstrip Footer */}
              <div className="reg2-theater-foot">
                <div className="reg2-caption-row">
                  <span className="reg2-caption-text">
                    {activeSlide ? activeSlide.caption : stance.title}
                  </span>
                  {gallery.length > 1 && (
                    <span className="reg2-slide-count font-mono">
                      {galleryIdx + 1} / {gallery.length}
                    </span>
                  )}
                </div>

                {gallery.length > 1 && (
                  <div className="reg2-filmstrip" role="tablist" aria-label="Ракурси ГСЦ МВС">
                    {gallery.map((item, idx) => (
                      <button
                        key={item.src + idx}
                        type="button"
                        role="tab"
                        aria-selected={idx === galleryIdx}
                        className={`reg2-thumb-btn ${idx === galleryIdx ? 'is-active' : ''}`}
                        onClick={() => setGalleryIdx(idx)}
                        title={item.caption}
                      >
                        <img src={item.src} alt={item.caption} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: Approach Selector + Visual Maneuver Compass + Mnemonic */}
            <div className="reg2-cockpit glass-panel">
              {/* 4-Side Approach Selector with Live GO/STOP Signal Dots */}
              <div className="reg2-block">
                <div className="reg2-block-head">
                  <span className="eyebrow">З ЯКОГО БОКУ ВИ ПІД’ЇЖДЖАЄТЕ?</span>
                </div>
                <div className="reg2-approach-grid">
                  {APPROACHES.map((a) => {
                    const active = a.id === approachId;
                    const sideAllows = stance.approaches[a.id].carAllowed.length > 0;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        className={`reg2-side-btn ${active ? 'is-active' : ''}`}
                        onClick={() => setApproachId(a.id)}
                      >
                        <span
                          className={`reg2-signal-dot ${sideAllows ? 'is-go' : 'is-stop'}`}
                          aria-hidden="true"
                        />
                        <span>{a.short}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Instant Visual Maneuver Matrix (Always Visible Above the Fold!) */}
              <div className="reg2-maneuvers-wrap">
                <ManeuverRow
                  label="Автомобіль"
                  Icon={Car}
                  allowed={scenario.carAllowed}
                  accent="emerald"
                />
                <ManeuverRow
                  label="Трамвай"
                  Icon={TrainFront}
                  allowed={scenario.tramAllowed}
                  accent="cyan"
                />
              </div>

              {/* Clean Mnemonic & Pedestrians Note */}
              <div className="reg2-insight-box">
                <div className="reg2-mnemonic-row">
                  <Lightbulb size={16} className="text-amber reg2-ic-top" aria-hidden="true" />
                  <p className="reg2-mnemonic-text">{scenario.mnemonic}</p>
                </div>
                <div className="reg2-ped-row">
                  <Footprints size={15} className="text-muted reg2-ic-top" aria-hidden="true" />
                  <p className="reg2-ped-text">{scenario.pedestrians}</p>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {/* =====================================================================
          TAB 2: COMPLETE 3×4 VISUAL CHEAT-SHEET MATRIX (Click any side to inspect!)
          ===================================================================== */}
      {tab === 'matrix' && (
        <section className="reg2-matrix-list">
          {REGULATOR_STANCES.map((s) => {
            const vis = GESTURE_VISUALS[s.id];
            return (
              <article key={s.id} className="reg2-matrix-card glass-panel">
                <div className="reg2-matrix-head">
                  <div className="reg2-matrix-thumb">
                    <img src={vis.thumb} alt={vis.shortTitle} />
                  </div>
                  <div>
                    <span className="eyebrow">{s.pdr}</span>
                    <h2>{s.title}</h2>
                  </div>
                </div>

                <div className="reg2-matrix-grid">
                  {APPROACHES.map((a) => {
                    const sc = s.approaches[a.id];
                    const ok = sc.carAllowed.length > 0;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        className={`reg2-matrix-cell ${ok ? 'is-go' : 'is-stop'}`}
                        onClick={() => {
                          setStanceId(s.id);
                          setApproachId(a.id);
                          setTab('sim');
                        }}
                      >
                        <div className="reg2-mcell-top">
                          <span className="reg2-mcell-side">{a.short}</span>
                          <span className={`reg2-signal-dot ${ok ? 'is-go' : 'is-stop'}`} />
                        </div>
                        <div className="reg2-mcell-summary">{sc.summary}</div>
                        <div className="reg2-mcell-rhyme">{sc.mnemonic}</div>
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* =====================================================================
          TAB 3: REAL OFFICIAL GSC MVS REGULATOR TEST (12 shuffled from 37 PDF Qs!)
          ===================================================================== */}
      {tab === 'quiz' && (
        <section className="glass-panel reg2-quiz-shell">
          {quizDone ? (
            <div className="reg-quiz-done">
              <div className="reg2-score-ring font-mono">
                {score}/{quizDeck.length}
              </div>
              <h2>
                {score >= quizDeck.length - 1
                  ? 'Бездоганно! Регулювальник на іспиті вас не зупинить.'
                  : score >= Math.ceil(quizDeck.length * 0.75)
                  ? 'Хороший темп! Ще одне коло — і буде 100%.'
                  : 'Перегляньте «Шпаргалку 3×4» і спробуйте нову добірку.'}
              </h2>
              <p className="text-secondary">
                Випадкові питання з офіційного розділу 8.1 ГСЦ МВС (всього у базі {officialPool.length}{' '}
                ілюстрованих ситуацій із регулювальником).
              </p>
              <div className="result-actions">
                <button type="button" className="btn btn-primary" onClick={startFreshQuiz}>
                  <RotateCcw size={16} /> Нові 12 питань
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setTab('sim')}>
                  До симулятора
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setTab('matrix')}>
                  Шпаргалка 3×4
                </button>
              </div>
            </div>
          ) : quizItem ? (
            <div className="reg2-stage-grid">
              <div className="reg2-theater is-inner">
                <div className="reg2-viewport">
                  <img
                    src={quizItem.image}
                    alt="Офіційна дорожня ситуація з регулювальником ГСЦ МВС"
                    className="reg2-photo"
                    onClick={() => setLightboxImg(quizItem.image)}
                  />
                  <div className="reg2-status-pill is-neutral font-mono">
                    Розділ 8.1 · №{quizItem.num} · Стор. {quizItem.page}
                  </div>
                  <button
                    type="button"
                    className="reg2-zoom-btn"
                    onClick={() => setLightboxImg(quizItem.image)}
                    aria-label="Збільшити ілюстрацію"
                  >
                    <ZoomIn size={16} />
                  </button>
                </div>
              </div>

              <div className="reg2-quiz-col">
                <div className="reg2-quiz-meta">
                  <span className="pill font-mono">
                    Питання {qIdx + 1} / {quizDeck.length}
                  </span>
                  <span className="pill pill-emerald font-mono">Вірно: {score}</span>
                </div>

                <h2 className="q-stem">{quizItem.question}</h2>

                <div className="options-list">
                  {quizItem.options.map((opt, i) => {
                    let cls = 'option-btn';
                    if (pick !== null) {
                      if (i === quizItem.correct) cls += ' is-correct';
                      else if (i === pick) cls += ' is-wrong';
                      else cls += ' is-muted';
                    }
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={pick !== null}
                        className={cls}
                        onClick={() => answerQuiz(i)}
                      >
                        <span className="opt-key font-mono">{i + 1}</span>
                        <span className="opt-text">{opt}</span>
                        <span className="opt-status-icon">
                          {pick !== null && i === quizItem.correct && <CheckCircle2 size={18} />}
                          {pick !== null && i === pick && i !== quizItem.correct && <XCircle size={18} />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {pick !== null && (
                  <div
                    className={`feedback-banner ${
                      pick === quizItem.correct ? 'is-correct' : 'is-wrong'
                    }`}
                  >
                    <p className="feedback-body">{quizItem.tip}</p>
                  </div>
                )}

                {pick !== null && (
                  <button type="button" className="btn btn-primary" onClick={nextQuiz}>
                    {qIdx < quizDeck.length - 1 ? 'Наступна ситуація →' : 'Показати результат'}
                  </button>
                )}
              </div>
            </div>
          ) : null}
        </section>
      )}

      {/* Native <dialog> Fullscreen Image Lightbox */}
      <dialog
        ref={lightboxRef}
        className="lightbox-dialog"
        closedby="any"
        aria-label="Збільшена ілюстрація регулювальника"
        onClose={() => setLightboxImg(null)}
        onClick={(e) => {
          if (e.target === lightboxRef.current) setLightboxImg(null);
        }}
      >
        {lightboxImg && (
          <div className="lightbox-inner">
            <button
              type="button"
              className="lightbox-close"
              onClick={() => setLightboxImg(null)}
              aria-label="Закрити зображення"
            >
              <X size={20} />
            </button>
            <img src={lightboxImg} alt="Офіційна ілюстрація регулювальника у повному розмірі" />
          </div>
        )}
      </dialog>
    </div>
  );
}
