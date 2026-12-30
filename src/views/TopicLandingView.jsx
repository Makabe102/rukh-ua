import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Play,
  ShieldCheck,
  BookOpen,
  Eye,
  EyeOff,
  CheckCircle2,
  Image as ImageIcon,
} from 'lucide-react';

export function topicCodeToSlug(code) {
  return String(code || '').trim().replace(/\./g, '-').toLowerCase();
}

export function TopicLandingView({
  topicSlug,
  topics,
  allQuestions,
  progress,
  onStartTopic,
  onStartOfficialExam,
  onOpenTopicPage,
  onNavigate,
}) {
  const [revealedIds, setRevealedIds] = useState({});

  const topicIndex = useMemo(
    () => topics.findIndex((t) => topicCodeToSlug(t.code) === topicSlug),
    [topics, topicSlug]
  );
  const topic = topicIndex >= 0 ? topics[topicIndex] : null;

  const topicQuestions = useMemo(() => {
    if (!topic) return [];
    return allQuestions.filter((q) => q.topicId === topic.id);
  }, [allQuestions, topic]);

  const stats = useMemo(() => {
    let solved = 0;
    let mistakes = 0;
    let withImages = 0;
    for (const q of topicQuestions) {
      if (q.images?.length) withImages++;
      const p = progress[q.id];
      if (p?.attempts > 0) solved++;
      if (p?.lastWrong) mistakes++;
    }
    return { solved, mistakes, withImages };
  }, [topicQuestions, progress]);

  if (!topic) {
    return (
      <div className="view-stack">
        <section className="page-hero glass-panel">
          <h1 className="page-title" id="view-heading" tabIndex={-1}>
            Тему не знайдено
          </h1>
          <p className="page-desc">
            Перевірте посилання або оберіть потрібний розділ ПДР України зі списку всіх 65 тем.
          </p>
          <div className="stage-actions">
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('topics')}>
              Усі 65 тем ПДР
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate('dashboard')}>
              На головну
            </button>
          </div>
        </section>
      </div>
    );
  }

  const prevTopic = topicIndex > 0 ? topics[topicIndex - 1] : null;
  const nextTopic = topicIndex < topics.length - 1 ? topics[topicIndex + 1] : null;
  const sampleQs = topicQuestions.slice(0, 6);
  const unsolved = topicQuestions.filter((q) => !progress[q.id]?.attempts);

  const toggleReveal = (id) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="view-stack topic-landing-view">
      <nav className="seo-breadcrumbs" aria-label="Навігація">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('dashboard');
          }}
        >
          Головна
        </a>
        <span aria-hidden="true">/</span>
        <a
          href="/topics"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('topics');
          }}
        >
          Теми ПДР
        </a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Тема {topic.code}</span>
      </nav>

      <section className="page-hero glass-panel spotlight-card">
        <div className="page-meta-row">
          <span className="page-meta-pill is-accent font-mono">Розділ {topic.code}</span>
          <span className="page-meta-pill font-mono">{topicQuestions.length} питань</span>
          {stats.withImages > 0 && (
            <span className="page-meta-pill font-mono">
              <ImageIcon size={13} aria-hidden="true" /> {stats.withImages} ілюстрацій
            </span>
          )}
          <span className="page-meta-pill font-mono">
            Категорії: {(topic.categories || []).slice(0, 6).join(', ')}
            {(topic.categories || []).length > 6 ? ' та ін.' : ''}
          </span>
        </div>

        <h1 className="page-title" id="view-heading" tabIndex={-1}>
          Тести ПДР — Тема {topic.code}: {topic.shortTitle}
        </h1>

        <p className="page-desc">
          {topic.ruleRef}. Проходьте всі {topicQuestions.length} актуальних питань теми онлайн
          безкоштовно — із миттєвим поясненням, оригінальними ілюстраціями та збереженням прогресу.
        </p>

        <div className="topic-landing-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              onStartTopic(topic, topicQuestions, `Тема ${topic.code}: ${topic.shortTitle}`)
            }
          >
            <Play size={16} aria-hidden="true" />
            <span>Почати тест по темі ({topicQuestions.length} пит.)</span>
          </button>

          {unsolved.length > 0 && unsolved.length < topicQuestions.length && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() =>
                onStartTopic(topic, unsolved, `Тема ${topic.code} (нові): ${topic.shortTitle}`)
              }
            >
              <span>Лише непройдені ({unsolved.length})</span>
            </button>
          )}

          <button type="button" className="btn btn-secondary" onClick={onStartOfficialExam}>
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Іспит як у ГСЦ (20 пит.)</span>
          </button>
        </div>
      </section>

      {/* Real Sample Questions Preview (genuine utility + semantic richness for search) */}
      {sampleQs.length > 0 && (
        <section className="glass-panel topic-preview-panel">
          <div className="section-head">
            <h2>
              <BookOpen size={18} className="inline-icon-amber" aria-hidden="true" /> Приклади
              питань теми {topic.code}
            </h2>
            <span className="font-mono text-secondary">
              Показано {sampleQs.length} з {topicQuestions.length}
            </span>
          </div>

          <div className="topic-sample-list">
            {sampleQs.map((q) => {
              const isOpen = Boolean(revealedIds[q.id]);
              return (
                <article key={q.id} className="topic-sample-card">
                  <div className="topic-sample-head">
                    <span className="pill pill-subtle font-mono">
                      Питання №{q.num} · Стор. {q.page}
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => toggleReveal(q.id)}
                    >
                      {isOpen ? <EyeOff size={14} /> : <Eye size={14} />}
                      <span>{isOpen ? 'Сховати відповідь' : 'Показати відповідь'}</span>
                    </button>
                  </div>

                  <h3 className="topic-sample-q">{q.text}</h3>

                  <ol className="topic-sample-opts">
                    {q.options.map((opt, oi) => {
                      const isCorrect = isOpen && oi === q.correct;
                      return (
                        <li key={oi} className={isCorrect ? 'is-correct' : ''}>
                          {isCorrect && <CheckCircle2 size={14} aria-hidden="true" />}
                          <span>{opt}</span>
                        </li>
                      );
                    })}
                  </ol>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Crawlable Prev / Next Topic Navigation */}
      <nav className="topic-pager" aria-label="Сусідні теми ПДР">
        {prevTopic ? (
          <a
            href={`/tema/${topicCodeToSlug(prevTopic.code)}`}
            className="topic-pager-link glass-panel"
            onClick={(e) => {
              e.preventDefault();
              onOpenTopicPage(topicCodeToSlug(prevTopic.code));
            }}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <div>
              <span className="font-mono">Попередня тема · {prevTopic.code}</span>
              <strong>{prevTopic.shortTitle}</strong>
            </div>
          </a>
        ) : (
          <span />
        )}

        {nextTopic && (
          <a
            href={`/tema/${topicCodeToSlug(nextTopic.code)}`}
            className="topic-pager-link glass-panel is-next"
            onClick={(e) => {
              e.preventDefault();
              onOpenTopicPage(topicCodeToSlug(nextTopic.code));
            }}
          >
            <div>
              <span className="font-mono">Наступна тема · {nextTopic.code}</span>
              <strong>{nextTopic.shortTitle}</strong>
            </div>
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        )}
      </nav>
    </div>
  );
}
