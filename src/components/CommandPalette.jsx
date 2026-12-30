import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  ShieldCheck,
  Sparkles,
  BookOpen,
  Compass,
  FileText,
  BarChart3,
  AlertTriangle,
  Infinity as InfinityIcon,
  Sun,
  Moon,
  Settings,
  ArrowRight,
  CornerDownLeft,
  X,
} from 'lucide-react';
import { DRIVING_CATEGORIES, filterTopicsForCategory } from '../data/pdrReference';

/**
 * Linear / Raycast-grade Instant Command Palette (Ctrl+K / ⌘K).
 * Lets drivers jump to Official Exam, switch category, open any of 65 PДР topics,
 * toggle theme, or search 2 332 questions without touching the mouse.
 */
export function CommandPalette({
  open,
  onClose,
  category,
  topics,
  telemetry,
  resolvedTheme,
  onSelectCategory,
  onNavigate,
  onStartOfficialExam,
  onStartSmartMix,
  onStartMarathon,
  onStartMistakes,
  onStartTopic,
  onToggleTheme,
  onOpenSettings,
  allQuestions,
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const catTopics = useMemo(
    () => filterTopicsForCategory(topics || [], category),
    [topics, category]
  );

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();

    const coreActions = [
      {
        id: 'act-exam',
        group: 'Швидкі дії',
        label: 'Офіційний іспит ГСЦ (20 пит. · 20 хв)',
        hint: 'ТСЦ МВС',
        icon: ShieldCheck,
        accent: 'amber',
        run: () => onStartOfficialExam(),
      },
      {
        id: 'act-smart',
        group: 'Швидкі дії',
        label: 'Розумне тренування',
        hint: 'Адаптивний мікс',
        icon: Sparkles,
        accent: 'cyan',
        run: () => onStartSmartMix(),
      },
      {
        id: 'act-regulator',
        group: 'Швидкі дії',
        label: 'Тренажер регулювальника (п. 8.8 ПДР)',
        hint: 'Жести і фото',
        icon: Compass,
        accent: 'amber',
        run: () => onNavigate('regulator'),
      },
      {
        id: 'act-marathon',
        group: 'Швидкі дії',
        label: `Марафон по категорії ${category}`,
        hint: `${telemetry?.total || 0} пит.`,
        icon: InfinityIcon,
        accent: 'emerald',
        run: () => onStartMarathon(),
      },
      ...(telemetry?.mistakes > 0
        ? [
            {
              id: 'act-mistakes',
              group: 'Швидкі дії',
              label: `Робота над помилками (${telemetry.mistakes})`,
              hint: 'Виправити',
              icon: AlertTriangle,
              accent: 'crimson',
              run: () => onStartMistakes(),
            },
          ]
        : []),
      {
        id: 'act-cheatsheet',
        group: 'Навігація',
        label: 'Шпаргалка «Ключові цифри ПДР»',
        hint: 'Швидкості й метри',
        icon: FileText,
        accent: 'emerald',
        run: () => onNavigate('cheatsheet'),
      },
      {
        id: 'act-analytics',
        group: 'Навігація',
        label: 'Аналітика та теплова карта тем',
        hint: telemetry?.readinessDisplay || '',
        icon: BarChart3,
        accent: 'cyan',
        run: () => onNavigate('analytics'),
      },
      {
        id: 'act-search',
        group: 'Навігація',
        label: 'Повний пошук по базі PDF (2 332 питання)',
        hint: 'Уся база',
        icon: Search,
        accent: 'cyan',
        run: () => onNavigate('search'),
      },
      {
        id: 'act-theme',
        group: 'Система',
        label: resolvedTheme === 'dark' ? 'Увімкнути світлу тему (День)' : 'Увімкнути темну тему (Ніч)',
        hint: 'Тема',
        icon: resolvedTheme === 'dark' ? Sun : Moon,
        accent: 'amber',
        run: () => onToggleTheme(),
      },
      {
        id: 'act-settings',
        group: 'Система',
        label: 'Налаштування фону, звуку та кокпіту',
        hint: 'Відео / YouTube',
        icon: Settings,
        accent: 'muted',
        run: () => onOpenSettings(),
      },
    ];

    const catItems = DRIVING_CATEGORIES.map((c) => ({
      id: `cat-${c.id}`,
      group: 'Категорії',
      label: `Категорія ${c.code} — ${c.name}`,
      hint: c.id === category ? 'Активна' : c.age,
      icon: ArrowRight,
      accent: c.id === category ? 'emerald' : 'muted',
      run: () => onSelectCategory(c.id),
    }));

    const topicItems = catTopics.map((t) => ({
      id: `topic-${t.id}`,
      group: 'Розділи ПДР',
      label: `${t.code} · ${t.shortTitle}`,
      hint: 'Почати тему',
      icon: BookOpen,
      accent: 'cyan',
      run: () => {
        const qs = (allQuestions || []).filter((item) => item.topicId === t.id);
        onStartTopic(t, qs, `Тема ${t.code}: ${t.shortTitle}`);
      },
    }));

    if (!q) {
      return [...coreActions.slice(0, 7), ...catItems.slice(0, 3), ...topicItems.slice(0, 4)];
    }

    const combined = [...coreActions, ...catItems, ...topicItems];
    return combined
      .filter(
        (it) =>
          it.label.toLowerCase().includes(q) ||
          it.hint.toLowerCase().includes(q) ||
          it.group.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [
    query,
    category,
    catTopics,
    telemetry,
    resolvedTheme,
    allQuestions,
    onStartOfficialExam,
    onStartSmartMix,
    onStartMarathon,
    onStartMistakes,
    onNavigate,
    onToggleTheme,
    onOpenSettings,
    onSelectCategory,
    onStartTopic,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault();
        const item = items[activeIndex];
        onClose();
        item.run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, items, activeIndex, onClose]);

  useEffect(() => {
    const activeEl = listRef.current?.querySelector('.cmd-item.is-active');
    if (activeEl) activeEl.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!open) return null;

  return (
    <div
      className="cmd-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Швидкий пошук команд і розділів ПДР"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmd-panel">
        <div className="cmd-input-row">
          <Search size={18} className="cmd-search-ic" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            className="cmd-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Іспит, регулювальник, тема ПДР, категорія або тема..."
            aria-label="Введіть команду або назву розділу ПДР"
          />
          <button
            type="button"
            className="cmd-close-btn"
            onClick={onClose}
            aria-label="Закрити швидке меню"
          >
            <X size={16} />
          </button>
        </div>

        <div className="cmd-list" ref={listRef} role="listbox">
          {items.length === 0 ? (
            <div className="cmd-empty">
              <span>Нічого не знайдено для «{query}»</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  onClose();
                  onNavigate('search');
                }}
              >
                Шукати в базі 2 332 питань
              </button>
            </div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const showGroup = idx === 0 || items[idx - 1].group !== item.group;
              return (
                <React.Fragment key={item.id}>
                  {showGroup && <div className="cmd-group-label">{item.group}</div>}
                  <button
                    type="button"
                    role="option"
                    aria-selected={idx === activeIndex}
                    className={`cmd-item ${idx === activeIndex ? 'is-active' : ''}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      onClose();
                      item.run();
                    }}
                  >
                    <span className={`cmd-item-ic is-${item.accent}`} aria-hidden="true">
                      <Icon size={16} />
                    </span>
                    <span className="cmd-item-label">{item.label}</span>
                    {item.hint && <span className="cmd-item-hint font-mono">{item.hint}</span>}
                    {idx === activeIndex && (
                      <CornerDownLeft size={14} className="cmd-enter-ic" aria-hidden="true" />
                    )}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        <div className="cmd-footer font-mono">
          <span>↑↓ Навігація</span>
          <span>↵ Відкрити</span>
          <span>Esc Закрити</span>
        </div>
      </div>
    </div>
  );
}
