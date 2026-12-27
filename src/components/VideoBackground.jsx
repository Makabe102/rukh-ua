import React, { useEffect, useRef, useState, memo, useMemo } from 'react';
import {
  buildYoutubeEmbedUrl,
  buildYoutubeThumbUrl,
  isValidYoutubeId,
} from '../utils/youtube';

const DESKTOP_VIDEO_SRC = '/media/scenic-road.mp4?t=9m10s';
const MOBILE_VIDEO_SRC = '/media/scenic-road-mobile.mp4';
const POSTER_SRC = '/media/scenic-road-poster.webp';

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
 * - Custom YouTube mode: strict youtube-nocookie.com borderless looping iframe
 * - Respects Save-Data & prefers-reduced-motion with crisp static poster
 */
export const VideoBackground = memo(function VideoBackground({
  theme = 'dark',
  dimmed = false,
  intensity = 'balanced',
  customYoutube = null,
}) {
  const videoRef = useRef(null);
  const iframeRef = useRef(null);
  const [stillOnly] = useState(shouldUseStillBackdrop);
  const [mobile] = useState(isMobileViewport);
  const [readyToShow, setReadyToShow] = useState(stillOnly);

  const hasCustomYoutube = Boolean(customYoutube && isValidYoutubeId(customYoutube.videoId));
  const youtubeEmbedUrl = useMemo(
    () =>
      hasCustomYoutube
        ? buildYoutubeEmbedUrl(customYoutube.videoId, customYoutube.startSec)
        : null,
    [hasCustomYoutube, customYoutube?.videoId, customYoutube?.startSec]
  );
  const youtubeThumbUrl = useMemo(
    () => (hasCustomYoutube ? buildYoutubeThumbUrl(customYoutube.videoId) : null),
    [hasCustomYoutube, customYoutube?.videoId]
  );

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
            src={youtubeThumbUrl || POSTER_SRC}
            alt=""
            className="video-bg-video"
            decoding="async"
            fetchPriority="low"
          />
        ) : hasCustomYoutube && youtubeEmbedUrl ? (
          <iframe
            ref={iframeRef}
            key={youtubeEmbedUrl}
            className="video-bg-iframe"
            src={youtubeEmbedUrl}
            title="Власне фонове відео YouTube"
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            tabIndex={-1}
            onLoad={() => {
              setReadyToShow(true);
              try {
                const win = iframeRef.current?.contentWindow;
                if (win) {
                  win.postMessage(
                    JSON.stringify({ event: 'command', func: 'mute', args: [] }),
                    'https://www.youtube-nocookie.com'
                  );
                  win.postMessage(
                    JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
                    'https://www.youtube-nocookie.com'
                  );
                }
              } catch {}
            }}
          />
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
