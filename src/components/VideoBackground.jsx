import React, { useEffect, useRef, useState, memo, useMemo, useCallback } from 'react';
import {
  buildYoutubeEmbedUrl,
  buildYoutubeThumbUrl,
  buildYoutubeMaxThumbUrl,
  isValidYoutubeId,
  sanitizeVideoQuality,
} from '../utils/youtube';

const DESKTOP_VIDEO_SRC = '/media/scenic-road.mp4?t=9m10s';
const MOBILE_VIDEO_SRC = '/media/scenic-road-mobile.mp4';
const POSTER_SRC = '/media/scenic-road-poster.webp';

const YT_ORIGIN = 'https://www.youtube-nocookie.com';
const HIGH_QUALITY_TIERS = new Set(['highres', 'hd1440', 'hd1080']);

function shouldUseStillBackdrop() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
  if (navigator.connection?.saveData) return true;
  return false;
}

function isMobileViewport() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(max-width: 768px)').matches;
}

/**
 * GPU-friendly adaptive background:
 * - Default: built-in road video (1080p or lightweight 540p based on selected quality / device)
 * - Custom YouTube mode:
 *   * Strict youtube-nocookie.com zero-transform flexbox iframe (HiDPI safe)
 *   * Requests user-selected quality (2160p 4K -> 360p) via vq + setPlaybackQualityRange/setPlaybackQuality
 *   * Reports live actual quality & available levels back to Settings UI
 *   * High-res poster curtain masks startup spinner & || pause HUD until autohidden
 *   * Seamless pre-end loop via postMessage seekTo
 * - Never pauses during tests/quizzes (only when browser tab is hidden)
 */
export const VideoBackground = memo(function VideoBackground({
  theme = 'dark',
  dimmed = false,
  intensity = 'balanced',
  quality = 'auto',
  customYoutube = null,
  onQualityReport,
}) {
  const videoRef = useRef(null);
  const iframeRef = useRef(null);
  const ytRevealTimerRef = useRef(null);
  const ytFallbackTimerRef = useRef(null);
  const ytDurationRef = useRef(0);
  const ytLoopLockRef = useRef(0);
  const onQualityReportRef = useRef(onQualityReport);
  onQualityReportRef.current = onQualityReport;

  const [stillOnly] = useState(shouldUseStillBackdrop);
  const [mobile] = useState(isMobileViewport);
  const [readyToShow, setReadyToShow] = useState(stillOnly);
  const [ytCurtainHidden, setYtCurtainHidden] = useState(false);
  const [useFallbackThumb, setUseFallbackThumb] = useState(false);

  const safeQuality = sanitizeVideoQuality(quality);
  const videoId = customYoutube?.videoId || '';
  const startSec = Math.max(0, Math.floor(Number(customYoutube?.startSec) || 0));
  const hasCustomYoutube = Boolean(customYoutube && isValidYoutubeId(videoId));

  // Embed URL changes only when videoId/startSec changes (quality updates live via postMessage without flicker!)
  const youtubeEmbedUrl = useMemo(
    () => (hasCustomYoutube ? buildYoutubeEmbedUrl(videoId, startSec, safeQuality) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hasCustomYoutube, videoId, startSec]
  );

  const youtubeCurtainSrc = useMemo(() => {
    if (!hasCustomYoutube) return null;
    return useFallbackThumb ? buildYoutubeThumbUrl(videoId) : buildYoutubeMaxThumbUrl(videoId);
  }, [hasCustomYoutube, videoId, useFallbackThumb]);

  const sendYtCommand = useCallback((func, args = []) => {
    try {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      win.postMessage(JSON.stringify({ event: 'command', func, args }), YT_ORIGIN);
    } catch {}
  }, []);

  const applyYoutubeQuality = useCallback(
    (q) => {
      if (!hasCustomYoutube || stillOnly) return;
      if (q === 'auto') {
        sendYtCommand('setPlaybackQualityRange', ['default', 'highres']);
        sendYtCommand('setPlaybackQuality', ['default']);
      } else {
        sendYtCommand('setPlaybackQualityRange', [q, q]);
        sendYtCommand('setPlaybackQuality', [q]);
      }
    },
    [hasCustomYoutube, stillOnly, sendYtCommand]
  );

  // Immediately push new quality selection to the active YouTube player without reloading
  useEffect(() => {
    if (!hasCustomYoutube || stillOnly) return;
    applyYoutubeQuality(safeQuality);
  }, [hasCustomYoutube, stillOnly, safeQuality, applyYoutubeQuality]);

  // Reset poster curtain & live quality info whenever the user switches to a different YouTube video
  useEffect(() => {
    clearTimeout(ytRevealTimerRef.current);
    clearTimeout(ytFallbackTimerRef.current);
    ytRevealTimerRef.current = null;
    ytFallbackTimerRef.current = null;
    ytDurationRef.current = 0;
    ytLoopLockRef.current = 0;
    setYtCurtainHidden(false);
    setUseFallbackThumb(false);

    if (!hasCustomYoutube || stillOnly) return;

    onQualityReportRef.current?.({ current: null, available: null, source: 'youtube' });

    // Safety fallback: reveal video even if browser blocks postMessage events
    ytFallbackTimerRef.current = setTimeout(() => {
      ytFallbackTimerRef.current = null;
      setYtCurtainHidden(true);
    }, 5200);

    return () => {
      clearTimeout(ytRevealTimerRef.current);
      clearTimeout(ytFallbackTimerRef.current);
      ytRevealTimerRef.current = null;
      ytFallbackTimerRef.current = null;
    };
  }, [hasCustomYoutube, stillOnly, youtubeEmbedUrl]);

  // Listen to YouTube IFrame postMessage telemetry for quality, startup reveal, and seamless loop
  useEffect(() => {
    if (!hasCustomYoutube || stillOnly) return;

    const onMessage = (event) => {
      if (event.origin !== YT_ORIGIN && event.origin !== 'https://www.youtube.com') return;
      let msg;
      try {
        msg = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      if (msg.event === 'onReady') {
        sendYtCommand('mute');
        applyYoutubeQuality(safeQuality);
        sendYtCommand('playVideo');
        return;
      }

      if (msg.event === 'infoDelivery' && msg.info) {
        const info = msg.info;
        if (typeof info.duration === 'number' && info.duration > 3) {
          ytDurationRef.current = info.duration;
        }

        if (
          typeof info.playbackQuality === 'string' ||
          Array.isArray(info.availableQualityLevels)
        ) {
          onQualityReportRef.current?.({
            current: typeof info.playbackQuality === 'string' ? info.playbackQuality : undefined,
            available: Array.isArray(info.availableQualityLevels)
              ? info.availableQualityLevels
              : undefined,
            source: 'youtube',
          });
        }

        // Player entered PLAYING state: enforce requested quality and reveal once || HUD autohides
        if (info.playerState === 1) {
          if (safeQuality !== 'auto' && info.playbackQuality && info.playbackQuality !== safeQuality) {
            applyYoutubeQuality(safeQuality);
          }
          if (!ytRevealTimerRef.current) {
            ytRevealTimerRef.current = setTimeout(() => {
              clearTimeout(ytFallbackTimerRef.current);
              ytFallbackTimerRef.current = null;
              setYtCurtainHidden(true);
            }, 3600);
          }
        }

        // Seamless pre-end loop (0.9s before end prevents end-screen / replay icons)
        if (
          typeof info.currentTime === 'number' &&
          ytDurationRef.current > 5 &&
          info.currentTime >= ytDurationRef.current - 0.9 &&
          Date.now() - ytLoopLockRef.current > 2500
        ) {
          ytLoopLockRef.current = Date.now();
          sendYtCommand('seekTo', [startSec, true]);
          sendYtCommand('playVideo');
        }

        if (info.playerState === 0) {
          sendYtCommand('seekTo', [startSec, true]);
          sendYtCommand('playVideo');
        }
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [hasCustomYoutube, stillOnly, startSec, safeQuality, sendYtCommand, applyYoutubeQuality]);

  const handleYoutubeIframeLoad = useCallback(() => {
    setReadyToShow(true);
    try {
      const win = iframeRef.current?.contentWindow;
      if (win) {
        win.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), YT_ORIGIN);
      }
    } catch {}
  }, []);

  // Built-in local video quality selection:
  // - 'auto': 1080p on Desktop, fast 540p (4 MB) on Mobile
  // - 1080p/1440p/2160p: full 1080p file
  // - 720p/480p/360p: ultra-light fast-decode 540p file
  const useBuiltInHd =
    safeQuality === 'auto' ? !mobile : HIGH_QUALITY_TIERS.has(safeQuality);
  const videoSrc = useBuiltInHd ? DESKTOP_VIDEO_SRC : MOBILE_VIDEO_SRC;

  useEffect(() => {
    if (stillOnly || hasCustomYoutube) {
      setReadyToShow(true);
      return;
    }

    onQualityReportRef.current?.({
      current: useBuiltInHd ? 'hd1080' : 'large',
      available: ['hd1080', 'large'],
      source: 'local',
    });

    const el = videoRef.current;
    if (!el) return;

    el.muted = true;
    el.defaultMuted = true;

    // Never pause during tests/quizzes/views — only pause when browser tab is hidden
    const syncPlayback = () => {
      if (!el) return;
      if (document.hidden) {
        el.pause();
        return;
      }
      el.muted = true;
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    };

    if (el.readyState >= 2) {
      setReadyToShow(true);
    }
    syncPlayback();

    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      document.removeEventListener('visibilitychange', syncPlayback);
    };
  }, [stillOnly, hasCustomYoutube, useBuiltInHd, videoSrc]);

  return (
    <div
      className={[
        'video-bg-wrap',
        theme === 'light' ? 'is-light' : 'is-dark',
        dimmed ? 'is-dimmed' : '',
        `intensity-${intensity}`,
        hasCustomYoutube ? 'is-youtube' : '',
        readyToShow ? 'is-ready' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    >
      <div className="video-bg-media">
        {stillOnly ? (
          <img
            src={youtubeCurtainSrc || POSTER_SRC}
            alt=""
            className="video-bg-video"
            decoding="async"
            fetchPriority="low"
          />
        ) : hasCustomYoutube && youtubeEmbedUrl ? (
          <>
            <iframe
              ref={iframeRef}
              key={youtubeEmbedUrl}
              className="video-bg-iframe"
              src={youtubeEmbedUrl}
              title="Власне фонове відео YouTube"
              allow="autoplay; encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              tabIndex={-1}
              onLoad={handleYoutubeIframeLoad}
            />
            {youtubeCurtainSrc && (
              <img
                src={youtubeCurtainSrc}
                alt=""
                className={`video-bg-yt-curtain ${ytCurtainHidden ? 'is-hidden' : ''}`}
                decoding="async"
                onError={() => {
                  if (!useFallbackThumb) setUseFallbackThumb(true);
                }}
                onLoad={(e) => {
                  if (!useFallbackThumb && e.currentTarget.naturalWidth <= 120) {
                    setUseFallbackThumb(true);
                  }
                }}
              />
            )}
          </>
        ) : (
          <video
            ref={videoRef}
            className="video-bg-video"
            src={videoSrc}
            poster={POSTER_SRC}
            autoPlay
            muted
            loop
            playsInline
            preload={mobile ? 'metadata' : 'auto'}
            disablePictureInPicture
            disableRemotePlayback
            tabIndex={-1}
            onLoadedData={() => setReadyToShow(true)}
            onPlaying={() => setReadyToShow(true)}
          />
        )}
      </div>
      <div className="video-bg-scrim" />
    </div>
  );
});
