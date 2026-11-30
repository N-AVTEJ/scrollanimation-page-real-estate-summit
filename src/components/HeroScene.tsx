import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_INTER_BASELINE_OFFSET_EM,
  computeHeadlineLayout,
  computeNavLayoutMetrics,
  computeStageDimensions,
} from '../utils/layout';
import { VIDEO_URLS, getStageImageSet } from '../utils/media';
import {
  DEFAULT_TILT_CLIP_DURATION_S,
  INTRO_DURATION_MS,
  INTRO_FAILSAFE_MS,
  INTRO_READY_PAUSE_MS,
  RAIN_CROSSFADE_TRIGGER_S,
  RAIN_PAUSE_DELAY_MS,
  RAIN_START_S,
  SUMMIT_LETTERS,
  buildIntroKeyframes,
  computeTiltSync,
} from '../utils/timeline';
import { EnquiryDialog } from './EnquiryDialog';
import { LANGUAGES, type LanguageCode, NavBar, type NavItemId } from './NavBar';

type HeroPhase = 'intro' | 'settled';

function measureInterBaselineOffset(): number {
  if (typeof document === 'undefined') {
    return DEFAULT_INTER_BASELINE_OFFSET_EM;
  }
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return DEFAULT_INTER_BASELINE_OFFSET_EM;
    ctx.font = '700 100px Inter, sans-serif';
    const metrics = ctx.measureText('Summit');
    const ascent = metrics.fontBoundingBoxAscent;
    const descent = metrics.fontBoundingBoxDescent;
    if (
      typeof ascent === 'number' &&
      typeof descent === 'number' &&
      ascent > 0 &&
      descent > 0
    ) {
      // For line-height: 1, CSS centers (ascent + descent) inside 100px
      const offset = (100 + ascent - descent) / 200;
      if (offset > 0.7 && offset < 0.98) {
        return offset;
      }
    }
  } catch {
    // Fallback to Inter metric constant
  }
  return DEFAULT_INTER_BASELINE_OFFSET_EM;
}

export function HeroScene() {
  const [activeNav, setActiveNav] = useState<NavItemId>('home');
  const [languageIndex, setLanguageIndex] = useState(0);
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  const initialSkip = useMemo(() => {
    if (typeof window === 'undefined') {
      return { reducedMotion: false, autostart: false };
    }
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';
    return { reducedMotion, autostart };
  }, []);

  const [phase, setPhase] = useState<HeroPhase>(
    initialSkip.reducedMotion || initialSkip.autostart ? 'settled' : 'intro'
  );
  const [hideOpeningOverlays, setHideOpeningOverlays] = useState<boolean>(
    initialSkip.reducedMotion || initialSkip.autostart
  );

  // Compute resized image URLs once from initial viewport geometry
  const imageSet = useMemo(() => {
    if (typeof window === 'undefined') {
      return getStageImageSet(1600, 1);
    }
    const stage = computeStageDimensions(window.innerWidth, window.innerHeight);
    return getStageImageSet(stage.width, window.devicePixelRatio || 1);
  }, []);

  const heroRef = useRef<HTMLElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const measureProbeRef = useRef<HTMLDivElement | null>(null);

  const doorLeftRef = useRef<HTMLDivElement | null>(null);
  const doorRightRef = useRef<HTMLDivElement | null>(null);
  const openingRef = useRef<HTMLDivElement | null>(null);
  const tiltVideoRef = useRef<HTMLVideoElement | null>(null);

  const backLayerRef = useRef<HTMLDivElement | null>(null);
  const midLayerRef = useRef<HTMLDivElement | null>(null);
  const frontLayerRef = useRef<HTMLDivElement | null>(null);
  const topShadeRef = useRef<HTMLDivElement | null>(null);

  const headlineBlockRef = useRef<HTMLDivElement | null>(null);
  const kickerRef = useRef<HTMLSpanElement | null>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const rainARef = useRef<HTMLVideoElement | null>(null);
  const rainBRef = useRef<HTMLVideoElement | null>(null);

  const aerialImgRef = useRef<HTMLImageElement | null>(null);
  const backImgRef = useRef<HTMLImageElement | null>(null);
  const midImgRef = useRef<HTMLImageElement | null>(null);
  const frontImgRef = useRef<HTMLImageElement | null>(null);

  const rainStartedRef = useRef(false);
  const rainActiveIdxRef = useRef<0 | 1>(0);
  const rainPauseTimersRef = useRef<[number | null, number | null]>([null, null]);

  const updateLayoutMetrics = useCallback(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    const vw = heroEl.clientWidth || window.innerWidth;
    const vh = heroEl.clientHeight || window.innerHeight;
    const stage = computeStageDimensions(vw, vh);
    const navMetrics = computeNavLayoutMetrics(vw, vh);

    const navEl = navRef.current;
    // offsetTop + offsetHeight ignores WAAPI translateY(-6px) during intro
    const navBottom =
      navEl && navEl.offsetHeight > 0
        ? navEl.offsetTop + navEl.offsetHeight
        : navMetrics.estimatedBottom;

    const probeWidth = measureProbeRef.current?.getBoundingClientRect().width;
    const measuredWidthAt100 =
      probeWidth && probeWidth > 100 ? probeWidth : 340;
    const baselineOffsetEm = measureInterBaselineOffset();

    const headline = computeHeadlineLayout({
      viewportWidth: vw,
      viewportHeight: vh,
      stageWidth: stage.width,
      stageHeight: stage.height,
      stageTop: stage.top,
      navBottom,
      measuredWidthAt100,
      baselineOffsetEm,
    });

    heroEl.style.setProperty('--vw', `${vw}px`);
    heroEl.style.setProperty('--stage-w', `${stage.width}px`);
    heroEl.style.setProperty('--stage-h', `${stage.height}px`);
    heroEl.style.setProperty('--u', `${navMetrics.u}px`);
    heroEl.style.setProperty('--headline-fs', `${headline.fontSize}px`);
    heroEl.style.setProperty('--kicker-fs', `${headline.kickerFontSize}px`);
    heroEl.style.setProperty('--word-top', `${headline.wordTopStageY}px`);
    heroEl.style.setProperty('--kicker-top', `${headline.kickerTopStageY}px`);
    heroEl.style.setProperty('--kicker-shift', `${headline.kickerShiftLeftPx}px`);
    heroEl.style.setProperty('--door-img', `url("${imageSet.doors}")`);
  }, [imageSet.doors]);

  // Keep stage, nav unit, and headline typography synced on resize and font load
  useEffect(() => {
    updateLayoutMetrics();

    const heroEl = heroRef.current;
    let observer: ResizeObserver | null = null;
    if (heroEl && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        updateLayoutMetrics();
      });
      observer.observe(heroEl);
    }

    const handleWindowResize = () => updateLayoutMetrics();
    window.addEventListener('resize', handleWindowResize);

    let active = true;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (active) {
          updateLayoutMetrics();
        }
      });
    }

    return () => {
      active = false;
      window.removeEventListener('resize', handleWindowResize);
      observer?.disconnect();
    };
  }, [updateLayoutMetrics]);

  // Dual-video seamless rain loop (first 3.6s, 0.7s crossfade starting at 2.85s)
  const startRainLoop = useCallback(() => {
    if (rainStartedRef.current) return;
    const videoA = rainARef.current;
    const videoB = rainBRef.current;
    if (!videoA || !videoB) return;

    rainStartedRef.current = true;
    rainActiveIdxRef.current = 0;

    videoB.classList.remove('on');
    videoB.pause();
    videoB.currentTime = 0;

    videoA.currentTime = 0;
    videoA.classList.add('on');
    videoA.play().catch(() => {
      // Autoplay blocked fallback: static back image remains visible underneath
    });
  }, []);

  useEffect(() => {
    const videoA = rainARef.current;
    const videoB = rainBRef.current;
    if (!videoA || !videoB) return;

    const videos: [HTMLVideoElement, HTMLVideoElement] = [videoA, videoB];

    const triggerCrossfade = (sourceIdx: 0 | 1) => {
      if (!rainStartedRef.current) return;
      if (rainActiveIdxRef.current !== sourceIdx) return;

      const nextIdx: 0 | 1 = sourceIdx === 0 ? 1 : 0;
      const outgoing = videos[sourceIdx];
      const incoming = videos[nextIdx];

      rainActiveIdxRef.current = nextIdx;

      const pendingIncomingPause = rainPauseTimersRef.current[nextIdx];
      if (pendingIncomingPause !== null) {
        window.clearTimeout(pendingIncomingPause);
        rainPauseTimersRef.current[nextIdx] = null;
      }

      incoming.currentTime = 0;
      incoming.play().catch(() => {});
      incoming.classList.add('on');
      outgoing.classList.remove('on');

      const prevOutgoingTimer = rainPauseTimersRef.current[sourceIdx];
      if (prevOutgoingTimer !== null) {
        window.clearTimeout(prevOutgoingTimer);
      }

      rainPauseTimersRef.current[sourceIdx] = window.setTimeout(() => {
        rainPauseTimersRef.current[sourceIdx] = null;
        if (rainActiveIdxRef.current !== sourceIdx) {
          outgoing.pause();
        }
      }, RAIN_PAUSE_DELAY_MS);
    };

    const onTimeUpdateA = () => {
      if (videoA.currentTime >= RAIN_CROSSFADE_TRIGGER_S) {
        triggerCrossfade(0);
      }
    };

    const onTimeUpdateB = () => {
      if (videoB.currentTime >= RAIN_CROSSFADE_TRIGGER_S) {
        triggerCrossfade(1);
      }
    };

    const onEndedA = () => triggerCrossfade(0);
    const onEndedB = () => triggerCrossfade(1);

    videoA.addEventListener('timeupdate', onTimeUpdateA);
    videoB.addEventListener('timeupdate', onTimeUpdateB);
    videoA.addEventListener('ended', onEndedA);
    videoB.addEventListener('ended', onEndedB);

    return () => {
      videoA.removeEventListener('timeupdate', onTimeUpdateA);
      videoB.removeEventListener('timeupdate', onTimeUpdateB);
      videoA.removeEventListener('ended', onEndedA);
      videoB.removeEventListener('ended', onEndedB);
      for (const idx of [0, 1] as const) {
        const timer = rainPauseTimersRef.current[idx];
        if (timer !== null) {
          window.clearTimeout(timer);
          rainPauseTimersRef.current[idx] = null;
        }
      }
    };
  }, []);

  // Master-clock 7.4s intro orchestration
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefersReducedMotion) {
      setPhase('settled');
      setHideOpeningOverlays(true);
      return;
    }

    if (initialSkip.autostart) {
      setPhase('settled');
      setHideOpeningOverlays(true);
      startRainLoop();
      return;
    }

    let cancelled = false;
    let started = false;
    let rafId: number | null = null;
    let readyDelayId: number | null = null;
    let failsafeId: number | null = null;
    const animations: Animation[] = [];

    const decodeSafely = (img: HTMLImageElement): Promise<void> =>
      typeof img.decode === 'function'
        ? img.decode().catch(() => {})
        : Promise.resolve();

    const waitForImageUrl = (url: string): Promise<void> =>
      new Promise((resolve) => {
        const img = new Image();
        const finish = () => {
          decodeSafely(img).finally(resolve);
        };
        img.onload = finish;
        img.onerror = () => resolve();
        img.src = url;
        if (img.complete && img.naturalWidth > 0) {
          finish();
        }
      });

    const waitForImgEl = (
      img: HTMLImageElement | null,
      fallbackUrl: string
    ): Promise<void> => {
      if (!img) return waitForImageUrl(fallbackUrl);
      if (img.complete && img.naturalWidth > 0) {
        return decodeSafely(img);
      }
      return new Promise((resolve) => {
        const done = () => {
          img.removeEventListener('load', done);
          img.removeEventListener('error', done);
          decodeSafely(img).finally(resolve);
        };
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
      });
    };

    const waitForVideoReady = (video: HTMLVideoElement | null): Promise<void> => {
      if (!video) return Promise.resolve();
      if (video.readyState >= 4) return Promise.resolve();
      return new Promise((resolve) => {
        const done = () => {
          video.removeEventListener('canplaythrough', done);
          video.removeEventListener('error', done);
          resolve();
        };
        video.addEventListener('canplaythrough', done, { once: true });
        video.addEventListener('error', done, { once: true });
      });
    };

    const runMasterClock = () => {
      if (cancelled || started) return;
      started = true;

      if (readyDelayId !== null) {
        window.clearTimeout(readyDelayId);
        readyDelayId = null;
      }
      if (failsafeId !== null) {
        window.clearTimeout(failsafeId);
        failsafeId = null;
      }

      updateLayoutMetrics();

      const kf = buildIntroKeyframes();
      const opts: KeyframeAnimationOptions = {
        duration: INTRO_DURATION_MS,
        fill: 'both',
      };

      const register = (
        el: Element | null,
        keyframes: Keyframe[]
      ): void => {
        if (!el || typeof el.animate !== 'function') return;
        const anim = el.animate(keyframes, opts);
        anim.pause();
        anim.currentTime = 0;
        animations.push(anim);
      };

      register(doorLeftRef.current, kf.doorLeft);
      register(doorRightRef.current, kf.doorRight);
      register(tiltVideoRef.current, kf.tiltVideo);
      register(openingRef.current, kf.opening);
      register(navRef.current, kf.nav);
      register(kickerRef.current, kf.kicker);
      kf.letters.forEach((letterKf, idx) => {
        register(letterRefs.current[idx] ?? null, letterKf);
      });
      register(topShadeRef.current, kf.topShade);
      register(backLayerRef.current, kf.backLayer);
      register(midLayerRef.current, kf.midLayer);
      register(headlineBlockRef.current, kf.headlineBlock);
      register(frontLayerRef.current, kf.frontLayer);

      const tiltVideo = tiltVideoRef.current;
      if (tiltVideo) {
        tiltVideo.pause();
        tiltVideo.currentTime = 0;
      }

      let tiltStarted = false;
      let tiltPausedAtEnd = false;
      const startTime = performance.now();

      const tick = (now: number) => {
        if (cancelled) return;
        const elapsedMs = Math.min(INTRO_DURATION_MS, Math.max(0, now - startTime));
        const elapsedS = elapsedMs / 1000;

        for (let i = 0; i < animations.length; i += 1) {
          animations[i].currentTime = elapsedMs;
        }

        if (tiltVideo) {
          const clipDur =
            Number.isFinite(tiltVideo.duration) && tiltVideo.duration > 0.1
              ? tiltVideo.duration
              : DEFAULT_TILT_CLIP_DURATION_S;
          const sync = computeTiltSync(elapsedS, tiltVideo.currentTime, clipDur);

          if (sync.phase === 'playing') {
            tiltVideo.playbackRate = sync.playbackRate;
            if (!tiltStarted || tiltVideo.paused) {
              tiltStarted = true;
              tiltVideo.play().catch(() => {});
            }
          } else if (sync.phase === 'after' && !tiltPausedAtEnd) {
            tiltPausedAtEnd = true;
            tiltVideo.pause();
            if (clipDur - tiltVideo.currentTime > 0.08) {
              try {
                tiltVideo.currentTime = Math.max(0, clipDur - 0.02);
              } catch {
                // Ignore seek failures if metadata unavailable
              }
            }
          }
        }

        if (elapsedS >= RAIN_START_S && !rainStartedRef.current) {
          startRainLoop();
        }

        if (elapsedMs >= INTRO_DURATION_MS) {
          // Settle into resting CSS state before clearing WAAPI effects
          const heroEl = heroRef.current;
          if (heroEl) {
            heroEl.classList.remove('intro');
            heroEl.classList.add('hero--settled');
          }
          if (openingRef.current) {
            openingRef.current.classList.add('is-hidden');
          }
          if (doorLeftRef.current?.parentElement) {
            doorLeftRef.current.parentElement.classList.add('is-hidden');
          }
          for (let i = 0; i < animations.length; i += 1) {
            animations[i].cancel();
          }
          setPhase('settled');
          setHideOpeningOverlays(true);
          rafId = null;
          return;
        }

        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
    };

    // 5-second failsafe starts intro regardless of slow media
    failsafeId = window.setTimeout(() => {
      runMasterClock();
    }, INTRO_FAILSAFE_MS);

    Promise.all([
      waitForImageUrl(imageSet.doors),
      waitForImgEl(aerialImgRef.current, imageSet.aerial),
      waitForImgEl(backImgRef.current, imageSet.back),
      waitForImgEl(midImgRef.current, imageSet.mid),
      waitForImgEl(frontImgRef.current, imageSet.front),
      waitForVideoReady(tiltVideoRef.current),
    ]).then(() => {
      if (cancelled || started) return;
      readyDelayId = window.setTimeout(() => {
        runMasterClock();
      }, INTRO_READY_PAUSE_MS);
    });

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (readyDelayId !== null) window.clearTimeout(readyDelayId);
      if (failsafeId !== null) window.clearTimeout(failsafeId);
      for (let i = 0; i < animations.length; i += 1) {
        animations[i].cancel();
      }
    };
  }, [imageSet, initialSkip.autostart, startRainLoop, updateLayoutMetrics]);

  const currentLanguage: LanguageCode = LANGUAGES[languageIndex];

  return (
    <main
      ref={heroRef}
      className={`hero${phase === 'intro' ? ' intro' : ' hero--settled'}`}
      data-phase={phase}
      data-testid="harborlux-hero"
    >
      {/* Hidden measurement probe matching exact H1 letter spans at 100px */}
      <div
        ref={measureProbeRef}
        className="headline-measure-probe"
        aria-hidden="true"
      >
        {SUMMIT_LETTERS.map((letter, idx) => (
          <span key={`probe-${idx}`} className="headline-letter">
            {letter}
          </span>
        ))}
      </div>

      {/* Centered 16:9 Scene Stage */}
      <div className="stage" data-testid="hero-stage">
        {/* 1. Back layer: storm sky image + dual crossfade rain videos + top shade */}
        <div ref={backLayerRef} className="stage-layer layer-back">
          <img
            ref={backImgRef}
            src={imageSet.back}
            alt=""
            className="layer-media"
            referrerPolicy="no-referrer"
            decoding="async"
          />
          <video
            ref={rainARef}
            src={VIDEO_URLS.rain}
            muted
            playsInline
            preload="auto"
            className="rain-video"
            aria-hidden="true"
            data-testid="rain-video-a"
          />
          <video
            ref={rainBRef}
            src={VIDEO_URLS.rain}
            muted
            playsInline
            preload="auto"
            className="rain-video"
            aria-hidden="true"
            data-testid="rain-video-b"
          />
          <div ref={topShadeRef} className="top-shade" aria-hidden="true" />
        </div>

        {/* 2. Headline block: between back and mid layers */}
        <div ref={headlineBlockRef} className="headline-block">
          <div className="headline-viewport-box">
            <div className="headline-kicker-wrap" aria-hidden="true">
              <span ref={kickerRef} className="headline-kicker">
                Claim Your
              </span>
            </div>
            <h1 className="headline-word" aria-label="Claim Your Summit">
              {SUMMIT_LETTERS.map((letter, idx) => (
                <span
                  key={`letter-${idx}`}
                  ref={(el) => {
                    letterRefs.current[idx] = el;
                  }}
                  className="headline-letter"
                  aria-hidden="true"
                >
                  {letter}
                </span>
              ))}
            </h1>
          </div>
        </div>

        {/* 3. Mid layer: neon harbour skyline & reflections */}
        <div ref={midLayerRef} className="stage-layer layer-mid">
          <img
            ref={midImgRef}
            src={imageSet.mid}
            alt="Rainy neon harbour skyline at night"
            className="layer-media"
            referrerPolicy="no-referrer"
            decoding="async"
          />
        </div>

        {/* 4. Front layer: glass railing tint panel + man & balcony railing */}
        <div ref={frontLayerRef} className="stage-layer layer-front">
          <div className="glass-tint" aria-hidden="true" />
          <img
            ref={frontImgRef}
            src={imageSet.front}
            alt="Penthouse terrace overlooking the harbour"
            className="layer-media"
            referrerPolicy="no-referrer"
            decoding="async"
          />
        </div>
      </div>

      {/* Opening layer: aerial rooftop still + tilt video (z-index 6) */}
      <div
        ref={openingRef}
        className={`opening-layer${hideOpeningOverlays ? ' is-hidden' : ''}`}
        aria-hidden="true"
        data-testid="opening-layer"
      >
        <img
          ref={aerialImgRef}
          src={imageSet.aerial}
          alt=""
          className="layer-media"
          referrerPolicy="no-referrer"
          decoding="async"
        />
        <video
          ref={tiltVideoRef}
          src={VIDEO_URLS.tilt}
          muted
          playsInline
          preload="auto"
          className="layer-media opening-tilt-video"
          aria-hidden="true"
        />
      </div>

      {/* Doors layer: left and right black lacquer panels (z-index 7) */}
      <div
        className={`doors-layer${hideOpeningOverlays ? ' is-hidden' : ''}`}
        aria-hidden="true"
        data-testid="doors-layer"
      >
        <div ref={doorLeftRef} className="door-panel door-left" />
        <div ref={doorRightRef} className="door-panel door-right" />
      </div>

      {/* Viewport-pinned Navigation Bar (z-index 8) */}
      <NavBar
        navRef={navRef}
        activeNav={activeNav}
        language={currentLanguage}
        onSelectNav={setActiveNav}
        onCycleLanguage={() =>
          setLanguageIndex((prev) => (prev + 1) % LANGUAGES.length)
        }
        onOpenEnquire={() => setEnquiryOpen(true)}
      />

      <EnquiryDialog open={enquiryOpen} onClose={() => setEnquiryOpen(false)} />
    </main>
  );
}
