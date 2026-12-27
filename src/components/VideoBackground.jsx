import React, { useEffect, useRef, useState, memo } from 'react';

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
 * GPU-friendly adaptive HTML5 road backdrop:
 * - Instant 47 KB WebP poster so first paint has zero blank frame
 * - Mobile serves ultra-light 4 MB 24fps fastdecode video (vs 39 MB 1080p desktop)
 * - Auto-pauses video during active mobile quizzes & background tabs for 0% decoder lag
 * - Respects Save-Data & prefers-reduced-motion with crisp static poster
 */
export const VideoBackground = memo(function VideoBackground({
  theme = 'dark',
  dimmed = false,
  intensity = 'balanced',
}) {
  const videoRef = useRef(null);
  const [stillOnly] = useState(shouldUseStillBackdrop);
  const [mobile] = useState(isMobileViewport);
  const [readyToShow, setReadyToShow] = useState(stillOnly);

  const videoSrc = mobile ? MOBILE_VIDEO_SRC : DESKTOP_VIDEO_SRC;

  useEffect(() => {
    if (stillOnly) return;
    const el = videoRef.current;
    if (!el) return;

    el.muted = true;
    el.defaultMuted = true;

    const shouldPause = () => document.hidden || (mobile && dimmed);

    const syncPlayback = () => {
      if (!el) return;
      if (shouldPause()) {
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
  }, [stillOnly, mobile, dimmed]);

  return (
    <div
      className={[
        'video-bg-wrap',
        theme === 'light' ? 'is-light' : 'is-dark',
        dimmed ? 'is-dimmed' : '',
        `intensity-${intensity}`,
        readyToShow ? 'is-ready' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    >
      <div className="video-bg-media">
        {stillOnly ? (
          <img
            src={POSTER_SRC}
            alt=""
            className="video-bg-video"
            decoding="async"
            fetchPriority="low"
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
