import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeRgbaImageMetrics,
  applyContrastStretchToRgba,
  computeResizeDimensions,
} from './imagePreprocessing';

test('computeResizeDimensions caps oversized dimensions while preserving aspect ratio', () => {
  assert.deepEqual(computeResizeDimensions(3200, 1600, 1600), {
    width: 1600,
    height: 800,
    resized: true,
  });
  assert.deepEqual(computeResizeDimensions(1280, 720, 1600), {
    width: 1280,
    height: 720,
    resized: false,
  });
  assert.deepEqual(computeResizeDimensions(900, 2400, 1600), {
    width: 600,
    height: 1600,
    resized: true,
  });
});

test('analyzeRgbaImageMetrics identifies blank/dark frames vs crisp high-contrast signs', () => {
  // 20x20 solid black frame
  const darkBuf = new Uint8ClampedArray(20 * 20 * 4).fill(0);
  for (let i = 3; i < darkBuf.length; i += 4) darkBuf[i] = 255;
  const darkMetrics = analyzeRgbaImageMetrics(darkBuf, 20, 20);
  assert.equal(darkMetrics.isLikelyBlankOrDark, true);
  assert.equal(darkMetrics.isLowContrast, true);

  // 20x20 alternating black & white stripes (sharp sign text contrast)
  const crispBuf = new Uint8ClampedArray(20 * 20 * 4);
  for (let y = 0; y < 20; y += 1) {
    for (let x = 0; x < 20; x += 1) {
      const idx = (y * 20 + x) * 4;
      const v = x % 2 === 0 ? 15 : 240;
      crispBuf[idx] = v;
      crispBuf[idx + 1] = v;
      crispBuf[idx + 2] = v;
      crispBuf[idx + 3] = 255;
    }
  }
  const crispMetrics = analyzeRgbaImageMetrics(crispBuf, 20, 20);
  assert.equal(crispMetrics.isLikelyBlankOrDark, false);
  assert.equal(crispMetrics.isLowContrast, false);
  assert.equal(crispMetrics.isSoftFocus, false);
});

test('applyContrastStretchToRgba expands narrow low-contrast luminance range', () => {
  const dimBuf = new Uint8ClampedArray(10 * 10 * 4);
  for (let i = 0; i < 100; i += 1) {
    const val = i < 50 ? 40 : 95;
    dimBuf[i * 4] = val;
    dimBuf[i * 4 + 1] = val;
    dimBuf[i * 4 + 2] = val;
    dimBuf[i * 4 + 3] = 255;
  }
  const changed = applyContrastStretchToRgba(dimBuf);
  assert.equal(changed, true);
  assert.ok(dimBuf[0] < 10, 'darkest pixels stretched near 0');
  assert.ok(dimBuf[99 * 4] > 245, 'brightest pixels stretched near 255');
});
