import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_LANGUAGE_CODES,
  PHASE1_SIGN_SYMBOL_TYPES,
  buildSafetyNote,
  clampSpeechRate,
  detectLanguageFromText,
  formatProviderSummary,
  getSignSymbolLabel,
  isSupportedLanguageCode,
  isSupportedSpeaker,
  nextLanguage,
  normalizeCategory,
  normalizeSignSymbolType,
  parseVoiceCommand,
  sanitizeStringList,
  shouldRejectAsUnclear,
  stripMarkdownForSpeech,
  truncateForFirestore,
  validateImageBufferSignature,
  validateUploadMetadata,
} from './movesightLogic';
import { UI_STRINGS } from '../data/uiStrings';
import { retrieveTransitKnowledge } from '../data/transitKnowledge';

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

test('parseVoiceCommand recognises Phase 1 languages (EN, TE, HI) and MoveSight 2.0 navigation intents', () => {
  assert.equal(parseVoiceCommand('Repeat please').intent, 'repeat');
  assert.equal(parseVoiceCommand('Explain again').intent, 'explain');
  assert.equal(parseVoiceCommand('Read the result').intent, 'read_result');
  assert.equal(parseVoiceCommand('Stop talking').intent, 'stop_audio');
  assert.equal(parseVoiceCommand('Change language').intent, 'change_language');
  assert.equal(parseVoiceCommand('Switch to Telugu').language, 'te-IN');
  assert.equal(parseVoiceCommand('हिन्दी में बोलो').language, 'hi-IN');
  assert.equal(parseVoiceCommand('తెలుగు').language, 'te-IN');
  assert.equal(parseVoiceCommand('Open emergency help').intent, 'navigate_emergency');
  assert.equal(parseVoiceCommand('Open dashboard').intent, 'navigate_dashboard');
  assert.equal(parseVoiceCommand('Open language centre').intent, 'navigate_languages');
  assert.equal(parseVoiceCommand('Open about').intent, 'navigate_about');
  assert.equal(parseVoiceCommand('Open camera').intent, 'navigate_scan');
  assert.equal(parseVoiceCommand('Open station notice').intent, 'navigate_notice');
  assert.equal(parseVoiceCommand('   ').intent, 'unknown');
});

test('nextLanguage cycles cleanly across Phase 1 languages (English, Telugu, Hindi)', () => {
  let cursor = ALL_LANGUAGE_CODES[0];
  const seen: string[] = [cursor];
  for (let i = 0; i < ALL_LANGUAGE_CODES.length; i += 1) {
    cursor = nextLanguage(cursor);
    seen.push(cursor);
  }
  assert.equal(seen[0], seen[seen.length - 1]);
  assert.equal(new Set(seen.slice(0, -1)).size, 3);
  assert.equal(isSupportedLanguageCode('en-IN'), true);
  assert.equal(isSupportedLanguageCode('te-IN'), true);
  assert.equal(isSupportedLanguageCode('hi-IN'), true);
  assert.equal(isSupportedLanguageCode('xx-YY'), false);
});

test('detectLanguageFromText distinguishes English, Telugu, and Hindi scripts', () => {
  assert.equal(detectLanguageFromText('Platform 3'), 'en-IN');
  assert.equal(detectLanguageFromText('ప్లాట్‌ఫారమ్ 3'), 'te-IN');
  assert.equal(detectLanguageFromText('प्लेटफॉर्म 3 पर जाएं'), 'hi-IN');
  assert.equal(detectLanguageFromText('1234'), null);
});

test('Phase 1 sign symbol types normalize aliases and UI_STRINGS covers EN/TE/HI', () => {
  assert.equal(PHASE1_SIGN_SYMBOL_TYPES.length, 14);
  assert.equal(normalizeSignSymbolType('Way Out'), 'exit');
  assert.equal(normalizeSignSymbolType('elevator'), 'lift');
  assert.equal(normalizeSignSymbolType('Staff Only'), 'restricted_area');
  assert.equal(getSignSymbolLabel('emergency_exit'), 'Emergency Exit');

  for (const code of ALL_LANGUAGE_CODES) {
    const bundle = UI_STRINGS[code];
    assert.ok(bundle.home.scanSignTitle.trim().length > 0);
    assert.ok(bundle.notice.disclaimerBanner.trim().length > 0);
    assert.ok(bundle.emergency.pageTitle.trim().length > 0);
    assert.ok(bundle.safetyModal.caneRule.trim().length > 0);
  }
});

test('isSupportedSpeaker validates verified lowercase Bulbul v3 speakers', () => {
  assert.equal(isSupportedSpeaker('ishita'), true);
  assert.equal(isSupportedSpeaker('priya'), true);
  assert.equal(isSupportedSpeaker('shubh'), true);
  assert.equal(isSupportedSpeaker('unknown_speaker'), false);
});

test('retrieveTransitKnowledge matches relevant verified railway and metro entries', () => {
  const hits = retrieveTransitKnowledge({
    text: 'CAUTION Mind the gap yellow warning triangle',
    category: 'warning',
    symbols: ['exclamation triangle'],
  });
  assert.ok(hits.length >= 1);
  assert.equal(hits[0].id, 'warning');

  const liftHits = retrieveTransitKnowledge({ text: 'Accessible Lift Elevator to Platform 2' });
  assert.ok(liftHits.some((h) => h.id === 'lift'));

  const bareArrowHits = retrieveTransitKnowledge({
    text: 'Arrow pointing left',
    category: 'direction',
    symbols: ['left arrow'],
  });
  assert.deepEqual(bareArrowHits, []);

  const stairsArrowHits = retrieveTransitKnowledge({
    text: 'Stairs to Platform 2',
    category: 'direction',
    symbols: ['right arrow'],
  });
  assert.ok(stairsArrowHits.some((h) => h.id === 'stairs'));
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

test('validateImageBufferSignature checks magic bytes and stripMarkdownForSpeech cleans prose', () => {
  const jpegBuf = new Uint8Array(40);
  jpegBuf[0] = 0xff;
  jpegBuf[1] = 0xd8;
  jpegBuf[2] = 0xff;
  assert.equal(validateImageBufferSignature(jpegBuf, 'image/jpeg').valid, true);
  assert.equal(validateImageBufferSignature(jpegBuf, 'image/png').valid, false);
  assert.equal(validateImageBufferSignature(new Uint8Array(10), 'image/jpeg').valid, false);
  assert.equal(stripMarkdownForSpeech('**Platform 3** - Go right.'), 'Platform 3 - Go right.');
});

