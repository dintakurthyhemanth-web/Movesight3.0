import type {
  ConfidenceLevel,
  ExtractionResult,
  LanguageCode,
  SignCategory,
  VoiceCommandAction,
} from '../types/movesight';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  bulbulSpeaker: string;
  speechLang: string;
}

export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  {
    code: 'en-IN',
    label: 'English',
    nativeLabel: 'English',
    bulbulSpeaker: 'ishita',
    speechLang: 'en-IN',
  },
  {
    code: 'hi-IN',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    bulbulSpeaker: 'priya',
    speechLang: 'hi-IN',
  },
  {
    code: 'te-IN',
    label: 'Telugu',
    nativeLabel: 'తెలుగు',
    bulbulSpeaker: 'priya',
    speechLang: 'te-IN',
  },
];

export const DEFAULT_SAFETY_DISCLAIMER =
  'MoveSight is an assistive information tool, not a replacement for a white cane, guide dog, station announcements, or staff assistance.';

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) ?? SUPPORTED_LANGUAGES[0];
}

export function nextLanguage(current: LanguageCode): LanguageCode {
  const idx = SUPPORTED_LANGUAGES.findIndex((l) => l.code === current);
  return SUPPORTED_LANGUAGES[(idx + 1) % SUPPORTED_LANGUAGES.length].code;
}

/**
 * Strict uncertainty gate: MoveSight must never invent instructions
 * from blurry, blank, or low-confidence captures.
 */
export function shouldRejectAsUnclear(extraction: Pick<
  ExtractionResult,
  'readable' | 'confidence' | 'originalText' | 'arrows' | 'symbols'
>): boolean {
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
    return 'Pause and verify your immediate footing with your cane or guide dog, and confirm with nearby station staff or announcements.';
  }
  if (category === 'platform' || category === 'direction' || category === 'exit' || category === 'entrance') {
    return 'Please verify the exact direction and platform using station audio announcements, tactile paving, or staff assistance.';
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

export function getConfidenceLabel(confidence: ConfidenceLevel): string {
  if (confidence === 'high') return 'High clarity';
  if (confidence === 'medium') return 'Moderate clarity';
  return 'Low clarity';
}

/**
 * Deterministic voice command parser supporting English, transliterated Hindi,
 * and common Telugu command words.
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
  if (/\b(stop|quiet|mute|silence|pause|band|ruko|aapu)\b/.test(normalized) || normalized.includes('रोको') || normalized.includes('ఆపు')) {
    return { intent: 'stop_audio', confidenceLabel: 'Stop speech', transcript };
  }

  // Explicit language selection
  if (/\b(telugu|తెలుగు)\b/.test(normalized) || normalized.includes('తెలుగు')) {
    return { intent: 'change_language', language: 'te-IN', confidenceLabel: 'Switch to Telugu', transcript };
  }
  if (/\b(hindi|हिन्दी|हिंदी)\b/.test(normalized) || normalized.includes('हिन्दी') || normalized.includes('हिंदी')) {
    return { intent: 'change_language', language: 'hi-IN', confidenceLabel: 'Switch to Hindi', transcript };
  }
  if (/\b(english|अंग्रेजी|ఇంగ్లీష్)\b/.test(normalized) || normalized.includes('अंग्रेजी') || normalized.includes('ఇంగ్లీష్')) {
    return { intent: 'change_language', language: 'en-IN', confidenceLabel: 'Switch to English', transcript };
  }

  // Cycle language
  if (/\b(change language|switch language|next language|language|bhasha)\b/.test(normalized) || normalized.includes('भाषा') || normalized.includes('భాష')) {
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
  if (/\b(camera|scan)\b/.test(normalized)) {
    return { intent: 'navigate_scan', confidenceLabel: 'Open camera scanner', transcript };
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
  return allowed.includes(candidate) ? candidate : 'general';
}

export function clampSpeechRate(rate: number): number {
  if (!Number.isFinite(rate)) return 1;
  return Math.min(1.5, Math.max(0.7, Math.round(rate * 10) / 10));
}
