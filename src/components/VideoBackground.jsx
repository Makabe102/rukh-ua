import React, { useEffect, useRef, useState } from 'react';

const LOCAL_VIDEO_SRC = '/media/scenic-road.mp4?t=9m10s';

/**
 * Full-bleed native HTML5 1080p road video starting at 09:10 (2-minute seamless loop).
 * Zero YouTube iframe HUD, zero pause/prev/next overlay icons, instant local playback.
 */
export function VideoBackground({ theme = 'dark', dimmed = false, intensity = 'balanced' }) {
  const videoRef = useRef(null);
  const [readyToShow, setReadyToShow] = useState(false);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    el.muted = true;
    el.defaultMuted = true;

    const tryPlay = () => {
      if (!el) return;
      el.muted = true;
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    };

    if (el.readyState >= 2) {
      setReadyToShow(true);
    }
    tryPlay();

    const onVisibility = () => {
      if (!el) return;
      if (document.hidden) {
        el.pause();
      } else {
        tryPlay();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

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
        <video
          ref={videoRef}
          className="video-bg-video"
          src={LOCAL_VIDEO_SRC}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          disableRemotePlayback
          tabIndex={-1}
          onLoadedData={() => setReadyToShow(true)}
          onPlaying={() => setReadyToShow(true)}
        />
      </div>
      <div className="video-bg-scrim" />
    </div>
  );
}
