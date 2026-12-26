import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSafetyNote,
  clampSpeechRate,
  formatProviderSummary,
  nextLanguage,
  normalizeCategory,
  parseVoiceCommand,
  sanitizeStringList,
  shouldRejectAsUnclear,
  truncateForFirestore,
  validateUploadMetadata,
} from './movesightLogic';

test('shouldRejectAsUnclear rejects unreadable, low confidence, or empty extractions', () => {
  assert.equal(
    shouldRejectAsUnclear({ readable: false, confidence: 'high', originalText: 'EXIT', arrows: [], symbols: [] }),
    true
  );
  assert.equal(
    shouldRejectAsUnclear({ readable: true, confidence: 'low', originalText: 'Platform 3', arrows: ['right'], symbols: [] }),
    true
  );
  assert.equal(
    shouldRejectAsUnclear({ readable: true, confidence: 'medium', originalText: ' ', arrows: [], symbols: [] }),
    true
  );
  assert.equal(
    shouldRejectAsUnclear({ readable: true, confidence: 'high', originalText: 'Platform 3', arrows: ['right'], symbols: [] }),
    false
  );
  assert.equal(
    shouldRejectAsUnclear({ readable: true, confidence: 'medium', originalText: '', arrows: [], symbols: ['stop'] }),
    false
  );
});

test('parseVoiceCommand recognises English, Hindi, and Telugu command intents', () => {
  assert.equal(parseVoiceCommand('Repeat please').intent, 'repeat');
  assert.equal(parseVoiceCommand('Explain again').intent, 'explain');
  assert.equal(parseVoiceCommand('Read the result').intent, 'read_result');
  assert.equal(parseVoiceCommand('Stop talking').intent, 'stop_audio');
  assert.equal(parseVoiceCommand('Change language').intent, 'change_language');
  assert.equal(parseVoiceCommand('Switch to Telugu').language, 'te-IN');
  assert.equal(parseVoiceCommand('हिन्दी में बोलो').language, 'hi-IN');
  assert.equal(parseVoiceCommand('తెలుగు').language, 'te-IN');
  assert.equal(parseVoiceCommand('Open camera').intent, 'navigate_scan');
  assert.equal(parseVoiceCommand('Open station notice').intent, 'navigate_notice');
  assert.equal(parseVoiceCommand('   ').intent, 'unknown');
});

test('nextLanguage cycles cleanly through en-IN -> hi-IN -> te-IN -> en-IN', () => {
  assert.equal(nextLanguage('en-IN'), 'hi-IN');
  assert.equal(nextLanguage('hi-IN'), 'te-IN');
  assert.equal(nextLanguage('te-IN'), 'en-IN');
});

test('validateUploadMetadata accepts valid images and rejects bad types or oversized files', () => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  assert.equal(validateUploadMetadata({ mimeType: 'image/jpeg', sizeBytes: 120000, maxBytes: 5_000_000, allowedTypes: allowed }).valid, true);
  assert.equal(validateUploadMetadata({ mimeType: 'application/x-msdownload', sizeBytes: 1200, maxBytes: 5_000_000, allowedTypes: allowed }).valid, false);
  assert.equal(validateUploadMetadata({ mimeType: 'image/png', sizeBytes: 0, maxBytes: 5_000_000, allowedTypes: allowed }).valid, false);
  assert.equal(validateUploadMetadata({ mimeType: 'image/png', sizeBytes: 9_000_000, maxBytes: 5_000_000, allowedTypes: allowed }).valid, false);
});

test('buildSafetyNote returns specific guidance for warning, platform, and unclear categories', () => {
  assert.match(buildSafetyNote('unclear', 'low'), /recapture/i);
  assert.match(buildSafetyNote('warning', 'high'), /cane or guide dog/i);
  assert.match(buildSafetyNote('platform', 'high'), /announcements/i);
});

test('firestore sanitization helpers enforce strict boundaries', () => {
  assert.equal(truncateForFirestore('  abcde  ', 3), 'abc');
  assert.deepEqual(sanitizeStringList([' a ', '', 'b', 'c'], 2, 10), ['a', 'b']);
  assert.equal(
    formatProviderSummary({ vision: 'Gemini Vision', interpretation: 'Sarvam 105B', translation: 'Not needed' }),
    'Gemini Vision · Sarvam 105B'
  );
  assert.equal(normalizeCategory('platform'), 'platform');
  assert.equal(normalizeCategory('invalid-category'), 'general');
  assert.equal(clampSpeechRate(2.4), 1.5);
  assert.equal(clampSpeechRate(0.2), 0.7);
  assert.equal(clampSpeechRate(1.14), 1.1);
});
