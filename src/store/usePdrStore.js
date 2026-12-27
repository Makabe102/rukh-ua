import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';

const STORAGE_KEY = 'rukh_pdr_state_v1';

const DEFAULT_STATE = {
  category: 'B',
  progress: {}, // { [questionId]: { attempts, correct, wrong, lastWrong, bookmarked, lastSeen } }
  examHistory: [], // [{ id, mode, category, date, total, correct, wrong, durationSec, passed }]
  ticketStatus: {},
  streak: { count: 0, lastDay: null, solvedToday: 0 },
  settings: {
    theme: 'dark', // 'dark' | 'light' | 'system'
    bgMode: 'video', // 'video' | '3d' | 'off'
    bgIntensity: 'balanced', // 'soft' | 'balanced' | 'vivid'
    scene3d: 'active', // 'active' | 'calm' | 'off'
    sound: true,
    strictExamStop: true,
    autoAdvance: false,
  },
};

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function yesterdayKey() {
  const d = new Date(Date.now() - 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const VALID_CATEGORIES = new Set(['A', 'B', 'C', 'D', 'E', 'T']);
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizePlainObject(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  const out = Object.create(null);
  for (const [k, v] of Object.entries(obj)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    out[k] = v;
  }
  return { ...out };
}

function sanitizeCategory(cat) {
  return VALID_CATEGORIES.has(cat) ? cat : 'B';
}

function loadInitial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return DEFAULT_STATE;
    return {
      ...DEFAULT_STATE,
      category: sanitizeCategory(parsed.category),
      progress: sanitizePlainObject(parsed.progress),
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory.slice(0, 60) : [],
      ticketStatus: {},
      settings: { ...DEFAULT_STATE.settings, ...sanitizePlainObject(parsed.settings) },
      streak: { ...DEFAULT_STATE.streak, ...sanitizePlainObject(parsed.streak) },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

/**
 * Non-destructive merge between local guest state and Supabase cloud row:
 * - Never loses answered questions, bookmarks, or passed exams when signing in
 * - Strictly preserves the latest `lastSeen` answer per question so 80% readiness stays exact
 */
function mergeLocalAndCloudState(localState, cloudRow) {
  if (!cloudRow) return localState;

  const cloudProgress = sanitizePlainObject(cloudRow.progress);
  const localProgress = sanitizePlainObject(localState.progress);

  const mergedProgress = { ...cloudProgress };
  for (const [qId, lq] of Object.entries(localProgress)) {
    if (FORBIDDEN_KEYS.has(qId) || !lq || typeof lq !== 'object') continue;
    const cq = cloudProgress[qId];
    if (!cq) {
      mergedProgress[qId] = lq;
      continue;
    }
    const lSeen = Number(lq.lastSeen) || 0;
    const cSeen = Number(cq.lastSeen) || 0;
    const newer = lSeen >= cSeen ? lq : cq;
    mergedProgress[qId] = {
      attempts: Math.max(lq.attempts || 0, cq.attempts || 0),
      correct: Math.max(lq.correct || 0, cq.correct || 0),
      wrong: Math.max(lq.wrong || 0, cq.wrong || 0),
      lastWrong: Boolean(newer.lastWrong),
      bookmarked: Boolean(lq.bookmarked || cq.bookmarked),
      lastSeen: Math.max(lSeen, cSeen),
    };
  }

  // Merge exam history deduplicated by id (or timestamp+category+total)
  const cloudExams = Array.isArray(cloudRow.exam_history) ? cloudRow.exam_history : [];
  const localExams = Array.isArray(localState.examHistory) ? localState.examHistory : [];
  const examMap = new Map();
  for (const ex of [...cloudExams, ...localExams]) {
    if (!ex) continue;
    const key = ex.id || `${ex.date}_${ex.category}_${ex.total}_${ex.correct}`;
    if (!examMap.has(key)) examMap.set(key, ex);
  }
  const mergedExams = Array.from(examMap.values())
    .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime())
    .slice(0, 60);

  // Merge streak (keep fresher date or higher count)
  const cs = cloudRow.streak && typeof cloudRow.streak === 'object' ? cloudRow.streak : {};
  const ls = localState.streak || {};
  let mergedStreak = { ...DEFAULT_STATE.streak, ...cs };
  if ((ls.lastDay || '') > (cs.lastDay || '')) {
    mergedStreak = { ...DEFAULT_STATE.streak, ...ls };
  } else if (ls.lastDay && ls.lastDay === cs.lastDay) {
    mergedStreak = {
      count: Math.max(ls.count || 0, cs.count || 0),
      lastDay: ls.lastDay,
      solvedToday: Math.max(ls.solvedToday || 0, cs.solvedToday || 0),
    };
  }

  const cloudHasData = Object.keys(cloudProgress).length > 0 || cloudExams.length > 0;
  const mergedSettings = {
    ...DEFAULT_STATE.settings,
    ...(cloudRow.settings && typeof cloudRow.settings === 'object' ? cloudRow.settings : {}),
    ...localState.settings,
  };

  return {
    ...localState,
    category: cloudHasData && cloudRow.category ? cloudRow.category : localState.category,
    progress: mergedProgress,
    examHistory: mergedExams,
    streak: mergedStreak,
    settings: mergedSettings,
  };
}

export function applyThemePreference(pref) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const sup = document.querySelector('meta[name="supported-color-schemes"]');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  let resolved = 'dark';
  if (pref === 'light' || pref === 'dark') {
    resolved = pref;
    try {
      localStorage.setItem('rukh-color-scheme', pref);
    } catch {}
  } else {
    resolved = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    try {
      localStorage.removeItem('rukh-color-scheme');
    } catch {}
  }
  const onlyScheme = `only ${resolved}`;
  if (meta) meta.setAttribute('content', onlyScheme);
  if (sup) sup.setAttribute('content', onlyScheme);
  if (themeMeta) themeMeta.setAttribute('content', resolved === 'light' ? '#eef3f9' : '#090b10');
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = onlyScheme;
  return resolved;
}

export function usePdrStore(user = null, isBlocked = false) {
  const [state, setState] = useState(loadInitial);
  const [resolvedTheme, setResolvedTheme] = useState(() =>
    applyThemePreference(loadInitial().settings.theme)
  );
  const [syncStatus, setSyncStatus] = useState('local'); // 'local' | 'syncing' | 'synced' | 'error'
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const stateRef = useRef(state);
  stateRef.current = state;

  const hydratedUserIdRef = useRef(null);
  const skipNextPushRef = useRef(false);
  const saveTimerRef = useRef(null);
  const dirtyRef = useRef(false);
  const lastPullRef = useRef(0);
  const backoffUntilRef = useRef(0);

  // Persist locally on every update
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  // Apply color scheme and listen for OS changes when in system mode
  useEffect(() => {
    setResolvedTheme(applyThemePreference(state.settings.theme));
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const handler = () => {
      if (state.settings.theme === 'system') {
        setResolvedTheme(applyThemePreference('system'));
      }
    };
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, [state.settings.theme]);

  const pushStateToCloud = useCallback(async (userId, snapshot) => {
    if (!supabase || !userId || isBlocked) return false;
    if (Date.now() < backoffUntilRef.current) return false;
    setSyncStatus('syncing');
    try {
      const { error } = await supabase.from('user_pdr_state').upsert(
        {
          user_id: userId,
          category: sanitizeCategory(snapshot.category),
          progress: snapshot.progress,
          exam_history: Array.isArray(snapshot.examHistory)
            ? snapshot.examHistory.slice(0, 60)
            : [],
          streak: snapshot.streak,
          settings: snapshot.settings,
        },
        { onConflict: 'user_id' }
      );
      if (error) {
        if (error.code === 'P0001' || String(error.message || '').includes('Забагато')) {
          backoffUntilRef.current = Date.now() + 20000;
        }
        throw error;
      }
      dirtyRef.current = false;
      setSyncStatus('synced');
      setLastSyncedAt(Date.now());
      return true;
    } catch {
      setSyncStatus('error');
      return false;
    }
  }, [isBlocked]);

  // Bi-directional automatic sync: pulls latest cloud row, merges non-destructively,
  // and writes back ONLY if cloud row didn't exist yet or local had newer changes.
  const syncFromCloud = useCallback(
    async (userId, isInitial = false) => {
      if (!supabase || !userId) return;
      lastPullRef.current = Date.now();
      if (isInitial) setSyncStatus('syncing');
      try {
        const { data, error } = await supabase
          .from('user_pdr_state')
          .select('category, progress, exam_history, streak, settings, updated_at')
          .eq('user_id', userId)
          .maybeSingle();

        if (error) throw error;

        const merged = mergeLocalAndCloudState(stateRef.current, data);
        const cloudSnapshot = data
          ? JSON.stringify({
              c: data.category,
              p: data.progress,
              e: data.exam_history,
              s: data.streak,
              cfg: data.settings,
            })
          : '';
        const mergedSnapshot = JSON.stringify({
          c: sanitizeCategory(merged.category),
          p: merged.progress,
          e: merged.examHistory,
          s: merged.streak,
          cfg: merged.settings,
        });

        const localChanged = JSON.stringify(stateRef.current) !== JSON.stringify(merged);
        if (localChanged) {
          skipNextPushRef.current = true;
          setState(merged);
        }
        hydratedUserIdRef.current = userId;

        if (!isBlocked && (!data || dirtyRef.current || mergedSnapshot !== cloudSnapshot)) {
          await pushStateToCloud(userId, merged);
        } else {
          setSyncStatus('synced');
          setLastSyncedAt(Date.now());
        }
      } catch {
        setSyncStatus('error');
      }
    },
    [isBlocked, pushStateToCloud]
  );

  // 1. Initial auto-hydration on sign-in + automatic background multi-device sync
  useEffect(() => {
    if (!user?.id || !supabase) {
      hydratedUserIdRef.current = null;
      dirtyRef.current = false;
      setSyncStatus('local');
      setLastSyncedAt(null);
      return;
    }

    if (hydratedUserIdRef.current !== user.id) {
      syncFromCloud(user.id, true);
    }

    const pullIfStale = () => {
      if (document.hidden || !navigator.onLine) return;
      if (Date.now() - lastPullRef.current < 15000) return;
      syncFromCloud(user.id, false);
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (dirtyRef.current && !isBlocked) {
          clearTimeout(saveTimerRef.current);
          pushStateToCloud(user.id, stateRef.current);
        }
      } else {
        pullIfStale();
      }
    };

    const onOnline = () => {
      if (dirtyRef.current && !isBlocked) {
        pushStateToCloud(user.id, stateRef.current);
      } else {
        syncFromCloud(user.id, false);
      }
    };

    const intervalId = setInterval(pullIfStale, 45000);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', pullIfStale);
    window.addEventListener('online', onOnline);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', pullIfStale);
      window.removeEventListener('online', onOnline);
    };
  }, [user?.id, isBlocked, syncFromCloud, pushStateToCloud]);

  // 2. Debounced auto-save to Supabase on every local answer/exam/bookmark/setting update
  useEffect(() => {
    if (!user?.id || !supabase || isBlocked) return;
    if (hydratedUserIdRef.current !== user.id) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }

    dirtyRef.current = true;
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      pushStateToCloud(user.id, stateRef.current);
    }, 850);

    return () => clearTimeout(saveTimerRef.current);
  }, [state, user?.id, isBlocked, pushStateToCloud]);

  const setCategory = useCallback((category) => {
    setState((s) => ({ ...s, category: sanitizeCategory(category) }));
  }, []);

  const updateSettings = useCallback((patch) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const recordAnswer = useCallback((questionId, isCorrect) => {
    setState((s) => {
      const prev = s.progress[questionId] || {
        attempts: 0,
        correct: 0,
        wrong: 0,
        lastWrong: false,
        bookmarked: false,
        lastSeen: 0,
      };
      const updatedQ = {
        ...prev,
        attempts: prev.attempts + 1,
        correct: prev.correct + (isCorrect ? 1 : 0),
        wrong: prev.wrong + (isCorrect ? 0 : 1),
        lastWrong: !isCorrect,
        lastSeen: Date.now(),
      };

      const today = todayKey();
      const yest = yesterdayKey();
      let streak = { ...s.streak };
      if (streak.lastDay === today) {
        streak.solvedToday = (streak.solvedToday || 0) + 1;
      } else if (streak.lastDay === yest) {
        streak = { count: (streak.count || 0) + 1, lastDay: today, solvedToday: 1 };
      } else {
        streak = { count: 1, lastDay: today, solvedToday: 1 };
      }

      return {
        ...s,
        progress: { ...s.progress, [questionId]: updatedQ },
        streak,
      };
    });
  }, []);

  const toggleBookmark = useCallback((questionId) => {
    setState((s) => {
      const prev = s.progress[questionId] || {
        attempts: 0,
        correct: 0,
        wrong: 0,
        lastWrong: false,
        bookmarked: false,
        lastSeen: 0,
      };
      return {
        ...s,
        progress: {
          ...s.progress,
          [questionId]: { ...prev, bookmarked: !prev.bookmarked },
        },
      };
    });
  }, []);

  const recordExamResult = useCallback((result) => {
    setState((s) => ({
      ...s,
      examHistory: [
        { ...result, id: `ex_${Date.now()}`, date: new Date().toISOString() },
        ...s.examHistory,
      ].slice(0, 60),
    }));
  }, []);

  const exportProgress = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rukh-pdr-backup-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state]);

  const importProgress = useCallback((jsonText) => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object') return false;
      setState({
        ...DEFAULT_STATE,
        ...parsed,
        settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
        streak: { ...DEFAULT_STATE.streak, ...(parsed.streak || {}) },
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetProgress = useCallback(() => {
    setState((s) => ({
      ...DEFAULT_STATE,
      category: s.category,
      settings: s.settings,
    }));
  }, []);

  return {
    state,
    resolvedTheme,
    syncStatus,
    lastSyncedAt,
    setCategory,
    updateSettings,
    recordAnswer,
    toggleBookmark,
    recordExamResult,
    exportProgress,
    importProgress,
    resetProgress,
  };
}
