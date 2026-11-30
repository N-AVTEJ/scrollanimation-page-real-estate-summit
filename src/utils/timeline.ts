export const INTRO_DURATION_S = 7.4;
export const INTRO_DURATION_MS = 7400;
export const INTRO_READY_PAUSE_MS = 120;
export const INTRO_FAILSAFE_MS = 5000;

export const TILT_START_S = 1.25;
export const TILT_END_S = 2.85;
export const TILT_WINDOW_S = TILT_END_S - TILT_START_S; // 1.6s
export const DEFAULT_TILT_CLIP_DURATION_S = 5.04;

export const RAIN_START_S = 2.4;
export const RAIN_LOOP_LIMIT_S = 3.6;
export const RAIN_CROSSFADE_DURATION_S = 0.7;
export const RAIN_CROSSFADE_TRIGGER_S = RAIN_LOOP_LIMIT_S - 0.75; // 2.85s
export const RAIN_PAUSE_DELAY_MS = 800;

export const SUMMIT_LETTERS = ['S', 'u', 'm', 'm', 'i', 't'] as const;

export interface WaapiKeyframe {
  offset: number;
  easing?: string;
  opacity?: number;
  transform?: string;
  [property: string]: string | number | null | undefined;
}

export interface IntroKeyframeSet {
  doorLeft: WaapiKeyframe[];
  doorRight: WaapiKeyframe[];
  tiltVideo: WaapiKeyframe[];
  opening: WaapiKeyframe[];
  nav: WaapiKeyframe[];
  kicker: WaapiKeyframe[];
  letters: WaapiKeyframe[][];
  topShade: WaapiKeyframe[];
  backLayer: WaapiKeyframe[];
  midLayer: WaapiKeyframe[];
  headlineBlock: WaapiKeyframe[];
  frontLayer: WaapiKeyframe[];
}

function off(seconds: number): number {
  return Math.max(0, Math.min(1, seconds / INTRO_DURATION_S));
}

/**
 * Generates exact 7.4s Web Animations API keyframes with section 8 timings and easings.
 */
export function buildIntroKeyframes(): IntroKeyframeSet {
  const letters: WaapiKeyframe[][] = SUMMIT_LETTERS.map((_, index) => {
    const startS = 2.45 + index * 0.054;
    const endS = startS + 0.7;
    return [
      { offset: 0, opacity: 0, transform: 'translateY(0.14em)' },
      {
        offset: off(startS),
        opacity: 0,
        transform: 'translateY(0.14em)',
        easing: 'cubic-bezier(0.2, 0.65, 0.3, 1)',
      },
      { offset: off(endS), opacity: 1, transform: 'translateY(0em)' },
      { offset: 1, opacity: 1, transform: 'translateY(0em)' },
    ];
  });

  return {
    doorLeft: [
      { offset: 0, transform: 'translateX(0%)' },
      {
        offset: off(0.02),
        transform: 'translateX(0%)',
        easing: 'cubic-bezier(0.1, 0.2, 0.8, 1)',
      },
      { offset: off(1.13), transform: 'translateX(-101%)' },
      { offset: 1, transform: 'translateX(-101%)' },
    ],
    doorRight: [
      { offset: 0, transform: 'translateX(0%)' },
      {
        offset: off(0.02),
        transform: 'translateX(0%)',
        easing: 'cubic-bezier(0.4, 0.6, 0.9, 1)',
      },
      { offset: off(1.24), transform: 'translateX(101%)' },
      { offset: 1, transform: 'translateX(101%)' },
    ],
    tiltVideo: [
      { offset: 0, opacity: 0 },
      { offset: off(1.19), opacity: 0, easing: 'ease-in-out' },
      { offset: off(1.47), opacity: 1 },
      { offset: 1, opacity: 1 },
    ],
    opening: [
      { offset: 0, opacity: 1 },
      {
        offset: off(2.45),
        opacity: 1,
        easing: 'cubic-bezier(0.45, 0, 0.55, 1)',
      },
      { offset: off(2.95), opacity: 0 },
      { offset: 1, opacity: 0 },
    ],
    nav: [
      { offset: 0, opacity: 0, transform: 'translateY(-6px)' },
      {
        offset: off(2.45),
        opacity: 0,
        transform: 'translateY(-6px)',
        easing: 'ease-out',
      },
      { offset: off(2.75), opacity: 1, transform: 'translateY(0px)' },
      { offset: 1, opacity: 1, transform: 'translateY(0px)' },
    ],
    kicker: [
      { offset: 0, opacity: 0, transform: 'translate(0px, 0.5em)' },
      {
        offset: off(2.45),
        opacity: 0,
        transform: 'translate(0px, 0.5em)',
        easing: 'cubic-bezier(0.2, 0.65, 0.3, 1)',
      },
      { offset: off(3.1), opacity: 1, transform: 'translate(0px, 0em)' },
      { offset: 1, opacity: 1, transform: 'translate(0px, 0em)' },
    ],
    letters,
    topShade: [
      { offset: 0, opacity: 0 },
      { offset: off(2.9), opacity: 0, easing: 'ease-in-out' },
      { offset: off(3.7), opacity: 1 },
      { offset: 1, opacity: 1 },
    ],
    backLayer: [
      { offset: 0, transform: 'translateY(0%)' },
      {
        offset: off(2.9),
        transform: 'translateY(0%)',
        easing: 'cubic-bezier(0.45, 0, 0.35, 1)',
      },
      { offset: off(4.3), transform: 'translateY(-1.5%)' },
      { offset: 1, transform: 'translateY(-1.5%)' },
    ],
    midLayer: [
      { offset: 0, transform: 'translateY(0%)' },
      {
        offset: off(2.9),
        transform: 'translateY(0%)',
        easing: 'cubic-bezier(0.45, 0, 0.3, 1)',
      },
      { offset: off(4.3), transform: 'translateY(-4%)' },
      {
        offset: off(4.6),
        transform: 'translateY(-4%)',
        easing: 'cubic-bezier(0.45, 0, 0.55, 1)',
      },
      { offset: off(6.9), transform: 'translateY(0%)' },
      { offset: 1, transform: 'translateY(0%)' },
    ],
    headlineBlock: [
      { offset: 0, transform: 'translateY(6%)' },
      {
        offset: off(3.0),
        transform: 'translateY(6%)',
        easing: 'cubic-bezier(0.3, 0, 0.4, 1)',
      },
      { offset: off(4.8), transform: 'translateY(0%)' },
      { offset: 1, transform: 'translateY(0%)' },
    ],
    frontLayer: [
      { offset: 0, transform: 'translateY(66%)' },
      {
        offset: off(3.35),
        transform: 'translateY(66%)',
        easing: 'cubic-bezier(0.2, 0.5, 0.2, 1)',
      },
      {
        offset: off(6.0),
        transform: 'translateY(-2.5%)',
        easing: 'cubic-bezier(0.45, 0, 0.55, 1)',
      },
      { offset: off(7.3), transform: 'translateY(0%)' },
      { offset: 1, transform: 'translateY(0%)' },
    ],
  };
}

export interface TiltSyncResult {
  phase: 'before' | 'playing' | 'after';
  baseRate: number;
  playbackRate: number;
  targetTime: number;
}

/**
 * Computes the playback rate nudge for the tilt video inside [1.25s, 2.85s],
 * clamped to 0.85–1.2 × the base rate.
 */
export function computeTiltSync(
  elapsedS: number,
  currentVideoTimeS: number,
  clipDurationS = DEFAULT_TILT_CLIP_DURATION_S
): TiltSyncResult {
  const safeDuration =
    Number.isFinite(clipDurationS) && clipDurationS > 0.1
      ? clipDurationS
      : DEFAULT_TILT_CLIP_DURATION_S;
  const baseRate = safeDuration / TILT_WINDOW_S;

  if (elapsedS < TILT_START_S) {
    return {
      phase: 'before',
      baseRate,
      playbackRate: baseRate,
      targetTime: 0,
    };
  }

  if (elapsedS >= TILT_END_S) {
    return {
      phase: 'after',
      baseRate,
      playbackRate: baseRate,
      targetTime: safeDuration,
    };
  }

  const progress = (elapsedS - TILT_START_S) / TILT_WINDOW_S;
  const targetTime = progress * safeDuration;
  const errorS = targetTime - currentVideoTimeS;
  const minRate = baseRate * 0.85;
  const maxRate = baseRate * 1.2;
  // Proportional nudge to track targetTime smoothly without seeking
  const rawRate = baseRate + errorS * 2.5;
  const playbackRate = Math.min(maxRate, Math.max(minRate, rawRate));

  return {
    phase: 'playing',
    baseRate,
    playbackRate,
    targetTime,
  };
}
