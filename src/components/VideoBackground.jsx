import React, { useEffect, useRef, useState, memo, useMemo, useCallback } from 'react';
import { Check, Settings } from 'lucide-react';
import {
  DEFAULT_YOUTUBE_BG,
  buildYoutubeEmbedUrl,
  isValidYoutubeId,
  sanitizeVideoQuality,
  formatQualityLabel,
} from '../utils/youtube';

const LOCAL_1080_SRC = '/media/scenic-road.mp4?t=9m10s';
const LOCAL_540_SRC = '/media/scenic-road-mobile.mp4';
const LOCAL_360_SRC = '/media/scenic-road-360p.mp4';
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
 * - Default: built-in road video with real 3-tier resolution files (1080p / 540p / 360p)
 * - Custom YouTube mode:
 *   * Strict youtube-nocookie.com zero-transform flexbox iframe (HiDPI safe)
 *   * Retrying listening handshake reports live quality & availableQualityLevels
 *   * Interactive Zero-Reload Quality Picker mode (`ytPickerOpen`) brings the exact same live
 *     iframe cleanly into focus so the user can click YouTube's native ⚙ -> Quality menu
 *     (2160p 4K / 1440p HD / 1080p HD / 720p / 480p / 360p) and lock any resolution for real!
 *   * High-res poster curtain masks startup spinner & || pause HUD until autohidden
 *   * Seamless pre-end loop via postMessage seekTo
 * - Never pauses during tests/quizzes (only when browser tab is hidden)
 */
export const VideoBackground = memo(function VideoBackground({
  theme = 'dark',
  dimmed = false,
  intensity = 'balanced',
  quality = 'auto',
  soundEnabled = false,
  volume = 50,
  customYoutube = null,
  ytPickerOpen = false,
  onCloseYtPicker,
  onQualityReport,
  onPlaybackReady,
}) {
  const videoRef = useRef(null);
  const iframeRef = useRef(null);
  const ytRevealTimerRef = useRef(null);
  const ytFallbackTimerRef = useRef(null);
  const ytHandshakeIntervalRef = useRef(null);
  const ytConnectedRef = useRef(false);
  const ytDurationRef = useRef(0);
  const ytCurrentTimeRef = useRef(0);
  const ytPlayerStateRef = useRef(-1);
  const ytQualityRef = useRef(null);
  const ytRevealedRef = useRef(false);
  const ytLoopLockRef = useRef(0);
  const ytResumeLockRef = useRef(0);
  const ytMutedRef = useRef(true);
  const ytPickerOpenRef = useRef(Boolean(ytPickerOpen));
  ytPickerOpenRef.current = Boolean(ytPickerOpen);
  const localTimeRef = useRef(0);
  const onQualityReportRef = useRef(onQualityReport);
  onQualityReportRef.current = onQualityReport;
  const onPlaybackReadyRef = useRef(onPlaybackReady);
  onPlaybackReadyRef.current = onPlaybackReady;

  const [stillOnly] = useState(shouldUseStillBackdrop);
  const [mobile] = useState(isMobileViewport);
  const [readyToShow, setReadyToShow] = useState(stillOnly);
  const [ytCurtainHidden, setYtCurtainHidden] = useState(false);
  const [liveYtQuality, setLiveYtQuality] = useState(null);
  // Keep controls=0 by default so YouTube NEVER renders center || pause icon!
  // Only latch controls=1 when the user explicitly opens the Quality Picker.
  const [ytControlsLatched, setYtControlsLatched] = useState(false);
  const [pickerResumeSec, setPickerResumeSec] = useState(null);

  const safeQuality = sanitizeVideoQuality(quality);
  const rawVol = Number(volume);
  const safeVolume = Number.isFinite(rawVol) ? Math.max(0, Math.min(100, Math.round(rawVol))) : 50;
  const soundEnabledRef = useRef(Boolean(soundEnabled));
  const safeVolumeRef = useRef(safeVolume);
  soundEnabledRef.current = Boolean(soundEnabled);
  safeVolumeRef.current = safeVolume;

  // Use user's custom YouTube background if set, otherwise built-in Kyiv 4K POV (02:00 -> 21:00 loop)
  const activeYoutube =
    customYoutube && isValidYoutubeId(customYoutube.videoId)
      ? customYoutube
      : DEFAULT_YOUTUBE_BG;
  const videoId = activeYoutube.videoId;
  const baseStartSec = Math.max(0, Math.floor(Number(activeYoutube.startSec) || 0));
  const rawEndSec = Math.floor(Number(activeYoutube.endSec) || 0);
  const baseEndSec = rawEndSec > baseStartSec ? rawEndSec : 0;
  const hasCustomYoutube = isValidYoutubeId(videoId);

  const effectiveEmbedStart =
    ytControlsLatched && pickerResumeSec != null ? pickerResumeSec : baseStartSec;

  const youtubeEmbedUrl = useMemo(
    () =>
      hasCustomYoutube
        ? buildYoutubeEmbedUrl(videoId, effectiveEmbedStart, ytControlsLatched)
        : null,
    [hasCustomYoutube, videoId, effectiveEmbedStart, ytControlsLatched]
  );

  // Reset controls latch cleanly when switching to a completely different video
  useEffect(() => {
    setYtControlsLatched(false);
    setPickerResumeSec(null);
    ytCurrentTimeRef.current = baseStartSec;
  }, [videoId, baseStartSec]);

  // Latch controls=1 on demand ONLY when user explicitly opens YouTube Quality Picker
  useEffect(() => {
    if (ytPickerOpen && !ytControlsLatched) {
      const resumeAt = Math.max(
        baseStartSec,
        Math.floor(ytCurrentTimeRef.current || baseStartSec)
      );
      setPickerResumeSec(resumeAt);
      setYtControlsLatched(true);
    }
  }, [ytPickerOpen, ytControlsLatched, baseStartSec]);

  // Notify LaunchScreen once live video curtain clears (or immediately in still-only mode)
  useEffect(() => {
    if (stillOnly || ytCurtainHidden) {
      onPlaybackReadyRef.current?.();
    }
  }, [stillOnly, ytCurtainHidden]);

  const sendYtCommand = useCallback((func, args = []) => {
    try {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      win.postMessage(JSON.stringify({ event: 'command', func, args }), YT_ORIGIN);
    } catch {}
  }, []);

  const pingYtListening = useCallback(() => {
    try {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      win.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), YT_ORIGIN);
    } catch {}
  }, []);

  const syncYoutubeAudio = useCallback(() => {
    if (!hasCustomYoutube || stillOnly) return;
    const shouldHear = soundEnabledRef.current && safeVolumeRef.current > 0 && !document.hidden;
    if (shouldHear) {
      sendYtCommand('setVolume', [safeVolumeRef.current]);
      if (ytMutedRef.current) {
        sendYtCommand('unMute');
        ytMutedRef.current = false;
      }
      if (ytPlayerStateRef.current !== 1 && ytPlayerStateRef.current !== -1) {
        sendYtCommand('playVideo');
      }
    } else if (!ytMutedRef.current) {
      // Only send mute when actually unmuted — avoids poking YouTube HUD on every tab switch!
      sendYtCommand('mute');
      ytMutedRef.current = true;
    }
  }, [hasCustomYoutube, stillOnly, sendYtCommand]);

  // Apply sound toggle & volume immediately, and auto-resume if OS/browser paused while inactive
  useEffect(() => {
    if (!hasCustomYoutube || stillOnly) return;
    syncYoutubeAudio();

    const resumeIfPaused = () => {
      if (document.hidden) {
        syncYoutubeAudio();
        return;
      }
      if (ytPickerOpenRef.current) return;
      syncYoutubeAudio();
      if (
        (ytPlayerStateRef.current === 2 || ytPlayerStateRef.current === 5) &&
        Date.now() - ytResumeLockRef.current > 1200
      ) {
        ytResumeLockRef.current = Date.now();
        sendYtCommand('playVideo');
      }
    };

    document.addEventListener('visibilitychange', resumeIfPaused);
    window.addEventListener('focus', resumeIfPaused);
    return () => {
      document.removeEventListener('visibilitychange', resumeIfPaused);
      window.removeEventListener('focus', resumeIfPaused);
    };
  }, [hasCustomYoutube, stillOnly, soundEnabled, safeVolume, syncYoutubeAudio, sendYtCommand]);

  // Escape key closes interactive YouTube quality picker cleanly & preserves user's sound preference
  const handleFinishPicker = useCallback(() => {
    syncYoutubeAudio();
    if (ytPlayerStateRef.current !== 1) {
      sendYtCommand('playVideo');
    }
    onCloseYtPicker?.();
  }, [syncYoutubeAudio, sendYtCommand, onCloseYtPicker]);

  useEffect(() => {
    if (!ytPickerOpen) return;
    setYtCurtainHidden(true);
    const onKey = (e) => {
      if (e.key === 'Escape') handleFinishPicker();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ytPickerOpen, handleFinishPicker]);

  // Reset poster curtain & reconnect handshake whenever the user switches to a different YouTube video
  useEffect(() => {
    clearTimeout(ytRevealTimerRef.current);
    clearTimeout(ytFallbackTimerRef.current);
    clearInterval(ytHandshakeIntervalRef.current);
    ytRevealTimerRef.current = null;
    ytFallbackTimerRef.current = null;
    ytHandshakeIntervalRef.current = null;
    ytConnectedRef.current = false;
    ytDurationRef.current = 0;
    ytQualityRef.current = null;
    ytRevealedRef.current = false;
    ytLoopLockRef.current = 0;
    ytResumeLockRef.current = 0;
    ytMutedRef.current = true;
    setYtCurtainHidden(false);
    setLiveYtQuality(null);

    if (!hasCustomYoutube || stillOnly) return;

    onQualityReportRef.current?.({
      current: null,
      available: null,
      source: 'youtube',
    });

    ytFallbackTimerRef.current = setTimeout(() => {
      ytFallbackTimerRef.current = null;
      setYtCurtainHidden(true);
    }, 4600);

    return () => {
      clearTimeout(ytRevealTimerRef.current);
      clearTimeout(ytFallbackTimerRef.current);
      clearInterval(ytHandshakeIntervalRef.current);
      ytRevealTimerRef.current = null;
      ytFallbackTimerRef.current = null;
      ytHandshakeIntervalRef.current = null;
    };
  }, [hasCustomYoutube, stillOnly, youtubeEmbedUrl]);

  // Listen to YouTube IFrame postMessage telemetry for live quality, startup reveal, and seamless loop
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

      if (!ytConnectedRef.current) {
        ytConnectedRef.current = true;
        clearInterval(ytHandshakeIntervalRef.current);
        ytHandshakeIntervalRef.current = null;
      }

      if (msg.event === 'onReady') {
        if (soundEnabledRef.current && safeVolumeRef.current > 0 && !document.hidden) {
          sendYtCommand('setVolume', [safeVolumeRef.current]);
          sendYtCommand('unMute');
          ytMutedRef.current = false;
        } else {
          ytMutedRef.current = true;
        }
        // Best-effort 1080p startup quality hint (YouTube ABR may still adapt to viewport/network)
        sendYtCommand('setPlaybackQualityRange', ['hd1080', 'hd1080']);
        sendYtCommand('setPlaybackQuality', ['hd1080']);
        sendYtCommand('playVideo');
        return;
      }

      if (msg.event === 'infoDelivery' && msg.info) {
        const info = msg.info;
        if (typeof info.duration === 'number' && info.duration > 3) {
          ytDurationRef.current = info.duration;
        }
        if (typeof info.currentTime === 'number' && info.currentTime >= 0) {
          ytCurrentTimeRef.current = info.currentTime;
        }
        if (typeof info.playerState === 'number') {
          ytPlayerStateRef.current = info.playerState;
        }

        const revealCurtain = () => {
          ytRevealedRef.current = true;
          clearTimeout(ytRevealTimerRef.current);
          clearTimeout(ytFallbackTimerRef.current);
          ytRevealTimerRef.current = null;
          ytFallbackTimerRef.current = null;
          setYtCurtainHidden(true);
        };

        if (
          typeof info.playbackQuality === 'string' ||
          Array.isArray(info.availableQualityLevels)
        ) {
          const cur =
            typeof info.playbackQuality === 'string' && info.playbackQuality !== 'unknown'
              ? info.playbackQuality
              : undefined;
          if (cur) {
            ytQualityRef.current = cur;
            setLiveYtQuality(cur);
            if (
              !ytRevealedRef.current &&
              !ytControlsLatched &&
              ytPlayerStateRef.current === 1 &&
              (HIGH_QUALITY_TIERS.has(cur) || cur === 'hd2160')
            ) {
              clearTimeout(ytRevealTimerRef.current);
              ytRevealTimerRef.current = setTimeout(revealCurtain, 280);
            }
          }
          onQualityReportRef.current?.({
            current: cur,
            available:
              Array.isArray(info.availableQualityLevels) && info.availableQualityLevels.length > 0
                ? info.availableQualityLevels
                : undefined,
            source: 'youtube',
          });
        }

        if (info.playerState === 1 && !ytRevealedRef.current && !ytRevealTimerRef.current) {
          // Reveal the live moving video quickly behind the frosted LaunchScreen (400ms with controls=0)
          // so the road is visibly gliding in motion while the LaunchScreen finishes its smooth exit!
          const revealDelay = ytControlsLatched ? 3100 : 400;
          ytRevealTimerRef.current = setTimeout(revealCurtain, revealDelay);
        }

        // Seamless loop at custom endSec (e.g. 21:00 = 1260s -> back to 02:00 = 120s)
        // OR 0.9s before full video end to prevent YouTube end-screen / replay icons
        if (typeof info.currentTime === 'number' && Date.now() - ytLoopLockRef.current > 2500) {
          const naturalLoopAt = ytDurationRef.current > 5 ? ytDurationRef.current - 0.9 : 0;
          const loopThreshold =
            baseEndSec > 0 && naturalLoopAt > 0
              ? Math.min(baseEndSec, naturalLoopAt)
              : baseEndSec > 0
              ? baseEndSec
              : naturalLoopAt;

          if (loopThreshold > 0 && info.currentTime >= loopThreshold) {
            ytLoopLockRef.current = Date.now();
            sendYtCommand('seekTo', [baseStartSec, true]);
            sendYtCommand('playVideo');
          }
        }

        if (info.playerState === 0) {
          ytLoopLockRef.current = Date.now();
          sendYtCommand('seekTo', [baseStartSec, true]);
          sendYtCommand('playVideo');
        }

        // Auto-resume if browser/OS/inactivity unexpectedly paused the background iframe
        if (
          info.playerState === 2 &&
          !ytPickerOpenRef.current &&
          !document.hidden &&
          Date.now() - ytResumeLockRef.current > 1500
        ) {
          ytResumeLockRef.current = Date.now();
          sendYtCommand('playVideo');
        }
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [hasCustomYoutube, stillOnly, baseStartSec, baseEndSec, ytControlsLatched, sendYtCommand]);

  const handleYoutubeIframeLoad = useCallback(() => {
    setReadyToShow(true);
    pingYtListening();
    clearInterval(ytHandshakeIntervalRef.current);
    let attempts = 0;
    ytHandshakeIntervalRef.current = setInterval(() => {
      attempts += 1;
      if (ytConnectedRef.current || attempts >= 15) {
        clearInterval(ytHandshakeIntervalRef.current);
        ytHandshakeIntervalRef.current = null;
        return;
      }
      pingYtListening();
    }, 300);
  }, [pingYtListening]);

  // Built-in local video real 3-tier resolution selection:
  // - 'auto': 1080p on Desktop, 540p (4 MB) on Mobile
  // - 'hd1080' / 'hd1440' / 'highres': 1080p HD (scenic-road.mp4)
  // - 'hd720' / 'large': 540p (scenic-road-mobile.mp4, 4 MB)
  // - 'medium': 360p (scenic-road-360p.mp4, 1.5 MB)
  const localTier =
    safeQuality === 'auto'
      ? mobile
        ? 'large'
        : 'hd1080'
      : HIGH_QUALITY_TIERS.has(safeQuality)
      ? 'hd1080'
      : safeQuality === 'medium'
      ? 'medium'
      : 'large';

  const videoSrc =
    localTier === 'hd1080'
      ? LOCAL_1080_SRC
      : localTier === 'medium'
      ? LOCAL_360_SRC
      : LOCAL_540_SRC;

  useEffect(() => {
    if (stillOnly || hasCustomYoutube) {
      setReadyToShow(true);
      return;
    }

    onQualityReportRef.current?.({
      current: localTier,
      available: ['hd1080', 'large', 'medium'],
      source: 'local',
    });

    const el = videoRef.current;
    if (!el) return;

    el.muted = true;
    el.defaultMuted = true;

    const resumeSavedTime = () => {
      if (
        localTimeRef.current > 0.5 &&
        Number.isFinite(el.duration) &&
        localTimeRef.current < el.duration
      ) {
        try {
          el.currentTime = localTimeRef.current;
        } catch {}
      }
    };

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

    if (el.readyState >= 1) resumeSavedTime();
    if (el.readyState >= 2) setReadyToShow(true);
    syncPlayback();

    const onLoadedMeta = () => {
      resumeSavedTime();
      syncPlayback();
    };
    const onTimeUpdate = () => {
      if (el.currentTime > 0) localTimeRef.current = el.currentTime;
    };

    el.addEventListener('loadedmetadata', onLoadedMeta);
    el.addEventListener('timeupdate', onTimeUpdate);
    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      el.removeEventListener('loadedmetadata', onLoadedMeta);
      el.removeEventListener('timeupdate', onTimeUpdate);
      document.removeEventListener('visibilitychange', syncPlayback);
    };
  }, [stillOnly, hasCustomYoutube, localTier, videoSrc]);

  const pickerActive = Boolean(ytPickerOpen && hasCustomYoutube && !stillOnly);

  return (
    <div
      className={[
        'video-bg-wrap',
        theme === 'light' ? 'is-light' : 'is-dark',
        dimmed && !pickerActive ? 'is-dimmed' : '',
        `intensity-${intensity}`,
        hasCustomYoutube ? 'is-youtube' : '',
        pickerActive ? 'is-yt-picker-open' : '',
        readyToShow ? 'is-ready' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-hidden={!pickerActive}
    >
      {pickerActive && (
        <div className="yt-picker-header">
          <div className="yt-picker-guide">
            <Settings size={16} className="text-amber" aria-hidden="true" />
            <span>
              Натисніть <strong>⚙ → Якість</strong> у кутку плеєра YouTube
            </span>
          </div>
          {liveYtQuality && formatQualityLabel(liveYtQuality) && (
            <span className="quality-live-pill font-mono">
              Зараз: {formatQualityLabel(liveYtQuality)}
            </span>
          )}
        </div>
      )}

      <div className="video-bg-media">
        {stillOnly ? (
          <img
            src={POSTER_SRC}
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
              title="Фонове відео YouTube"
              allow="autoplay; encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              tabIndex={pickerActive ? 0 : -1}
              onLoad={handleYoutubeIframeLoad}
            />
            {!pickerActive && (
              <div
                className={`video-bg-yt-curtain ${ytCurtainHidden ? 'is-hidden' : ''}`}
                aria-hidden="true"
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

      {pickerActive ? (
        <div className="yt-picker-footer">
          <button
            type="button"
            className="yt-picker-done-btn"
            onClick={handleFinishPicker}
          >
            <Check size={18} strokeWidth={2.5} aria-hidden="true" />
            <span>Готово — повернути на фон</span>
          </button>
        </div>
      ) : (
        <div className="video-bg-scrim" />
      )}
    </div>
  );
});
