import React, { useState, useMemo } from 'react';
import { Search, Play, AlertTriangle, CheckCircle2, Layers } from 'lucide-react';
import { DRIVING_CATEGORIES, filterTopicsForCategory } from '../data/pdrReference';

export function TopicsView({
  topics,
  allQuestions,
  category,
  progress,
  onStartTopic,
  onOpenTopicPage,
}) {
  const [query, setQuery] = useState('');
  const [showAll65, setShowAll65] = useState(false);

  const activeCat = DRIVING_CATEGORIES.find((c) => c.id === category) || DRIVING_CATEGORIES[0];

  const visibleTopics = useMemo(() => {
    const base = showAll65 ? topics : filterTopicsForCategory(topics, category);
    const q = query.trim().toLowerCase();
    const filtered = q
      ? base.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.code.toLowerCase().includes(q) ||
            (t.ruleRef || '').toLowerCase().includes(q)
        )
      : base;

    return filtered.map((t) => {
      const qs = allQuestions.filter((item) => item.topicId === t.id);
      let solved = 0;
      let correct = 0;
      let attempts = 0;
      let mistakes = 0;
      for (const item of qs) {
        const p = progress[item.id];
        if (p && p.attempts > 0) {
          solved++;
          correct += p.correct;
          attempts += p.attempts;
          if (p.lastWrong) mistakes++;
        }
      }
      const pct = qs.length ? Math.round((solved / qs.length) * 100) : 0;
      const acc = attempts ? Math.round((correct / attempts) * 100) : 0;
      return { ...t, qs, solved, mistakes, pct, acc };
    });
  }, [topics, allQuestions, category, progress, query, showAll65]);

  return (
    <div className="view-stack">
      <section className="page-hero glass-panel spotlight-card">
        <div className="page-hero-top">
          <div>
            <div className="page-meta-row">
              <span className="page-meta-pill is-accent font-mono">Категорія {activeCat.code}</span>
              <span className="page-meta-pill font-mono">{visibleTopics.length} розділів</span>
            </div>
            <h1 className="page-title" id="view-heading" tabIndex={-1}>
              Усі розділи ПДР
            </h1>
            <p className="page-desc">
              Вивчайте правила послідовно розділ за розділом або тренуйте лише непройдені чи
              помилкові питання в межах обраної теми.
            </p>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${showAll65 ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShowAll65((v) => !v)}
          >
            <Layers size={15} />
            <span>{showAll65 ? 'Показано всі 65 тем' : `Показати всі 65 тем`}</span>
          </button>
        </div>

        <div className="search-field">
          <Search size={18} aria-hidden="true" />
          <input
            id="topics-search-input"
            name="topicsSearch"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Фільтрувати теми (наприклад: знаки, обгін, перехресть, медицина)..."
            aria-label="Пошук теми ПДР"
          />
        </div>
      </section>

      <section className="topics-grid">
        {visibleTopics.map((t, index) => {
          const unsolved = t.qs.filter((q) => !progress[q.id]?.attempts);
          const mistakeQs = t.qs.filter((q) => progress[q.id]?.lastWrong);
          const isSpecial = parseInt(t.code.split('.')[0], 10) >= 40;

          return (
            <article
              key={t.id}
              className={`topic-card glass-panel spotlight-card ${index >= 6 ? 'defer-card' : ''}`}
            >
              <div className="topic-card-top">
                <span className={`topic-code font-mono ${isSpecial ? 'is-special' : ''}`}>
                  {t.code}
                </span>
                <div className="topic-badges">
                  <span className="pill font-mono">{t.qs.length} пит.</span>
                  {t.pct === 100 && t.mistakes === 0 && (
                    <span className="pill pill-emerald">
                      <CheckCircle2 size={13} /> Засвоєно
                    </span>
                  )}
                </div>
              </div>

              <h2 className="topic-title">
                <a
                  href={`/tema/${String(t.code).replace(/\./g, '-').toLowerCase()}`}
                  className="topic-title-link"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenTopicPage?.(String(t.code).replace(/\./g, '-').toLowerCase());
                  }}
                >
                  {t.shortTitle}
                </a>
              </h2>

              <div className="topic-progress-wrap">
                <div className="topic-progress-row font-mono">
                  <span>
                    Пройдено: {t.solved}/{t.qs.length} ({t.pct}%)
                  </span>
                  {t.solved > 0 && <span>Точність: {t.acc}%</span>}
                </div>
                <div className="mini-bar">
                  <div
                    className={`mini-bar-fill ${t.pct === 100 ? 'is-emerald' : ''}`}
                    style={{ width: `${t.pct}%` }}
                  />
                </div>
              </div>

              <div className="topic-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onStartTopic(t, t.qs, `Тема ${t.code}: ${t.shortTitle}`)}
                >
                  <Play size={14} />
                  <span>Вивчати все</span>
                </button>

                {unsolved.length > 0 && unsolved.length < t.qs.length && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      onStartTopic(t, unsolved, `Тема ${t.code} (нові): ${t.shortTitle}`)
                    }
                  >
                    <span>Нові ({unsolved.length})</span>
                  </button>
                )}

                {mistakeQs.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-danger-soft btn-sm"
                    onClick={() =>
                      onStartTopic(t, mistakeQs, `Помилки теми ${t.code}`)
                    }
                  >
                    <AlertTriangle size={14} />
                    <span>{mistakeQs.length}</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
