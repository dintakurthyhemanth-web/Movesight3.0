import { GoogleGenAI } from '@google/genai';
import { normalizeCategory } from '../src/utils/movesightLogic.ts';
import type { ConfidenceLevel, ExtractionResult, LanguageCode } from '../src/types/movesight.ts';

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
    case 'ta-IN':
      return 'Tamil (Tamil script)';
    case 'kn-IN':
      return 'Kannada (Kannada script)';
    case 'ml-IN':
      return 'Malayalam (Malayalam script)';
    case 'bn-IN':
      return 'Bengali (Bengali script)';
    case 'mr-IN':
      return 'Marathi (Devanagari script)';
    default:
      return 'English';
  }
}

export interface VisionExtractionWithOptionalGuidance {
  extraction: ExtractionResult;
  guidanceEn?: string;
  guidanceTranslated?: string;
}

/**
 * Extracts visible text, arrows, and symbols from a sign photograph.
 * When includeFallbackGuidance is true (used only when SARVAM_API_KEY is unset),
 * generates the concise English and target-language guidance in the SAME request
 * to cut latency and API quota usage by 3x while preserving the strict uncertainty gate.
 */
export async function extractSignWithVision(
  base64Data: string,
  mimeType: string,
  options?: {
    includeFallbackGuidance?: boolean;
    targetLanguage?: LanguageCode;
  }
): Promise<VisionExtractionWithOptionalGuidance> {
  const ai = getGeminiClient();
  const includeGuidance = Boolean(options?.includeFallbackGuidance);
  const targetLang: LanguageCode = options?.targetLanguage ?? 'en-IN';
  const targetLangName = languageDisplayName(targetLang);

  const systemParts = [
    'You are an exact optical character recognition (OCR) and transit signage extractor for MoveSight.',
    'Your job is ONLY to report what is clearly visible on a railway, metro, bus, or station safety/directional sign—never guess, fabricate, or extrapolate obscured text, platform numbers, or arrows.',
    'If the image is blurry, out of focus, too dark, glare-obscured, or illegible, set readable=false, confidence="low", category="unclear", leave originalText empty, and explain the visual issue briefly in blurOrQualityIssue.',
    'If the image does NOT contain any railway, metro, bus, or station directional/safety sign (for example scenery, portraits, household items, or an empty wall), set readable=false, confidence="low", category="unclear", leave originalText empty, and set blurOrQualityIssue to "no railway, metro, or station sign was found in this image".',
    'Look specifically for: railway/metro station names, EXIT, ENTRANCE, platform numbers (e.g. PLATFORM 3), STOP, WARNING/CAUTION boards, directional arrows (always state exact direction e.g. "Arrow pointing right", "Arrow pointing left", "Arrow pointing up / straight ahead", "Arrow pointing down"), and transit symbols (e.g. "Warning triangle with exclamation mark").',
    'If a readable sign shows primarily a directional arrow (with or without a label like Stairs/Lift/Subway), classify category as "direction" unless it is specifically an exit, entrance, platform, stop, or warning board.',
  ];

  if (includeGuidance) {
    systemParts.push(
      'ONLY when readable=true and confidence is high or medium, also populate guidanceEn with 2 short, clear spoken sentences describing ONLY the extracted sign text, symbols, and arrow directions (no invented details, no markdown).',
      targetLang !== 'en-IN'
        ? `Also populate guidanceTranslated by translating guidanceEn accurately into natural ${targetLangName}, keeping numbers and gate/platform labels intact.`
        : 'Set guidanceTranslated equal to guidanceEn.',
      'If readable=false or confidence="low", leave guidanceEn and guidanceTranslated as empty strings.'
    );
  }

  systemParts.push('Return valid JSON matching the schema.');

  const schemaProperties: Record<string, object> = {
    readable: { type: 'boolean', description: 'True only if transit text or clear sign symbol is reliably readable.' },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    category: {
      type: 'string',
      enum: ['exit', 'entrance', 'platform', 'warning', 'stop', 'direction', 'notice', 'general', 'unclear'],
    },
    originalText: { type: 'string', description: 'Exact verbatim text visible on the primary sign.' },
    detectedLines: {
      type: 'array',
      items: { type: 'string' },
      description: 'Each distinct readable line of text on the primary sign.',
    },
    arrows: {
      type: 'array',
      items: { type: 'string' },
      description: 'Visible directional arrows, e.g., "Arrow pointing right".',
    },
    symbols: {
      type: 'array',
      items: { type: 'string' },
      description: 'Visible warning or transit symbols, e.g., "Warning triangle with exclamation mark".',
    },
    blurOrQualityIssue: {
      type: 'string',
      description: 'Short note about blur, glare, low light, or absence of readable signs. Empty string if clear.',
    },
  };

  const requiredFields = [
    'readable',
    'confidence',
    'category',
    'originalText',
    'detectedLines',
    'arrows',
    'symbols',
    'blurOrQualityIssue',
  ];

  if (includeGuidance) {
    schemaProperties.guidanceEn = {
      type: 'string',
      description: '2 short spoken English sentences strictly from extracted sign details. Empty when unreadable.',
    };
    schemaProperties.guidanceTranslated = {
      type: 'string',
      description: `Accurate translation of guidanceEn in ${targetLangName}. Empty when unreadable.`,
    };
    requiredFields.push('guidanceEn', 'guidanceTranslated');
  }

  const interaction = await ai.interactions.create({
    model: PRIMARY_MODEL,
    store: false,
    system_instruction: systemParts.join(' '),
    input: [
      {
        type: 'image',
        mime_type: mimeType,
        data: base64Data,
      },
      {
        type: 'text',
        text: 'Extract every clearly visible transit sign text line, directional arrow, and symbol from this image. Do not invent anything that is not legible.',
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
        required: requiredFields,
      },
    },
  });

  const rawJson = interaction.output_text?.trim() || '{}';
  let parsed: Partial<{
    readable: boolean;
    confidence: string;
    category: string;
    originalText: string;
    detectedLines: string[];
    arrows: string[];
    symbols: string[];
    blurOrQualityIssue: string;
    guidanceEn: string;
    guidanceTranslated: string;
  }>;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Vision OCR returned malformed JSON output.');
  }

  const extraction: ExtractionResult = {
    readable: Boolean(parsed.readable),
    confidence: normalizeConfidence(parsed.confidence),
    category: normalizeCategory(parsed.category),
    originalText: String(parsed.originalText ?? '').trim().slice(0, 1800),
    detectedLines: Array.isArray(parsed.detectedLines)
      ? parsed.detectedLines.map((l) => String(l).trim()).filter(Boolean).slice(0, 20)
      : [],
    arrows: Array.isArray(parsed.arrows)
      ? parsed.arrows.map((a) => String(a).trim()).filter(Boolean).slice(0, 10)
      : [],
    symbols: Array.isArray(parsed.symbols)
      ? parsed.symbols.map((s) => String(s).trim()).filter(Boolean).slice(0, 10)
      : [],
    blurOrQualityIssue: String(parsed.blurOrQualityIssue ?? '').trim().slice(0, 300),
    visionProvider: 'Gemini Vision OCR (Flash Lite)',
  };

  return {
    extraction,
    guidanceEn: parsed.guidanceEn?.trim() || undefined,
    guidanceTranslated: parsed.guidanceTranslated?.trim() || undefined,
  };
}

export async function interpretExtractionWithGemini(
  extraction: ExtractionResult,
  detailed = false
): Promise<string> {
  const ai = getGeminiClient();
  const instruction = detailed
    ? 'Give a calm, thorough explanation in 3 to 4 short sentences based strictly on the extracted JSON. Mention exact text, arrow directions, and symbols. Never invent missing details. Remind the commuter to verify with station announcements or staff.'
    : 'Give a short, clear spoken instruction in 2 sentences based strictly on the extracted JSON. State the sign meaning and any arrow direction. Never invent missing details. Do not use markdown or bullet lists.';

  const interaction = await ai.interactions.create({
    model: PRIMARY_MODEL,
    store: false,
    system_instruction: `You are MoveSight, an assistive information tool for blind and visually impaired commuters. ${instruction}`,
    input: JSON.stringify({
      category: extraction.category,
      confidence: extraction.confidence,
      originalText: extraction.originalText,
      detectedLines: extraction.detectedLines,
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
    system_instruction: `Translate the user's accessibility warning accurately into natural, concise ${langName}. Preserve all numbers, train numbers, gate letters, and platform numbers. Never translate "ahead" as "move forward" or "walk ahead"; always treat "ahead" as a location in front of the user. Examples for Hindi: "Caution. Banana peel ahead, centre." -> "सावधान। सामने, बीच में केले का छिलका है।", "Caution. Open drain ahead, left." -> "सावधान। सामने, बाईं ओर खुला नाला है।". Return only the translated sentence(s).`,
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

export async function extractStationNoticeWithGemini(
  base64Data: string,
  mimeType: string,
  targetLanguage: LanguageCode = 'en-IN'
): Promise<{
  readable: boolean;
  confidence: ConfidenceLevel;
  title: string;
  rawText: string;
  keyPoints: string[];
  summaryEn: string;
  summaryTranslated?: string;
}> {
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
    keyPoints: { type: 'array', items: { type: 'string' } },
    summaryEn: { type: 'string' },
  };
  const required = ['readable', 'confidence', 'title', 'rawText', 'keyPoints', 'summaryEn'];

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
      'Extract verbatim text from the uploaded station notice image or PDF and summarize the key commuter information (train numbers, delays, platform changes, gates, timings, closures).',
      'Never invent missing facts or schedules. If unreadable or blank, set readable=false and confidence="low".',
      'Keep summaryEn concise (2-4 short spoken sentences) with no markdown.',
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
        text: 'Read this public transit notice and return the structured title, verbatim text, key bullet points, and short spoken summary.',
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
 * Focuses on surface drop-offs/moisture, small slip/trip items, and corridor obstacles.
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
          imageTooUnclear: {
            type: 'boolean',
            description: 'True only if blur, darkness, glare, or occlusion makes the walking path impossible to inspect.',
          },
          unclearReason: {
            type: 'string',
            description: 'Short explanation when imageTooUnclear is true, otherwise empty string.',
          },
          hazards: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                hazardType: {
                  type: 'string',
                  description: 'Specific hazard name such as "open drain", "pothole", "banana peel", "wires", "parked vehicle", "steps", or "obstacle".',
                },
                category: {
                  type: 'string',
                  enum: ['surface', 'slip_trip', 'obstacle'],
                },
                position: {
                  type: 'string',
                  enum: ['left', 'centre', 'right'],
                },
                urgency: {
                  type: 'string',
                  enum: ['high', 'medium'],
                },
                confidence: {
                  type: 'string',
                  enum: ['high', 'medium', 'low'],
                },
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

