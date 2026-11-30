import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LANDSCAPE_BASELINE_RATIO,
  PORTRAIT_BASELINE_RATIO,
  computeHeadlineLayout,
  computeNavLayoutMetrics,
  computeStageDimensions,
} from './layout';
import { buildResizedImageUrl, computeResizerWidth, RAW_MEDIA_URLS } from './media';

test('stage dimensions at 1440x900 are exact 1600x900 overhanging 80px each side', () => {
  const stage = computeStageDimensions(1440, 900);
  assert.equal(stage.width, 1600);
  assert.equal(stage.height, 900);
  assert.equal(stage.left, -80);
  assert.equal(stage.top, 0);
});

test('stage covers all 6 checked viewport sizes with exact 16:9 aspect ratio', () => {
  const checkedSizes: Array<[number, number]> = [
    [1440, 900],
    [1536, 686],
    [390, 844],
    [360, 640],
    [844, 390],
    [768, 1024],
  ];

  for (const [vw, vh] of checkedSizes) {
    const stage = computeStageDimensions(vw, vh);
    assert.ok(stage.width >= vw - 0.01, `stage covers width for ${vw}x${vh}`);
    assert.ok(stage.height >= vh - 0.01, `stage covers height for ${vw}x${vh}`);
    assert.ok(
      Math.abs(stage.width / stage.height - 16 / 9) < 0.001,
      `16:9 ratio preserved for ${vw}x${vh}`
    );
  }
});

test('nav layout metrics select exact modes and u values across breakpoints', () => {
  const desktop = computeNavLayoutMetrics(1440, 900);
  assert.equal(desktop.mode, 'desktop');
  assert.equal(desktop.u, 1);

  const wideShort = computeNavLayoutMetrics(1536, 686);
  assert.equal(wideShort.mode, 'desktop');
  assert.ok(Math.abs(wideShort.u - 686 / 900) < 0.0001);

  const mobile = computeNavLayoutMetrics(390, 844);
  assert.equal(mobile.mode, 'mobile');
  assert.equal(mobile.u, 1);
  assert.equal(mobile.isNarrow360, false);

  const narrow = computeNavLayoutMetrics(360, 640);
  assert.equal(narrow.mode, 'mobile');
  assert.equal(narrow.isNarrow360, true);

  const shortLandscape = computeNavLayoutMetrics(844, 390);
  assert.equal(shortLandscape.mode, 'short-landscape');
  assert.equal(shortLandscape.u, 1);

  const tabletPortrait = computeNavLayoutMetrics(768, 1024);
  assert.equal(tabletPortrait.mode, 'mobile');
  assert.equal(tabletPortrait.u, 1);
});

test('headline sizing at 1440x900 yields ~290-295px and uses 43% baseline', () => {
  const stage = computeStageDimensions(1440, 900);
  const nav = computeNavLayoutMetrics(1440, 900);
  const layout = computeHeadlineLayout({
    viewportWidth: 1440,
    viewportHeight: 900,
    stageWidth: stage.width,
    stageHeight: stage.height,
    stageTop: stage.top,
    navBottom: nav.estimatedBottom,
    measuredWidthAt100: 340,
  });

  assert.equal(layout.isPortrait, false);
  assert.equal(layout.baselineRatio, LANDSCAPE_BASELINE_RATIO);
  assert.ok(
    layout.fontSize >= 288 && layout.fontSize <= 296,
    `expected 290-295px, got ${layout.fontSize}`
  );
  assert.ok(Math.abs(layout.kickerFontSize - layout.fontSize * 0.118) < 0.01);
  // Kicker rests on cap line: baseline - (0.727 + 0.02) * fontSize
  assert.ok(
    Math.abs(
      layout.kickerTopStageY - (layout.baselineStageY - 0.747 * layout.fontSize)
    ) < 0.01
  );
});

test('portrait phone uses 36.2% baseline so head only touches base of Summit', () => {
  const stage = computeStageDimensions(390, 844);
  const nav = computeNavLayoutMetrics(390, 844);
  const layout = computeHeadlineLayout({
    viewportWidth: 390,
    viewportHeight: 844,
    stageWidth: stage.width,
    stageHeight: stage.height,
    stageTop: stage.top,
    navBottom: nav.estimatedBottom,
    measuredWidthAt100: 340,
  });

  assert.equal(layout.isPortrait, true);
  assert.equal(layout.baselineRatio, PORTRAIT_BASELINE_RATIO);
  // Fits within 92% of 390px viewport width
  assert.ok(layout.fontSize * 3.4 <= 0.92 * 390 + 0.1);
});

test('resizer width rounds up to next hundred on 1x and uses 2000px for 1600-wide HiDPI stage', () => {
  assert.equal(computeResizerWidth(1501, 1), 1600);
  assert.equal(computeResizerWidth(1600, 1), 1600);
  assert.equal(computeResizerWidth(1600, 2), 2000);
  const url = buildResizedImageUrl(RAW_MEDIA_URLS.back, 2000);
  assert.ok(url.startsWith('https://images.higgs.ai/?default=1&output=webp&url='));
  assert.ok(url.endsWith('&w=2000&q=85'));
});
