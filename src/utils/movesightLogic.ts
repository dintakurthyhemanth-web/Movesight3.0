import type {
  BulbulSpeaker,
  ConfidenceLevel,
  ExtractionResult,
  LanguageCode,
  SignCategory,
  SignSymbolType,
  VoiceCommandAction,
} from '../types/movesight.ts';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  scriptName: string;
  bulbulSpeaker: BulbulSpeaker;
  speechLang: string;
  sampleGreeting: string;
  fontClass: string;
}

export const BULBUL_SPEAKERS: ReadonlyArray<{
  id: BulbulSpeaker;
  label: string;
  style: string;
}> = [
  { id: 'ishita', label: 'Ishita', style: 'Warm, clear guide (female)' },
  { id: 'priya', label: 'Priya', style: 'Calm regional voice (female)' },
  { id: 'kavya', label: 'Kavya', style: 'Conversational tone (female)' },
  { id: 'ritu', label: 'Ritu', style: 'Clear support voice (female)' },
  { id: 'simran', label: 'Simran', style: 'Balanced bilingual (female)' },
  { id: 'roopa', label: 'Roopa', style: 'Measured narrator (female)' },
  { id: 'shubh', label: 'Shubh', style: 'Default deep voice (male)' },
];

/**
 * MoveSight 2.0 Phase 1 active languages: English, Telugu, and Hindi end to end.
 */
export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  {
    code: 'en-IN',
    label: 'English',
    nativeLabel: 'English',
    scriptName: 'Latin',
    bulbulSpeaker: 'ishita',
    speechLang: 'en-IN',
    sampleGreeting:
      'Welcome to MoveSight. Point your camera at any station sign, platform number, or notice board to hear clear guidance. Always confirm directions with station announcements or staff.',
    fontClass: 'font-sans',
  },
  {
    code: 'te-IN',
    label: 'Telugu',
    nativeLabel: 'తెలుగు',
    scriptName: 'Telugu',
    bulbulSpeaker: 'priya',
    speechLang: 'te-IN',
    sampleGreeting:
      'మూవ్‌సైట్‌కు స్వాగతం. ఏదైనా స్టేషన్ బోర్డు, ప్లాట్‌ఫారమ్ నంబర్ లేదా నోటీసు ఫోటో తీయండి, నేను దాన్ని స్పష్టంగా చదివి వినిపిస్తాను.',
    fontClass: 'ms-font-te',
  },
  {
    code: 'hi-IN',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    scriptName: 'Devanagari',
    bulbulSpeaker: 'priya',
    speechLang: 'hi-IN',
    sampleGreeting:
      'मूवसाइट में आपका स्वागत है। किसी भी स्टेशन साइन, प्लेटफॉर्म नंबर या सूचना बोर्ड की फोटो लें, मैं उसे स्पष्ट आवाज़ में पढ़कर सुनाऊँगा।',
    fontClass: 'ms-font-dev',
  },
];

export const ALL_LANGUAGE_CODES: readonly LanguageCode[] = SUPPORTED_LANGUAGES.map((l) => l.code);

export const PHASE1_SIGN_SYMBOL_TYPES: readonly SignSymbolType[] = [
  'exit',
  'entry',
  'platform',
  'arrow',
  'stairs',
  'escalator',
  'lift',
  'toilet',
  'emergency_exit',
  'stop',
  'warning',
  'restricted_area',
  'ticket_counter',
  'help_desk',
];

export const DEFAULT_SAFETY_DISCLAIMER =
  'MoveSight supplements a white cane, guide dog, or human help. Never rely on MoveSight alone to walk, cross tracks, or board trains—always verify with station announcements and staff.';

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) ?? SUPPORTED_LANGUAGES[0];
}

export function isSupportedLanguageCode(value: string): value is LanguageCode {
  return SUPPORTED_LANGUAGES.some((l) => l.code === value);
}

export function isSupportedSpeaker(value: string): value is BulbulSpeaker {
  return BULBUL_SPEAKERS.some((s) => s.id === value);
}

export function nextLanguage(current: LanguageCode): LanguageCode {
  const idx = SUPPORTED_LANGUAGES.findIndex((l) => l.code === current);
  return SUPPORTED_LANGUAGES[(idx + 1) % SUPPORTED_LANGUAGES.length].code;
}

/**
 * Lightweight script-based detection for Phase 1 languages (English, Telugu, Hindi).
 */
export function detectLanguageFromText(input: string): LanguageCode | null {
  const text = input.trim();
  if (!text) return null;
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN';
  if (/[\u0900-\u097F]/.test(text)) return 'hi-IN';
  if (/[a-zA-Z]/.test(text)) return 'en-IN';
  return null;
}

/**
 * Strict uncertainty gate: MoveSight must never invent instructions
 * from blurry, blank, or low-confidence captures.
 */
export function shouldRejectAsUnclear(
  extraction: Pick<ExtractionResult, 'readable' | 'confidence' | 'originalText' | 'arrows' | 'symbols'>
): boolean {
  if (!extraction.readable) return true;
  if (extraction.confidence === 'low') return true;
  const hasText = extraction.originalText.trim().length >= 2;
  const hasVisualSignal = extraction.arrows.length > 0 || extraction.symbols.length > 0;
  return !hasText && !hasVisualSignal;
}

export function buildSafetyNote(category: SignCategory, confidence: ConfidenceLevel): string {
  if (confidence === 'low' || category === 'unclear') {
    return 'This image could not be read reliably. Please recapture in better lighting and steady focus, or ask station staff for help.';
  }
  if (category === 'warning' || category === 'stop') {
    return 'Pause and verify your immediate footing with your white cane or guide dog, and confirm with nearby station staff or announcements.';
  }
  if (category === 'platform' || category === 'direction' || category === 'exit' || category === 'entrance') {
    return 'Please check carefully before moving, and confirm directions with station audio announcements, tactile paving, or staff.';
  }
  return 'Always confirm important travel details with official station announcements or staff.';
}

export function getCategoryLabel(category: SignCategory): string {
  const labels: Record<SignCategory, string> = {
    exit: 'Exit Sign',
    entrance: 'Entrance Sign',
    platform: 'Platform Board',
    warning: 'Warning Sign',
    stop: 'Stop Sign',
    direction: 'Directional Sign',
    notice: 'Station Notice',
    general: 'Public Sign',
    unclear: 'Unclear Image',
  };
  return labels[category] ?? 'Public Sign';
}

export function getSignSymbolLabel(symbol: SignSymbolType): string {
  const map: Record<SignSymbolType, string> = {
    exit: 'Exit',
    entry: 'Entry',
    platform: 'Platform',
    arrow: 'Arrow',
    stairs: 'Stairs',
    escalator: 'Escalator',
    lift: 'Lift / Elevator',
    toilet: 'Toilet',
    emergency_exit: 'Emergency Exit',
    stop: 'Stop',
    warning: 'Warning',
    restricted_area: 'Restricted Area',
    ticket_counter: 'Ticket Counter',
    help_desk: 'Help Desk',
  };
  return map[symbol] ?? symbol;
}

export function getConfidenceLabel(confidence: ConfidenceLevel): string {
  if (confidence === 'high') return 'High clarity';
  if (confidence === 'medium') return 'Moderate clarity';
  return 'Low clarity';
}

/**
 * Deterministic multilingual voice command parser supporting English,
 * transliterated commands, Telugu, and Hindi cues.
 */
export function parseVoiceCommand(rawTranscript: string): VoiceCommandAction {
  const transcript = rawTranscript.trim();
  const normalized = transcript
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) {
    return { intent: 'unknown', confidenceLabel: 'No speech detected', transcript };
  }

  // Stop audio
  if (
    /\b(stop|quiet|mute|silence|pause|band|ruko|aapu)\b/.test(normalized) ||
    normalized.includes('रोको') ||
    normalized.includes('ఆపు')
  ) {
    return { intent: 'stop_audio', confidenceLabel: 'Stop speech', transcript };
  }

  // Explicit Phase 1 language selection
  if (/\b(telugu)\b/.test(normalized) || normalized.includes('తెలుగు')) {
    return { intent: 'change_language', language: 'te-IN', confidenceLabel: 'Switch to Telugu', transcript };
  }
  if (/\b(hindi)\b/.test(normalized) || normalized.includes('हिन्दी') || normalized.includes('हिंदी')) {
    return { intent: 'change_language', language: 'hi-IN', confidenceLabel: 'Switch to Hindi', transcript };
  }
  if (/\b(english)\b/.test(normalized) || normalized.includes('अंग्रेजी') || normalized.includes('ఇంగ్లీష్')) {
    return { intent: 'change_language', language: 'en-IN', confidenceLabel: 'Switch to English', transcript };
  }

  // Cycle language
  if (/\b(change language|switch language|next language|bhasha)\b/.test(normalized) || normalized.includes('भाषा') || normalized.includes('భాష')) {
    return { intent: 'change_language', confidenceLabel: 'Change language', transcript };
  }

  // Explain again / simplify
  if (/\b(explain|detail|simpler|elaborate|samjhao|vivarinchu)\b/.test(normalized) || normalized.includes('समझाओ') || normalized.includes('వివరించు')) {
    return { intent: 'explain', confidenceLabel: 'Explain again', transcript };
  }

  // Repeat
  if (/\b(repeat|again|replay|phir|malli)\b/.test(normalized) || normalized.includes('दोहरा') || normalized.includes('మళ్ళీ')) {
    return { intent: 'repeat', confidenceLabel: 'Repeat instruction', transcript };
  }

  // Read result
  if (/\b(read|result|speak|tell me|padho|chaduvu)\b/.test(normalized) || normalized.includes('पढ़ो') || normalized.includes('చదువు')) {
    return { intent: 'read_result', confidenceLabel: 'Read the result', transcript };
  }

  // Navigation
  if (/\b(emergency|sos|help line|helpline)\b/.test(normalized)) {
    return { intent: 'navigate_emergency', confidenceLabel: 'Open Emergency Support', transcript };
  }
  if (/\b(dashboard|home hub|quick hub)\b/.test(normalized)) {
    return { intent: 'navigate_dashboard', confidenceLabel: 'Open dashboard', transcript };
  }
  if (/\b(language centre|language center|languages)\b/.test(normalized)) {
    return { intent: 'navigate_languages', confidenceLabel: 'Open language centre', transcript };
  }
  if (/\b(about|mission|help)\b/.test(normalized)) {
    return { intent: 'navigate_about', confidenceLabel: 'Open help & about', transcript };
  }
  if (/\b(camera|scan)\b/.test(normalized)) {
    return { intent: 'navigate_scan', confidenceLabel: 'Open sign scanner', transcript };
  }
  if (/\b(upload|photo|gallery)\b/.test(normalized)) {
    return { intent: 'navigate_upload', confidenceLabel: 'Open image upload', transcript };
  }
  if (/\b(notice|document|pdf|board)\b/.test(normalized)) {
    return { intent: 'navigate_notice', confidenceLabel: 'Open station notice reader', transcript };
  }
  if (/\b(history|past|saved|previous)\b/.test(normalized)) {
    return { intent: 'navigate_history', confidenceLabel: 'Open scan history', transcript };
  }
  if (/\b(settings|contrast|voice speed|preferences)\b/.test(normalized)) {
    return { intent: 'navigate_settings', confidenceLabel: 'Open settings', transcript };
  }

  return { intent: 'unknown', confidenceLabel: 'Unrecognised command', transcript };
}

export function validateUploadMetadata(params: {
  mimeType: string;
  sizeBytes: number;
  maxBytes: number;
  allowedTypes: readonly string[];
}): { valid: boolean; error?: string } {
  const normalizedType = params.mimeType.toLowerCase().trim();
  if (!params.allowedTypes.includes(normalizedType)) {
    return {
      valid: false,
      error: `Unsupported file type. Please choose one of: ${params.allowedTypes.join(', ')}.`,
    };
  }
  if (!Number.isFinite(params.sizeBytes) || params.sizeBytes <= 0) {
    return { valid: false, error: 'The selected file is empty.' };
  }
  if (params.sizeBytes > params.maxBytes) {
    const mb = (params.maxBytes / (1024 * 1024)).toFixed(1);
    return { valid: false, error: `File is too large. Maximum allowed size is ${mb} MB.` };
  }
  return { valid: true };
}

export function truncateForFirestore(value: string, maxLength: number): string {
  const cleaned = value.trim();
  if (cleaned.length <= maxLength) return cleaned;
  return cleaned.slice(0, maxLength);
}

export function sanitizeStringList(items: readonly string[], maxCount = 10, maxItemLen = 80): string[] {
  return items
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .slice(0, maxCount)
    .map((item) => item.slice(0, maxItemLen));
}

export function formatProviderSummary(providers: {
  vision?: string;
  extraction?: string;
  interpretation?: string;
  explanation?: string;
  translation?: string;
}): string {
  const parts = [
    providers.vision ?? providers.extraction,
    providers.interpretation ?? providers.explanation,
    providers.translation,
  ]
    .map((s) => (s ?? '').trim())
    .filter((s) => s.length > 0 && s !== 'Not needed');
  return truncateForFirestore(parts.join(' · '), 200);
}

export function normalizeCategory(input: string | undefined): SignCategory {
  const allowed: SignCategory[] = [
    'exit',
    'entrance',
    'platform',
    'warning',
    'stop',
    'direction',
    'notice',
    'general',
    'unclear',
  ];
  const candidate = (input ?? '').toLowerCase().trim() as SignCategory;
  if (candidate === ('entry' as SignCategory)) return 'entrance';
  return allowed.includes(candidate) ? candidate : 'general';
}

export function normalizeSignSymbolType(input: string | undefined): SignSymbolType | null {
  const cleaned = (input ?? '').toLowerCase().replace(/[\s-]+/g, '_').trim();
  const aliases: Record<string, SignSymbolType> = {
    exit: 'exit',
    way_out: 'exit',
    entry: 'entry',
    entrance: 'entry',
    platform: 'platform',
    arrow: 'arrow',
    directional_arrow: 'arrow',
    stairs: 'stairs',
    staircase: 'stairs',
    steps: 'stairs',
    escalator: 'escalator',
    lift: 'lift',
    elevator: 'lift',
    toilet: 'toilet',
    restroom: 'toilet',
    washroom: 'toilet',
    wc: 'toilet',
    emergency_exit: 'emergency_exit',
    fire_exit: 'emergency_exit',
    stop: 'stop',
    no_entry: 'stop',
    warning: 'warning',
    caution: 'warning',
    restricted_area: 'restricted_area',
    restricted: 'restricted_area',
    staff_only: 'restricted_area',
    ticket_counter: 'ticket_counter',
    tickets: 'ticket_counter',
    help_desk: 'help_desk',
    enquiry: 'help_desk',
    information: 'help_desk',
  };
  return aliases[cleaned] ?? null;
}

export function clampSpeechRate(rate: number): number {
  if (!Number.isFinite(rate)) return 1;
  return Math.min(1.5, Math.max(0.7, Math.round(rate * 10) / 10));
}

export function validateImageBufferSignature(
  buffer: Uint8Array,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp'
): { valid: boolean; error?: string } {
  if (!buffer || buffer.length < 32) {
    return { valid: false, error: 'The uploaded image is empty or corrupted.' };
  }
  if (mimeType === 'image/jpeg') {
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    return isJpeg ? { valid: true } : { valid: false, error: 'Invalid JPEG image header.' };
  }
  if (mimeType === 'image/png') {
    const isPng =
      buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    return isPng ? { valid: true } : { valid: false, error: 'Invalid PNG image header.' };
  }
  if (mimeType === 'image/webp') {
    const isRiff =
      buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46;
    const isWebp =
      buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50;
    return isRiff && isWebp ? { valid: true } : { valid: false, error: 'Invalid WebP image header.' };
  }
  return { valid: false, error: 'Unsupported image format.' };
}

export function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/[*_`#>]+/g, ' ')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}
