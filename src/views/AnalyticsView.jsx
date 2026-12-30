import React, { useMemo } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Play,
  Flame,
  Target,
  CheckCircle2,
} from 'lucide-react';
import { DRIVING_CATEGORIES, filterTopicsForCategory } from '../data/pdrReference';
import { formatTimeMMSS } from '../utils/examBuilder';
import { ReadinessGauge } from '../components/ReadinessGauge';

export function AnalyticsView({
  allQuestions,
  topics,
  category,
  progress,
  examHistory,
  telemetry,
  streak,
  onStartTopic,
}) {
  const activeCat = DRIVING_CATEGORIES.find((c) => c.id === category) || DRIVING_CATEGORIES[0];

  // Topic Mastery Heatmap (weakest first!)
  const topicHeatmap = useMemo(() => {
    const catTopics = filterTopicsForCategory(topics, category);
    return catTopics
      .map((t) => {
        const qs = allQuestions.filter((q) => q.topicId === t.id);
        let solved = 0;
        let correct = 0;
        let attempts = 0;
        let mistakes = 0;
        for (const q of qs) {
          const p = progress[q.id];
          if (p && p.attempts > 0) {
            solved++;
            correct += p.correct;
            attempts += p.attempts;
            if (p.lastWrong) mistakes++;
          }
        }
        const acc = attempts ? Math.round((correct / attempts) * 100) : null;
        const cov = qs.length ? Math.round((solved / qs.length) * 100) : 0;
        return { ...t, qs, solved, mistakes, acc, cov };
      })
      .sort((a, b) => {
        // Put topics with mistakes or low accuracy at the top
        if (b.mistakes !== a.mistakes) return b.mistakes - a.mistakes;
        return (a.acc ?? 101) - (b.acc ?? 101);
      });
  }, [topics, allQuestions, category, progress]);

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
    <div className="view-stack">
      <section className="page-hero glass-panel spotlight-card">
        <div className="analytics-hero-flex">
          <div className="analytics-hero-copy">
            <div className="page-meta-row">
              <span className="page-meta-pill is-accent font-mono">Категорія {activeCat.code}</span>
              <span className="page-meta-pill font-mono">80% база + 20% іспити</span>
            </div>
            <h1 className="page-title" id="view-heading" tabIndex={-1}>
              Аналітика підготовки до іспиту
            </h1>
            <p className="page-desc">
              Відстежуйте індекс готовності, слабкі розділи та історію тренувальних спроб. Прогрес
              автоматично синхронізується з вашим Google-акаунтом на всіх пристроях.
            </p>
          </div>

          <div className="analytics-hero-dial">
            <ReadinessGauge
              readinessPct={telemetry.readinessPct}
              readinessDisplay={telemetry.readinessDisplay}
              questionsPct={telemetry.questionsPct}
              examBonusUnlocked={telemetry.examBonusUnlocked}
              label={readinessLabel}
              size="lg"
            />
          </div>
        </div>
      </section>

      {/* Summary KPI Cards — Transparent 80% Category Mastery + 20% 3x Exam Bonus */}
      <section className="kpi-grid">
        <div className="kpi-card glass-panel">
          <div className="kpi-head">
            <span>Готовність ({activeCat.code})</span>
            <Target size={18} className="inline-icon-amber" />
          </div>
          <div className="kpi-val font-mono">{telemetry.readinessDisplay}</div>
          <span className="kpi-sub">
            База {telemetry.questionsPctDisplay}/80% · Іспит +{telemetry.examBonusPct}%
          </span>
        </div>
        <div className="kpi-card glass-panel">
          <div className="kpi-head">
            <span>Зараховано питань (до 80%)</span>
            <CheckCircle2 size={18} className="inline-icon-emerald" />
          </div>
          <div className="kpi-val font-mono">
            {telemetry.mastered}
            <small>/{telemetry.total}</small>
          </div>
          <span className="kpi-sub">
            Лише актуально правильні · Помилка скидає питання ({telemetry.mistakes} пом.)
          </span>
        </div>
        <div className="kpi-card glass-panel">
          <div className="kpi-head">
            <span>3 іспити підряд (+20%)</span>
            <ShieldCheck
              size={18}
              className={telemetry.examBonusUnlocked ? 'inline-icon-emerald' : 'inline-icon-cyan'}
            />
          </div>
          <div className="kpi-val font-mono">
            {Math.min(3, telemetry.examPassStreak)}
            <small>/3</small>
          </div>
          <span className="kpi-sub">
            {telemetry.examBonusUnlocked
              ? 'Бонус +20% активовано!'
              : `Складіть ще ${3 - Math.min(3, telemetry.examPassStreak)} симулятори іспиту ${activeCat.code} підряд`}
          </span>
        </div>
        <div className="kpi-card glass-panel">
          <div className="kpi-head">
            <span>Точність і серія</span>
            <Flame size={18} className="inline-icon-amber" />
          </div>
          <div className="kpi-val font-mono">{telemetry.accuracyPct}%</div>
          <span className="kpi-sub">
            Серія: {streak.count || 0} дн. · Сьогодні: {streak.solvedToday || 0} · Скидання через 7 дн. без візиту
          </span>
        </div>
      </section>

      {/* Exam History Log */}
      <section className="glass-panel analytics-panel">
        <div className="section-head">
          <h2>Історія екзаменаційних спроб</h2>
          <span className="font-mono text-secondary">{examHistory.length} записів</span>
        </div>
        {examHistory.length === 0 ? (
          <p className="empty-inline">
            Поки що немає завершених іспитів. Запустіть «Іспит як у ГСЦ» з головної панелі!
          </p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Режим</th>
                  <th>Категорія</th>
                  <th>Результат</th>
                  <th>Час</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                {examHistory.slice(0, 15).map((ex) => (
                  <tr key={ex.id}>
                    <td className="font-mono">
                      {new Date(ex.date).toLocaleDateString('uk-UA', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td>
                      {ex.mode === 'exam'
                        ? 'Симулятор іспиту'
                        : ex.mode === 'instructor'
                        ? 'Іспит викладача'
                        : 'Тренування'}
                    </td>
                    <td className="font-mono">{ex.category}</td>
                    <td className="font-mono">
                      {ex.correct}/{ex.total} ({ex.wrong} пом.)
                    </td>
                    <td className="font-mono">{formatTimeMMSS(ex.durationSec)}</td>
                    <td>
                      <span className={`pill ${ex.passed ? 'pill-emerald' : 'pill-crimson'}`}>
                        {ex.passed ? (
                          <>
                            <ShieldCheck size={13} /> Складено
                          </>
                        ) : (
                          <>
                            <ShieldAlert size={13} /> Не складено
                          </>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Topic Weak-Spot Heatmap */}
      <section className="glass-panel analytics-panel">
        <div className="section-head">
          <div>
            <h2>Теплова карта тем (слабкі місця зверху)</h2>
            <p className="page-desc">Натисніть «Тренувати», щоб миттєво пропрацювати проблемний розділ.</p>
          </div>
        </div>
        <div className="heatmap-list">
          {topicHeatmap.map((t) => (
            <div key={t.id} className="heatmap-row">
              <div className="heatmap-info">
                <span className="topic-code font-mono">{t.code}</span>
                <div>
                  <div className="heatmap-title">{t.shortTitle}</div>
                  <div className="heatmap-sub font-mono">
                    Пройдено {t.solved}/{t.qs.length} · Точність:{' '}
                    {t.acc !== null ? `${t.acc}%` : '—'} · Помилок: {t.mistakes}
                  </div>
                </div>
              </div>
              <div className="heatmap-right">
                <div className="mini-bar heatmap-bar">
                  <div
                    className={`mini-bar-fill ${
                      t.mistakes > 0 ? 'is-crimson' : t.cov === 100 ? 'is-emerald' : ''
                    }`}
                    style={{ width: `${t.cov}%` }}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onStartTopic(t, t.qs, `Тема ${t.code}: ${t.shortTitle}`)}
                >
                  <Play size={13} /> Тренувати
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
