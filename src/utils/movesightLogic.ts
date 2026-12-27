import type {
  BulbulSpeaker,
  ConfidenceLevel,
  ExtractionResult,
  LanguageCode,
  SignCategory,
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
  {
    code: 'ta-IN',
    label: 'Tamil',
    nativeLabel: 'தமிழ்',
    scriptName: 'Tamil',
    bulbulSpeaker: 'priya',
    speechLang: 'ta-IN',
    sampleGreeting:
      'மூவ்சைட்டிற்கு வரவேற்கிறோம். எந்தவொரு ரயில் நிலையப் பலகையையும் படம் எடுத்துத் தெளிவான குரலில் கேட்டுத் தெரிந்துகொள்ளுங்கள்.',
    fontClass: 'ms-font-ta',
  },
  {
    code: 'kn-IN',
    label: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ',
    scriptName: 'Kannada',
    bulbulSpeaker: 'priya',
    speechLang: 'kn-IN',
    sampleGreeting:
      'ಮೂವ್‌ಸೈಟ್‌ಗೆ ಸ್ವಾಗತ. ಯಾವುದೇ ರೈಲು ನಿಲ್ದಾಣದ ಫಲಕವನ್ನು ಫೋಟೋ ತೆಗೆದು ಸ್ಪಷ್ಟ ಧ್ವನಿಯಲ್ಲಿ ಕೇಳಿ ತಿಳಿಯಿರಿ.',
    fontClass: 'ms-font-kn',
  },
  {
    code: 'ml-IN',
    label: 'Malayalam',
    nativeLabel: 'മലയാളം',
    scriptName: 'Malayalam',
    bulbulSpeaker: 'priya',
    speechLang: 'ml-IN',
    sampleGreeting:
      'മൂവ്‌സൈറ്റിലേക്ക് സ്വാഗതം. സ്റ്റേഷൻ ബോർഡുകളുടെ ഫോട്ടോ എടുത്ത് വ്യക്തമായ ശബ്ദത്തിൽ കേട്ട് മനസ്സിലാക്കൂ.',
    fontClass: 'ms-font-ml',
  },
  {
    code: 'bn-IN',
    label: 'Bengali',
    nativeLabel: 'বাংলা',
    scriptName: 'Bengali',
    bulbulSpeaker: 'priya',
    speechLang: 'bn-IN',
    sampleGreeting:
      'মুভসাইটে স্বাগতম। যেকোনো স্টেশন সাইন বা নোটিশ বোর্ডের ছবি তুলুন, আমি স্পষ্ট কণ্ঠে পড়ে শোনাবো।',
    fontClass: 'ms-font-bn',
  },
  {
    code: 'mr-IN',
    label: 'Marathi',
    nativeLabel: 'मराठी',
    scriptName: 'Devanagari',
    bulbulSpeaker: 'priya',
    speechLang: 'mr-IN',
    sampleGreeting:
      'मूव्हसाईटमध्ये आपले स्वागत आहे. कोणत्याही स्टेशनच्या पाटीचा फोटो काढा आणि स्पष्ट आवाजात ऐका.',
    fontClass: 'ms-font-dev',
  },
];

export const ALL_LANGUAGE_CODES: readonly LanguageCode[] = SUPPORTED_LANGUAGES.map((l) => l.code);

export const DEFAULT_SAFETY_DISCLAIMER =
  'MoveSight is an assistive information tool, not a replacement for a white cane, guide dog, station announcements, or staff assistance.';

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
 * Lightweight script-based detection for user-entered or spoken text
 * across the 8 supported MoveSight languages.
 */
export function detectLanguageFromText(input: string): LanguageCode | null {
  const text = input.trim();
  if (!text) return null;
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn-IN';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml-IN';
  if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN';
  if (/[\u0900-\u097F]/.test(text)) {
    // Distinguish common Marathi words from Hindi when Devanagari is present
    if (/(आहे|कृपया.*ऐका|पाटी|मध्ये|मराठी)/.test(text)) return 'mr-IN';
    return 'hi-IN';
  }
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
 * Deterministic multilingual voice command parser supporting English,
 * transliterated commands, and native script cues across all 8 languages.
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
    /\b(stop|quiet|mute|silence|pause|band|ruko|aapu|nillu|nirthu|thamo|thamba)\b/.test(normalized) ||
    normalized.includes('रोको') ||
    normalized.includes('ఆపు') ||
    normalized.includes('நிறுத்து') ||
    normalized.includes('ನಿಲ್ಲಿಸು') ||
    normalized.includes('നിർത്തുക') ||
    normalized.includes('থামো') ||
    normalized.includes('थांबा')
  ) {
    return { intent: 'stop_audio', confidenceLabel: 'Stop speech', transcript };
  }

  // Explicit language selection (all 8 supported languages)
  if (/\b(telugu)\b/.test(normalized) || normalized.includes('తెలుగు')) {
    return { intent: 'change_language', language: 'te-IN', confidenceLabel: 'Switch to Telugu', transcript };
  }
  if (/\b(hindi)\b/.test(normalized) || normalized.includes('हिन्दी') || normalized.includes('हिंदी')) {
    return { intent: 'change_language', language: 'hi-IN', confidenceLabel: 'Switch to Hindi', transcript };
  }
  if (/\b(tamil)\b/.test(normalized) || normalized.includes('தமிழ்')) {
    return { intent: 'change_language', language: 'ta-IN', confidenceLabel: 'Switch to Tamil', transcript };
  }
  if (/\b(kannada)\b/.test(normalized) || normalized.includes('ಕನ್ನಡ')) {
    return { intent: 'change_language', language: 'kn-IN', confidenceLabel: 'Switch to Kannada', transcript };
  }
  if (/\b(malayalam)\b/.test(normalized) || normalized.includes('മലയാളം')) {
    return { intent: 'change_language', language: 'ml-IN', confidenceLabel: 'Switch to Malayalam', transcript };
  }
  if (/\b(bengali|bangla)\b/.test(normalized) || normalized.includes('বাংলা')) {
    return { intent: 'change_language', language: 'bn-IN', confidenceLabel: 'Switch to Bengali', transcript };
  }
  if (/\b(marathi)\b/.test(normalized) || normalized.includes('मराठी')) {
    return { intent: 'change_language', language: 'mr-IN', confidenceLabel: 'Switch to Marathi', transcript };
  }
  if (/\b(english)\b/.test(normalized) || normalized.includes('अंग्रेजी') || normalized.includes('ఇంగ్లీష్')) {
    return { intent: 'change_language', language: 'en-IN', confidenceLabel: 'Switch to English', transcript };
  }

  // Cycle language
  if (/\b(change language|switch language|next language|bhasha|mozhi)\b/.test(normalized) || normalized.includes('भाषा') || normalized.includes('భాష')) {
    return { intent: 'change_language', confidenceLabel: 'Change language', transcript };
  }

  // Explain again / simplify
  if (/\b(explain|detail|simpler|elaborate|samjhao|vivarinchu)\b/.test(normalized) || normalized.includes('समझाओ') || normalized.includes('వివరించు')) {
    return { intent: 'explain', confidenceLabel: 'Explain again', transcript };
  }

  // Repeat
  if (/\b(repeat|again|replay|phir|malli|marubadi)\b/.test(normalized) || normalized.includes('दोहरा') || normalized.includes('మళ్ళీ')) {
    return { intent: 'repeat', confidenceLabel: 'Repeat instruction', transcript };
  }

  // Read result
  if (/\b(read|result|speak|tell me|padho|chaduvu)\b/.test(normalized) || normalized.includes('पढ़ो') || normalized.includes('చదువు')) {
    return { intent: 'read_result', confidenceLabel: 'Read the result', transcript };
  }

  // Navigation
  if (/\b(dashboard|home hub|quick hub)\b/.test(normalized)) {
    return { intent: 'navigate_dashboard', confidenceLabel: 'Open dashboard', transcript };
  }
  if (/\b(language centre|language center|languages)\b/.test(normalized)) {
    return { intent: 'navigate_languages', confidenceLabel: 'Open language centre', transcript };
  }
  if (/\b(about|mission|impact)\b/.test(normalized)) {
    return { intent: 'navigate_about', confidenceLabel: 'Open about MoveSight', transcript };
  }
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

