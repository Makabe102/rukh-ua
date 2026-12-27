import React, { useEffect, useRef, useState, memo, useMemo, useCallback } from 'react';
import {
  buildYoutubeEmbedUrl,
  buildYoutubeThumbUrl,
  buildYoutubeMaxThumbUrl,
  isValidYoutubeId,
} from '../utils/youtube';

const DESKTOP_VIDEO_SRC = '/media/scenic-road.mp4?t=9m10s';
const MOBILE_VIDEO_SRC = '/media/scenic-road-mobile.mp4';
const POSTER_SRC = '/media/scenic-road-poster.webp';

const YT_ORIGIN = 'https://www.youtube-nocookie.com';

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
 * - Default: built-in road video (4 MB fast-decode on mobile, 1080p on desktop)
 * - Custom YouTube mode:
 *   * Strict youtube-nocookie.com zero-transform flexbox iframe (HiDPI safe)
 *   * High-res poster curtain masks YouTube's startup spinner & || pause HUD
 *     until playerState===1 + HUD autohide completes, then crossfades smoothly
 *   * Seamless pre-end loop via postMessage seekTo (never flashes "More videos" or |< >|)
 * - Never pauses during tests/quizzes (only when browser tab is hidden)
 */
export const VideoBackground = memo(function VideoBackground({
  theme = 'dark',
  dimmed = false,
  intensity = 'balanced',
  customYoutube = null,
}) {
  const videoRef = useRef(null);
  const iframeRef = useRef(null);
  const ytRevealTimerRef = useRef(null);
  const ytFallbackTimerRef = useRef(null);
  const ytDurationRef = useRef(0);
  const ytLoopLockRef = useRef(0);

  const [stillOnly] = useState(shouldUseStillBackdrop);
  const [mobile] = useState(isMobileViewport);
  const [readyToShow, setReadyToShow] = useState(stillOnly);
  const [ytCurtainHidden, setYtCurtainHidden] = useState(false);
  const [useFallbackThumb, setUseFallbackThumb] = useState(false);

  const videoId = customYoutube?.videoId || '';
  const startSec = Math.max(0, Math.floor(Number(customYoutube?.startSec) || 0));
  const hasCustomYoutube = Boolean(customYoutube && isValidYoutubeId(videoId));

  const youtubeEmbedUrl = useMemo(
    () => (hasCustomYoutube ? buildYoutubeEmbedUrl(videoId, startSec) : null),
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

  // Reset poster curtain cleanly whenever the user switches to a different YouTube video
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

  // Listen to YouTube IFrame postMessage telemetry to:
  // 1) Reveal video ONLY after playback is running AND YouTube's startup || HUD has autohidden
  // 2) Loop seamlessly right before video end so YouTube never shows end-screen / replay HUD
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
        sendYtCommand('playVideo');
        return;
      }

      if (msg.event === 'infoDelivery' && msg.info) {
        const info = msg.info;
        if (typeof info.duration === 'number' && info.duration > 3) {
          ytDurationRef.current = info.duration;
        }

        // Player entered PLAYING state: wait for YouTube's internal || HUD fade-out, then reveal!
        if (info.playerState === 1 && !ytRevealTimerRef.current) {
          ytRevealTimerRef.current = setTimeout(() => {
            clearTimeout(ytFallbackTimerRef.current);
            ytFallbackTimerRef.current = null;
            setYtCurtainHidden(true);
          }, 3600);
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

        // Backup loop if video still reached ENDED state (0)
        if (info.playerState === 0) {
          sendYtCommand('seekTo', [startSec, true]);
          sendYtCommand('playVideo');
        }
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [hasCustomYoutube, stillOnly, startSec, sendYtCommand]);

  const handleYoutubeIframeLoad = useCallback(() => {
    setReadyToShow(true);
    try {
      const win = iframeRef.current?.contentWindow;
      if (win) {
        // Subscribe to YouTube infoDelivery / onReady events without triggering extra play HUD
        win.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), YT_ORIGIN);
      }
    } catch {}
  }, []);

  const videoSrc = mobile ? MOBILE_VIDEO_SRC : DESKTOP_VIDEO_SRC;

  useEffect(() => {
    if (stillOnly || hasCustomYoutube) {
      setReadyToShow(true);
      return;
    }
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
  }, [stillOnly, hasCustomYoutube]);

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
                  // YouTube returns a 120x90 grey placeholder when maxresdefault doesn't exist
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
