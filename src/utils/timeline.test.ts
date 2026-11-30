import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TILT_CLIP_DURATION_S,
  INTRO_DURATION_S,
  RAIN_CROSSFADE_TRIGGER_S,
  SUMMIT_LETTERS,
  buildIntroKeyframes,
  computeTiltSync,
  type WaapiKeyframe,
} from './timeline';

function assertMonotonicOffsets(name: string, keyframes: WaapiKeyframe[]) {
  assert.ok(keyframes.length >= 2, `${name} should have at least 2 keyframes`);
  assert.equal(keyframes[0].offset, 0, `${name} starts at offset 0`);
  assert.equal(
    keyframes[keyframes.length - 1].offset,
    1,
    `${name} ends at offset 1`
  );
  for (let i = 1; i < keyframes.length; i += 1) {
    assert.ok(
      keyframes[i].offset >= keyframes[i - 1].offset,
      `${name} offset[${i}] >= offset[${i - 1}]`
    );
  }
}

test('all WAAPI intro keyframes span [0, 1] with exact section 8 timings', () => {
  const kf = buildIntroKeyframes();
  assertMonotonicOffsets('doorLeft', kf.doorLeft);
  assertMonotonicOffsets('doorRight', kf.doorRight);
  assertMonotonicOffsets('tiltVideo', kf.tiltVideo);
  assertMonotonicOffsets('opening', kf.opening);
  assertMonotonicOffsets('nav', kf.nav);
  assertMonotonicOffsets('kicker', kf.kicker);
  assertMonotonicOffsets('topShade', kf.topShade);
  assertMonotonicOffsets('backLayer', kf.backLayer);
  assertMonotonicOffsets('midLayer', kf.midLayer);
  assertMonotonicOffsets('headlineBlock', kf.headlineBlock);
  assertMonotonicOffsets('frontLayer', kf.frontLayer);

  assert.equal(kf.letters.length, SUMMIT_LETTERS.length);
  kf.letters.forEach((letterKf, i) => {
    assertMonotonicOffsets(`letter[${i}]`, letterKf);
    const expectedStart = (2.45 + i * 0.054) / INTRO_DURATION_S;
    const expectedEnd = (2.45 + i * 0.054 + 0.7) / INTRO_DURATION_S;
    assert.ok(Math.abs(letterKf[1].offset - expectedStart) < 1e-6);
    assert.ok(Math.abs(letterKf[2].offset - expectedEnd) < 1e-6);
  });

  // Verify front layer overshoot -2.5% at 6.00s and settle 0% at 7.30s
  assert.equal(kf.frontLayer[0].transform, 'translateY(66%)');
  assert.equal(kf.frontLayer[2].transform, 'translateY(-2.5%)');
  assert.equal(kf.frontLayer[3].transform, 'translateY(0%)');
  assert.ok(Math.abs(kf.frontLayer[3].offset - 7.3 / 7.4) < 1e-6);
});

test('tilt video playback rate stays clamped to 0.85–1.2x base rate', () => {
  const baseRate = DEFAULT_TILT_CLIP_DURATION_S / 1.6;
  const before = computeTiltSync(1.0, 0);
  assert.equal(before.phase, 'before');

  const onTrack = computeTiltSync(2.05, 2.52);
  assert.equal(onTrack.phase, 'playing');
  assert.ok(Math.abs(onTrack.playbackRate - baseRate) < 0.01);

  const behind = computeTiltSync(2.05, 0.5);
  assert.equal(behind.phase, 'playing');
  assert.ok(Math.abs(behind.playbackRate - baseRate * 1.2) < 1e-6);

  const ahead = computeTiltSync(2.05, 4.5);
  assert.equal(ahead.phase, 'playing');
  assert.ok(Math.abs(ahead.playbackRate - baseRate * 0.85) < 1e-6);

  const after = computeTiltSync(2.85, 5.04);
  assert.equal(after.phase, 'after');
});

test('rain crossfade trigger occurs at 3.6 - 0.75 = 2.85s', () => {
  assert.ok(Math.abs(RAIN_CROSSFADE_TRIGGER_S - 2.85) < 1e-9);
});
