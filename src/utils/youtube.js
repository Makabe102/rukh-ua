/**
 * Strict YouTube-only URL parser & privacy-enhanced embed builder.
 * Rejects every non-YouTube domain and any invalid video ID.
 */

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

/**
 * Default built-in background video: Kyiv City Drive POV 4K
 * Loops seamlessly from 02:40 (160s) to 21:00 (1260s) -> back to 02:40.
 */
export const DEFAULT_YOUTUBE_BG = {
  videoId: 'x4Po5UKQKFo',
  startSec: 160,
  endSec: 1260,
  title: 'Kyiv City Drive 4K',
  url: 'https://www.youtube.com/watch?v=x4Po5UKQKFo&t=160s',
};

export const VIDEO_QUALITY_OPTIONS = [
  { id: 'auto', label: 'Авто', badge: null },
  { id: 'highres', label: '2160p', badge: '4K' },
  { id: 'hd1440', label: '1440p', badge: 'HD' },
  { id: 'hd1080', label: '1080p', badge: 'HD' },
  { id: 'hd720', label: '720p', badge: null },
  { id: 'large', label: '480p', badge: null },
  { id: 'medium', label: '360p', badge: null },
];

export const LOCAL_VIDEO_QUALITY_OPTIONS = [
  { id: 'auto', label: 'Авто', badge: null },
  { id: 'hd1080', label: '1080p', badge: 'HD' },
  { id: 'large', label: '540p', badge: null },
  { id: 'medium', label: '360p', badge: null },
];

const VALID_QUALITY_IDS = new Set(VIDEO_QUALITY_OPTIONS.map((q) => q.id));

export function sanitizeVideoQuality(raw) {
  if (raw === 'hd2160') return 'highres';
  return typeof raw === 'string' && VALID_QUALITY_IDS.has(raw) ? raw : 'auto';
}

export function formatQualityLabel(code) {
  const normalized = code === 'hd2160' ? 'highres' : code;
  const found = VIDEO_QUALITY_OPTIONS.find((q) => q.id === normalized);
  if (found) return found.badge ? `${found.label} ${found.badge}` : found.label;
  if (code === 'small') return '240p';
  if (code === 'tiny') return '144p';
  return null;
}

export function isValidYoutubeId(id) {
  return typeof id === 'string' && YOUTUBE_ID_RE.test(id);
}

/**
 * Parses YouTube `t` / `start` query values:
 * - "550" or "550s" -> 550
 * - "9m10s" -> 550
 * - "1h2m3s" -> 3723
 */
export function parseYoutubeTime(raw) {
  if (!raw) return 0;
  const s = String(raw).trim().toLowerCase();
  if (/^\d+s?$/.test(s)) {
    const n = parseInt(s, 10);
    return Number.isFinite(n) && n >= 0 ? Math.min(n, 86400) : 0;
  }
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(s);
  if (!match || (!match[1] && !match[2] && !match[3])) return 0;
  const h = parseInt(match[1] || '0', 10);
  const m = parseInt(match[2] || '0', 10);
  const sec = parseInt(match[3] || '0', 10);
  const total = h * 3600 + m * 60 + sec;
  return Number.isFinite(total) && total >= 0 ? Math.min(total, 86400) : 0;
}

export function formatYoutubeStart(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function buildYoutubeEmbedUrl(videoId, startSec = 0, showControls = false) {
  if (!isValidYoutubeId(videoId)) return null;
  // Default background playback uses controls=0 & disablekb=1 so YouTube NEVER renders
  // the center || pause overlay (even on mobile, seek/loop, or audio unmute).
  // When the user explicitly opens the Quality Picker, showControls=true enables
  // YouTube's native Gear -> Quality (2160p 4K .. 360p) menu cleanly.
  const params = new URLSearchParams({
    autoplay: '1',
    mute: '1',
    vq: 'hd1080',
    controls: showControls ? '1' : '0',
    disablekb: showControls ? '0' : '1',
    rel: '0',
    modestbranding: '1',
    iv_load_policy: '3',
    fs: '0',
    playsinline: '1',
    enablejsapi: '1',
    widgetid: '1',
  });
  if (typeof window !== 'undefined' && window.location?.origin?.startsWith('http')) {
    params.set('origin', window.location.origin);
  }
  const start = Math.max(0, Math.min(86400, Math.floor(Number(startSec) || 0)));
  if (start > 0) params.set('start', String(start));
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}

export function buildYoutubeThumbUrl(videoId) {
  if (!isValidYoutubeId(videoId)) return null;
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function buildYoutubeMaxThumbUrl(videoId) {
  if (!isValidYoutubeId(videoId)) return null;
  return `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
}

export function sanitizeCustomYoutubeBg(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const videoId = typeof raw.videoId === 'string' ? raw.videoId.trim() : '';
  if (!isValidYoutubeId(videoId)) return null;
  const startSec = Math.max(0, Math.min(86400, Math.floor(Number(raw.startSec) || 0)));
  const rawEnd = Math.floor(Number(raw.endSec) || 0);
  const endSec = rawEnd > startSec && rawEnd <= 86400 ? rawEnd : 0;
  return {
    videoId,
    startSec,
    ...(endSec > 0 ? { endSec } : {}),
    url: `https://youtu.be/${videoId}${startSec > 0 ? `?t=${startSec}` : ''}`,
  };
}

/**
 * Validates and parses a user-pasted YouTube URL.
 * Strictly allows ONLY official YouTube hosts (youtube.com / youtu.be).
 */
export function parseYoutubeUrl(input) {
  const raw = typeof input === 'string' ? input.trim() : '';
  if (!raw) {
    return { ok: false, error: 'Вставте посилання на відео з YouTube.' };
  }

  let candidate = raw;
  if (!/^https?:\/\//i.test(candidate)) {
    // Allow protocol-less youtube.com/... or youtu.be/... only
    if (/^(?:(?:www|m|music)\.)?(?:youtube\.com|youtu\.be|youtube-nocookie\.com)\//i.test(candidate)) {
      candidate = `https://${candidate}`;
    } else {
      return {
        ok: false,
        error: 'Дозволені лише посилання з YouTube (youtube.com або youtu.be).',
      };
    }
  }

  let url;
  try {
    url = new URL(candidate);
  } catch {
    return {
      ok: false,
      error: 'Некоректне посилання. Скопіюйте адресу відео напряму з YouTube.',
    };
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return {
      ok: false,
      error: 'Дозволені лише посилання з YouTube (youtube.com або youtu.be).',
    };
  }

  const host = url.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return {
      ok: false,
      error: 'Дозволені лише відео з YouTube (youtube.com або youtu.be). Інші сайти не підтримуються.',
    };
  }

  let videoId = '';
  const segments = url.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be') {
    videoId = segments[0] || '';
  } else if (segments[0] === 'watch') {
    videoId = url.searchParams.get('v') || '';
  } else if (segments[0] === 'shorts' || segments[0] === 'embed' || segments[0] === 'live') {
    videoId = segments[1] || '';
  } else if (url.searchParams.get('v')) {
    videoId = url.searchParams.get('v') || '';
  }

  if (!isValidYoutubeId(videoId)) {
    return {
      ok: false,
      error: 'Не вдалося розпізнати ID відео YouTube. Вставте посилання на конкретне відео.',
    };
  }

  const startSec = parseYoutubeTime(
    url.searchParams.get('t') || url.searchParams.get('start') || ''
  );

  return {
    ok: true,
    videoId,
    startSec,
    url: `https://youtu.be/${videoId}${startSec > 0 ? `?t=${startSec}` : ''}`,
    embedUrl: buildYoutubeEmbedUrl(videoId, startSec),
    thumbnailUrl: buildYoutubeThumbUrl(videoId),
  };
}
