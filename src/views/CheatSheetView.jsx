import React, { useState } from 'react';
import { CHEATSHEET_SECTIONS } from '../data/pdrReference';

export function CheatSheetView() {
  const [activeId, setActiveId] = useState('all');

  const visible =
    activeId === 'all'
      ? CHEATSHEET_SECTIONS
      : CHEATSHEET_SECTIONS.filter((s) => s.id === activeId);

  return (
    <div className="view-stack">
      <section className="page-hero glass-panel spotlight-card">
        <div className="page-meta-row">
          <span className="page-meta-pill is-accent font-mono">ТСЦ МВС · 5 хв до іспиту</span>
          <span className="page-meta-pill font-mono">{CHEATSHEET_SECTIONS.length} блоків</span>
        </div>
        <h1 className="page-title" id="view-heading" tabIndex={-1}>
          Шпаргалка «Ключові цифри ПДР»
        </h1>
        <p className="page-desc">
          Найчастіші числові пастки теоретичного іспиту: обмеження швидкості, метри заборони зупинки
          й стоянки, вимоги до шин та золоті правила домедичної допомоги.
        </p>

        <div className="filter-pills">
          <button
            type="button"
            className={`filter-chip ${activeId === 'all' ? 'is-active' : ''}`}
            onClick={() => setActiveId('all')}
          >
            Усі блоки
          </button>
          {CHEATSHEET_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              className={`filter-chip ${activeId === sec.id ? 'is-active' : ''}`}
              onClick={() => setActiveId(sec.id)}
            >
              {sec.title}
            </button>
          ))}
        </div>
      </section>

      <div className="cheat-grid">
        {visible.map((sec) => (
          <section key={sec.id} className={`cheat-card glass-panel spotlight-card accent-${sec.accent}`}>
            <div className="cheat-card-head">
              <h2>{sec.title}</h2>
              <span className="pill font-mono">{sec.badge}</span>
            </div>
            <div className="cheat-rows">
              {sec.items.map((it, idx) => (
                <div key={idx} className="cheat-row">
                  <span className="cheat-val font-mono">{it.value}</span>
                  <span className="cheat-lbl">{it.label}</span>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
