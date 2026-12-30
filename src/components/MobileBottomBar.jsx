import React, { useEffect } from 'react';
import {
  Home,
  BookOpen,
  ShieldCheck,
  Shield,
  SlidersHorizontal,
  Compass,
  FileText,
  Search,
  BarChart3,
  AlertTriangle,
  Bookmark,
  Zap,
  Award,
  Settings,
  Sun,
  Moon,
  Check,
  X,
  ChevronRight,
  Motorbike,
  Car,
  Truck,
  Bus,
  Caravan,
  TramFront,
} from 'lucide-react';
import { DRIVING_CATEGORIES } from '../data/pdrReference';
import { GoogleLogoSvg } from './AccountModal';

const SHEET_CATEGORY_ICONS = {
  A: Motorbike,
  B: Car,
  C: Truck,
  D: Bus,
  E: Caravan,
  T: TramFront,
};

export function MobileBottomBar({
  view,
  category,
  telemetry,
  profile,
  syncStatus,
  moreOpen,
  catSheetOpen,
  onSetMoreOpen,
  onSetCatSheetOpen,
  onSelectCategory,
  onNavigate,
  onStartOfficialExam,
  onStartInstructorExam,
  onStartExpress20,
  onStartMistakes,
  onStartBookmarks,
  onOpenAccount,
  onOpenSettings,
  theme,
  onToggleTheme,
}) {
  // Lock body scroll while a mobile bottom sheet is open
  useEffect(() => {
    const anyOpen = moreOpen || catSheetOpen;
    if (!anyOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onSetMoreOpen(false);
        onSetCatSheetOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moreOpen, catSheetOpen, onSetMoreOpen, onSetCatSheetOpen]);

  const isMoreSectionActive =
    view === 'regulator' || view === 'cheatsheet' || view === 'search' || view === 'admin';

  const closeAll = () => {
    onSetMoreOpen(false);
    onSetCatSheetOpen(false);
  };

  const go = (target) => {
    closeAll();
    onNavigate(target);
  };

  return (
    <>
      {/* Native Floating iOS-Style Bottom Dock (hidden automatically during active Quiz or Blocked screen) */}
      {view !== 'quiz' && !profile?.isBlocked && (
        <nav className="m-bottom-dock mobile-only" aria-label="Мобільна навігація">
          <div className="m-dock-inner">
            <button
              type="button"
              className={`m-dock-tab ${view === 'dashboard' && !moreOpen ? 'is-active' : ''}`}
              onClick={() => go('dashboard')}
            >
              <span className="m-dock-ic">
                <Home size={19} strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span>Головна</span>
            </button>

            <button
              type="button"
              className={`m-dock-tab ${view === 'topics' && !moreOpen ? 'is-active' : ''}`}
              onClick={() => go('topics')}
            >
              <span className="m-dock-ic">
                <BookOpen size={19} strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span>Теми</span>
            </button>

            <button
              type="button"
              className="m-dock-exam-btn"
              onClick={() => {
                closeAll();
                onStartOfficialExam();
              }}
              aria-label="Швидкий запуск симулятора іспиту як у ГСЦ"
            >
              <span className="m-dock-exam-circle">
                <ShieldCheck size={22} strokeWidth={2.4} aria-hidden="true" />
              </span>
              <span>Іспит</span>
            </button>

            <button
              type="button"
              className={`m-dock-tab ${view === 'analytics' && !moreOpen ? 'is-active' : ''}`}
              onClick={() => go('analytics')}
            >
              <span className="m-dock-ic">
                <BarChart3 size={19} strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span>Аналітика</span>
            </button>

            <button
              type="button"
              className={`m-dock-tab ${moreOpen || isMoreSectionActive ? 'is-active' : ''}`}
              aria-expanded={moreOpen}
              onClick={() => {
                onSetCatSheetOpen(false);
                onSetMoreOpen(!moreOpen);
              }}
            >
              <span className="m-dock-ic">
                <SlidersHorizontal size={19} strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span>Ще</span>
            </button>
          </div>
        </nav>
      )}

      {/* Slide-Up Sheet: "Ще" (Tools + Extra Modes + Settings) */}
      {moreOpen && (
        <div
          className="m-sheet-backdrop mobile-only"
          role="dialog"
          aria-modal="true"
          aria-label="Інструменти та додаткові розділи"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeAll();
          }}
        >
          <div className="m-sheet-panel">
            <div className="m-sheet-handle" aria-hidden="true" />
            <div className="m-sheet-header">
              <h2 className="m-sheet-title">Розділи та тренажери</h2>
              <button
                type="button"
                className="m-sheet-close"
                onClick={closeAll}
                aria-label="Закрити меню"
              >
                <X size={18} />
              </button>
            </div>

            <button
              type="button"
              className="m-sheet-account-bar"
              onClick={() => {
                closeAll();
                onOpenAccount?.();
              }}
            >
              {profile ? (
                <>
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt=""
                      className="m-sheet-avatar"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="m-sheet-avatar-init">
                      {profile.firstName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div className="m-sheet-account-info">
                    <strong>{profile.name}</strong>
                    <span className="font-mono">
                      Готовність {telemetry.readinessDisplay} ·{' '}
                      {syncStatus === 'synced' ? 'Хмара ✓' : 'Синхронізація'}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <span className="m-sheet-google-ic">
                    <GoogleLogoSvg size={18} />
                  </span>
                  <div className="m-sheet-account-info">
                    <strong>Увійти через Google</strong>
                    <span>Синхронізувати готовність між пристроями</span>
                  </div>
                </>
              )}
              <ChevronRight size={16} className="text-muted" aria-hidden="true" />
            </button>

            <div className="m-sheet-grid-2">
              <button
                type="button"
                className={`m-sheet-tile ${view === 'regulator' ? 'is-current' : ''}`}
                onClick={() => go('regulator')}
              >
                <span className="m-tile-ic is-amber">
                  <Compass size={20} />
                </span>
                <strong>Регулювальник</strong>
                <span>Ілюстрації бази ГСЦ</span>
              </button>

              <button
                type="button"
                className={`m-sheet-tile ${view === 'cheatsheet' ? 'is-current' : ''}`}
                onClick={() => go('cheatsheet')}
              >
                <span className="m-tile-ic is-emerald">
                  <FileText size={20} />
                </span>
                <strong>Шпаргалка</strong>
                <span>Цифри, швидкості, штрафи</span>
              </button>

              <button
                type="button"
                className={`m-sheet-tile ${view === 'search' ? 'is-current' : ''}`}
                onClick={() => go('search')}
              >
                <span className="m-tile-ic is-cyan">
                  <Search size={20} />
                </span>
                <strong>Пошук у базі</strong>
                <span>Усі 2 332 питання PDF</span>
              </button>

              <button
                type="button"
                className={`m-sheet-tile ${view === 'analytics' ? 'is-current' : ''}`}
                onClick={() => go('analytics')}
              >
                <span className="m-tile-ic is-amber">
                  <BarChart3 size={20} />
                </span>
                <strong>Аналітика</strong>
                <span>Готовність {telemetry.readinessDisplay}</span>
              </button>
            </div>

            <div className="m-sheet-list">
              {profile?.isAdmin && (
                <button
                  type="button"
                  className="m-sheet-row"
                  onClick={() => go('admin')}
                >
                  <Shield size={18} className="text-amber" aria-hidden="true" />
                  <span className="m-sheet-row-label">Адмін-панель користувачів</span>
                  <ChevronRight size={16} className="text-muted" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                className="m-sheet-row"
                onClick={() => {
                  closeAll();
                  onStartMistakes();
                }}
                disabled={telemetry.mistakes === 0}
              >
                <AlertTriangle size={18} className="text-crimson" aria-hidden="true" />
                <span className="m-sheet-row-label">Робота над помилками</span>
                <span className="m-sheet-row-badge font-mono">{telemetry.mistakes}</span>
                <ChevronRight size={16} className="text-muted" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="m-sheet-row"
                onClick={() => {
                  closeAll();
                  onStartBookmarks();
                }}
                disabled={telemetry.bookmarks === 0}
              >
                <Bookmark size={18} className="text-cyan" aria-hidden="true" />
                <span className="m-sheet-row-label">Обрані питання</span>
                <span className="m-sheet-row-badge font-mono">{telemetry.bookmarks}</span>
                <ChevronRight size={16} className="text-muted" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="m-sheet-row"
                onClick={() => {
                  closeAll();
                  onStartInstructorExam();
                }}
              >
                <Award size={18} className="text-amber" aria-hidden="true" />
                <span className="m-sheet-row-label">Іспит викладача (30 пит)</span>
                <ChevronRight size={16} className="text-muted" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="m-sheet-row"
                onClick={() => {
                  closeAll();
                  onStartExpress20();
                }}
              >
                <Zap size={18} className="text-amber" aria-hidden="true" />
                <span className="m-sheet-row-label">Експрес 20 випадкових</span>
                <ChevronRight size={16} className="text-muted" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="m-sheet-row"
                onClick={() => onToggleTheme?.()}
              >
                {theme === 'light' ? (
                  <Moon size={18} className="text-secondary" aria-hidden="true" />
                ) : (
                  <Sun size={18} className="text-amber" aria-hidden="true" />
                )}
                <span className="m-sheet-row-label">
                  {theme === 'light' ? 'Увімкнути темну тему' : 'Увімкнути світлу тему'}
                </span>
                <span className="m-sheet-row-badge font-mono">
                  {theme === 'light' ? 'День' : 'Ніч'}
                </span>
                <ChevronRight size={16} className="text-muted" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="m-sheet-row"
                onClick={() => {
                  closeAll();
                  onOpenSettings();
                }}
              >
                <Settings size={18} className="text-secondary" aria-hidden="true" />
                <span className="m-sheet-row-label">Налаштування (Тема, Відео, Звук)</span>
                <ChevronRight size={16} className="text-muted" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Up Sheet: Category Picker (opened from mobile header pill) */}
      {catSheetOpen && (
        <div
          className="m-sheet-backdrop mobile-only"
          role="dialog"
          aria-modal="true"
          aria-label="Вибір категорії посвідчення"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeAll();
          }}
        >
          <div className="m-sheet-panel">
            <div className="m-sheet-handle" aria-hidden="true" />
            <div className="m-sheet-header">
              <h2 className="m-sheet-title">Оберіть категорію</h2>
              <button
                type="button"
                className="m-sheet-close"
                onClick={closeAll}
                aria-label="Закрити вибір категорії"
              >
                <X size={18} />
              </button>
            </div>

            <div className="m-cat-sheet-list">
              {DRIVING_CATEGORIES.map((cat) => {
                const active = cat.id === category;
                const CatIcon = SHEET_CATEGORY_ICONS[cat.id] || Car;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`m-cat-sheet-item ${active ? 'is-active' : ''}`}
                    onClick={() => {
                      onSelectCategory(cat.id);
                      closeAll();
                    }}
                  >
                    <div className="m-cat-sheet-code font-mono">
                      <CatIcon size={15} aria-hidden="true" />
                      <span>{cat.code}</span>
                    </div>
                    <div className="m-cat-sheet-info">
                      <strong>{cat.name}</strong>
                      <span>
                        {cat.fullName.replace(/^Категорі[яї][^—]+—\s*/, '')} · {cat.age}
                      </span>
                    </div>
                    {active && <Check size={18} className="m-cat-sheet-check" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
