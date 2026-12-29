import { GoogleGenAI } from '@google/genai';
import {
  normalizeCategory,
  normalizeSignSymbolType,
  sanitizeStringList,
} from '../src/utils/movesightLogic.ts';
import type {
  ConfidenceLevel,
  ExtractionResult,
  LanguageCode,
  NoticePlatformTimeDate,
  SignCategory,
  SignSymbolType,
} from '../src/types/movesight.ts';

const PRIMARY_MODEL = 'gemini-3.5-flash-lite';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.length > 5 && key !== 'MY_GEMINI_API_KEY');
}

export function isRateLimitError(err: unknown): boolean {
  if (!err) return false;
  const obj = err as { status?: number; code?: string | number; message?: string; name?: string };
  if (obj.status === 429 || obj.code === 429 || obj.code === 'too_many_requests') return true;
  if (obj.name === 'RateLimitError') return true;
  const msg = String(obj.message ?? err).toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('rate limit') ||
    msg.includes('resource_exhausted') ||
    msg.includes('too_many_requests') ||
    msg.includes('quota')
  );
}

export function formatGeminiError(err: unknown, context: string): { status: number; message: string } {
  if (isRateLimitError(err)) {
    return {
      status: 429,
      message:
        'The AI vision daily rate limit has been reached on the free tier. Please wait for the quota to reset, or select a billing-enabled API key in Settings > Secrets to continue scanning.',
    };
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 403,
      message:
        'The configured Gemini API key could not be verified. Please check your key in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    message: msg || `Unable to complete ${context} right now.`,
  };
}

function normalizeConfidence(value: string | undefined): ConfidenceLevel {
  const c = (value ?? '').toLowerCase().trim();
  if (c === 'high') return 'high';
  if (c === 'medium') return 'medium';
  return 'low';
}

function languageDisplayName(code: LanguageCode): string {
  switch (code) {
    case 'hi-IN':
      return 'Hindi (Devanagari script)';
    case 'te-IN':
      return 'Telugu (Telugu script)';
    default:
      return 'English';
  }
}

export interface SignOcrPassResult {
  readable: boolean;
  confidence: ConfidenceLevel;
  originalText: string;
  detectedLines: string[];
  blurOrQualityIssue: string;
}

export interface SignSymbolPassResult {
  hasTransitSignOrSymbol: boolean;
  confidence: ConfidenceLevel;
  category: SignCategory;
  detectedSignTypes: SignSymbolType[];
  arrows: string[];
  symbols: string[];
  qualityNote: string;
}

/**
 * Dedicated Step 1A: Pure OCR pass for station sign text & image quality gate.
 */
export async function extractSignOcrWithVision(
  base64Data: string,
  mimeType: string
): Promise<SignOcrPassResult> {
  const ai = getGeminiClient();

  const interaction = await ai.interactions.create({
    model: PRIMARY_MODEL,
    store: false,
    system_instruction: [
      'You are a strict optical character recognition (OCR) engine for MoveSight railway and metro signs.',
      'Your ONLY task is reading clearly legible text lines on a station or transit sign and checking blur/darkness/glare.',
      'NEVER guess, complete, or invent obscured words, platform numbers, or gate letters.',
      'If the text is blurry, severely out of focus, dark, glare-obscured, or illegible, set readable=false, confidence="low", leave originalText empty, and briefly explain why in blurOrQualityIssue.',
      'If the photo shows no text at all (for example an icon-only sign or non-sign scene), set originalText="" and detectedLines=[] without inventing text.',
    ].join(' '),
    input: [
      { type: 'image', mime_type: mimeType, data: base64Data },
      {
        type: 'text',
        text: 'Transcribe verbatim every clearly visible text line on the transit sign. Report blur/glare/darkness honestly.',
      },
    ],
    generation_config: { thinking_level: 'minimal' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          readable: { type: 'boolean' },
          confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
          originalText: { type: 'string' },
          detectedLines: { type: 'array', items: { type: 'string' } },
          blurOrQualityIssue: { type: 'string' },
        },
        required: ['readable', 'confidence', 'originalText', 'detectedLines', 'blurOrQualityIssue'],
      },
    },
  });

  const rawJson = interaction.output_text?.trim() || '{}';
  let parsed: Partial<SignOcrPassResult>;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Sign OCR step returned malformed JSON output.');
  }

  return {
    readable: Boolean(parsed.readable),
    confidence: normalizeConfidence(parsed.confidence),
    originalText: String(parsed.originalText ?? '').trim().slice(0, 1800),
    detectedLines: Array.isArray(parsed.detectedLines)
      ? parsed.detectedLines.map((l) => String(l).trim()).filter(Boolean).slice(0, 20)
      : [],
    blurOrQualityIssue: String(parsed.blurOrQualityIssue ?? '').trim().slice(0, 300),
  };
}

/**
 * Dedicated Step 1B: Separate visual symbol & directional arrow detector.
 */
export async function detectSignSymbolsWithVision(
  base64Data: string,
  mimeType: string
): Promise<SignSymbolPassResult> {
  const ai = getGeminiClient();

  const interaction = await ai.interactions.create({
    model: PRIMARY_MODEL,
    store: false,
    system_instruction: [
      'You are a dedicated visual transit symbol and directional arrow detector for MoveSight.',
      'Inspect ONLY visual pictograms, directional arrows, and sign board types in the photo—never invent arrows or symbols that are not clearly visible.',
      'Classify visible station sign concepts into detectedSignTypes using ONLY values from: exit, entry, platform, arrow, stairs, escalator, lift, toilet, emergency_exit, stop, warning, restricted_area, ticket_counter, help_desk.',
      'For every visible arrow, add an exact directional phrase in arrows (e.g. "Arrow pointing right", "Arrow pointing left", "Arrow pointing up / straight ahead", "Arrow pointing down").',
      'For every visible pictogram or hazard badge, describe it briefly in symbols (e.g. "Green running person exit pictogram", "Elevator / lift icon", "Stairs pictogram", "Yellow warning triangle").',
      'If the photo does NOT contain any railway, metro, bus, or public station sign or symbol (e.g. scenery, portrait, room, keyboard), set hasTransitSignOrSymbol=false, confidence="low", category="unclear", and qualityNote="no railway, metro, or station sign was found in this image".',
    ].join(' '),
    input: [
      { type: 'image', mime_type: mimeType, data: base64Data },
      {
        type: 'text',
        text: 'Identify visible station sign symbols, pictograms, sign types, and directional arrows without guessing.',
      },
    ],
    generation_config: { thinking_level: 'minimal' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          hasTransitSignOrSymbol: { type: 'boolean' },
          confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
          category: {
            type: 'string',
            enum: ['exit', 'entrance', 'platform', 'warning', 'stop', 'direction', 'notice', 'general', 'unclear'],
          },
          detectedSignTypes: {
            type: 'array',
            items: {
              type: 'string',
              enum: [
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
              ],
            },
          },
          arrows: { type: 'array', items: { type: 'string' } },
          symbols: { type: 'array', items: { type: 'string' } },
          qualityNote: { type: 'string' },
        },
        required: [
          'hasTransitSignOrSymbol',
          'confidence',
          'category',
          'detectedSignTypes',
          'arrows',
          'symbols',
          'qualityNote',
        ],
      },
    },
  });

  const rawJson = interaction.output_text?.trim() || '{}';
  let parsed: Partial<{
    hasTransitSignOrSymbol: boolean;
    confidence: string;
    category: string;
    detectedSignTypes: string[];
    arrows: string[];
    symbols: string[];
    qualityNote: string;
  }>;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Symbol vision detector returned malformed JSON output.');
  }

  const signTypes: SignSymbolType[] = Array.isArray(parsed.detectedSignTypes)
    ? parsed.detectedSignTypes
        .map((item) => normalizeSignSymbolType(String(item)))
        .filter((x): x is SignSymbolType => x !== null)
    : [];

  return {
    hasTransitSignOrSymbol: Boolean(parsed.hasTransitSignOrSymbol),
    confidence: normalizeConfidence(parsed.confidence),
    category: normalizeCategory(parsed.category),
    detectedSignTypes: Array.from(new Set(signTypes)),
    arrows: sanitizeStringList(Array.isArray(parsed.arrows) ? parsed.arrows.map(String) : [], 10, 80),
    symbols: sanitizeStringList(Array.isArray(parsed.symbols) ? parsed.symbols.map(String) : [], 10, 80),
    qualityNote: String(parsed.qualityNote ?? '').trim().slice(0, 300),
  };
}

export interface VisionExtractionWithOptionalGuidance {
  extraction: ExtractionResult;
  guidanceEn?: string;
  guidanceTranslated?: string;
}

function mergeOcrAndSymbolResults(
  ocr: SignOcrPassResult,
  sym: SignSymbolPassResult
): ExtractionResult {
  const hasText = ocr.readable && ocr.originalText.trim().length >= 2;
  const hasVisualSign = sym.hasTransitSignOrSymbol && (sym.arrows.length > 0 || sym.symbols.length > 0 || sym.detectedSignTypes.length > 0);

  const readable = (hasText || hasVisualSign) && (ocr.readable || sym.hasTransitSignOrSymbol);

  let confidence: ConfidenceLevel = 'low';
  if (readable) {
    if (ocr.confidence === 'low' && sym.confidence === 'low') {
      confidence = 'low';
    } else if (hasText && ocr.confidence === 'high' && sym.confidence !== 'low') {
      confidence = 'high';
    } else if (!hasText && sym.confidence === 'high') {
      confidence = 'high';
    } else if (ocr.confidence === 'low' && !hasVisualSign) {
      confidence = 'low';
    } else {
      confidence = 'medium';
    }
  }

  let category: SignCategory = sym.category;
  if (!readable || confidence === 'low') {
    category = 'unclear';
  } else if (category === 'unclear' || category === 'general') {
    if (sym.detectedSignTypes.includes('stop') || sym.detectedSignTypes.includes('restricted_area')) {
      category = 'stop';
    } else if (sym.detectedSignTypes.includes('warning')) {
      category = 'warning';
    } else if (sym.detectedSignTypes.includes('platform')) {
      category = 'platform';
    } else if (sym.detectedSignTypes.includes('exit') || sym.detectedSignTypes.includes('emergency_exit')) {
      category = 'exit';
    } else if (sym.detectedSignTypes.includes('entry')) {
      category = 'entrance';
    } else if (sym.arrows.length > 0 || sym.detectedSignTypes.includes('arrow') || sym.detectedSignTypes.includes('stairs') || sym.detectedSignTypes.includes('lift') || sym.detectedSignTypes.includes('escalator')) {
      category = 'direction';
    }
  }

  const issueParts = [ocr.blurOrQualityIssue, sym.qualityNote]
    .map((s) => s.trim())
    .filter(Boolean);
  const blurOrQualityIssue = readable ? '' : issueParts[0] || '';

  const symbolStrings = sym.symbols.length > 0
    ? sym.symbols
    : sym.detectedSignTypes.map((s) => s.replace(/_/g, ' '));

  return {
    readable,
    confidence,
    category,
    originalText: ocr.originalText,
    detectedLines: ocr.detectedLines,
    arrows: sym.arrows,
    symbols: sanitizeStringList(symbolStrings, 10, 80),
    detectedSignTypes: sym.detectedSignTypes,
    blurOrQualityIssue,
    visionProvider: 'Gemini OCR + Symbol Vision (2-pass Flash Lite)',
    ocrProvider: 'Gemini OCR (Flash Lite)',
    symbolProvider: 'Gemini Symbol Vision (Flash Lite)',
  };
}

/**
 * Runs dedicated OCR pass and separate symbol-vision pass in parallel,
 * merging into a gated ExtractionResult before Sarvam 105B interpretation.
 */
export async function extractSignWithVision(
  base64Data: string,
  mimeType: string,
  _options?: {
    includeFallbackGuidance?: boolean;
    targetLanguage?: LanguageCode;
  }
): Promise<VisionExtractionWithOptionalGuidance> {
  const [ocrResult, symbolResult] = await Promise.all([
    extractSignOcrWithVision(base64Data, mimeType),
    detectSignSymbolsWithVision(base64Data, mimeType),
  ]);

  const extraction = mergeOcrAndSymbolResults(ocrResult, symbolResult);
  return { extraction };
}

export async function interpretExtractionWithGemini(
  extraction: ExtractionResult,
  detailed = false
): Promise<string> {
  const ai = getGeminiClient();
  const instruction = detailed
    ? 'Give a calm, thorough explanation in 3 to 4 short sentences based strictly on the extracted JSON. Mention exact text, sign types, arrow directions, and symbols. Never invent missing details. End with a brief reminder to verify with station announcements or staff.'
    : 'Give a short, clear spoken summary FIRST in 1 to 2 short sentences based strictly on the extracted JSON (e.g. "Exit sign seen. Arrow points left. Please check before moving."). Never invent missing details. Do not use markdown or bullet lists.';

  const interaction = await ai.interactions.create({
    model: PRIMARY_MODEL,
    store: false,
    system_instruction: `You are MoveSight, a voice-first companion for blind and visually impaired commuters. ${instruction}`,
    input: JSON.stringify({
      category: extraction.category,
      confidence: extraction.confidence,
      originalText: extraction.originalText,
      detectedLines: extraction.detectedLines,
      detectedSignTypes: extraction.detectedSignTypes,
      arrows: extraction.arrows,
      symbols: extraction.symbols,
    }),
    generation_config: {
      thinking_level: 'minimal',
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Fallback interpretation returned empty text.');
  }
  return text;
}

export async function translateTextWithGemini(
  text: string,
  targetLanguage: LanguageCode
): Promise<string> {
  if (targetLanguage === 'en-IN') return text.trim();
  const ai = getGeminiClient();
  const langName = languageDisplayName(targetLanguage);

  const interaction = await ai.interactions.create({
    model: PRIMARY_MODEL,
    store: false,
    system_instruction: `Translate the user's accessibility guidance accurately into natural, concise ${langName}. Preserve all numbers, train numbers, gate letters, and platform numbers. Never translate "ahead" as "move forward" or "walk ahead"; always treat "ahead" as a location in front of the user. Return only the translated sentence(s).`,
    input: text.trim().slice(0, 1800),
    generation_config: {
      thinking_level: 'minimal',
    },
  });

  const translated = interaction.output_text?.trim();
  if (!translated) {
    throw new Error(`Fallback translation to ${langName} returned empty text.`);
  }
  return translated;
}

export interface RawExtractedNotice {
  readable: boolean;
  confidence: ConfidenceLevel;
  title: string;
  rawText: string;
  warningsAlert: string[];
  platformTimeDate: NoticePlatformTimeDate;
  keyPoints: string[];
  summaryEn: string;
  summaryTranslated?: string;
}

export async function extractStationNoticeWithGemini(
  base64Data: string,
  mimeType: string,
  targetLanguage: LanguageCode = 'en-IN'
): Promise<RawExtractedNotice> {
  const ai = getGeminiClient();
  const needsTranslation = targetLanguage !== 'en-IN';
  const langName = languageDisplayName(targetLanguage);

  const contentBlock =
    mimeType === 'application/pdf'
      ? ({ type: 'document', mime_type: 'application/pdf', data: base64Data } as const)
      : ({ type: 'image', mime_type: mimeType, data: base64Data } as const);

  const schemaProperties: Record<string, object> = {
    readable: { type: 'boolean' },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    title: { type: 'string' },
    rawText: { type: 'string' },
    warningsAlert: {
      type: 'array',
      items: { type: 'string' },
      description: 'Urgent warnings, cancellations, safety alerts, or delays stated verbatim in the notice. Empty array if none.',
    },
    platformTimeDate: {
      type: 'object',
      properties: {
        platform: { type: 'string', description: 'Exact platform number or "Not shown in photo".' },
        time: { type: 'string', description: 'Exact train/notice time or "Not shown in photo".' },
        date: { type: 'string', description: 'Exact date shown or "Not shown in photo".' },
      },
      required: ['platform', 'time', 'date'],
    },
    keyPoints: { type: 'array', items: { type: 'string' } },
    summaryEn: { type: 'string' },
  };
  const required = [
    'readable',
    'confidence',
    'title',
    'rawText',
    'warningsAlert',
    'platformTimeDate',
    'keyPoints',
    'summaryEn',
  ];

  if (needsTranslation) {
    schemaProperties.summaryTranslated = {
      type: 'string',
      description: `Accurate spoken translation of summaryEn in ${langName}, keeping numbers and gate/platform labels intact.`,
    };
    required.push('summaryTranslated');
  }

  const interaction = await ai.interactions.create({
    model: PRIMARY_MODEL,
    store: false,
    system_instruction: [
      'You are MoveSight Station Notice Reader.',
      'Extract verbatim text from the uploaded station notice image or PDF.',
      'Organize findings strictly from the printed text: (1) urgent warnings, cancellations, or delays first in warningsAlert; (2) exact platform, time, and date in platformTimeDate (use "Not shown in photo" if absent—NEVER invent values); (3) keyPoints; (4) simple spoken explanation in summaryEn (2-4 short sentences, warnings first, no markdown).',
      'If unreadable, blurry, or blank, set readable=false and confidence="low".',
      needsTranslation
        ? `When readable=true, also translate summaryEn accurately into natural ${langName} in summaryTranslated.`
        : '',
    ]
      .filter(Boolean)
      .join(' '),
    input: [
      contentBlock,
      {
        type: 'text',
        text: 'Read this public transit notice and extract warnings, platform/time/date, simple explanation, and full verbatim text.',
      },
    ],
    generation_config: {
      thinking_level: 'minimal',
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: schemaProperties,
        required,
      },
    },
  });

  const rawJson = interaction.output_text?.trim() || '{}';
  let parsed: Partial<{
    readable: boolean;
    confidence: string;
    title: string;
    rawText: string;
    warningsAlert: string[];
    platformTimeDate: Partial<NoticePlatformTimeDate>;
    keyPoints: string[];
    summaryEn: string;
    summaryTranslated: string;
  }>;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Document reader returned malformed JSON output.');
  }

  return {
    readable: Boolean(parsed.readable),
    confidence: normalizeConfidence(parsed.confidence),
    title: String(parsed.title ?? 'Station Notice').trim().slice(0, 160),
    rawText: String(parsed.rawText ?? '').trim().slice(0, 4000),
    warningsAlert: Array.isArray(parsed.warningsAlert)
      ? parsed.warningsAlert.map((w) => String(w).trim()).filter(Boolean).slice(0, 6)
      : [],
    platformTimeDate: {
      platform: String(parsed.platformTimeDate?.platform ?? '').trim() || 'Not shown in photo',
      time: String(parsed.platformTimeDate?.time ?? '').trim() || 'Not shown in photo',
      date: String(parsed.platformTimeDate?.date ?? '').trim() || 'Not shown in photo',
    },
    keyPoints: Array.isArray(parsed.keyPoints)
      ? parsed.keyPoints.map((p) => String(p).trim()).filter(Boolean).slice(0, 8)
      : [],
    summaryEn: String(parsed.summaryEn ?? '').trim().slice(0, 1200),
    summaryTranslated: parsed.summaryTranslated?.trim() || undefined,
  };
}

export interface RawPathHazardDetection {
  imageTooUnclear: boolean;
  unclearReason: string;
  hazards: Array<{
    hazardType: string;
    category: 'surface' | 'slip_trip' | 'obstacle';
    position: 'left' | 'centre' | 'right';
    urgency: 'high' | 'medium';
    confidence: ConfidenceLevel;
  }>;
  visionProvider: string;
}

/**
 * Detects walking path hazards from a transient camera frame without storing images.
 */
export async function detectPathHazardsWithVision(
  base64Data: string,
  mimeType: string
): Promise<RawPathHazardDetection> {
  const ai = getGeminiClient();

  const systemInstruction = [
    'You are the computer vision hazard detector for MoveSight Path Alert, assisting a blind or visually impaired pedestrian.',
    'Inspect the forward ground and walking corridor carefully, including small items on the ground and dim lighting.',
    'Detect ONLY hazards clearly visible in the image; never invent unseen hazards. For a clean, unobstructed paved path or sidewalk with normal expansion joints or neat lawn edges, return hazards=[] and imageTooUnclear=false.',
    'Set imageTooUnclear=true ONLY if severe blur, pitch darkness, lens occlusion, or extreme glare prevents inspecting the ground (not merely dim lighting if steps, holes, or objects remain visible).',
    'Classify every real hazard into one of three categories using the closest canonical hazardType:',
    '1) "surface": "pothole", "broken road", "uneven road", "open drain", "manhole", "drop-off", "steps", "kerb", "water", "mud", "loose gravel".',
    '2) "slip_trip": "banana peel", "litter", "stones", "wires" (including loose cables, hoses, or cords on the ground).',
    '3) "obstacle": "pole" (bollard, utility pole, post), "barrier" (barricade, fence, cone), "parked vehicle", "animal", "people", "low branch" (overhanging/fallen branches), or report any other path blocker strictly as "obstacle".',
    'For each hazard provide horizontal position ("left", "centre", or "right"), urgency ("high" for open drains, holes, drop-offs, steps, vehicles, or immediate centre-path blockers; "medium" for smaller/edge hazards), and confidence ("high", "medium", or "low").',
    'If an object or surface anomaly looks uncertain or ambiguous, include it with confidence="low" rather than guessing its identity.',
  ].join(' ');

  const interaction = await ai.interactions.create({
    model: PRIMARY_MODEL,
    store: false,
    system_instruction: systemInstruction,
    input: [
      {
        type: 'image',
        mime_type: mimeType,
        data: base64Data,
      },
      {
        type: 'text',
        text: 'Identify any surface hazards, slip/trip items (including small objects like banana peel, wires, stones, litter), or walking corridor obstacles in this camera frame. Return JSON only.',
      },
    ],
    generation_config: {
      thinking_level: 'minimal',
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          imageTooUnclear: { type: 'boolean' },
          unclearReason: { type: 'string' },
          hazards: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                hazardType: { type: 'string' },
                category: { type: 'string', enum: ['surface', 'slip_trip', 'obstacle'] },
                position: { type: 'string', enum: ['left', 'centre', 'right'] },
                urgency: { type: 'string', enum: ['high', 'medium'] },
                confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
              },
              required: ['hazardType', 'category', 'position', 'urgency', 'confidence'],
            },
          },
        },
        required: ['imageTooUnclear', 'unclearReason', 'hazards'],
      },
    },
  });

  const rawJson = interaction.output_text?.trim() || '{}';
  let parsed: Partial<{
    imageTooUnclear: boolean;
    unclearReason: string;
    hazards: Array<{
      hazardType?: string;
      category?: string;
      position?: string;
      urgency?: string;
      confidence?: string;
    }>;
  }>;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Path Alert vision detector returned malformed JSON.');
  }

  const hazards = Array.isArray(parsed.hazards)
    ? parsed.hazards.slice(0, 10).map((item) => ({
        hazardType: String(item.hazardType ?? 'obstacle').trim(),
        category: (item.category === 'surface' || item.category === 'slip_trip'
          ? item.category
          : 'obstacle') as 'surface' | 'slip_trip' | 'obstacle',
        position: (item.position === 'left' || item.position === 'right'
          ? item.position
          : 'centre') as 'left' | 'centre' | 'right',
        urgency: (item.urgency === 'high' ? 'high' : 'medium') as 'high' | 'medium',
        confidence: normalizeConfidence(item.confidence),
      }))
    : [];

  return {
    imageTooUnclear: Boolean(parsed.imageTooUnclear),
    unclearReason: String(parsed.unclearReason ?? '').trim().slice(0, 240),
    hazards,
    visionProvider: 'Gemini Vision Path Detector (Flash Lite)',
  };
}
