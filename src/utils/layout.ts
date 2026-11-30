export const STAGE_ASPECT_RATIO = 16 / 9;
export const LANDSCAPE_BASELINE_RATIO = 0.43;
export const PORTRAIT_BASELINE_RATIO = 0.362;
export const PORTRAIT_RATIO_THRESHOLD = 1.2;

export const KICKER_SIZE_RATIO = 0.118;
export const CAP_HEIGHT_EM = 0.727;
export const KICKER_CAP_GAP_EM = 0.02;
export const KICKER_SHIFT_LEFT_EM = 0.1;

// Inter metrics: hheaAscender=1984, hheaDescender=-494, unitsPerEm=2048.
// With line-height: 1, distance from top of line box to baseline is (1 + (A - D)) / 2 = 0.86377em.
export const DEFAULT_INTER_BASELINE_OFFSET_EM = 0.8638;

export interface StageDimensions {
  width: number;
  height: number;
  left: number;
  top: number;
}

export type NavMode = 'desktop' | 'mobile' | 'short-landscape';

export interface NavLayoutMetrics {
  mode: NavMode;
  u: number;
  isNarrow360: boolean;
  estimatedBottom: number;
}

export interface HeadlineLayoutInput {
  viewportWidth: number;
  viewportHeight: number;
  stageWidth: number;
  stageHeight: number;
  stageTop: number;
  navBottom: number;
  /** Measured width (px) of "Summit" at 100px font-size, weight 700, tracking -0.045em */
  measuredWidthAt100: number;
  /** Distance from top of line-box to baseline as fraction of font-size (default 0.8638 for Inter line-height: 1) */
  baselineOffsetEm?: number;
}

export interface HeadlineLayoutResult {
  fontSize: number;
  kickerFontSize: number;
  isPortrait: boolean;
  baselineRatio: number;
  baselineStageY: number;
  wordTopStageY: number;
  kickerTopStageY: number;
  kickerShiftLeftPx: number;
}

/**
 * Computes the centered 16:9 stage box covering the hero viewport.
 * Width = max(viewportWidth, viewportHeight * 16/9); height = width * 9/16.
 */
export function computeStageDimensions(
  viewportWidth: number,
  viewportHeight: number
): StageDimensions {
  const vw = Math.max(1, viewportWidth);
  const vh = Math.max(1, viewportHeight);
  const width = Math.max(vw, vh * STAGE_ASPECT_RATIO);
  const height = width / STAGE_ASPECT_RATIO;
  const left = (vw - width) / 2;
  const top = (vh - height) / 2;
  return { width, height, left, top };
}

/**
 * Determines the nav layout mode and scaling unit u.
 * - Short landscape: height <= 500px
 * - Mobile two-row: width < 820px (and height > 500px), u = 1px
 * - Desktop: u = min(vw / 1440, vh / 900)
 */
export function computeNavLayoutMetrics(
  viewportWidth: number,
  viewportHeight: number
): NavLayoutMetrics {
  const vw = Math.max(1, viewportWidth);
  const vh = Math.max(1, viewportHeight);

  if (vh <= 500) {
    return {
      mode: 'short-landscape',
      u: 1,
      isNarrow360: vw <= 360,
      estimatedBottom: 12 + 34,
    };
  }

  if (vw < 820) {
    return {
      mode: 'mobile',
      u: 1,
      isNarrow360: vw <= 360,
      // top 16px + row1 36px + gap 12px + row2 40px = 104px
      estimatedBottom: 16 + 36 + 12 + 40,
    };
  }

  const u = Math.min(vw / 1440, vh / 900);
  return {
    mode: 'desktop',
    u,
    isNarrow360: false,
    // top 52u + height 48u = 100u
    estimatedBottom: 100 * u,
  };
}

/**
 * Computes the exact headline ("Summit") and kicker ("Claim Your") typography
 * metrics according to section 6 of the specification.
 */
export function computeHeadlineLayout(input: HeadlineLayoutInput): HeadlineLayoutResult {
  const {
    viewportWidth,
    viewportHeight,
    stageWidth,
    stageHeight,
    stageTop,
    navBottom,
    measuredWidthAt100,
    baselineOffsetEm = DEFAULT_INTER_BASELINE_OFFSET_EM,
  } = input;

  const widthPerEm = Math.max(1, measuredWidthAt100 / 100);
  const isPortrait = viewportHeight > PORTRAIT_RATIO_THRESHOLD * viewportWidth;
  const baselineRatio = isPortrait ? PORTRAIT_BASELINE_RATIO : LANDSCAPE_BASELINE_RATIO;
  const baselineStageY = stageHeight * baselineRatio;
  const baselineViewportY = stageTop + baselineStageY;

  // (a) 62.5% of the stage width
  const fontSizeByStage = (0.625 * stageWidth) / widthPerEm;
  // (b) 92% of the viewport width
  const fontSizeByViewport = (0.92 * viewportWidth) / widthPerEm;
  // (c) gap between bottom of nav (+ 3.5% vh) and baseline, divided by 0.88
  const availableVerticalGap = Math.max(
    24,
    baselineViewportY - (navBottom + 0.035 * viewportHeight)
  );
  const fontSizeByVerticalGap = availableVerticalGap / 0.88;

  const fontSize = Math.max(
    24,
    Math.min(fontSizeByStage, fontSizeByViewport, fontSizeByVerticalGap)
  );
  const kickerFontSize = fontSize * KICKER_SIZE_RATIO;
  const wordTopStageY = baselineStageY - baselineOffsetEm * fontSize;
  const kickerTopStageY =
    baselineStageY - (CAP_HEIGHT_EM + KICKER_CAP_GAP_EM) * fontSize;
  const kickerShiftLeftPx = KICKER_SHIFT_LEFT_EM * fontSize;

  return {
    fontSize,
    kickerFontSize,
    isPortrait,
    baselineRatio,
    baselineStageY,
    wordTopStageY,
    kickerTopStageY,
    kickerShiftLeftPx,
  };
}
