import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Shield,
  Users,
  CheckCircle2,
  Clock,
  ShieldBan,
  Search,
  RefreshCw,
  Eye,
  Sliders,
  X,
  AlertCircle,
  Flame,
  Calendar,
  Unlock,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { DRIVING_CATEGORIES } from '../data/pdrReference';
import { computeCategoryTelemetry, formatTimeMMSS } from '../utils/examBuilder';
import { getEffectiveStreakCount } from '../store/usePdrStore';

const DURATION_PRESETS = [
  { label: '15 хв', minutes: 15 },
  { label: '1 год', minutes: 60 },
  { label: '6 год', minutes: 360 },
  { label: '24 год', minutes: 1440 },
  { label: '3 дні', minutes: 4320 },
  { label: '7 днів', minutes: 10080 },
  { label: '30 днів', minutes: 43200 },
];

const REASON_TEMPLATES = [
  'Порушення правил платформи',
  'Підозріла активність акаунта',
  'Тимчасова перевірка облікового запису',
  'Зловживання або спам',
];

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatRemainingShort(iso) {
  if (!iso) return '';
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs <= 0) return 'минув';
  const mins = Math.ceil(diffMs / 60000);
  if (mins < 60) return `ще ${mins} хв`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `ще ${hrs} год ${mins % 60} хв`;
  const days = Math.floor(hrs / 24);
  return `ще ${days} дн. ${hrs % 24} год`;
}

function toDatetimeLocalValue(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function AdminView({ allQuestions, topics }) {
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'restricted' | 'banned'

  // Inspected profile modal state
  const [inspectedUser, setInspectedUser] = useState(null);
  const inspectDlgRef = useRef(null);

  // Moderation modal state
  const [modUser, setModUser] = useState(null);
  const [modAction, setModAction] = useState('restricted'); // 'restricted' | 'banned' | 'active'
  const [timeMode, setTimeMode] = useState('preset'); // 'preset' | 'custom_dur' | 'exact_date'
  const [presetMinutes, setPresetMinutes] = useState(60);
  const [customVal, setCustomVal] = useState(2);
  const [customUnit, setCustomUnit] = useState('hours'); // 'minutes' | 'hours' | 'days'
  const [exactDateTime, setExactDateTime] = useState(() =>
    toDatetimeLocalValue(new Date(Date.now() + 2 * 3600 * 1000))
  );
  const [modReason, setModReason] = useState('');
  const [modSaving, setModSaving] = useState(false);
  const [modError, setModError] = useState(null);
  const modDlgRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchUsers = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError(null);
    try {
      const [usersRes, auditRes] = await Promise.all([
        supabase.rpc('admin_list_users'),
        supabase
          .from('admin_audit_logs')
          .select('id, admin_email, target_email, action_status, restricted_until, reason, created_at')
          .order('created_at', { ascending: false })
          .limit(20),
      ]);
      if (usersRes.error) throw usersRes.error;
      setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
      if (!auditRes.error && Array.isArray(auditRes.data)) {
        setAuditLogs(auditRes.data);
      }
    } catch (err) {
      setError(err?.message || 'Не вдалося завантажити список користувачів');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Compute live readiness telemetry per registered user
  const enrichedUsers = useMemo(() => {
    return users.map((u) => {
      const catId = u.category || 'B';
      const catMeta = DRIVING_CATEGORIES.find((c) => c.id === catId) || DRIVING_CATEGORIES[1];
      const telemetry = computeCategoryTelemetry(
        allQuestions,
        topics,
        catId,
        u.progress || {},
        u.exam_history || []
      );
      const isRestrictedActive =
        u.status === 'restricted' &&
        u.restricted_until &&
        new Date(u.restricted_until).getTime() > Date.now();
      const effectiveStatus =
        u.status === 'banned' ? 'banned' : isRestrictedActive ? 'restricted' : 'active';
      return {
        ...u,
        catMeta,
        telemetry,
        effectiveStatus,
      };
    });
  }, [users, allQuestions, topics]);

  const counts = useMemo(() => {
    let active = 0;
    let restricted = 0;
    let banned = 0;
    const dayAgo = Date.now() - 86400000;
    let activeToday = 0;
    for (const u of enrichedUsers) {
      if (u.effectiveStatus === 'banned') banned++;
      else if (u.effectiveStatus === 'restricted') restricted++;
      else active++;
      if (u.last_seen_at && new Date(u.last_seen_at).getTime() >= dayAgo) activeToday++;
    }
    return {
      total: enrichedUsers.length,
      active,
      restricted,
      banned,
      activeToday,
    };
  }, [enrichedUsers]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enrichedUsers.filter((u) => {
      if (statusFilter !== 'all' && u.effectiveStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        (u.full_name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.moderation_reason || '').toLowerCase().includes(q)
      );
    });
  }, [enrichedUsers, query, statusFilter]);

  const openInspect = (u) => {
    setInspectedUser(u);
    inspectDlgRef.current?.showModal();
  };

  const openModeration = (u) => {
    setModUser(u);
    setModError(null);
    setModReason(u.moderation_reason || '');
    if (u.effectiveStatus === 'banned' || u.effectiveStatus === 'restricted') {
      setModAction('active');
    } else {
      setModAction('restricted');
    }
    setTimeMode('preset');
    setPresetMinutes(60);
    setCustomVal(2);
    setCustomUnit('hours');
    setExactDateTime(toDatetimeLocalValue(new Date(Date.now() + 2 * 3600 * 1000)));
    modDlgRef.current?.showModal();
  };

  const computedPreviewUntil = useMemo(() => {
    if (modAction !== 'restricted') return null;
    if (timeMode === 'exact_date') {
      const d = new Date(exactDateTime);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    const mins =
      timeMode === 'preset'
        ? presetMinutes
        : Math.max(
            1,
            Math.round(
              (Number(customVal) || 1) *
                (customUnit === 'days' ? 1440 : customUnit === 'hours' ? 60 : 1)
            )
          );
    return new Date(Date.now() + mins * 60000);
  }, [modAction, timeMode, presetMinutes, customVal, customUnit, exactDateTime]);

  const handleApplyModeration = async () => {
    if (!supabase || !modUser) return;
    setModError(null);

    let durationMinutes = null;
    let customUntilIso = null;

    if (modAction === 'restricted') {
      if (timeMode === 'exact_date') {
        const d = new Date(exactDateTime);
        if (Number.isNaN(d.getTime()) || d.getTime() <= Date.now()) {
          setModError('Оберіть дату й час у майбутньому.');
          return;
        }
        customUntilIso = d.toISOString();
      } else if (timeMode === 'custom_dur') {
        const num = Number(customVal);
        if (!Number.isFinite(num) || num <= 0) {
          setModError('Вкажіть коректну тривалість обмеження більше 0.');
          return;
        }
        durationMinutes = Math.max(
          1,
          Math.round(num * (customUnit === 'days' ? 1440 : customUnit === 'hours' ? 60 : 1))
        );
      } else {
        durationMinutes = presetMinutes;
      }
    }

    setModSaving(true);
    try {
      const { error: rpcErr } = await supabase.rpc('admin_moderate_user', {
        target_user_id: modUser.user_id,
        new_status: modAction,
        duration_minutes: durationMinutes,
        custom_until: customUntilIso,
        reason: modAction === 'active' ? '' : modReason.trim(),
      });
      if (rpcErr) throw rpcErr;

      modDlgRef.current?.close();
      await fetchUsers();
      showToast(
        modAction === 'banned'
          ? `Акаунт ${modUser.email} заблоковано назавжди.`
          : modAction === 'restricted'
          ? `Акаунт ${modUser.email} тимчасово обмежено.`
          : `Обмеження для ${modUser.email} знято — доступ відновлено.`
      );
    } catch (err) {
      setModError(err?.message || 'Не вдалося застосувати дію модерації');
    } finally {
      setModSaving(false);
    }
  };

  // All 6 categories telemetry for currently inspected user
  const inspectedCatBreakdown = useMemo(() => {
    if (!inspectedUser) return [];
    return DRIVING_CATEGORIES.map((cat) => ({
      cat,
      t: computeCategoryTelemetry(
        allQuestions,
        topics,
        cat.id,
        inspectedUser.progress || {},
        inspectedUser.exam_history || []
      ),
    }));
  }, [inspectedUser, allQuestions, topics]);

  return (
    <div className="view-stack admin-stack">
      {/* 1. Admin Console Header */}
      <section className="page-hero glass-panel">
        <div className="page-hero-top">
          <div>
            <span className="eyebrow">АДМІНІСТРАТОР РУХ ПДР · КЕРУВАННЯ КОРИСТУВАЧАМИ</span>
            <h1 className="page-title" id="view-heading" tabIndex={-1}>
              Адмін-панель платформи
            </h1>
            <p className="page-desc">
              Переглядайте всіх зареєстрованих користувачів, їхній прогрес готовності до іспиту,
              блокуйте порушників або встановлюйте тимчасові обмеження на будь-який строк із
              причиною.
            </p>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={fetchUsers}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'spin-icon' : ''} aria-hidden="true" />
            <span>Оновити список</span>
          </button>
        </div>

        {toast && (
          <div className="import-toast" role="status">
            {toast}
          </div>
        )}

        {error && (
          <div className="account-error-box" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* 2. KPI Metrics Strip */}
      <section className="kpi-grid" aria-label="Статистика акаунтів">
        <div className="kpi-card glass-panel">
          <div className="kpi-head">
            <span>Усього акаунтів</span>
            <Users size={16} className="text-cyan" aria-hidden="true" />
          </div>
          <div className="kpi-val font-mono">{counts.total}</div>
          <div className="kpi-sub font-mono">За 24 год активні: {counts.activeToday}</div>
        </div>

        <div className="kpi-card glass-panel">
          <div className="kpi-head">
            <span>Активні</span>
            <CheckCircle2 size={16} className="text-emerald" aria-hidden="true" />
          </div>
          <div className="kpi-val font-mono text-emerald">{counts.active}</div>
          <div className="kpi-sub">Повний доступ до навчання</div>
        </div>

        <div className="kpi-card glass-panel">
          <div className="kpi-head">
            <span>Тимчасово обмежені</span>
            <Clock size={16} className="text-amber" aria-hidden="true" />
          </div>
          <div className="kpi-val font-mono text-amber">{counts.restricted}</div>
          <div className="kpi-sub">З авто-розблокуванням по таймеру</div>
        </div>

        <div className="kpi-card glass-panel">
          <div className="kpi-head">
            <span>Заблоковані</span>
            <ShieldBan size={16} className="text-crimson" aria-hidden="true" />
          </div>
          <div className="kpi-val font-mono text-crimson">{counts.banned}</div>
          <div className="kpi-sub">Перманентне блокування</div>
        </div>
      </section>

      {/* 3. Search + Status Filter Toolbar */}
      <div className="admin-toolbar glass-panel">
        <label className="search-field admin-search" htmlFor="admin-user-search">
          <Search size={16} className="text-muted" aria-hidden="true" />
          <input
            id="admin-user-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Пошук за ім’ям, email або причиною..."
          />
        </label>

        <div className="filter-pills" role="tablist" aria-label="Фільтр за статусом акаунта">
          {[
            { id: 'all', label: `Усі (${counts.total})` },
            { id: 'active', label: `Активні (${counts.active})` },
            { id: 'restricted', label: `Обмежені (${counts.restricted})` },
            { id: 'banned', label: `Заблоковані (${counts.banned})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              className={`filter-chip ${statusFilter === tab.id ? 'is-active' : ''}`}
              onClick={() => setStatusFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Registered Users Roster */}
      <section className="admin-users-list" aria-label="Список зареєстрованих користувачів">
        {loading && users.length === 0 ? (
          <div className="loading-card glass-panel">
            <div className="spinner" />
            <p>Завантаження профілів користувачів...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="empty-card glass-panel">
            <Users size={28} className="text-muted" aria-hidden="true" />
            <h2>Користувачів не знайдено</h2>
            <p className="text-secondary">
              Спробуйте змінити пошуковий запит або перемкніть фільтр статусу.
            </p>
          </div>
        ) : (
          filteredUsers.map((u) => {
            const isTargetAdmin = u.role === 'admin';
            return (
              <article
                key={u.user_id}
                className={`admin-user-card glass-panel ${
                  u.effectiveStatus === 'banned'
                    ? 'is-banned'
                    : u.effectiveStatus === 'restricted'
                    ? 'is-restricted'
                    : ''
                }`}
              >
                <div className="admin-user-main">
                  {u.avatar_url && u.avatar_url.startsWith('https://') ? (
                    <img
                      src={u.avatar_url}
                      alt=""
                      className="admin-user-avatar"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="admin-user-avatar-fallback">
                      {(u.full_name || u.email || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div className="admin-user-id">
                    <div className="admin-user-name-row">
                      <strong>{u.full_name || 'Користувач'}</strong>
                      {isTargetAdmin && (
                        <span className="pill pill-amber">
                          <Shield size={11} aria-hidden="true" /> Адмін
                        </span>
                      )}
                      {u.effectiveStatus === 'active' ? (
                        <span className="pill pill-emerald">Активний</span>
                      ) : u.effectiveStatus === 'restricted' ? (
                        <span className="pill pill-amber">
                          <Clock size={11} aria-hidden="true" /> Обмежений (
                          {formatRemainingShort(u.restricted_until)})
                        </span>
                      ) : (
                        <span className="pill pill-crimson">
                          <ShieldBan size={11} aria-hidden="true" /> Заблокований
                        </span>
                      )}
                    </div>

                    <div className="admin-user-email font-mono">{u.email}</div>

                    <div className="admin-user-dates font-mono">
                      <span>Реєстрація: {formatDateTime(u.created_at)}</span>
                      <span>·</span>
                      <span>Активність: {formatDateTime(u.last_seen_at)}</span>
                    </div>

                    {u.effectiveStatus !== 'active' && (
                      <div className="admin-user-reason">
                        <strong>Причина:</strong>{' '}
                        {u.moderation_reason || 'Без уточнення'}
                        {u.effectiveStatus === 'restricted' && u.restricted_until && (
                          <span className="font-mono">
                            {' '}
                            · до {formatDateTime(u.restricted_until)}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="admin-user-stats">
                  <div className="admin-stat-box">
                    <span className="admin-stat-lbl">Категорія</span>
                    <strong className="font-mono">{u.catMeta.code}</strong>
                  </div>
                  <div className="admin-stat-box">
                    <span className="admin-stat-lbl">Готовність</span>
                    <strong
                      className={`font-mono ${
                        u.telemetry.readinessPct >= 80 ? 'text-emerald' : 'text-amber'
                      }`}
                    >
                      {u.telemetry.readinessDisplay}
                    </strong>
                  </div>
                  <div className="admin-stat-box">
                    <span className="admin-stat-lbl">Зараховано</span>
                    <strong className="font-mono">
                      {u.telemetry.mastered}/{u.telemetry.total}
                    </strong>
                  </div>
                  <div className="admin-stat-box">
                    <span className="admin-stat-lbl">Серія іспитів</span>
                    <strong className="font-mono">
                      {Math.min(3, u.telemetry.examPassStreak)}/3
                    </strong>
                  </div>
                </div>

                <div className="admin-user-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openInspect(u)}
                  >
                    <Eye size={14} aria-hidden="true" />
                    <span>Профіль</span>
                  </button>

                  {isTargetAdmin ? (
                    <span className="admin-self-tag font-mono">Ваш адмін-АК</span>
                  ) : (
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        u.effectiveStatus === 'active' ? 'btn-danger' : 'btn-primary'
                      }`}
                      onClick={() => openModeration(u)}
                    >
                      {u.effectiveStatus === 'active' ? (
                        <>
                          <Sliders size={14} aria-hidden="true" />
                          <span>Обмежити / Блок</span>
                        </>
                      ) : (
                        <>
                          <Unlock size={14} aria-hidden="true" />
                          <span>Керувати / Зняти</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* 4.5 Immutable Security Audit Log (Moderation History) */}
      <section className="glass-panel analytics-panel" aria-label="Журнал безпеки та модерації">
        <div className="section-head">
          <div>
            <h2>Журнал безпеки (Аудит модерації)</h2>
            <p className="page-desc">
              Незмінний серверний запис усіх блокувань, обмежень і розблокувань.
            </p>
          </div>
          <span className="font-mono text-secondary">{auditLogs.length} подій</span>
        </div>
        {auditLogs.length === 0 ? (
          <p className="empty-inline">Поки що жодних дій модерації не виконувалося.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Час</th>
                  <th>Акаунт</th>
                  <th>Дія</th>
                  <th>До</th>
                  <th>Причина</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="font-mono">{formatDateTime(log.created_at)}</td>
                    <td className="font-mono">{log.target_email}</td>
                    <td>
                      <span
                        className={`pill ${
                          log.action_status === 'banned'
                            ? 'pill-crimson'
                            : log.action_status === 'restricted'
                            ? 'pill-amber'
                            : 'pill-emerald'
                        }`}
                      >
                        {log.action_status === 'banned'
                          ? 'Бан'
                          : log.action_status === 'restricted'
                          ? 'Обмеження'
                          : 'Розблоковано'}
                      </span>
                    </td>
                    <td className="font-mono">
                      {log.restricted_until ? formatDateTime(log.restricted_until) : '—'}
                    </td>
                    <td>{log.reason || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 5. Detailed User Profile Inspector Modal */}
      <dialog
        ref={inspectDlgRef}
        className="modal-dialog admin-inspect-dialog"
        closedby="any"
        aria-labelledby="admin-inspect-title"
        onClick={(e) => {
          if (e.target === inspectDlgRef.current) inspectDlgRef.current?.close();
        }}
      >
        {inspectedUser && (
          <>
            <div className="modal-header">
              <h1 id="admin-inspect-title" className="modal-title">
                Профіль користувача
              </h1>
              <form method="dialog">
                <button type="submit" className="icon-btn" aria-label="Закрити профіль">
                  <X size={18} />
                </button>
              </form>
            </div>

            <div className="account-profile-stack">
              <div className="account-id-card">
                {inspectedUser.avatar_url ? (
                  <img
                    src={inspectedUser.avatar_url}
                    alt=""
                    className="account-avatar-lg"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="account-avatar-fallback">
                    {(inspectedUser.full_name || 'U').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="account-id-meta">
                  <div className="account-id-name-row">
                    <strong>{inspectedUser.full_name}</strong>
                    <span
                      className={`pill ${
                        inspectedUser.effectiveStatus === 'banned'
                          ? 'pill-crimson'
                          : inspectedUser.effectiveStatus === 'restricted'
                          ? 'pill-amber'
                          : 'pill-emerald'
                      }`}
                    >
                      {inspectedUser.effectiveStatus === 'banned'
                        ? 'Заблокований'
                        : inspectedUser.effectiveStatus === 'restricted'
                        ? `Обмежений до ${formatDateTime(inspectedUser.restricted_until)}`
                        : 'Активний'}
                    </span>
                  </div>
                  <span className="account-id-email font-mono">{inspectedUser.email}</span>
                  <span className="admin-user-dates font-mono">
                    Створено: {formatDateTime(inspectedUser.created_at)} · Серія:{' '}
                    <Flame size={12} className="inline-icon-amber" aria-hidden="true" />
                    {getEffectiveStreakCount(inspectedUser.streak)} дн.
                  </span>
                </div>
              </div>

              {inspectedUser.effectiveStatus !== 'active' && (
                <div className="admin-user-reason">
                  <strong>Причина модерації:</strong>{' '}
                  {inspectedUser.moderation_reason || 'Без уточнення'}
                </div>
              )}

              <div className="account-cats-section">
                <span className="setting-label">Готовність по всіх 6 категоріях</span>
                <div className="account-cats-grid">
                  {inspectedCatBreakdown.map(({ cat, t }) => (
                    <div
                      key={cat.id}
                      className={`account-cat-chip ${
                        cat.id === inspectedUser.category ? 'is-active' : ''
                      }`}
                    >
                      <div className="account-cat-top font-mono">
                        <strong>{cat.code}</strong>
                        <span className={t.readinessPct >= 80 ? 'text-emerald' : 'text-amber'}>
                          {t.readinessDisplay}
                        </span>
                      </div>
                      <div className="mini-bar">
                        <div
                          className={`mini-bar-fill ${t.readinessPct >= 80 ? 'is-emerald' : ''}`}
                          style={{ width: `${Math.min(100, t.readinessPct)}%` }}
                        />
                      </div>
                      <span className="admin-cat-mini font-mono">
                        {t.mastered}/{t.total} · ісп {Math.min(3, t.examPassStreak)}/3
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="account-cats-section">
                <span className="setting-label">
                  Останні іспити ({(inspectedUser.exam_history || []).length})
                </span>
                {(inspectedUser.exam_history || []).length === 0 ? (
                  <p className="empty-inline">Користувач ще не складав іспити.</p>
                ) : (
                  <div className="admin-mini-exams">
                    {(inspectedUser.exam_history || []).slice(0, 6).map((ex) => (
                      <div key={ex.id || ex.date} className="admin-mini-exam-row font-mono">
                        <span>{formatDateTime(ex.date)}</span>
                        <span>{ex.category}</span>
                        <span>
                          {ex.correct}/{ex.total} ({formatTimeMMSS(ex.durationSec || 0)})
                        </span>
                        <span className={ex.passed ? 'text-emerald' : 'text-crimson'}>
                          {ex.passed ? 'Складено' : 'Не складено'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="modal-actions">
                {inspectedUser.role !== 'admin' && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => {
                      const target = inspectedUser;
                      inspectDlgRef.current?.close();
                      openModeration(target);
                    }}
                  >
                    <Sliders size={14} aria-hidden="true" />
                    <span>Керувати доступом</span>
                  </button>
                )}
                <form method="dialog">
                  <button type="submit" className="btn btn-primary btn-sm">
                    Закрити
                  </button>
                </form>
              </div>
            </div>
          </>
        )}
      </dialog>

      {/* 6. Moderation Action Modal (Temporary Time-Limited Restriction / Permanent Ban / Unblock + Reason) */}
      <dialog
        ref={modDlgRef}
        className="modal-dialog admin-mod-dialog"
        closedby="any"
        aria-labelledby="admin-mod-title"
        onClick={(e) => {
          if (e.target === modDlgRef.current) modDlgRef.current?.close();
        }}
      >
        {modUser && (
          <>
            <div className="modal-header">
              <h1 id="admin-mod-title" className="modal-title">
                Модерація акаунта
              </h1>
              <form method="dialog">
                <button type="submit" className="icon-btn" aria-label="Закрити модерацію">
                  <X size={18} />
                </button>
              </form>
            </div>

            <div className="settings-stack">
              <div className="admin-mod-target">
                <strong>{modUser.full_name}</strong>
                <span className="font-mono">{modUser.email}</span>
              </div>

              {/* Action Mode Selector */}
              <div className="setting-block">
                <span className="setting-label">Дія над акаунтом</span>
                <div className="segmented-control">
                  <button
                    type="button"
                    className={`seg-btn ${modAction === 'restricted' ? 'is-active' : ''}`}
                    onClick={() => setModAction('restricted')}
                  >
                    <Clock size={14} aria-hidden="true" />
                    <span>На час</span>
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${modAction === 'banned' ? 'is-active' : ''}`}
                    onClick={() => setModAction('banned')}
                  >
                    <ShieldBan size={14} aria-hidden="true" />
                    <span>Назавжди</span>
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${modAction === 'active' ? 'is-active' : ''}`}
                    onClick={() => setModAction('active')}
                  >
                    <Unlock size={14} aria-hidden="true" />
                    <span>Розблокувати</span>
                  </button>
                </div>
              </div>

              {/* Flexible Duration & Exact Date-Time Picker for Temporary Restriction */}
              {modAction === 'restricted' && (
                <div className="admin-duration-panel">
                  <div className="admin-dur-mode-row">
                    <button
                      type="button"
                      className={`filter-chip ${timeMode === 'preset' ? 'is-active' : ''}`}
                      onClick={() => setTimeMode('preset')}
                    >
                      Швидкий вибір
                    </button>
                    <button
                      type="button"
                      className={`filter-chip ${timeMode === 'custom_dur' ? 'is-active' : ''}`}
                      onClick={() => setTimeMode('custom_dur')}
                    >
                      Свій строк
                    </button>
                    <button
                      type="button"
                      className={`filter-chip ${timeMode === 'exact_date' ? 'is-active' : ''}`}
                      onClick={() => setTimeMode('exact_date')}
                    >
                      <Calendar size={13} aria-hidden="true" /> Точна дата
                    </button>
                  </div>

                  {timeMode === 'preset' ? (
                    <div className="admin-presets-grid">
                      {DURATION_PRESETS.map((p) => (
                        <button
                          key={p.minutes}
                          type="button"
                          className={`admin-preset-btn font-mono ${
                            presetMinutes === p.minutes ? 'is-active' : ''
                          }`}
                          onClick={() => setPresetMinutes(p.minutes)}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  ) : timeMode === 'custom_dur' ? (
                    <div className="admin-custom-dur-row">
                      <input
                        type="number"
                        min={1}
                        max={3650}
                        className="admin-input font-mono"
                        value={customVal}
                        onChange={(e) => setCustomVal(e.target.value)}
                        aria-label="Тривалість обмеження"
                      />
                      <select
                        className="admin-select"
                        value={customUnit}
                        onChange={(e) => setCustomUnit(e.target.value)}
                        aria-label="Одиниця часу"
                      >
                        <option value="minutes">хвилин</option>
                        <option value="hours">годин</option>
                        <option value="days">днів</option>
                      </select>
                    </div>
                  ) : (
                    <input
                      type="datetime-local"
                      className="admin-input font-mono"
                      value={exactDateTime}
                      min={toDatetimeLocalValue(new Date(Date.now() + 60000))}
                      onChange={(e) => setExactDateTime(e.target.value)}
                      aria-label="Дата й час завершення обмеження"
                    />
                  )}

                  {computedPreviewUntil && (
                    <div className="admin-until-preview font-mono">
                      Обмеження діятиме до: <strong>{formatDateTime(computedPreviewUntil)}</strong>
                    </div>
                  )}
                </div>
              )}

              {/* Reason Textarea + Quick Templates */}
              {modAction !== 'active' && (
                <div className="setting-block">
                  <label className="setting-label" htmlFor="admin-mod-reason">
                    Причина (користувач побачить її на екрані блокування)
                  </label>
                  <div className="admin-reason-chips">
                    {REASON_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl}
                        type="button"
                        className="admin-reason-chip"
                        onClick={() => setModReason(tpl)}
                      >
                        {tpl}
                      </button>
                    ))}
                  </div>
                  <textarea
                    id="admin-mod-reason"
                    rows={3}
                    maxLength={500}
                    className="admin-textarea"
                    value={modReason}
                    onChange={(e) => setModReason(e.target.value)}
                    placeholder="Напишіть причину блокування або обмеження..."
                  />
                </div>
              )}

              {modError && (
                <div className="account-error-box" role="alert">
                  <AlertCircle size={16} aria-hidden="true" />
                  <span>{modError}</span>
                </div>
              )}

              <div className="modal-actions">
                <form method="dialog">
                  <button type="submit" className="btn btn-secondary btn-sm">
                    Скасувати
                  </button>
                </form>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    modAction === 'banned'
                      ? 'btn-danger'
                      : modAction === 'restricted'
                      ? 'btn-primary'
                      : 'btn-primary'
                  }`}
                  onClick={handleApplyModeration}
                  disabled={modSaving}
                >
                  {modSaving
                    ? 'Збереження...'
                    : modAction === 'banned'
                    ? 'Заблокувати назавжди'
                    : modAction === 'restricted'
                    ? 'Обмежити доступ'
                    : 'Зняти обмеження'}
                </button>
              </div>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
