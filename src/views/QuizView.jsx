import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  XCircle,
  Clock,
  ZoomIn,
  ShieldAlert,
  ShieldCheck,
  RotateCcw,
  BookOpen,
  Award,
  AlertTriangle,
  Keyboard,
  X,
  Eye,
} from 'lucide-react';
import { formatTimeMMSS } from '../utils/examBuilder';
import { playTone } from '../utils/sound';

export function QuizView({
  session,
  progress,
  settings,
  onUpdateSettings,
  onRecordAnswer,
  onToggleBookmark,
  onFinishSession,
  onStartMistakeRetry,
  onRestartSession,
  onExit,
  onPulse3D,
}) {
  const { questions, mode, title, timeLimitSec, maxMistakes, category, ticketNum } = session;
  const isTimed = Boolean(timeLimitSec);
  const isExamMode = mode === 'exam' || mode === 'instructor' || mode === 'ticket';

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({}); // { [idx]: selectedOptionIdx }
  const [opacityOpen, setOpacityOpen] = useState(false);
  const quizOpacityPct = Math.max(15, Math.min(100, Number(settings?.quizPanelOpacity) || 75));
  const [secondsLeft, setSecondsLeft] = useState(timeLimitSec || 0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [finished, setFinished] = useState(false);
  const [finishReason, setFinishReason] = useState('completed'); // 'completed' | 'timeout' | 'max_mistakes'
  const [lightboxImg, setLightboxImg] = useState(null);
  const [showReviewAll, setShowReviewAll] = useState(false);

  const lightboxRef = useRef(null);
  const exitDialogRef = useRef(null);
  const finishRecordedRef = useRef(false);
  const qStripRef = useRef(null);

  // Smoothly center active question dot in mobile horizontal strip
  useEffect(() => {
    if (!qStripRef.current) return;
    const active = qStripRef.current.querySelector('.q-dot.is-current');
    if (active && typeof active.scrollIntoView === 'function') {
      active.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [currentIdx]);

  // Reset when session identity changes
  useEffect(() => {
    setCurrentIdx(0);
    setAnswers({});
    setSecondsLeft(timeLimitSec || 0);
    setElapsedSec(0);
    setFinished(false);
    setFinishReason('completed');
    setShowReviewAll(false);
    finishRecordedRef.current = false;
  }, [session.sessionId, timeLimitSec]);

  // Countdown & elapsed timer
  useEffect(() => {
    if (finished) return;
    const id = setInterval(() => {
      setElapsedSec((e) => e + 1);
      if (isTimed) {
        setSecondsLeft((s) => {
          if (s <= 1) {
            setFinishReason('timeout');
            setFinished(true);
            return 0;
          }
          return s - 1;
        });
      }
    }, 1000);
    return () => clearInterval(id);
  }, [finished, isTimed]);

  // Derived stats
  const answeredIndices = Object.keys(answers).map(Number);
  const correctCount = answeredIndices.filter(
    (i) => answers[i] === questions[i]?.correctIndex
  ).length;
  const wrongCount = answeredIndices.length - correctCount;

  const passed = isExamMode
    ? wrongCount <= (maxMistakes ?? 2) &&
      correctCount >= questions.length - (maxMistakes ?? 2) &&
      finishReason !== 'timeout'
    : correctCount / Math.max(1, questions.length) >= 0.85;

  // Record finished exam/ticket once
  useEffect(() => {
    if (finished && !finishRecordedRef.current) {
      finishRecordedRef.current = true;
      if (passed) {
        playTone('pass', settings.sound);
        onPulse3D?.();
      }
      onFinishSession?.({
        mode,
        category,
        ticketNum,
        total: questions.length,
        correct: correctCount,
        wrong: wrongCount,
        durationSec: elapsedSec,
        passed,
      });
    }
  }, [
    finished,
    passed,
    mode,
    category,
    ticketNum,
    questions.length,
    correctCount,
    wrongCount,
    elapsedSec,
    settings.sound,
    onFinishSession,
    onPulse3D,
  ]);

  // Lightbox modal control (native <dialog> showModal per Modern Web Guidance)
  useEffect(() => {
    const dlg = lightboxRef.current;
    if (!dlg) return;
    if (lightboxImg && !dlg.open) {
      dlg.showModal();
    } else if (!lightboxImg && dlg.open) {
      dlg.close();
    }
  }, [lightboxImg]);

  const currentQ = questions[currentIdx];
  const selectedOpt = answers[currentIdx];
  const isAnswered = selectedOpt !== undefined;
  const isBookmarked = currentQ ? Boolean(progress[currentQ.id]?.bookmarked) : false;

  const handleSelectOption = useCallback(
    (optIdx) => {
      if (!currentQ || finished || answers[currentIdx] !== undefined) return;
      const isCorrect = optIdx === currentQ.correctIndex;
      playTone(isCorrect ? 'correct' : 'wrong', settings.sound);
      if (isCorrect) onPulse3D?.();

      const nextAnswers = { ...answers, [currentIdx]: optIdx };
      setAnswers(nextAnswers);
      onRecordAnswer(currentQ.id, isCorrect);

      const nextAnsweredCount = Object.keys(nextAnswers).length;
      const nextWrongCount = Object.keys(nextAnswers).filter(
        (i) => nextAnswers[i] !== questions[Number(i)].correctIndex
      ).length;

      // Strict TSC exam stop on > maxMistakes
      if (
        isExamMode &&
        settings.strictExamStop &&
        maxMistakes != null &&
        nextWrongCount > maxMistakes
      ) {
        setTimeout(() => {
          setFinishReason('max_mistakes');
          setFinished(true);
        }, 700);
        return;
      }

      // All questions answered -> auto-finish in Exam modes
      if (nextAnsweredCount === questions.length && isExamMode) {
        setTimeout(() => {
          setFinishReason('completed');
          setFinished(true);
        }, 650);
        return;
      }

      // Optional auto-advance in study mode when correct
      if (settings.autoAdvance && isCorrect && currentIdx < questions.length - 1) {
        setTimeout(() => {
          setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
        }, 550);
      }
    },
    [
      currentQ,
      finished,
      answers,
      currentIdx,
      questions,
      isExamMode,
      maxMistakes,
      settings.sound,
      settings.strictExamStop,
      settings.autoAdvance,
      onRecordAnswer,
      onPulse3D,
    ]
  );

  const handleNext = useCallback(() => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((i) => i + 1);
    } else if (answeredIndices.length > 0) {
      setFinishReason('completed');
      setFinished(true);
    }
  }, [currentIdx, questions.length, answeredIndices.length]);

  const handlePrev = useCallback(() => {
    if (currentIdx > 0) setCurrentIdx((i) => i - 1);
  }, [currentIdx]);

  // Keyboard Velocity Shortcuts (1-5, Enter/Space, Arrows, B, Z)
  useEffect(() => {
    if (finished || lightboxImg) return;
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1;
        if (currentQ && idx < currentQ.options.length && !isAnswered) {
          e.preventDefault();
          handleSelectOption(idx);
        }
      } else if (e.key === 'ArrowRight' || (e.key === 'Enter' && isAnswered)) {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if ((e.key === 'b' || e.key === 'B' || e.key === 'и' || e.key === 'И') && currentQ) {
        e.preventDefault();
        onToggleBookmark(currentQ.id);
      } else if ((e.key === 'z' || e.key === 'Z' || e.key === 'я' || e.key === 'Я') && currentQ?.images?.length) {
        e.preventDefault();
        setLightboxImg(currentQ.images[0]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finished, lightboxImg, currentQ, isAnswered, handleSelectOption, handleNext, handlePrev, onToggleBookmark]);

  const requestExit = () => {
    if (!finished && answeredIndices.length > 0 && isExamMode) {
      exitDialogRef.current?.showModal();
    } else {
      onExit();
    }
  };

  if (!currentQ) {
    return (
      <div className="empty-card glass-panel">
        <h2>Немає питань для цього режиму</h2>
        <button type="button" className="btn btn-primary" onClick={onExit}>
          Повернутися на головну
        </button>
      </div>
    );
  }

  // =========================================================================
  // RESULTS CERTIFICATE SCREEN
  // =========================================================================
  if (finished) {
    const wrongQuestions = questions.filter((q, idx) => answers[idx] !== undefined && answers[idx] !== q.correctIndex);
    const unansweredQuestions = questions.filter((_, idx) => answers[idx] === undefined);
    const pct = Math.round((correctCount / Math.max(1, questions.length)) * 100);

    return (
      <div className="view-stack">
        <section className={`result-hero glass-panel ${passed ? 'is-pass' : 'is-fail'}`}>
          <div className="result-badge-row">
            <span className={`result-verdict-pill ${passed ? 'is-pass' : 'is-fail'}`}>
              {passed ? <ShieldCheck size={18} /> : <ShieldAlert size={18} />}
              <span>{passed ? 'ІСПИТ СКЛАДЕНО' : 'ІСПИТ НЕ СКЛАДЕНО'}</span>
            </span>
            <span className="pill font-mono">{title}</span>
          </div>

          <h1 className="result-title" tabIndex={-1} id="view-heading">
            {passed
              ? 'Відмінний результат! Ви готові до реального іспиту.'
              : finishReason === 'timeout'
              ? 'Час вичерпано. Потрібно трохи пришвидшити реакцію.'
              : finishReason === 'max_mistakes'
              ? `Допущено понад ${maxMistakes} помилки — офіційний іспит зупинено.`
              : 'Є прогалини, які варто закрити перед ТСЦ МВС.'}
          </h1>

          <div className="result-metrics">
            <div className="res-metric">
              <span className="res-metric-val font-mono text-emerald">{correctCount}</span>
              <span className="res-metric-lbl">Правильно</span>
            </div>
            <div className="res-metric">
              <span className="res-metric-val font-mono text-crimson">{wrongCount}</span>
              <span className="res-metric-lbl">Помилок</span>
            </div>
            <div className="res-metric">
              <span className="res-metric-val font-mono">{pct}%</span>
              <span className="res-metric-lbl">Точність</span>
            </div>
            <div className="res-metric">
              <span className="res-metric-val font-mono">{formatTimeMMSS(elapsedSec)}</span>
              <span className="res-metric-lbl">Витрачено часу</span>
            </div>
          </div>

          <div className="result-actions">
            {wrongQuestions.length > 0 && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onStartMistakeRetry(wrongQuestions)}
              >
                <AlertTriangle size={17} />
                <span>Опрацювати помилки ({wrongQuestions.length})</span>
              </button>
            )}
            <button type="button" className="btn btn-secondary" onClick={onRestartSession}>
              <RotateCcw size={17} />
              <span>Пройти ще раз</span>
            </button>
            <button type="button" className="btn btn-ghost" onClick={onExit}>
              <ArrowLeft size={17} />
              <span>На головну</span>
            </button>
          </div>
        </section>

        {/* Detailed Error Breakdown */}
        <section className="glass-panel review-panel">
          <div className="review-head">
            <h2>
              {showReviewAll
                ? `Усі питання сесії (${questions.length})`
                : `Розбір помилок (${wrongQuestions.length}${
                    unansweredQuestions.length ? ` + ${unansweredQuestions.length} пропущено` : ''
                  })`}
            </h2>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowReviewAll((v) => !v)}
            >
              {showReviewAll ? 'Показати лише помилки' : 'Показати всі питання'}
            </button>
          </div>

          <div className="review-list">
            {questions.map((q, idx) => {
              const userPick = answers[idx];
              const ok = userPick === q.correctIndex;
              if (!showReviewAll && ok) return null;
              return (
                <article key={q.id + '_' + idx} className={`review-item ${ok ? 'is-ok' : 'is-bad'}`}>
                  <div className="review-item-meta">
                    <span className="pill font-mono">Питання #{idx + 1}</span>
                    <span className="review-ref">{q.ruleRef}</span>
                    <span className={`review-state ${ok ? 'text-emerald' : 'text-crimson'}`}>
                      {ok ? '✓ Правильно' : userPick === undefined ? '○ Пропущено' : '✕ Помилка'}
                    </span>
                  </div>
                  <p className="review-q-text">{q.text}</p>
                  {q.images?.length > 0 && (
                    <div className="review-thumb-row">
                      {q.images.map((src) => (
                        <button
                          key={src}
                          type="button"
                          className="review-thumb-btn"
                          onClick={() => setLightboxImg(src)}
                          aria-label="Збільшити ілюстрацію"
                        >
                          <img src={src} alt="Ілюстрація дорожньої ситуації" loading="lazy" />
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="review-answers">
                    {userPick !== undefined && !ok && (
                      <div className="review-ans is-wrong">
                        <XCircle size={16} aria-hidden="true" />
                        <span>
                          <strong>Ваша відповідь:</strong> {q.options[userPick]}
                        </span>
                      </div>
                    )}
                    <div className="review-ans is-correct">
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>
                        <strong>Правильна відповідь:</strong> {q.options[q.correctIndex]}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
            {!showReviewAll && wrongQuestions.length === 0 && unansweredQuestions.length === 0 && (
              <div className="review-perfect">
                <Award size={32} className="inline-icon-emerald" />
                <p>Жодної помилки! Ідеальне проходження 100%.</p>
              </div>
            )}
          </div>
        </section>

        {/* Native Lightbox Dialog */}
        <dialog
          ref={lightboxRef}
          className="lightbox-dialog"
          closedby="any"
          aria-label="Збільшене зображення питання"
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
                aria-label="Закрити"
              >
                <X size={20} />
              </button>
              <img src={lightboxImg} alt="Дорожня ситуація у повному розмірі" />
            </div>
          )}
        </dialog>
      </div>
    );
  }

  // =========================================================================
  // ACTIVE EXAM / STUDY COCKPIT
  // =========================================================================
  const hasImages = currentQ.images && currentQ.images.length > 0;
  const timerState =
    !isTimed ? '' : secondsLeft <= 60 ? 'is-danger' : secondsLeft <= 180 ? 'is-warn' : '';

  return (
    <div className="quiz-shell">
      {/* Top Telemetry Cockpit Bar */}
      <div className="quiz-topbar glass-panel">
        <div className="quiz-topbar-left">
          <button type="button" className="btn btn-ghost btn-sm" onClick={requestExit}>
            <ArrowLeft size={16} />
            <span>Вийти</span>
          </button>
          <div className="quiz-mode-meta">
            <span className="quiz-mode-title">{title}</span>
            <span className="quiz-mode-sub font-mono">
              Питання {currentIdx + 1} з {questions.length} · Розділ {currentQ.topicCode}
            </span>
          </div>
        </div>

        <div className="quiz-topbar-right">
          {isTimed && (
            <div className={`telemetry-pill font-mono ${timerState}`} aria-label="Залишок часу">
              <Clock size={15} aria-hidden="true" />
              <span>{formatTimeMMSS(secondsLeft)}</span>
            </div>
          )}

          <div
            className={`telemetry-pill font-mono ${
              maxMistakes != null && wrongCount >= maxMistakes ? 'is-danger' : ''
            }`}
            aria-label="Кількість помилок"
          >
            <XCircle size={15} className="text-crimson" aria-hidden="true" />
            <span>
              {wrongCount}
              {maxMistakes != null ? ` / ${maxMistakes}` : ''}
            </span>
          </div>

          <div className="telemetry-pill font-mono" aria-label="Правильні відповіді">
            <CheckCircle2 size={15} className="text-emerald" aria-hidden="true" />
            <span>{correctCount}</span>
          </div>

          <button
            type="button"
            className={`icon-btn ${opacityOpen ? 'is-bookmarked' : ''}`}
            onClick={() => setOpacityOpen((v) => !v)}
            aria-label="Прозорість панелі тесту"
            aria-expanded={opacityOpen}
            title={`Прозорість панелі: ${quizOpacityPct}%`}
          >
            <Eye size={17} />
          </button>

          <button
            type="button"
            className={`icon-btn ${isBookmarked ? 'is-bookmarked' : ''}`}
            onClick={() => onToggleBookmark(currentQ.id)}
            aria-label={isBookmarked ? 'Прибрати із закладок' : 'Додати в закладки (B)'}
            title="Закладка (клавіша B)"
          >
            {isBookmarked ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
          </button>
        </div>
      </div>

      {/* Inline Quick Transparency Popover right inside active quiz */}
      {opacityOpen && onUpdateSettings && (
        <div className="quiz-opacity-bar glass-panel" role="region" aria-label="Прозорість панелі тесту">
          <div className="quiz-opacity-top">
            <span className="quiz-opacity-lbl">
              <Eye size={14} aria-hidden="true" />
              <span>Прозорість панелі тесту</span>
            </span>
            <span className="opacity-val-pill font-mono">{quizOpacityPct}%</span>
            <div className="quiz-opacity-quick">
              {[25, 55, 85].map((v) => (
                <button
                  key={v}
                  type="button"
                  className={`opacity-preset-btn ${quizOpacityPct === v ? 'is-active' : ''}`}
                  onClick={() => onUpdateSettings({ quizPanelOpacity: v })}
                >
                  {v}%
                </button>
              ))}
            </div>
            <button
              type="button"
              className="icon-btn quiz-opacity-close"
              onClick={() => setOpacityOpen(false)}
              aria-label="Сховати панель прозорості"
            >
              <X size={15} />
            </button>
          </div>
          <input
            type="range"
            min={15}
            max={100}
            step={5}
            value={quizOpacityPct}
            onChange={(e) => onUpdateSettings({ quizPanelOpacity: Number(e.target.value) })}
            className="opacity-slider"
            aria-label="Рівень непрозорості панелі тесту"
          />
        </div>
      )}

      {/* Question Number Navigator Strip */}
      <nav ref={qStripRef} className="q-nav-strip glass-panel" aria-label="Навігація по питаннях">
        {questions.slice(0, 120).map((q, idx) => {
          const pick = answers[idx];
          let cls = 'q-dot font-mono';
          if (idx === currentIdx) cls += ' is-current';
          if (pick !== undefined) {
            cls += pick === q.correctIndex ? ' is-correct' : ' is-wrong';
          }
          return (
            <button
              key={q.id + '_' + idx}
              type="button"
              className={cls}
              onClick={() => setCurrentIdx(idx)}
              aria-label={`Питання ${idx + 1}`}
              aria-current={idx === currentIdx ? 'step' : undefined}
            >
              {idx + 1}
            </button>
          );
        })}
        {questions.length > 120 && (
          <span className="q-nav-more font-mono">+{questions.length - 120}</span>
        )}
      </nav>

      {/* Main Question Stage */}
      <section
        key={currentQ.id + '_' + currentIdx}
        className={`quiz-stage glass-panel quiz-q-animate ${hasImages ? 'has-media' : 'text-only'}`}
      >
        <div className="quiz-progress-hairline" aria-hidden="true">
          <div
            className="quiz-progress-hairline-fill"
            style={{ width: `${Math.round(((currentIdx + 1) / Math.max(1, questions.length)) * 100)}%` }}
          />
        </div>
        {hasImages && (
          <div className="quiz-media-col">
            <div className="quiz-media-frame">
              {currentQ.images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  className="quiz-img-btn"
                  onClick={() => setLightboxImg(src)}
                  aria-label="Збільшити ілюстрацію (клавіша Z)"
                >
                  <img
                    src={src}
                    alt={`Офіційна ілюстрація до питання ${currentQ.num}`}
                    fetchPriority={i === 0 ? 'high' : 'auto'}
                  />
                  <span className="zoom-hint">
                    <ZoomIn size={15} aria-hidden="true" />
                    <span>
                      Збільшити<span className="desktop-inline"> (Z)</span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <div className="media-caption font-mono">
              Офіційна ілюстрація ГСЦ МВС · Стор. {currentQ.page} PDF
            </div>
          </div>
        )}

        <div className="quiz-content-col">
          <div className="q-meta-row">
            <span className="pill pill-subtle font-mono">
              Тема {currentQ.topicCode} · №{currentQ.num}
            </span>
            <span className="q-rule-tag">
              <BookOpen size={13} aria-hidden="true" />
              <span>{currentQ.ruleRef}</span>
            </span>
          </div>

          <h2 className="q-stem" id="view-heading" tabIndex={-1}>
            {currentQ.text}
          </h2>

          <div className="options-list" role="radiogroup" aria-label="Варіанти відповідей">
            {currentQ.options.map((optText, idx) => {
              const isSelected = selectedOpt === idx;
              const isCorrectOpt = idx === currentQ.correctIndex;
              let stateCls = '';
              if (isAnswered) {
                if (isCorrectOpt) stateCls = 'is-correct';
                else if (isSelected) stateCls = 'is-wrong';
                else stateCls = 'is-muted';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isAnswered}
                  className={`option-btn ${stateCls}`}
                  onClick={() => handleSelectOption(idx)}
                >
                  <span className="opt-key font-mono" aria-hidden="true">
                    {idx + 1}
                  </span>
                  <span className="opt-text">{optText}</span>
                  <span className="opt-status-icon" aria-hidden="true">
                    {isAnswered && isCorrectOpt && <CheckCircle2 size={20} />}
                    {isAnswered && isSelected && !isCorrectOpt && <XCircle size={20} />}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Instant Feedback & Official Rule Context */}
          {isAnswered && (
            <div
              className={`feedback-banner ${
                selectedOpt === currentQ.correctIndex ? 'is-correct' : 'is-wrong'
              }`}
              role="status"
              aria-live="polite"
            >
              <div className="feedback-head">
                {selectedOpt === currentQ.correctIndex ? (
                  <>
                    <CheckCircle2 size={20} aria-hidden="true" />
                    <strong>Правильна відповідь!</strong>
                  </>
                ) : (
                  <>
                    <XCircle size={20} aria-hidden="true" />
                    <strong>Помилка — правильний варіант №{currentQ.correctIndex + 1}</strong>
                  </>
                )}
              </div>
              <p className="feedback-body">
                {selectedOpt === currentQ.correctIndex
                  ? `Закріплено за нормою: ${currentQ.ruleRef}.`
                  : `Правильно: «${currentQ.options[currentQ.correctIndex]}». Перевірте норму: ${currentQ.ruleRef}. Питання автоматично додано в «Роботу над помилками».`}
              </p>
            </div>
          )}

          {/* Close content col & main stage */}
        </div>
      </section>

      {/* Footer Action Controls (Direct child of .quiz-shell so position:fixed on mobile anchors to true viewport!) */}
      <div className="quiz-footer glass-panel">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={handlePrev}
          disabled={currentIdx === 0}
        >
          <ArrowLeft size={16} />
          <span>Назад</span>
        </button>

        <span className="kbd-hint">
          <Keyboard size={14} aria-hidden="true" />
          <span>1–{currentQ.options.length} відповідь · Enter далі</span>
        </span>

        {currentIdx < questions.length - 1 ? (
          <button
            type="button"
            className={`btn ${isAnswered ? 'btn-primary' : 'btn-secondary'}`}
            onClick={handleNext}
          >
            <span>{isAnswered ? 'Наступне питання' : 'Пропустити'}</span>
            <ArrowRight size={16} />
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setFinishReason('completed');
              setFinished(true);
            }}
          >
            <span>Завершити</span>
            <ShieldCheck size={16} />
          </button>
        )}
      </div>

      {/* Native <dialog> Fullscreen Image Lightbox */}
      <dialog
        ref={lightboxRef}
        className="lightbox-dialog"
        closedby="any"
        aria-label="Збільшена ілюстрація дорожньої ситуації"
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
            <img src={lightboxImg} alt="Детальна ілюстрація питання ПДР" />
          </div>
        )}
      </dialog>

      {/* Native <dialog> Exit Exam Confirmation */}
      <dialog
        ref={exitDialogRef}
        className="modal-dialog"
        aria-labelledby="exit-exam-title"
      >
        <h1 id="exit-exam-title" className="modal-title">
          Перервати поточний іспит?
        </h1>
        <p className="modal-text">
          Ви вже відповіли на {answeredIndices.length} з {questions.length} питань. Прогрес окремих
          відповідей збережеться, але поточну спробу іспиту буде скасовано.
        </p>
        <form method="dialog" className="modal-actions">
          <button type="submit" value="cancel" className="btn btn-secondary" autoFocus>
            Продовжити іспит
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              exitDialogRef.current?.close();
              onExit();
            }}
          >
            Вийти з іспиту
          </button>
        </form>
      </dialog>
    </div>
  );
}
