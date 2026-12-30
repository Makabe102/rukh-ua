import React, { useState, useMemo } from 'react';
import { Search, Play, Eye, EyeOff, Image as ImageIcon, CheckCircle2 } from 'lucide-react';
import { filterQuestionsForCategory } from '../data/pdrReference';

export function SearchView({ allQuestions, category, onStartCustomQuiz }) {
  const [query, setQuery] = useState(() => {
    if (typeof window === 'undefined') return '';
    try {
      return new URLSearchParams(window.location.search).get('q') || '';
    } catch {
      return '';
    }
  });
  const [onlyCat, setOnlyCat] = useState(true);
  const [onlyWithImg, setOnlyWithImg] = useState(false);
  const [revealAnswers, setRevealAnswers] = useState(false);

  const results = useMemo(() => {
    let pool = onlyCat ? filterQuestionsForCategory(allQuestions, category) : allQuestions;
    if (onlyWithImg) pool = pool.filter((q) => q.images?.length > 0);
    const q = query.trim().toLowerCase();
    if (!q) return pool.slice(0, 60);
    return pool.filter(
      (item) =>
        item.text.toLowerCase().includes(q) ||
        item.options.some((o) => o.toLowerCase().includes(q)) ||
        item.ruleRef.toLowerCase().includes(q)
    );
  }, [allQuestions, category, onlyCat, onlyWithImg, query]);

  const displayed = results.slice(0, 60);

  return (
    <div className="view-stack">
      <section className="page-hero glass-panel spotlight-card">
        <div className="page-meta-row">
          <span className="page-meta-pill is-accent font-mono">База питань ГСЦ МВС (наказ № 225)</span>
          <span className="page-meta-pill font-mono">{allQuestions.length.toLocaleString('uk-UA')} питань</span>
        </div>
        <h1 className="page-title" id="view-heading" tabIndex={-1}>
          Миттєвий пошук по базі ПДР
        </h1>
        <p className="page-desc">
          Шукайте будь-яке словосполучення з тестів («обгін», «трамвай», «50 км», «переїзд», «знак»)
          та одразу запускайте персональний тест із знайдених питань.
        </p>

        <div className="search-field">
          <Search size={18} aria-hidden="true" />
          <input
            id="bank-search-input"
            name="bankSearch"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Введіть ключове слово для пошуку..."
            aria-label="Пошук по текстах питань ПДР"
            autoFocus
          />
        </div>

        <div className="search-toolbar">
          <div className="filter-pills">
            <button
              type="button"
              className={`filter-chip ${onlyCat ? 'is-active' : ''}`}
              onClick={() => setOnlyCat((v) => !v)}
            >
              {onlyCat ? `Лише категорія ${category}` : 'Усі 6 категорій'}
            </button>
            <button
              type="button"
              className={`filter-chip ${onlyWithImg ? 'is-active' : ''}`}
              onClick={() => setOnlyWithImg((v) => !v)}
            >
              <ImageIcon size={14} /> Лише з ілюстраціями
            </button>
            <button
              type="button"
              className={`filter-chip ${revealAnswers ? 'is-active' : ''}`}
              onClick={() => setRevealAnswers((v) => !v)}
            >
              {revealAnswers ? <Eye size={14} /> : <EyeOff size={14} />}
              {revealAnswers ? 'Відповіді показано' : 'Показати відповіді'}
            </button>
          </div>

          <div className="search-right-meta">
            <span className="font-mono text-secondary">Знайдено: {results.length}</span>
            {results.length > 0 && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() =>
                  onStartCustomQuiz(
                    results.slice(0, 60),
                    query.trim() ? `Пошук: «${query.trim()}»` : 'Вибірка питань'
                  )
                }
              >
                <Play size={14} />
                <span>Пройти як тест ({Math.min(results.length, 60)})</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="search-results">
        {displayed.map((q, idx) => (
          <article key={q.id} className={`search-card glass-panel ${idx >= 6 ? 'defer-card' : ''}`}>
            <div className="search-card-head">
              <span className="pill font-mono">
                Тема {q.topicCode} · №{q.num} · Стор. {q.page}
              </span>
              <span className="review-ref">{q.ruleRef}</span>
            </div>
            <div className="search-card-body">
              {q.images?.length > 0 && (
                <div className="search-thumb">
                  <img
                    src={q.images[0]}
                    alt="Ілюстрація питання"
                    width={140}
                    height={100}
                    loading="lazy"
                  />
                </div>
              )}
              <div className="search-card-text">
                <h3>{q.text}</h3>
                <ul className="search-opts">
                  {q.options.map((o, i) => {
                    const isRight = revealAnswers && i === q.correctIndex;
                    return (
                      <li key={i} className={isRight ? 'is-right' : ''}>
                        <span className="font-mono">{i + 1})</span> {o}
                        {isRight && <CheckCircle2 size={15} className="inline-icon-emerald" />}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </article>
        ))}
        {results.length === 0 && (
          <div className="empty-card glass-panel">
            <h3>Нічого не знайдено за запитом «{query}»</h3>
            <p>Спробуйте інше ключове слово або вимкніть фільтр категорії.</p>
          </div>
        )}
      </section>
    </div>
  );
}
