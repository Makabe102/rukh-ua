import React from 'react';
import { Play, ShieldCheck, BookOpen, ArrowRight, CheckCircle2 } from 'lucide-react';
import { SEO_GUIDES, SEO_GUIDE_LIST } from '../data/seoGuides';

export function GuideLandingView({
  guideSlug,
  topics,
  allQuestions,
  onStartOfficialExam,
  onStartSmartMix,
  onStartTopic,
  onOpenTopicPage,
  onOpenGuidePage,
  onNavigate,
}) {
  const guide = SEO_GUIDES[guideSlug];

  if (!guide) {
    return (
      <div className="view-stack">
        <section className="page-hero glass-panel">
          <h1 className="page-title" id="view-heading" tabIndex={-1}>
            Розділ не знайдено
          </h1>
          <div className="stage-actions">
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('dashboard')}>
              На головну РУХ ПДР
            </button>
          </div>
        </section>
      </div>
    );
  }

  const runAction = (action) => {
    if (action === 'exam') return onStartOfficialExam();
    if (action === 'smart') return onStartSmartMix();
    if (action === 'cheatsheet') return onNavigate('cheatsheet');
    if (action === 'topics') return onNavigate('topics');
    if (action.startsWith('topic:')) {
      const code = action.slice(6);
      const t = topics.find((item) => String(item.code) === code);
      if (t) {
        const qs = allQuestions.filter((q) => q.topicId === t.id);
        return onStartTopic(t, qs, `Тема ${t.code}: ${t.shortTitle}`);
      }
      return onNavigate('topics');
    }
    if (action.startsWith('search:')) {
      const q = action.slice(7);
      try {
        window.history.pushState({}, '', `/search?q=${encodeURIComponent(q)}`);
      } catch {}
      return onNavigate('search');
    }
    return onNavigate('dashboard');
  };

  return (
    <div className="view-stack guide-landing-view">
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
        <span aria-current="page">{guide.h1}</span>
      </nav>

      <section className="page-hero glass-panel spotlight-card">
        <div className="page-meta-row">
          <span className="page-meta-pill is-accent font-mono">{guide.badge}</span>
          <span className="page-meta-pill font-mono">100% Безкоштовно</span>
        </div>

        <h1 className="page-title" id="view-heading" tabIndex={-1}>
          {guide.h1}
        </h1>
        <p className="page-desc">{guide.lead}</p>

        <div className="guide-facts-grid">
          {guide.facts.map((f, idx) => (
            <div key={idx} className="guide-fact-cell">
              <strong className="font-mono">{f.value}</strong>
              <span>{f.label}</span>
            </div>
          ))}
        </div>

        <div className="topic-landing-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => runAction(guide.ctaPrimary.action)}
          >
            <Play size={16} aria-hidden="true" />
            <span>{guide.ctaPrimary.label}</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => runAction(guide.ctaSecondary.action)}
          >
            <ShieldCheck size={16} aria-hidden="true" />
            <span>{guide.ctaSecondary.label}</span>
          </button>
        </div>
      </section>

      <article className="legal-doc glass-panel">
        {guide.sections.map((sec, idx) => (
          <section key={idx} className="legal-section">
            <h2>{sec.heading}</h2>
            {sec.paragraphs?.map((p, pi) => (
              <p key={pi}>{p}</p>
            ))}
            {sec.bullets && (
              <ul className="legal-list">
                {sec.bullets.map((b, bi) => (
                  <li key={bi}>{b}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        {guide.faqs?.length > 0 && (
          <section className="legal-section">
            <h2>Часті питання</h2>
            <div className="faq-list">
              {guide.faqs.map((item, fi) => (
                <details key={fi} className="faq-item" open={fi === 0}>
                  <summary className="faq-q">{item.q}</summary>
                  <p className="faq-a">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}
      </article>

      <section className="seo-hub-card glass-panel">
        <div className="seo-hub-group">
          <span className="seo-hub-label font-mono">Пов’язані теми та довідники</span>
          <div className="seo-hub-pills">
            {guide.relatedTopics.map((slug) => {
              const t = topics.find(
                (item) => String(item.code).replace(/\./g, '-').toLowerCase() === slug
              );
              if (!t) return null;
              return (
                <a
                  key={slug}
                  href={`/tema/${slug}`}
                  className="seo-hub-link"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenTopicPage(slug);
                  }}
                >
                  <BookOpen size={13} style={{ marginRight: 6 }} aria-hidden="true" />
                  Тема {t.code}: {t.shortTitle}
                </a>
              );
            })}
            {SEO_GUIDE_LIST.filter((g) => g.slug !== guide.slug).map((g) => (
              <a
                key={g.slug}
                href={g.path}
                className="seo-hub-link is-all"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenGuidePage(g.slug);
                }}
              >
                <CheckCircle2 size={13} style={{ marginRight: 6 }} aria-hidden="true" />
                {g.h1} <ArrowRight size={13} style={{ marginLeft: 4 }} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
