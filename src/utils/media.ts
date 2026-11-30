export const RAW_MEDIA_URLS = {
  doors:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261117_063048_97fd9a70-adbe-46bd-bfce-ec1004f6c7d8.png',
  aerial:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261117_063055_ee1debcd-d200-484f-b94f-fad6dcffd4eb.png',
  back:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261117_063251_24fbd7cc-00df-49ec-8fbf-d8a0349b1e98.png',
  mid:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261117_063252_b9f2fecf-9be0-485f-842f-3aa6bbc251f2.png',
  front:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261117_063151_7804d758-a2eb-4499-9b56-8f493edbb206.png',
} as const;

export const VIDEO_URLS = {
  tilt: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261117_063355_a600befc-45d6-4a32-9db6-9d6565a89609.mp4',
  rain: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261117_063703_04e54df7-2236-4dff-b95b-a9a34c1f78ec.mp4',
} as const;

export const SOURCE_IMAGE_WIDTH = 2688;
export const STAGE_2000_THRESHOLD = 1600;

/**
 * Computes the optimal `w=` parameter for images.higgs.ai:
 * - For 1x screens, rounds the needed stage width up to the next hundred.
 * - For HiDPI screens, scales smoothly while keeping 2000px for a 1600-wide stage
 *   and never exceeding the 2688px source asset width.
 */
export function computeResizerWidth(stageWidth: number, dpr = 1): number {
  const safeStageW = Math.max(320, Number.isFinite(stageWidth) ? stageWidth : 1600);
  const safeDpr = Math.max(1, Number.isFinite(dpr) ? dpr : 1);

  if (safeDpr <= 1) {
    const rounded = Math.ceil(safeStageW / 100) * 100;
    return Math.min(SOURCE_IMAGE_WIDTH, Math.max(800, rounded));
  }

  // On HiDPI screens, 2000 is sufficient for a 1600-wide stage (1.25x effective scale).
  const scaled = Math.ceil((safeStageW * Math.min(safeDpr, 1.25)) / 100) * 100;
  return Math.min(SOURCE_IMAGE_WIDTH, Math.max(1200, scaled));
}

export function buildResizedImageUrl(rawUrl: string, width: number): string {
  const encoded = encodeURIComponent(rawUrl);
  return `https://images.higgs.ai/?default=1&output=webp&url=${encoded}&w=${width}&q=85`;
}

export interface StageImageSet {
  doors: string;
  aerial: string;
  back: string;
  mid: string;
  front: string;
}

export function getStageImageSet(stageWidth: number, dpr = 1): StageImageSet {
  const w = computeResizerWidth(stageWidth, dpr);
  return {
    doors: buildResizedImageUrl(RAW_MEDIA_URLS.doors, w),
    aerial: buildResizedImageUrl(RAW_MEDIA_URLS.aerial, w),
    back: buildResizedImageUrl(RAW_MEDIA_URLS.back, w),
    mid: buildResizedImageUrl(RAW_MEDIA_URLS.mid, w),
    front: buildResizedImageUrl(RAW_MEDIA_URLS.front, w),
  };
}
