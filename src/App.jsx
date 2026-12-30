import React, { useState, useEffect, useMemo, useRef, useCallback, lazy, Suspense } from 'react';
import {
  Home,
  BookOpen,
  Compass,
  FileText,
  Search,
  BarChart3,
  Shield,
  Settings,
  Sun,
  Moon,
  Monitor,
  Sparkles,
  X,
  Menu,
  Film,
  SlidersHorizontal,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  parseYoutubeUrl,
  buildYoutubeThumbUrl,
  formatYoutubeStart,
  VIDEO_QUALITY_OPTIONS,
  formatQualityLabel,
} from './utils/youtube';
import { VideoBackground } from './components/VideoBackground';
import { BrandLogo } from './components/BrandLogo';
import { LaunchScreen } from './components/LaunchScreen';
import { MobileBottomBar } from './components/MobileBottomBar';
import { AccountModal, GoogleLogoSvg } from './components/AccountModal';
import { BlockedOverlay } from './components/BlockedOverlay';
import { CommandPalette } from './components/CommandPalette';
import { CookieConsent } from './components/CookieConsent';
import { DashboardView } from './views/DashboardView';
import {
  LEGAL_CONTACT_EMAIL,
  isConfiguredEmail,
  readCookieConsent,
} from './config/legal';

// Lazy-load Three.js 3D highway & secondary views so initial load skips ~650 kB+ of unused JS!
const HighwayScene3D = lazy(() =>
  import('./components/HighwayScene3D').then((m) => ({ default: m.HighwayScene3D }))
);
const QuizView = lazy(() =>
  import('./views/QuizView').then((m) => ({ default: m.QuizView }))
);
const TopicsView = lazy(() =>
  import('./views/TopicsView').then((m) => ({ default: m.TopicsView }))
);
const RegulatorView = lazy(() =>
  import('./views/RegulatorView').then((m) => ({ default: m.RegulatorView }))
);
const CheatSheetView = lazy(() =>
  import('./views/CheatSheetView').then((m) => ({ default: m.CheatSheetView }))
);
const SearchView = lazy(() =>
  import('./views/SearchView').then((m) => ({ default: m.SearchView }))
);
const AnalyticsView = lazy(() =>
  import('./views/AnalyticsView').then((m) => ({ default: m.AnalyticsView }))
);
const AdminView = lazy(() =>
  import('./views/AdminView').then((m) => ({ default: m.AdminView }))
);
const LegalView = lazy(() =>
  import('./views/LegalView').then((m) => ({ default: m.LegalView }))
);
const TopicLandingView = lazy(() =>
  import('./views/TopicLandingView').then((m) => ({ default: m.TopicLandingView }))
);
const GuideLandingView = lazy(() =>
  import('./views/GuideLandingView').then((m) => ({ default: m.GuideLandingView }))
);
import { SEO_GUIDES } from './data/seoGuides';

const CATEGORY_SEO_META = {
  A: {
    path: '/kategoria/a',
    title: 'Тести ПДР категорія A1, A (мотоцикли і мопеди) онлайн безкоштовно | РУХ ПДР',
    description:
      'Безкоштовні тести ПДР України для категорій A1 та A (мопеди і мотоцикли): актуальні питання ГСЦ МВС, симулятор іспиту (20 хв, до 2 помилок) та тренажер регулювальника.',
  },
  B: {
    path: '/kategoria/b',
    title: 'Тести ПДР категорія B, B1 (легкові авто) онлайн безкоштовно | РУХ ПДР',
    description:
      'Найпопулярніші тести ПДР України категорії B та B1: 1 762 актуальних питання ГСЦ МВС, реалістичний симулятор іспиту як у ГСЦ, робота над помилками та шпаргалка.',
  },
  C: {
    path: '/kategoria/c',
    title: 'Тести ПДР категорія C1, C (вантажні авто) онлайн безкоштовно | РУХ ПДР',
    description:
      'Тести ПДР України для категорій C1 та C (вантажівки понад 3,5 т): повна база питань ГСЦ МВС, спеціальний блок будови та безпеки вантажівок, симулятор іспиту онлайн.',
  },
  D: {
    path: '/kategoria/d',
    title: 'Тести ПДР категорія D1, D (автобуси) онлайн безкоштовно | РУХ ПДР',
    description:
      'Безкоштовні тести ПДР України для категорій D1 та D (пасажирські перевезення, автобуси): актуальні питання ГСЦ МВС, таймер іспиту 20 хв та розбір помилок.',
  },
  E: {
    path: '/kategoria/e',
    title: 'Тести ПДР категорії BE, CE, DE (причепи) онлайн безкоштовно | РУХ ПДР',
    description:
      'Онлайн-тренажер тестів ПДР України для категорій BE, C1E, CE, D1E, DE (автопоїзди та важкі причепи): актуальна база питань ГСЦ МВС і симулятор іспиту.',
  },
  T: {
    path: '/kategoria/t',
    title: 'Тести ПДР категорія T (трамваї та тролейбуси) онлайн безкоштовно | РУХ ПДР',
    description:
      'Тести ПДР України для водіїв трамваїв і тролейбусів (категорія T): актуальні питання ГСЦ МВС, тренажер регулювальника для трамваїв і симулятор іспиту.',
  },
};

const VIEW_SEO_ROUTES = {
  dashboard: {
    path: '/',
    title: 'Тести ПДР України онлайн безкоштовно — Симулятор іспиту | РУХ ПДР',
    description:
      'Безкоштовні тести ПДР України онлайн: 2 332 актуальні питання ГСЦ МВС (категорії A1–T), симулятор іспиту як у ГСЦ, тренажер регулювальника та шпаргалка.',
  },
  topics: {
    path: '/topics',
    title: 'Теми ПДР України (65 розділів, 2 332 питання) — Тести онлайн | РУХ ПДР',
    description:
      'Усі 65 розділів Правил дорожнього руху України по темах із фільтром за категоріями A1/A, B1/B, C1/C, D1/D, BE/CE/DE, T. Безкоштовне навчання онлайн.',
  },
  regulator: {
    path: '/regulator',
    title: 'Тренажер регулювальника ПДР України (п. 8.8) — Жести й тест | РУХ ПДР',
    description:
      'Інтерактивний тренажер регулювальника ПДР України: перемикання всіх жестів і сторін під’їзду, дозволені напрямки для авто й трамваїв, мнемоніки та міні-іспит.',
  },
  cheatsheet: {
    path: '/cheatsheet',
    title: 'Шпаргалка ПДР України: швидкості, зупинка, штрафи — 5 хв до іспиту | РУХ ПДР',
    description:
      'Головні цифри ПДР України в одній шпаргалці: ліміти швидкості (20–130 км/год), дистанції заборони зупинки й стоянки, висота протектора шин, медицина та Європротокол.',
  },
  search: {
    path: '/search',
    title: 'Пошук питань ПДР України за ключовим словом — База 2 332 питання | РУХ ПДР',
    description:
      'Миттєвий пошук по базі тестів ПДР України ГСЦ МВС за ключовими словами («обгін», «переїзд», «трамвай», «50 км») із запуском тренування за знайденими питаннями.',
  },
  analytics: {
    path: '/analytics',
    title: 'Аналітика готовності до іспиту ПДР — Прогрес | РУХ ПДР',
    description:
      'Індекс готовності до теоретичного іспиту ПДР (80% база + 20% 3 іспити підряд), слабкі теми та історія проходжень.',
  },
  terms: {
    path: '/terms',
    title: 'Умови користування — РУХ ПДР',
    description:
      'Умови користування незалежним навчальним тренажером РУХ ПДР, джерело питань ГСЦ МВС та порядок звернень правовласників.',
  },
  privacy: {
    path: '/privacy',
    title: 'Політика конфіденційності — РУХ ПДР',
    description:
      'Політика конфіденційності та керування cookies незалежного сервісу підготовки до ПДР України РУХ ПДР.',
  },
};

function parseRouteFromPath() {
  if (typeof window === 'undefined') {
    return { view: 'dashboard', topicSlug: null, categoryId: null, guideSlug: null };
  }
  const p = window.location.pathname.replace(/\/+$/, '') || '/';
  const slugKey = p.slice(1).toLowerCase();
  if (slugKey && SEO_GUIDES[slugKey]) {
    return { view: 'guide', topicSlug: null, categoryId: null, guideSlug: slugKey };
  }
  const catMatch = /^\/kategoria\/([a-z])$/i.exec(p);
  if (catMatch) {
    const cid = catMatch[1].toUpperCase();
    if (CATEGORY_SEO_META[cid]) {
      return { view: 'dashboard', topicSlug: null, categoryId: cid, guideSlug: null };
    }
  }
  const topicMatch = /^\/tema\/([0-9]+(?:-[0-9]+)?)$/i.exec(p);
  if (topicMatch) {
    return { view: 'topic', topicSlug: topicMatch[1].toLowerCase(), categoryId: null, guideSlug: null };
  }
  const matched = Object.entries(VIEW_SEO_ROUTES).find(([, cfg]) => cfg.path === p);
  return {
    view: matched ? matched[0] : 'dashboard',
    topicSlug: null,
    categoryId: null,
    guideSlug: null,
  };
}
import { usePdrStore } from './store/usePdrStore';
import { useGoogleAuth } from './hooks/useGoogleAuth';
import {
  DRIVING_CATEGORIES,
  filterQuestionsForCategory,
  filterTopicsForCategory,
} from './data/pdrReference';
import {
  buildOfficialExam,
  buildSmartAdaptiveMix,
  computeCategoryTelemetry,
} from './utils/examBuilder';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Головна', icon: Home },
  { id: 'topics', label: 'Теми', icon: BookOpen },
  { id: 'regulator', label: 'Регулювальник', icon: Compass },
  { id: 'cheatsheet', label: 'Шпаргалка', icon: FileText },
  { id: 'search', label: 'Пошук', icon: Search },
  { id: 'analytics', label: 'Аналітика', icon: BarChart3 },
];

export default function App() {
  const {
    user,
    profile,
    authBusy,
    authError,
    clearAuthError,
    refreshAccountProfile,
    renderGoogleButton,
    signInWithGoogleOAuth,
    signOut,
  } = useGoogleAuth();

  const {
    state,
    resolvedTheme,
    syncStatus,
    lastSyncedAt,
    setCategory,
    updateSettings,
    recordAnswer,
    toggleBookmark,
    recordExamResult,
  } = usePdrStore(user, Boolean(profile?.isBlocked));

  const navItems = useMemo(
    () =>
      profile?.isAdmin
        ? [...NAV_ITEMS, { id: 'admin', label: 'Адмін', icon: Shield, isAdminNav: true }]
        : NAV_ITEMS,
    [profile?.isAdmin]
  );

  const [questions, setQuestions] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const initialRoute = useMemo(() => parseRouteFromPath(), []);
  const [view, setView] = useState(initialRoute.view);
  const [activeTopicSlug, setActiveTopicSlug] = useState(initialRoute.topicSlug);
  const [activeGuideSlug, setActiveGuideSlug] = useState(initialRoute.guideSlug);
  const [routeCategoryId, setRouteCategoryId] = useState(initialRoute.categoryId);
  const [cookieConsent, setCookieConsent] = useState(() => {
    const saved = readCookieConsent();
    if (typeof window !== 'undefined' && saved) window.__rukhCookieConsent = saved;
    return saved;
  });
  const [cookieModalOpen, setCookieModalOpen] = useState(false);
  const [activeSession, setActiveSession] = useState(null);
  const [pulseKey, setPulseKey] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [catSheetOpen, setCatSheetOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [accountModalTick, setAccountModalTick] = useState(0);
  const navRef = useRef(null);
  const [navPill, setNavPill] = useState({ x: 0, w: 0, ready: false });
  const [settingsTab, setSettingsTab] = useState('general'); // 'general' | 'background'
  const [ytInput, setYtInput] = useState('');
  const [ytError, setYtError] = useState('');
  const [ytQualityPickerOpen, setYtQualityPickerOpen] = useState(false);
  const [bgVideoReady, setBgVideoReady] = useState(false);
  const [bgQualityMeta, setBgQualityMeta] = useState({
    current: null,
    available: null,
    source: 'local',
  });

  const handleBgQualityReport = useCallback((patch) => {
    setBgQualityMeta((prev) => ({
      source: patch.source ?? prev.source,
      current: patch.current !== undefined ? patch.current : prev.current,
      available: patch.available !== undefined ? patch.available : prev.available,
    }));
  }, []);

  const handleBgPlaybackReady = useCallback(() => {
    setBgVideoReady(true);
  }, []);

  const openYoutubeQualityPicker = useCallback(() => {
    settingsDlgRef.current?.close();
    setYtQualityPickerOpen(true);
  }, []);

  const headerRef = useRef(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const settingsDlgRef = useRef(null);
  const accountDlgRef = useRef(null);

  const openAccountModal = useCallback(() => {
    clearAuthError();
    setAccountModalTick((t) => t + 1);
    accountDlgRef.current?.showModal();
  }, [clearAuthError]);

  const handleAccountModalClose = useCallback(() => {
    setAccountModalTick(0);
  }, []);

  // Zero-re-render DOM class toggle for sticky header blur on scroll
  useEffect(() => {
    let rafId = 0;
    const syncHeader = () => {
      rafId = 0;
      const shouldStick = window.scrollY > 24 || viewRef.current !== 'dashboard';
      headerRef.current?.classList.toggle('is-scrolled', shouldStick);
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(syncHeader);
    };
    syncHeader();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [view]);

  // Fluid Spring Sliding Pill position synced to active desktop nav tab
  useEffect(() => {
    const updatePill = () => {
      const nav = navRef.current;
      if (!nav) return;
      const activeBtn = nav.querySelector('.nav-link.is-active');
      if (!activeBtn) {
        setNavPill((prev) => (prev.ready ? { ...prev, ready: false } : prev));
        return;
      }
      setNavPill({
        x: activeBtn.offsetLeft,
        w: activeBtn.offsetWidth,
        ready: true,
      });
    };
    updatePill();
    window.addEventListener('resize', updatePill);
    return () => window.removeEventListener('resize', updatePill);
  }, [view, navItems.length]);

  // Global Ctrl+K / ⌘K Command Palette shortcut (Linear / Raycast standard)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (settingsDlgRef.current?.open) settingsDlgRef.current.close();
        if (accountDlgRef.current?.open) accountDlgRef.current.close();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Zero-re-render GPU pointer spotlight on desktop interactive glass panels
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    let raf = 0;
    let lastEvent = null;
    const updateSpot = () => {
      raf = 0;
      const e = lastEvent;
      if (!e || !(e.target instanceof Element)) return;
      const card = e.target.closest('.spotlight-card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--spot-x', `${Math.round(e.clientX - rect.left)}px`);
      card.style.setProperty('--spot-y', `${Math.round(e.clientY - rect.top)}px`);
    };
    const onMove = (e) => {
      lastEvent = e;
      if (!raf) raf = requestAnimationFrame(updateSpot);
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Load official GSC PDF question bank
  useEffect(() => {
    let alive = true;
    Promise.all([
      fetch('/data/topics.json').then((r) => {
        if (!r.ok) throw new Error('Не вдалося завантажити topics.json');
        return r.json();
      }),
      fetch('/data/questions.json').then((r) => {
        if (!r.ok) throw new Error('Не вдалося завантажити questions.json');
        return r.json();
      }),
    ])
      .then(([tData, qData]) => {
        if (!alive) return;
        setTopics(tData);
        setQuestions(qData);
        setLoading(false);
      })
      .catch((err) => {
        if (!alive) return;
        setLoadError(err.message || 'Помилка завантаження бази ПДР');
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  // Apply category when user lands directly on /kategoria/:id
  useEffect(() => {
    if (routeCategoryId && routeCategoryId !== state.category) {
      setCategory(routeCategoryId);
    }
  }, [routeCategoryId]);

  // Sync browser Back/Forward history & per-route SEO meta tags
  useEffect(() => {
    const onPopState = () => {
      setActiveSession(null);
      const next = parseRouteFromPath();
      setView(next.view);
      setActiveTopicSlug(next.topicSlug);
      setActiveGuideSlug(next.guideSlug);
      setRouteCategoryId(next.categoryId);
      if (next.categoryId) setCategory(next.categoryId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [setCategory]);

  useEffect(() => {
    let seo = VIEW_SEO_ROUTES[view] || VIEW_SEO_ROUTES.dashboard;
    if (view === 'guide' && activeGuideSlug && SEO_GUIDES[activeGuideSlug]) {
      const g = SEO_GUIDES[activeGuideSlug];
      seo = { path: g.path, title: g.title, description: g.description };
    } else if (view === 'dashboard' && routeCategoryId && CATEGORY_SEO_META[routeCategoryId]) {
      seo = CATEGORY_SEO_META[routeCategoryId];
    } else if (view === 'topic' && activeTopicSlug) {
      const found = topics.find(
        (t) => String(t.code).replace(/\./g, '-').toLowerCase() === activeTopicSlug
      );
      if (found) {
        seo = {
          path: `/tema/${activeTopicSlug}`,
          title: `Тести ПДР Тема ${found.code}: ${found.shortTitle} (${found.questionCount} пит.) | РУХ ПДР`,
          description: `Безкоштовні тести ПДР України по темі ${found.code} «${found.shortTitle}»: ${found.questionCount} актуальних питань ГСЦ МВС з ілюстраціями та поясненнями. ${found.ruleRef}.`,
        };
      }
    }
    const fullUrl = `https://rukh-pdr.vercel.app${seo.path}`;
    document.title = seo.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', seo.description);
    const canonEl = document.querySelector('link[rel="canonical"]');
    if (canonEl) canonEl.setAttribute('href', fullUrl);
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => {
      el.setAttribute('href', fullUrl);
    });
  }, [view, activeTopicSlug, activeGuideSlug, routeCategoryId, topics]);

  // Instant 0ms navigation on mobile; smooth view-transition on desktop
  const navigateTo = useCallback((nextView, opts = {}) => {
    setMobileMenuOpen(false);
    setMoreSheetOpen(false);
    setCatSheetOpen(false);
    const apply = () => {
      setActiveSession(null);
      setView(nextView);
      setActiveTopicSlug(opts.topicSlug || null);
      setActiveGuideSlug(opts.guideSlug || null);
      setRouteCategoryId(opts.categoryId || null);
      try {
        const curPath = window.location.pathname.replace(/\/+$/, '') || '/';
        let nextPath = VIEW_SEO_ROUTES[nextView]?.path || '/';
        if (nextView === 'guide' && opts.guideSlug && SEO_GUIDES[opts.guideSlug]) {
          nextPath = SEO_GUIDES[opts.guideSlug].path;
        } else if (nextView === 'topic' && opts.topicSlug) {
          nextPath = `/tema/${opts.topicSlug}`;
        } else if (nextView === 'dashboard' && opts.categoryId && CATEGORY_SEO_META[opts.categoryId]) {
          nextPath = CATEGORY_SEO_META[opts.categoryId].path;
        }
        if (curPath !== nextPath) {
          window.history.pushState({}, '', nextPath);
        }
      } catch {}
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    const useTransition = Boolean(document.startViewTransition) && window.innerWidth > 768;
    if (useTransition) {
      const tr = document.startViewTransition(apply);
      tr.ready.catch(() => {});
      tr.finished.catch(() => {}).finally(() => {
        document.getElementById('view-heading')?.focus?.({ preventScroll: true });
      });
    } else {
      apply();
    }
  }, []);

  const launchSession = useCallback((sessionConfig) => {
    setMobileMenuOpen(false);
    setMoreSheetOpen(false);
    setCatSheetOpen(false);
    setPulseKey((k) => k + 1);
    const next = { ...sessionConfig, sessionId: `s_${Date.now()}_${Math.random()}` };
    const apply = () => {
      setActiveSession(next);
      setView('quiz');
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    const useTransition = Boolean(document.startViewTransition) && window.innerWidth > 768;
    if (useTransition) {
      const tr = document.startViewTransition(apply);
      tr.ready.catch(() => {});
      tr.finished.catch(() => {});
    } else {
      apply();
    }
  }, []);

  // Derived category data & telemetry
  const categoryQuestions = useMemo(
    () => filterQuestionsForCategory(questions, state.category),
    [questions, state.category]
  );

  const categoryTopics = useMemo(
    () => filterTopicsForCategory(topics, state.category),
    [topics, state.category]
  );

  const telemetry = useMemo(
    () =>
      computeCategoryTelemetry(
        questions,
        topics,
        state.category,
        state.progress,
        state.examHistory
      ),
    [questions, topics, state.category, state.progress, state.examHistory]
  );

  const activeCat = DRIVING_CATEGORIES.find((c) => c.id === state.category) || DRIVING_CATEGORIES[0];

  // Mode launchers
  const startOfficialExam = () => {
    const qs = buildOfficialExam(questions, state.category, 20);
    launchSession({
      mode: 'exam',
      title: `Симулятор іспиту · ${activeCat.code}`,
      category: state.category,
      questions: qs,
      timeLimitSec: 20 * 60,
      maxMistakes: 2,
      rebuild: () => buildOfficialExam(questions, state.category, 20),
    });
  };

  const startInstructorExam = () => {
    const qs = buildOfficialExam(questions, state.category, 30);
    launchSession({
      mode: 'instructor',
      title: `Іспит викладача · ${activeCat.code}`,
      category: state.category,
      questions: qs,
      timeLimitSec: 25 * 60,
      maxMistakes: 2,
      rebuild: () => buildOfficialExam(questions, state.category, 30),
    });
  };

  const startSmartMix = () => {
    const qs = buildSmartAdaptiveMix(questions, state.category, state.progress, 20);
    launchSession({
      mode: 'smart',
      title: `Розумне тренування · ${activeCat.code}`,
      category: state.category,
      questions: qs,
      timeLimitSec: null,
      maxMistakes: null,
      rebuild: () => buildSmartAdaptiveMix(questions, state.category, state.progress, 20),
    });
  };

  const startExpress20 = () => {
    const pool = categoryQuestions.slice().sort(() => Math.random() - 0.5).slice(0, 20);
    launchSession({
      mode: 'express',
      title: `Експрес 20 випадкових · ${activeCat.code}`,
      category: state.category,
      questions: pool,
      timeLimitSec: null,
      maxMistakes: null,
      rebuild: () => categoryQuestions.slice().sort(() => Math.random() - 0.5).slice(0, 20),
    });
  };

  const startMarathon = () => {
    launchSession({
      mode: 'marathon',
      title: `Марафон · Усі питання ${activeCat.code}`,
      category: state.category,
      questions: categoryQuestions,
      timeLimitSec: null,
      maxMistakes: null,
      rebuild: () => categoryQuestions,
    });
  };

  const startMistakes = () => {
    const qs = categoryQuestions.filter((q) => state.progress[q.id]?.lastWrong);
    if (!qs.length) return;
    launchSession({
      mode: 'mistakes',
      title: `Робота над помилками · ${activeCat.code}`,
      category: state.category,
      questions: qs,
      timeLimitSec: null,
      maxMistakes: null,
      rebuild: () => categoryQuestions.filter((q) => state.progress[q.id]?.lastWrong),
    });
  };

  const startBookmarks = () => {
    const qs = categoryQuestions.filter((q) => state.progress[q.id]?.bookmarked);
    if (!qs.length) return;
    launchSession({
      mode: 'bookmarks',
      title: `Обрані питання · ${activeCat.code}`,
      category: state.category,
      questions: qs,
      timeLimitSec: null,
      maxMistakes: null,
      rebuild: () => categoryQuestions.filter((q) => state.progress[q.id]?.bookmarked),
    });
  };

  const startTopic = (topic, qs, customTitle) => {
    launchSession({
      mode: 'topic',
      title: customTitle || `Тема ${topic.code}: ${topic.shortTitle}`,
      category: state.category,
      questions: qs,
      timeLimitSec: null,
      maxMistakes: null,
      returnView: 'topics',
      rebuild: () => qs,
    });
  };

  const handleFinishSession = useCallback(
    (res) => {
      if (res.mode === 'exam' || res.mode === 'instructor') {
        recordExamResult(res);
      }
    },
    [recordExamResult]
  );

  const openSettingsModal = useCallback(
    (tab = 'general') => {
      setSettingsTab(tab);
      setYtError('');
      setYtInput(state.settings.customYoutubeBg?.url || '');
      settingsDlgRef.current?.showModal();
    },
    [state.settings.customYoutubeBg]
  );

  const handleApplyYoutubeBg = useCallback(
    (e) => {
      e.preventDefault();
      const parsed = parseYoutubeUrl(ytInput);
      if (!parsed.ok) {
        setYtError(parsed.error);
        return;
      }
      setYtError('');
      setYtInput(parsed.url);
      updateSettings({
        bgMode: 'video',
        customYoutubeBg: {
          videoId: parsed.videoId,
          startSec: parsed.startSec,
          url: parsed.url,
        },
      });
    },
    [ytInput, updateSettings]
  );

  const handleResetYoutubeBg = useCallback(() => {
    setYtError('');
    setYtInput('');
    updateSettings({
      bgMode: 'video',
      customYoutubeBg: null,
    });
  }, [updateSettings]);

  // Quick 2-state theme flip following Modern Web Guidance
  const quickToggleTheme = () => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    const sys = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    updateSettings({ theme: next === sys ? 'system' : next });
  };

  const quizOpacityPct = Math.max(15, Math.min(100, Number(state.settings.quizPanelOpacity) || 75));
  const quizOpacityNorm = quizOpacityPct / 100;
  const quizRootVars = useMemo(
    () => ({
      '--quiz-panel-alpha': (0.14 + quizOpacityNorm * 0.78).toFixed(3),
      '--quiz-opt-alpha': (0.20 + quizOpacityNorm * 0.68).toFixed(3),
      '--quiz-blur': `${Math.round(quizOpacityNorm * 24)}px`,
      '--quiz-scrim-alpha': (0.16 + quizOpacityNorm * 0.54).toFixed(3),
      '--quiz-scrim-light-alpha': (0.12 + quizOpacityNorm * 0.44).toFixed(3),
    }),
    [quizOpacityNorm]
  );

  return (
    <div
      className={`app-root bg-mode-${state.settings.bgMode || 'off'} ${
        quizOpacityPct <= 45 ? 'is-quiz-sheer' : ''
      }`}
      style={quizRootVars}
    >
      {/* Precision Automotive Ignition Splash Screen (skipped on direct /terms & /privacy visits) */}
      {view !== 'terms' && view !== 'privacy' && (
        <LaunchScreen
          dataReady={!loading}
          bgMode={state.settings.bgMode || 'off'}
          bgReady={bgVideoReady}
          theme={resolvedTheme}
        />
      )}

      {/* Adaptive Background: Default Kyiv 4K / Custom YouTube Video / 3D Highway WebGL */}
      {state.settings.bgMode === 'video' ? (
        <VideoBackground
          theme={resolvedTheme}
          dimmed={view === 'quiz'}
          intensity={state.settings.bgIntensity || 'balanced'}
          quality={state.settings.bgQuality || 'auto'}
          soundEnabled={Boolean(state.settings.bgVideoSound)}
          volume={state.settings.bgVideoVolume ?? 50}
          customYoutube={state.settings.customYoutubeBg}
          ytPickerOpen={ytQualityPickerOpen}
          onCloseYtPicker={() => setYtQualityPickerOpen(false)}
          onQualityReport={handleBgQualityReport}
          onPlaybackReady={handleBgPlaybackReady}
        />
      ) : state.settings.bgMode === '3d' ? (
        <Suspense fallback={<div className="scene3d-fallback" aria-hidden="true" />}>
          <HighwayScene3D
            mode={state.settings.scene3d === 'off' ? 'active' : state.settings.scene3d}
            theme={resolvedTheme}
            dimmed={view === 'quiz'}
            intensity={state.settings.bgIntensity || 'balanced'}
            pulseKey={pulseKey}
          />
        </Suspense>
      ) : (
        <div className="scene3d-fallback" aria-hidden="true" />
      )}

      {/* Floating Minimalist Editorial Header — Frameless at top so 4K Road shines */}
      <header ref={headerRef} className={`site-header ${view !== 'dashboard' ? 'is-scrolled' : ''}`}>
        <div className="header-inner">
          <a
            href="/"
            className="logo-btn"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              navigateTo('dashboard');
            }}
            aria-label="На головну РУХ ПДР"
          >
            <BrandLogo compact />
          </a>

          <nav ref={navRef} className="main-nav" aria-label="Основна навігація">
            <span
              className="nav-sliding-pill"
              aria-hidden="true"
              style={{
                width: `${navPill.w}px`,
                transform: `translate3d(${navPill.x}px, 0, 0)`,
                opacity: navPill.ready ? 1 : 0,
              }}
            />
            {navItems.map((item) => {
              const isActive = view === item.id;
              if (item.isAdminNav) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-link ${isActive ? 'is-active' : ''} is-admin-nav`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => navigateTo(item.id)}
                  >
                    <Shield size={14} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              }
              const href = VIEW_SEO_ROUTES[item.id]?.path || '/';
              return (
                <a
                  key={item.id}
                  href={href}
                  className={`nav-link ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    navigateTo(item.id);
                  }}
                >
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="cat-header-pill font-mono"
              onClick={() => {
                if (window.innerWidth <= 768) {
                  setMoreSheetOpen(false);
                  setCatSheetOpen(true);
                } else {
                  navigateTo('dashboard');
                }
              }}
              title={`Активна категорія: ${activeCat.fullName}`}
            >
              {activeCat.code}
            </button>

            <button
              type="button"
              className={`auth-header-btn ${profile ? 'is-signed-in' : ''}`}
              onClick={openAccountModal}
              aria-label={profile ? `Профіль ${profile.name}` : 'Увійти через Google'}
              title={
                profile
                  ? `${profile.name} · Готовність ${telemetry.readinessDisplay}`
                  : 'Увійти через Google в 1 клік'
              }
            >
              {profile ? (
                <>
                  <span className="auth-avatar-wrap">
                    {profile.avatarUrl ? (
                      <img
                        src={profile.avatarUrl}
                        alt=""
                        className="auth-avatar-img"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="auth-avatar-init">
                        {profile.firstName.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span
                      className={`auth-sync-dot ${
                        syncStatus === 'syncing'
                          ? 'is-syncing'
                          : syncStatus === 'error'
                          ? 'is-error'
                          : 'is-ok'
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="auth-ready-badge font-mono">{telemetry.readinessDisplay}</span>
                </>
              ) : (
                <>
                  <GoogleLogoSvg size={15} />
                  <span className="auth-btn-text">Увійти</span>
                </>
              )}
            </button>

            {state.settings.bgMode === 'video' && (
              <button
                type="button"
                className={`icon-btn header-sound-btn ${state.settings.bgVideoSound ? 'is-sound-on' : ''}`}
                onClick={() => {
                  const next = !state.settings.bgVideoSound;
                  const curVol = state.settings.bgVideoVolume ?? 50;
                  updateSettings({
                    bgVideoSound: next,
                    ...(next && curVol <= 0 ? { bgVideoVolume: 50 } : {}),
                  });
                }}
                aria-label={
                  state.settings.bgVideoSound
                    ? 'Вимкнути звук фонового відео'
                    : 'Увімкнути звук фонового відео'
                }
                title={
                  state.settings.bgVideoSound
                    ? `Звук фону: увімкнено (${state.settings.bgVideoVolume ?? 50}%)`
                    : 'Звук фону: вимкнено'
                }
              >
                {!state.settings.bgVideoSound ? (
                  <VolumeX size={17} />
                ) : (state.settings.bgVideoVolume ?? 50) < 50 ? (
                  <Volume1 size={17} />
                ) : (
                  <Volume2 size={17} />
                )}
              </button>
            )}

            <button
              type="button"
              className="icon-btn"
              onClick={quickToggleTheme}
              aria-label={resolvedTheme === 'dark' ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'}
              title="Змінити тему"
            >
              {resolvedTheme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => openSettingsModal('general')}
              aria-label="Налаштування кокпіту"
              title="Налаштування"
            >
              <Settings size={17} />
            </button>

            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Меню навігації"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Nav */}
        {mobileMenuOpen && (
          <nav className="mobile-nav" aria-label="Мобільна навігація">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`mobile-nav-link ${view === item.id ? 'is-active' : ''}`}
                  onClick={() => navigateTo(item.id)}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Content Stage */}
      <main className="main-stage">
        {view === 'terms' || view === 'privacy' ? (
          <Suspense fallback={<div className="loading-card glass-panel"><div className="spinner" /></div>}>
            <LegalView
              page={view}
              onNavigate={navigateTo}
              onOpenCookieSettings={() => setCookieModalOpen(true)}
            />
          </Suspense>
        ) : loading ? (
          <div className="loading-card glass-panel" role="status">
            <div className="spinner" />
            <h2>Завантаження бази питань ПДР...</h2>
            <p>Індексуємо 2 332 питання, 65 тем та 1 168 дорожніх ілюстрацій</p>
          </div>
        ) : loadError ? (
          <div className="empty-card glass-panel">
            <h2>Помилка завантаження бази</h2>
            <p>{loadError}</p>
          </div>
        ) : profile?.isBlocked ? (
          <BlockedOverlay
            profile={profile}
            onRefreshStatus={refreshAccountProfile}
            onSignOut={signOut}
            authBusy={authBusy}
          />
        ) : view === 'admin' && profile?.isAdmin ? (
          <Suspense fallback={<div className="loading-card glass-panel"><div className="spinner" /></div>}>
            <AdminView allQuestions={questions} topics={topics} />
          </Suspense>
        ) : view === 'quiz' && activeSession ? (
          <Suspense fallback={<div className="loading-card glass-panel"><div className="spinner" /></div>}>
            <QuizView
              session={activeSession}
              progress={state.progress}
              settings={state.settings}
              onUpdateSettings={updateSettings}
              onRecordAnswer={recordAnswer}
              onToggleBookmark={toggleBookmark}
              onFinishSession={handleFinishSession}
              onStartMistakeRetry={(wrongQs) =>
                launchSession({
                  mode: 'mistakes',
                  title: `Опрацювання помилок (${wrongQs.length})`,
                  category: state.category,
                  questions: wrongQs,
                  timeLimitSec: null,
                  maxMistakes: null,
                  rebuild: () => wrongQs,
                })
              }
              onRestartSession={() =>
                launchSession({
                  ...activeSession,
                  questions: activeSession.rebuild ? activeSession.rebuild() : activeSession.questions,
                })
              }
              onExit={() => navigateTo(activeSession?.returnView || 'dashboard')}
              onPulse3D={() => setPulseKey((k) => k + 1)}
            />
          </Suspense>
        ) : view === 'guide' ? (
          <Suspense fallback={<div className="loading-card glass-panel"><div className="spinner" /></div>}>
            <GuideLandingView
              guideSlug={activeGuideSlug}
              topics={topics}
              allQuestions={questions}
              onStartOfficialExam={startOfficialExam}
              onStartSmartMix={startSmartMix}
              onStartTopic={startTopic}
              onOpenTopicPage={(slug) => navigateTo('topic', { topicSlug: slug })}
              onOpenGuidePage={(slug) => navigateTo('guide', { guideSlug: slug })}
              onNavigate={navigateTo}
            />
          </Suspense>
        ) : view === 'topic' ? (
          <Suspense fallback={<div className="loading-card glass-panel"><div className="spinner" /></div>}>
            <TopicLandingView
              topicSlug={activeTopicSlug}
              topics={topics}
              allQuestions={questions}
              progress={state.progress}
              onStartTopic={startTopic}
              onStartOfficialExam={startOfficialExam}
              onOpenTopicPage={(slug) => navigateTo('topic', { topicSlug: slug })}
              onNavigate={navigateTo}
            />
          </Suspense>
        ) : view === 'topics' ? (
          <Suspense fallback={<div className="loading-card glass-panel"><div className="spinner" /></div>}>
            <TopicsView
              topics={topics}
              allQuestions={questions}
              category={state.category}
              progress={state.progress}
              onStartTopic={startTopic}
              onOpenTopicPage={(slug) => navigateTo('topic', { topicSlug: slug })}
            />
          </Suspense>
        ) : view === 'regulator' ? (
          <Suspense fallback={<div className="loading-card glass-panel"><div className="spinner" /></div>}>
            <RegulatorView allQuestions={questions} />
          </Suspense>
        ) : view === 'cheatsheet' ? (
          <Suspense fallback={<div className="loading-card glass-panel"><div className="spinner" /></div>}>
            <CheatSheetView />
          </Suspense>
        ) : view === 'search' ? (
          <Suspense fallback={<div className="loading-card glass-panel"><div className="spinner" /></div>}>
            <SearchView
              allQuestions={questions}
              category={state.category}
              onStartCustomQuiz={(qs, title) =>
                launchSession({
                  mode: 'search',
                  title,
                  category: state.category,
                  questions: qs,
                  timeLimitSec: null,
                  maxMistakes: null,
                  returnView: 'search',
                  rebuild: () => qs,
                })
              }
            />
          </Suspense>
        ) : view === 'analytics' ? (
          <Suspense fallback={<div className="loading-card glass-panel"><div className="spinner" /></div>}>
            <AnalyticsView
              allQuestions={questions}
              topics={topics}
              category={state.category}
              progress={state.progress}
              examHistory={state.examHistory}
              telemetry={telemetry}
              streak={state.streak}
              onStartTopic={startTopic}
            />
          </Suspense>
        ) : (
          <DashboardView
            category={state.category}
            onSelectCategory={setCategory}
            telemetry={telemetry}
            streak={state.streak}
            profile={profile}
            topicCount={categoryTopics.length}
            totalBankCount={questions.length}
            onStartOfficialExam={startOfficialExam}
            onStartInstructorExam={startInstructorExam}
            onStartSmartMix={startSmartMix}
            onStartExpress20={startExpress20}
            onStartMarathon={startMarathon}
            onStartMistakes={startMistakes}
            onStartBookmarks={startBookmarks}
            onOpenTopicPage={(slug) => navigateTo('topic', { topicSlug: slug })}
            onOpenGuidePage={(slug) => navigateTo('guide', { guideSlug: slug })}
            onOpenCategoryPage={(cid) => {
              setCategory(cid);
              navigateTo('dashboard', { categoryId: cid });
            }}
            onNavigate={navigateTo}
          />
        )}
      </main>

      {/* Native Mobile iOS Floating Bottom Tab Bar & Slide-Up Sheets */}
      {!loading && !loadError && (
        <MobileBottomBar
          view={view}
          category={state.category}
          telemetry={telemetry}
          profile={profile}
          syncStatus={syncStatus}
          moreOpen={moreSheetOpen}
          catSheetOpen={catSheetOpen}
          onSetMoreOpen={setMoreSheetOpen}
          onSetCatSheetOpen={setCatSheetOpen}
          onSelectCategory={setCategory}
          onNavigate={navigateTo}
          onStartOfficialExam={startOfficialExam}
          onStartInstructorExam={startInstructorExam}
          onStartExpress20={startExpress20}
          onStartMistakes={startMistakes}
          onStartBookmarks={startBookmarks}
          onOpenAccount={openAccountModal}
          onOpenSettings={() => openSettingsModal('general')}
          theme={resolvedTheme}
          onToggleTheme={quickToggleTheme}
        />
      )}

      {/* Legal Disclaimer & Attribution Footer (visible across all views) */}
      <footer className={`site-footer ${view === 'quiz' ? 'is-quiz-compact' : ''}`}>
        <div className="footer-legal-block">
          <p className="footer-disclaimer">
            РУХ ПДР — незалежний навчальний сервіс, не пов’язаний із МВС чи ГСЦ МВС України.
            Джерело питань:{' '}
            <a
              href="https://hsc.gov.ua"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-legal-ext"
            >
              hsc.gov.ua
            </a>{' '}
            (відкриті матеріали ГСЦ МВС, наказ № 225 від 29.10.2025).
          </p>

          <div className="footer-legal-bar">
            <nav className="footer-legal-links" aria-label="Юридична інформація">
              <a
                href="/terms"
                className={`footer-legal-link ${view === 'terms' ? 'is-active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('terms');
                }}
              >
                Умови користування
              </a>
              <a
                href="/privacy"
                className={`footer-legal-link ${view === 'privacy' ? 'is-active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('privacy');
                }}
              >
                Політика конфіденційності
              </a>
              <button
                type="button"
                className="footer-legal-link footer-cookie-btn"
                onClick={() => setCookieModalOpen(true)}
              >
                Налаштування cookies
              </button>
            </nav>

            <div className="footer-contact-meta">
              <span>Контакти: </span>
              {isConfiguredEmail(LEGAL_CONTACT_EMAIL) ? (
                <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="footer-legal-link font-mono">
                  {LEGAL_CONTACT_EMAIL}
                </a>
              ) : (
                <span className="font-mono">{LEGAL_CONTACT_EMAIL}</span>
              )}
            </div>
          </div>
        </div>

        {view !== 'quiz' && (
          <div className="footer-inner">
            <span>
              <strong>РУХ ПДР</strong> · 2 332 питання, 65 розділів, 1 168 ілюстрацій (актуально на
              2027 рік)
            </span>
            <span className="font-mono">Усі категорії: A1/A · B1/B · C1/C · D1/D · BE/CE/DE · T</span>
          </div>
        )}
      </footer>

      {/* GDPR / Ukraine Cookie Consent Banner & Preferences Modal */}
      <CookieConsent
        consent={cookieConsent}
        modalOpen={cookieModalOpen}
        onOpenModal={() => setCookieModalOpen(true)}
        onCloseModal={() => setCookieModalOpen(false)}
        onConsentChange={setCookieConsent}
        onNavigatePrivacy={() => navigateTo('privacy')}
        hideBanner={view === 'quiz'}
      />

      {/* Linear/Raycast-grade Ctrl+K Command Palette */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        category={state.category}
        topics={topics}
        telemetry={telemetry}
        resolvedTheme={resolvedTheme}
        allQuestions={questions}
        onSelectCategory={setCategory}
        onNavigate={navigateTo}
        onStartOfficialExam={startOfficialExam}
        onStartSmartMix={startSmartMix}
        onStartMarathon={startMarathon}
        onStartMistakes={startMistakes}
        onStartTopic={startTopic}
        onToggleTheme={quickToggleTheme}
        onOpenSettings={() => openSettingsModal('background')}
      />

      {/* Native <dialog> Google Account & Readiness Profile */}
      <AccountModal
        dialogRef={accountDlgRef}
        openTick={accountModalTick}
        onDialogClose={handleAccountModalClose}
        profile={profile}
        authBusy={authBusy}
        authError={authError}
        theme={resolvedTheme}
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        category={state.category}
        onSelectCategory={setCategory}
        telemetry={telemetry}
        streak={state.streak}
        questions={questions}
        topics={topics}
        progress={state.progress}
        examHistory={state.examHistory}
        onRenderGoogleButton={renderGoogleButton}
        onSignInOAuth={signInWithGoogleOAuth}
        onSignOut={signOut}
        onOpenAdmin={() => navigateTo('admin')}
        onNavigateLegal={(target) => {
          accountDlgRef.current?.close();
          navigateTo(target);
        }}
      />

      {/* Native <dialog> Cockpit Settings (Modern Web Guidance compliant) */}
      <dialog
        ref={settingsDlgRef}
        className="modal-dialog settings-dialog"
        closedby="any"
        aria-labelledby="settings-title"
        onClick={(e) => {
          if (e.target === settingsDlgRef.current) settingsDlgRef.current?.close();
        }}
      >
        <div className="modal-header">
          <h1 id="settings-title" className="modal-title">
            Налаштування кокпіту РУХ
          </h1>
          <form method="dialog">
            <button type="submit" className="icon-btn" aria-label="Закрити налаштування">
              <X size={18} />
            </button>
          </form>
        </div>

        <div className="settings-tabs" role="tablist" aria-label="Розділи налаштувань">
          <button
            type="button"
            role="tab"
            aria-selected={settingsTab === 'general'}
            className={`settings-tab ${settingsTab === 'general' ? 'is-active' : ''}`}
            onClick={() => setSettingsTab('general')}
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            <span>Загальні</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={settingsTab === 'background'}
            className={`settings-tab ${settingsTab === 'background' ? 'is-active' : ''}`}
            onClick={() => setSettingsTab('background')}
          >
            <Film size={15} aria-hidden="true" />
            <span>Задній фон</span>
            {state.settings.customYoutubeBg?.videoId && (
              <span className="settings-tab-dot" aria-label="Активне власне YouTube-відео" />
            )}
          </button>
        </div>

        <div className="settings-stack">
          {settingsTab === 'general' ? (
            <>
              {/* Tri-state color scheme */}
              <div className="setting-block">
                <span className="setting-label">Тема інтерфейсу</span>
                <div className="segmented-control">
                  {[
                    { id: 'dark', label: 'Ніч (Кокпіт)', icon: Moon },
                    { id: 'light', label: 'День', icon: Sun },
                    { id: 'system', label: 'Системна', icon: Monitor },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className={`seg-btn ${state.settings.theme === opt.id ? 'is-active' : ''}`}
                        onClick={() => updateSettings({ theme: opt.id })}
                      >
                        <Icon size={15} />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Toggles */}
              <label className="setting-toggle" htmlFor="setting-sound">
                <div>
                  <strong>Звукові підказки кокпіту</strong>
                  <span>Легкий відгук при правильній або помилковій відповіді</span>
                </div>
                <input
                  id="setting-sound"
                  name="sound"
                  type="checkbox"
                  checked={state.settings.sound}
                  onChange={(e) => updateSettings({ sound: e.target.checked })}
                />
              </label>

              <label className="setting-toggle" htmlFor="setting-strict">
                <div>
                  <strong>Суворий режим іспиту</strong>
                  <span>Автоматично зупиняти симулятор іспиту після 3-ї помилки</span>
                </div>
                <input
                  id="setting-strict"
                  name="strictExamStop"
                  type="checkbox"
                  checked={state.settings.strictExamStop}
                  onChange={(e) => updateSettings({ strictExamStop: e.target.checked })}
                />
              </label>

              <label className="setting-toggle" htmlFor="setting-autoadvance">
                <div>
                  <strong>Автоперехід у навчанні</strong>
                  <span>Миттєво переходити до наступного питання при правильній відповіді</span>
                </div>
                <input
                  id="setting-autoadvance"
                  name="autoAdvance"
                  type="checkbox"
                  checked={state.settings.autoAdvance}
                  onChange={(e) => updateSettings({ autoAdvance: e.target.checked })}
                />
              </label>
            </>
          ) : (
            <>
              {/* Background Type Selector (Clean "Відео" label without 9:10) */}
              <div className="setting-block">
                <span className="setting-label">Тип заднього фону</span>
                <div className="segmented-control">
                  {[
                    { id: 'off', label: 'Без фону' },
                    { id: 'video', label: 'Відео' },
                    { id: '3d', label: '3D Траса WebGL' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`seg-btn ${state.settings.bgMode === opt.id ? 'is-active' : ''}`}
                      onClick={() => updateSettings({ bgMode: opt.id })}
                    >
                      <Sparkles size={14} />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom YouTube-Only Video Background */}
              <div className="yt-bg-card">
                <div className="yt-bg-head">
                  <div className="yt-bg-title">
                    <svg
                      width="20"
                      height="14"
                      viewBox="0 0 24 17"
                      className="yt-bg-icon"
                      aria-hidden="true"
                    >
                      <rect width="24" height="17" rx="4.5" fill="#ef4444" />
                      <path d="M9.8 5.1v6.8l5.8-3.4-5.8-3.4Z" fill="#ffffff" />
                    </svg>
                    <strong>Власне відео з YouTube</strong>
                  </div>
                  <span className="yt-bg-badge font-mono">Тільки YouTube</span>
                </div>

                <form className="yt-bg-form" onSubmit={handleApplyYoutubeBg} noValidate>
                  <input
                    id="setting-yt-url"
                    name="youtubeUrl"
                    type="url"
                    inputMode="url"
                    className={`yt-bg-input ${ytError ? 'has-error' : ''}`}
                    placeholder="https://youtu.be/... або youtube.com/watch?v=..."
                    value={ytInput}
                    onChange={(e) => {
                      setYtInput(e.target.value);
                      if (ytError) setYtError('');
                    }}
                    aria-label="Посилання на відео YouTube"
                  />
                  <button type="submit" className="btn btn-primary btn-sm yt-bg-apply">
                    Поставити
                  </button>
                </form>

                {ytError && (
                  <div className="yt-bg-error" role="alert">
                    <AlertCircle size={15} aria-hidden="true" />
                    <span>{ytError}</span>
                  </div>
                )}

                <div className="yt-presets-grid" aria-label="Готові пресети відеофону">
                  <button
                    type="button"
                    className={`yt-preset-card ${!state.settings.customYoutubeBg?.videoId ? 'is-active' : ''}`}
                    onClick={handleResetYoutubeBg}
                  >
                    <img src={buildYoutubeThumbUrl('x4Po5UKQKFo')} alt="" className="yt-preset-thumb" />
                    <div className="yt-preset-copy">
                      <strong>Київ 4K POV</strong>
                      <span className="font-mono">02:40 – 21:00</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className={`yt-preset-card ${
                      state.settings.customYoutubeBg?.videoId === 'RHQMl7SLp8s' ? 'is-active' : ''
                    }`}
                    onClick={() => {
                      setYtError('');
                      setYtInput('https://youtu.be/RHQMl7SLp8s?t=290');
                      updateSettings({
                        bgMode: 'video',
                        customYoutubeBg: {
                          videoId: 'RHQMl7SLp8s',
                          startSec: 290,
                          url: 'https://youtu.be/RHQMl7SLp8s?t=290',
                        },
                      });
                    }}
                  >
                    <img src={buildYoutubeThumbUrl('RHQMl7SLp8s')} alt="" className="yt-preset-thumb" />
                    <div className="yt-preset-copy">
                      <strong>Гірський дрифт 4K</strong>
                      <span className="font-mono">з 04:50</span>
                    </div>
                  </button>
                </div>

                {state.settings.customYoutubeBg?.videoId ? (
                  <div className="yt-bg-active">
                    <img
                      src={buildYoutubeThumbUrl(state.settings.customYoutubeBg.videoId)}
                      alt=""
                      className="yt-bg-thumb"
                    />
                    <div className="yt-bg-active-info">
                      <span className="yt-bg-status">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        <span>Активно на фоні</span>
                      </span>
                      <span className="yt-bg-meta font-mono">
                        ID: {state.settings.customYoutubeBg.videoId}
                        {state.settings.customYoutubeBg.startSec > 0
                          ? ` · з ${formatYoutubeStart(state.settings.customYoutubeBg.startSec)}`
                          : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm yt-bg-reset"
                      onClick={handleResetYoutubeBg}
                      title="Повернути стандартне відео: Київ 4K (02:40–21:00)"
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      <span>Скинути</span>
                    </button>
                  </div>
                ) : (
                  <p className="yt-bg-hint">
                    За замовчуванням грає <strong>Kyiv City Drive 4K</strong> (02:40–21:00 по колу).
                    Можете вставити своє посилання з <strong>youtube.com</strong> або{' '}
                    <strong>youtu.be</strong>.
                  </p>
                )}
              </div>

              {/* Video Stream Quality Control: Real Native YouTube Picker (Zero-Reload) */}
              {state.settings.bgMode === 'video' && (
                <div className="setting-block">
                  <div className="quality-head">
                    <span className="setting-label">Якість відео</span>
                    {bgQualityMeta.current && formatQualityLabel(bgQualityMeta.current) && (
                      <span className="quality-live-pill font-mono">
                        Зараз: {formatQualityLabel(bgQualityMeta.current)}
                      </span>
                    )}
                  </div>

                  <div className="yt-quality-box">
                    <div className="yt-avail-row font-mono" aria-label="Доступні якості відео">
                      {VIDEO_QUALITY_OPTIONS.filter((o) => o.id !== 'auto').map((opt) => {
                        const curNorm =
                          bgQualityMeta.current === 'hd2160' ? 'highres' : bgQualityMeta.current;
                        const isCurrent = curNorm === opt.id;
                        const avail = bgQualityMeta.available;
                        const isAvailable =
                          !Array.isArray(avail) ||
                          avail.length === 0 ||
                          avail.includes(opt.id) ||
                          (opt.id === 'highres' && avail.includes('hd2160'));
                        return (
                          <span
                            key={opt.id}
                            className={`yt-avail-chip ${isCurrent ? 'is-current' : ''} ${
                              !isAvailable ? 'is-missing' : ''
                            }`}
                          >
                            {opt.label}
                            {opt.badge && <sup>{opt.badge}</sup>}
                          </span>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      className="yt-quality-open-btn"
                      onClick={openYoutubeQualityPicker}
                    >
                      <Settings size={16} aria-hidden="true" />
                      <span>Обрати якість у плеєрі YouTube (4K – 360p)</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Background Video Sound Toggle (OFF by default) + Always-Visible Volume Slider */}
              {state.settings.bgMode === 'video' && (() => {
                const soundOn = Boolean(state.settings.bgVideoSound);
                const savedVol = state.settings.bgVideoVolume ?? 50;
                const displayVol = soundOn ? savedVol : 0;
                return (
                  <div className="yt-sound-box">
                    <label className="setting-toggle yt-sound-toggle" htmlFor="setting-bg-sound">
                      <div>
                        <strong>Звук фонового відео</strong>
                        <span>
                          На початку завжди вимкнено — вмикайте і регулюйте гучність нижче
                        </span>
                      </div>
                      <input
                        id="setting-bg-sound"
                        name="bgVideoSound"
                        type="checkbox"
                        checked={soundOn}
                        onChange={(e) => {
                          const next = e.target.checked;
                          updateSettings({
                            bgVideoSound: next,
                            ...(next && savedVol <= 0 ? { bgVideoVolume: 50 } : {}),
                          });
                        }}
                      />
                    </label>

                    <div className={`yt-volume-row ${!soundOn ? 'is-muted' : ''}`}>
                      <div className="quality-head">
                        <span className="setting-label yt-vol-lbl">
                          {!soundOn ? (
                            <VolumeX size={14} aria-hidden="true" />
                          ) : displayVol < 50 ? (
                            <Volume1 size={14} aria-hidden="true" />
                          ) : (
                            <Volume2 size={14} aria-hidden="true" />
                          )}
                          <span>Гучність фонового відео</span>
                        </span>
                        <span className="opacity-val-pill font-mono">
                          {soundOn ? `${displayVol}%` : 'Вимк.'}
                        </span>
                      </div>
                      <input
                        id="setting-bg-volume"
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={displayVol}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (val <= 0) {
                            updateSettings({ bgVideoSound: false });
                          } else {
                            updateSettings({ bgVideoSound: true, bgVideoVolume: val });
                          }
                        }}
                        className="opacity-slider"
                        aria-label="Гучність фонового відео у відсотках"
                      />
                      <div className="opacity-presets yt-vol-presets">
                        {[
                          { label: 'Вимк.', val: 0 },
                          { label: 'Тихо 15%', val: 15 },
                          { label: '50%', val: 50 },
                          { label: '85%', val: 85 },
                        ].map((p) => {
                          const isActive = p.val === 0 ? !soundOn : soundOn && displayVol === p.val;
                          return (
                            <button
                              key={p.val}
                              type="button"
                              className={`opacity-preset-btn ${isActive ? 'is-active' : ''}`}
                              onClick={() => {
                                if (p.val === 0) {
                                  updateSettings({ bgVideoSound: false });
                                } else {
                                  updateSettings({ bgVideoSound: true, bgVideoVolume: p.val });
                                }
                              }}
                            >
                              {p.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Quiz Panel Transparency Slider (Live across Desktop & Mobile) */}
              <div className="setting-block">
                <div className="quality-head">
                  <span className="setting-label">Прозорість панелі тесту</span>
                  <span className="opacity-val-pill font-mono">{quizOpacityPct}%</span>
                </div>
                <div className="opacity-control-box">
                  <input
                    id="setting-quiz-opacity"
                    type="range"
                    min={15}
                    max={100}
                    step={5}
                    value={quizOpacityPct}
                    onChange={(e) => updateSettings({ quizPanelOpacity: Number(e.target.value) })}
                    className="opacity-slider"
                    aria-label="Прозорість панелі тесту у відсотках"
                  />
                  <div className="opacity-presets">
                    {[
                      { label: 'Скло (25%)', val: 25 },
                      { label: 'Баланс (60%)', val: 60 },
                      { label: 'Щільна (95%)', val: 95 },
                    ].map((p) => (
                      <button
                        key={p.val}
                        type="button"
                        className={`opacity-preset-btn ${quizOpacityPct === p.val ? 'is-active' : ''}`}
                        onClick={() => updateSettings({ quizPanelOpacity: p.val })}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Background Opacity / Mood (Applies to Video, YouTube, and 3D) */}
              {(state.settings.bgMode === 'video' || state.settings.bgMode === '3d') && (
                <div className="setting-block">
                  <span className="setting-label">Видимість та насиченість фону</span>
                  <div className="segmented-control">
                    {[
                      { id: 'soft', label: 'Легкий' },
                      { id: 'balanced', label: 'Баланс' },
                      { id: 'vivid', label: 'Виразний' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`seg-btn ${
                          (state.settings.bgIntensity || 'balanced') === opt.id ? 'is-active' : ''
                        }`}
                        onClick={() => updateSettings({ bgIntensity: opt.id })}
                      >
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <form method="dialog" className="modal-actions">
          <button type="submit" className="btn btn-primary" autoFocus>
            Готово
          </button>
        </form>
      </dialog>
    </div>
  );
}