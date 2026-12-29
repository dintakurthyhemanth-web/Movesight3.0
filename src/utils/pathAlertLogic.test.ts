import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAlertDedupKey,
  buildPathAlertSentenceEn,
  formatLocalizedPathAlertSentence,
  normalizeHazardType,
  sanitizeAndPrioritizeHazards,
  shouldSuppressRepeatedAlert,
} from './pathAlertLogic.ts';

test('normalizeHazardType maps specific hazards and unknown blockers to obstacle', () => {
  assert.equal(normalizeHazardType('Banana Peel on tile'), 'banana peel');
  assert.equal(normalizeHazardType('Uncovered drain / gutter'), 'open drain');
  assert.equal(normalizeHazardType('Electrical cables across floor'), 'wires');
  assert.equal(normalizeHazardType('Parked scooter blocking ramp'), 'parked vehicle');
  assert.equal(normalizeHazardType('Wooden crate sitting on walkway'), 'obstacle');
});

test('sanitizeAndPrioritizeHazards places open drains, holes, drop-offs, and vehicles before steps and minor hazards', () => {
  const ranked = sanitizeAndPrioritizeHazards([
    { hazardType: 'litter', category: 'slip_trip', position: 'left', urgency: 'medium', confidence: 'high' },
    { hazardType: 'steps', category: 'surface', position: 'centre', urgency: 'high', confidence: 'high' },
    { hazardType: 'banana peel', category: 'slip_trip', position: 'centre', urgency: 'high', confidence: 'high' },
    { hazardType: 'open drain', category: 'surface', position: 'right', urgency: 'medium', confidence: 'high' },
  ]);

  assert.equal(ranked[0].hazardType, 'open drain');
  assert.equal(ranked[0].urgency, 'high');
  assert.equal(ranked[1].hazardType, 'steps');
  assert.equal(ranked[2].hazardType, 'banana peel');
  assert.equal(ranked[3].hazardType, 'litter');
});

test('buildPathAlertSentenceEn formats required caution sentence and never says path is clear', () => {
  const sentence = buildPathAlertSentenceEn({
    primaryHazard: {
      hazardType: 'banana peel',
      category: 'slip_trip',
      position: 'centre',
      urgency: 'high',
      confidence: 'high',
    },
    unclear: false,
  });
  assert.equal(sentence, 'Caution. Banana peel ahead, centre.');

  const unclearSentence = buildPathAlertSentenceEn({
    primaryHazard: null,
    unclear: true,
  });
  assert.equal(unclearSentence, 'Possible obstacle ahead.');

  const lowConfidence = buildPathAlertSentenceEn({
    primaryHazard: {
      hazardType: 'pole',
      category: 'obstacle',
      position: 'left',
      urgency: 'medium',
      confidence: 'low',
    },
    unclear: false,
  });
  assert.equal(lowConfidence, 'Possible obstacle ahead.');

  const noHazard = buildPathAlertSentenceEn({ primaryHazard: null, unclear: false });
  assert.equal(noHazard, '');
  assert.equal(noHazard.toLowerCase().includes('clear'), false);
});

test('shouldSuppressRepeatedAlert prevents repeating the same hazard+position within 5 seconds', () => {
  const key = buildAlertDedupKey({
    primaryHazard: {
      hazardType: 'banana peel',
      category: 'slip_trip',
      position: 'centre',
      urgency: 'high',
      confidence: 'high',
    },
    unclear: false,
  });

  assert.equal(
    shouldSuppressRepeatedAlert({
      alertKey: key,
      nowMs: 10_000,
      lastSpokenKey: key,
      lastSpokenAtMs: 7_500,
    }),
    true
  );

  assert.equal(
    shouldSuppressRepeatedAlert({
      alertKey: key,
      nowMs: 13_000,
      lastSpokenKey: key,
      lastSpokenAtMs: 7_500,
    }),
    false
  );

  assert.equal(
    shouldSuppressRepeatedAlert({
      alertKey: 'open drain:right',
      nowMs: 10_000,
      lastSpokenKey: key,
      lastSpokenAtMs: 9_000,
    }),
    false
  );
});

test('formatLocalizedPathAlertSentence renders safe, exact spatial phrases in Indian languages', () => {
  const hi = formatLocalizedPathAlertSentence({
    primaryHazard: {
      hazardType: 'banana peel',
      category: 'slip_trip',
      position: 'centre',
      urgency: 'high',
      confidence: 'high',
    },
    unclear: false,
    language: 'hi-IN',
  });
  assert.equal(hi, 'सावधान। सामने बीच में केले का छिलका है।');
  assert.equal(hi?.includes('बढ़ें'), false);

  const te = formatLocalizedPathAlertSentence({
    primaryHazard: {
      hazardType: 'open drain',
      category: 'surface',
      position: 'left',
      urgency: 'high',
      confidence: 'high',
    },
    unclear: false,
    language: 'te-IN',
  });
  assert.equal(te, 'జాగ్రత్త. ముందు ఎడమ వైపున తెరిచిన డ్రెయిన్ ఉంది.');
});
