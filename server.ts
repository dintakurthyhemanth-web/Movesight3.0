import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import {
  detectPathHazardsWithVision,
  extractSignWithVision,
  extractStationNoticeWithGemini,
  formatGeminiError,
  interpretExtractionWithGemini,
  isGeminiConfigured,
  translateTextWithGemini,
} from './server/geminiVision.ts';
import {
  isSarvamConfigured,
  sarvamInterpretExtraction,
  sarvamSpeechToText,
  sarvamStructureNoticeText,
  sarvamSubmitDocumentParseJob,
  sarvamTextToSpeech,
  sarvamTranslateText,
  sarvamVoiceChat,
} from './server/sarvamClient.ts';
import { createRateLimiter } from './server/rateLimit.ts';
import {
  ALL_LANGUAGE_CODES,
  BULBUL_SPEAKERS,
  buildSafetyNote,
  clampSpeechRate,
  shouldRejectAsUnclear,
  stripMarkdownForSpeech,
  validateImageBufferSignature,
  validateUploadMetadata,
} from './src/utils/movesightLogic.ts';
import {
  LOCALIZED_PATH_ALERT_PROMPTS,
  PATH_ALERT_CANE_SAFETY_RULE,
  buildPathAlertSentenceEn,
  formatLocalizedPathAlertSentence,
  sanitizeAndPrioritizeHazards,
} from './src/utils/pathAlertLogic.ts';
import { formatKnowledgeContext, retrieveTransitKnowledge } from './src/data/transitKnowledge.ts';
import type { BulbulSpeaker, ExtractionResult, LanguageCode } from './src/types/movesight.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_AUDIO_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_NOTICE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const ALLOWED_AUDIO_PREFIXES = ['audio/webm', 'audio/wav', 'audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/x-wav'];

const languageEnum = z.enum(['en-IN', 'te-IN', 'hi-IN']);

const speakerEnum = z.enum(['ishita', 'priya', 'shubh', 'ritu', 'simran', 'kavya', 'roopa']);

const translateModeEnum = z.enum(['formal', 'modern-colloquial', 'classic-colloquial', 'code-mixed']);

const scanRequestSchema = z.object({
  imageBase64: z.string().min(40).max(12_000_000),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  targetLanguage: languageEnum.default('en-IN'),
});

const explainRequestSchema = z.object({
  extraction: z.object({
    readable: z.boolean(),
    confidence: z.enum(['high', 'medium', 'low']),
    category: z.enum(['exit', 'entrance', 'platform', 'warning', 'stop', 'direction', 'notice', 'general', 'unclear']),
    originalText: z.string().max(2000),
    detectedLines: z.array(z.string().max(400)).max(25),
    arrows: z.array(z.string().max(120)).max(12),
    symbols: z.array(z.string().max(120)).max(12),
    detectedSignTypes: z
      .array(
        z.enum([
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
        ])
      )
      .max(16)
      .optional(),
    blurOrQualityIssue: z.string().max(400),
    visionProvider: z.string().max(120),
    ocrProvider: z.string().max(120).optional(),
    symbolProvider: z.string().max(120).optional(),
  }),
  targetLanguage: languageEnum.default('en-IN'),
});

const translateRequestSchema = z.object({
  text: z.string().min(1).max(2000),
  targetLanguage: languageEnum,
  sourceLanguage: z.union([languageEnum, z.literal('auto')]).default('en-IN'),
  mode: translateModeEnum.default('formal'),
});

const ttsRequestSchema = z.object({
  text: z.string().min(1).max(2400),
  languageCode: languageEnum.default('en-IN'),
  speechRate: z.number().min(0.7).max(1.5).default(1.0),
  speaker: speakerEnum.optional(),
});

const languageTestSchema = z.object({
  languageCode: languageEnum,
  speaker: speakerEnum.optional(),
});

const voiceConverseSchema = z.object({
  question: z.string().min(2).max(500),
  targetLanguage: languageEnum.default('en-IN'),
  activeContext: z.string().max(1800).optional(),
});

const noticeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES },
});

const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AUDIO_BYTES },
});

function sanitizeBase64(input: string): string {
  const commaIdx = input.indexOf(',');
  const raw = commaIdx >= 0 && input.slice(0, commaIdx).includes('base64')
    ? input.slice(commaIdx + 1)
    : input;
  return raw.replace(/\s+/g, '');
}

async function resolveInterpretationAndTranslation(params: {
  extraction: ExtractionResult;
  targetLanguage: LanguageCode;
  detailed?: boolean;
  precomputedGuidanceEn?: string;
  precomputedGuidanceTranslated?: string;
  knowledgeContext?: string;
}): Promise<{
  instructionEn: string;
  instructionTranslated: string;
  interpretationProvider: string;
  translationProvider: string;
  warnings: string[];
}> {
  const warnings: string[] = [];
  let instructionEn = '';
  let interpretationProvider = '';

  if (isSarvamConfigured()) {
    try {
      instructionEn = await sarvamInterpretExtraction(
        params.extraction,
        params.detailed,
        params.knowledgeContext
      );
      interpretationProvider = 'Sarvam 105B';
    } catch (err) {
      warnings.push(
        `Sarvam 105B could not respond (${err instanceof Error ? err.message : 'network error'}). Used Gemini text interpretation instead.`
      );
    }
  }

  if (!instructionEn) {
    if (!params.detailed && params.precomputedGuidanceEn) {
      instructionEn = params.precomputedGuidanceEn;
      interpretationProvider = isSarvamConfigured()
        ? 'Gemini Flash Lite (Sarvam 105B fallback)'
        : 'Gemini Flash Lite (set SARVAM_API_KEY for Sarvam 105B)';
    } else {
      instructionEn = await interpretExtractionWithGemini(params.extraction, params.detailed);
      interpretationProvider = isSarvamConfigured()
        ? 'Gemini Flash Lite (Sarvam 105B fallback)'
        : 'Gemini Flash Lite (set SARVAM_API_KEY for Sarvam 105B)';
    }
  }

  let instructionTranslated = instructionEn;
  let translationProvider = 'Not needed';

  if (params.targetLanguage !== 'en-IN') {
    if (isSarvamConfigured()) {
      try {
        instructionTranslated = await sarvamTranslateText(instructionEn, params.targetLanguage, 'en-IN');
        translationProvider = 'Sarvam Mayura v1';
      } catch (err) {
        warnings.push(
          `Sarvam Mayura translation failed (${err instanceof Error ? err.message : 'network error'}). Used Gemini translation instead.`
        );
      }
    }

    if (translationProvider === 'Not needed') {
      if (!params.detailed && params.precomputedGuidanceTranslated && params.precomputedGuidanceEn === instructionEn) {
        instructionTranslated = params.precomputedGuidanceTranslated;
      } else {
        instructionTranslated = await translateTextWithGemini(instructionEn, params.targetLanguage);
      }
      translationProvider = isSarvamConfigured()
        ? 'Gemini Flash Lite (Mayura fallback)'
        : 'Gemini Flash Lite (set SARVAM_API_KEY for Mayura)';
    }
  }

  return {
    instructionEn: stripMarkdownForSpeech(instructionEn),
    instructionTranslated,
    interpretationProvider,
    translationProvider,
    warnings,
  };
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '14mb' }));

  const scanLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 25, bucketName: 'scan' });
  const pathAlertLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 60, bucketName: 'path alert' });
  const voiceLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 40, bucketName: 'voice' });
  const diagLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 20, bucketName: 'language test' });

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self)');
    next();
  });

  app.use('/api/scan', (req, res, next) => scanLimiter.middleware(req, res, next));
  app.use('/api/path-alert', (req, res, next) => pathAlertLimiter.middleware(req, res, next));
  app.use('/api/notice', (req, res, next) => scanLimiter.middleware(req, res, next));
  app.use('/api/tts', (req, res, next) => voiceLimiter.middleware(req, res, next));
  app.use('/api/translate', (req, res, next) => voiceLimiter.middleware(req, res, next));
  app.use('/api/voice', (req, res, next) => voiceLimiter.middleware(req, res, next));
  app.use('/api/language/test', (req, res, next) => diagLimiter.middleware(req, res, next));

  app.get('/api/capabilities', (_req, res) => {
    const sarvamReady = isSarvamConfigured();
    res.json({
      geminiVisionConfigured: isGeminiConfigured(),
      sarvamConfigured: sarvamReady,
      supportedLanguages: ALL_LANGUAGE_CODES,
      supportedSpeakers: BULBUL_SPEAKERS.map((s) => s.id),
      sarvamServices: {
        interpretation105b: sarvamReady,
        ttsBulbul: sarvamReady,
        translateMayura: sarvamReady,
        sttSaaras: sarvamReady,
        documentAi: sarvamReady,
      },
    });
  });

  // Analyze sign photo: Vision/OCR -> Uncertainty gate -> Sarvam 105B -> Mayura translate
  app.post('/api/scan/analyze', async (req, res) => {
    const parsed = scanRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid image payload or language selection.' });
      return;
    }

    if (!isGeminiConfigured()) {
      res.status(503).json({
        error: 'Vision OCR service is not configured. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const cleanBase64 = sanitizeBase64(parsed.data.imageBase64);
      const decodedBuffer = Buffer.from(cleanBase64, 'base64');
      const metaCheck = validateUploadMetadata({
        mimeType: parsed.data.mimeType,
        sizeBytes: decodedBuffer.length,
        maxBytes: MAX_IMAGE_BYTES,
        allowedTypes: ALLOWED_IMAGE_TYPES,
      });
      if (!metaCheck.valid) {
        res.status(400).json({ error: metaCheck.error });
        return;
      }
      const sigCheck = validateImageBufferSignature(decodedBuffer, parsed.data.mimeType);
      if (!sigCheck.valid) {
        res.status(400).json({ error: sigCheck.error || 'Corrupted or invalid image file.' });
        return;
      }

      const sarvamReady = isSarvamConfigured();
      const { extraction, guidanceEn, guidanceTranslated } = await extractSignWithVision(
        cleanBase64,
        parsed.data.mimeType,
        {
          includeFallbackGuidance: !sarvamReady,
          targetLanguage: parsed.data.targetLanguage,
        }
      );
      const isUnclear = shouldRejectAsUnclear(extraction);

      if (isUnclear) {
        const unclearMessage =
          extraction.blurOrQualityIssue
            ? `I could not read this image reliably because ${extraction.blurOrQualityIssue.replace(/\.$/, '')}. Please hold steady in better lighting and capture another photo.`
            : 'I could not read any clear sign text or symbols in this image. Please move closer, check lighting, and try again.';

        let translated = unclearMessage;
        let translationProvider = 'Not needed';
        const warnings: string[] = [];

        if (parsed.data.targetLanguage !== 'en-IN') {
          if (sarvamReady) {
            try {
              translated = await sarvamTranslateText(unclearMessage, parsed.data.targetLanguage, 'en-IN');
              translationProvider = 'Sarvam Mayura v1';
            } catch {
              translated = await translateTextWithGemini(unclearMessage, parsed.data.targetLanguage);
              translationProvider = 'Gemini Flash Lite (Mayura fallback)';
              warnings.push('Sarvam Mayura translation was unavailable; used Gemini fallback.');
            }
          } else {
            translated = await translateTextWithGemini(unclearMessage, parsed.data.targetLanguage);
            translationProvider = 'Gemini Flash Lite (set SARVAM_API_KEY for Mayura)';
          }
        }

        res.json({
          extraction: { ...extraction, category: 'unclear' },
          instructionEn: unclearMessage,
          instructionTranslated: translated,
          targetLanguage: parsed.data.targetLanguage,
          safetyNote: buildSafetyNote('unclear', 'low'),
          isUnclear: true,
          providers: {
            vision: extraction.visionProvider,
            interpretation: 'Uncertainty Safety Gate (no guess made)',
            translation: translationProvider,
          },
          warnings,
        });
        return;
      }

      const matchedKnowledge = retrieveTransitKnowledge({
        text: [extraction.originalText, ...extraction.detectedLines].join(' '),
        category: extraction.category,
        symbols: extraction.symbols,
        limit: 3,
      });
      const knowledgeContext = formatKnowledgeContext(matchedKnowledge);

      const result = await resolveInterpretationAndTranslation({
        extraction,
        targetLanguage: parsed.data.targetLanguage,
        precomputedGuidanceEn: guidanceEn,
        precomputedGuidanceTranslated: guidanceTranslated,
        knowledgeContext,
      });

      res.json({
        extraction,
        instructionEn: result.instructionEn,
        instructionTranslated: result.instructionTranslated,
        targetLanguage: parsed.data.targetLanguage,
        safetyNote: buildSafetyNote(extraction.category, extraction.confidence),
        isUnclear: false,
        knowledgeHits: matchedKnowledge.map((k) => ({
          id: k.id,
          label: k.label,
          meaning: k.meaning,
        })),
        providers: {
          vision: extraction.visionProvider,
          interpretation: result.interpretationProvider,
          translation: result.translationProvider,
        },
        warnings: result.warnings,
      });
    } catch (err) {
      const formatted = formatGeminiError(err, 'sign analysis');
      console.error(`[/api/scan/analyze] HTTP ${formatted.status}:`, err instanceof Error ? err.message : err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Path Alert mode: transient hazard frame analysis (never stores frames, prioritizes high-risk hazards)
  app.post('/api/path-alert/analyze', async (req, res) => {
    const startedAt = Date.now();
    const parsed = scanRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid camera frame payload or language selection.' });
      return;
    }

    if (!isGeminiConfigured()) {
      res.status(503).json({
        error: 'Vision service is not configured. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const cleanBase64 = sanitizeBase64(parsed.data.imageBase64);
      const decodedBuffer = Buffer.from(cleanBase64, 'base64');
      const metaCheck = validateUploadMetadata({
        mimeType: parsed.data.mimeType,
        sizeBytes: decodedBuffer.length,
        maxBytes: MAX_IMAGE_BYTES,
        allowedTypes: ALLOWED_IMAGE_TYPES,
      });
      if (!metaCheck.valid) {
        res.status(400).json({ error: metaCheck.error });
        return;
      }
      const sigCheck = validateImageBufferSignature(decodedBuffer, parsed.data.mimeType);
      if (!sigCheck.valid) {
        res.status(400).json({ error: sigCheck.error || 'Corrupted or invalid image frame.' });
        return;
      }

      const raw = await detectPathHazardsWithVision(cleanBase64, parsed.data.mimeType);
      const hazards = raw.imageTooUnclear ? [] : sanitizeAndPrioritizeHazards(raw.hazards);
      const primaryHazard = hazards[0] ?? null;
      const isUnclear = raw.imageTooUnclear || Boolean(primaryHazard && primaryHazard.confidence === 'low');

      const alertSentenceEn = buildPathAlertSentenceEn({
        primaryHazard,
        unclear: isUnclear,
      });

      const warnings: string[] = [];
      let alertSentenceTranslated = alertSentenceEn;
      let translationProvider = 'Not needed';

      if (alertSentenceEn && parsed.data.targetLanguage !== 'en-IN') {
        const verifiedLocalized = formatLocalizedPathAlertSentence({
          primaryHazard,
          unclear: isUnclear,
          language: parsed.data.targetLanguage,
        });

        if (verifiedLocalized) {
          alertSentenceTranslated = verifiedLocalized;
          translationProvider = isUnclear
            ? 'Localized safety prompt'
            : 'Verified localized safety template';
        } else if (isSarvamConfigured()) {
          try {
            alertSentenceTranslated = await sarvamTranslateText(
              alertSentenceEn,
              parsed.data.targetLanguage,
              'en-IN'
            );
            translationProvider = 'Sarvam Mayura v1';
          } catch (err) {
            warnings.push(
              `Sarvam Mayura failed (${err instanceof Error ? err.message : 'network error'}). Used Gemini fallback.`
            );
          }
        }

        if (translationProvider === 'Not needed') {
          alertSentenceTranslated = await translateTextWithGemini(
            alertSentenceEn,
            parsed.data.targetLanguage
          );
          translationProvider = isSarvamConfigured()
            ? 'Gemini Flash Lite (Mayura fallback)'
            : 'Gemini Flash Lite (set SARVAM_API_KEY for Mayura)';
        }
      }

      res.json({
        hazards,
        primaryHazard,
        unclear: isUnclear,
        unclearReason: raw.unclearReason || undefined,
        alertSentenceEn,
        alertSentenceTranslated,
        targetLanguage: parsed.data.targetLanguage,
        safetyReminder: PATH_ALERT_CANE_SAFETY_RULE,
        shouldSpeak: Boolean(alertSentenceEn),
        latencyMs: Date.now() - startedAt,
        providers: {
          vision: raw.visionProvider,
          translation: translationProvider,
        },
        warnings,
      });
    } catch (err) {
      const formatted = formatGeminiError(err, 'path hazard analysis');
      console.error(`[/api/path-alert/analyze] HTTP ${formatted.status}:`, err instanceof Error ? err.message : err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/scan/explain', async (req, res) => {
    const parsed = explainRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid extraction data for explanation.' });
      return;
    }

    if (shouldRejectAsUnclear(parsed.data.extraction)) {
      res.status(400).json({ error: 'Cannot elaborate on an unclear capture. Please take a clearer photo first.' });
      return;
    }

    try {
      const matchedKnowledge = retrieveTransitKnowledge({
        text: [parsed.data.extraction.originalText, ...parsed.data.extraction.detectedLines].join(' '),
        category: parsed.data.extraction.category,
        symbols: parsed.data.extraction.symbols,
        limit: 3,
      });
      const result = await resolveInterpretationAndTranslation({
        extraction: parsed.data.extraction,
        targetLanguage: parsed.data.targetLanguage,
        detailed: true,
        knowledgeContext: formatKnowledgeContext(matchedKnowledge),
      });
      res.json({
        instructionEn: result.instructionEn,
        instructionTranslated: result.instructionTranslated,
        targetLanguage: parsed.data.targetLanguage,
        knowledgeHits: matchedKnowledge.map((k) => ({
          id: k.id,
          label: k.label,
          meaning: k.meaning,
        })),
        providers: {
          interpretation: result.interpretationProvider,
          translation: result.translationProvider,
        },
        warnings: result.warnings,
      });
    } catch (err) {
      const formatted = formatGeminiError(err, 'detailed explanation');
      console.error(`[/api/scan/explain] HTTP ${formatted.status}:`, err instanceof Error ? err.message : err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/translate', async (req, res) => {
    const parsed = translateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid translation request.' });
      return;
    }

    if (parsed.data.targetLanguage === parsed.data.sourceLanguage) {
      res.json({
        translatedText: parsed.data.text,
        provider: 'Original language',
        warnings: [],
      });
      return;
    }

    const warnings: string[] = [];
    if (isSarvamConfigured()) {
      try {
        const translatedText = await sarvamTranslateText(
          parsed.data.text,
          parsed.data.targetLanguage,
          parsed.data.sourceLanguage,
          parsed.data.mode
        );
        res.json({
          translatedText,
          provider: 'Sarvam Mayura v1',
          warnings,
        });
        return;
      } catch (err) {
        warnings.push(
          `Sarvam Mayura failed (${err instanceof Error ? err.message : 'network error'}). Used Gemini translation fallback.`
        );
      }
    }

    try {
      const translatedText = await translateTextWithGemini(parsed.data.text, parsed.data.targetLanguage);
      res.json({
        translatedText,
        provider: isSarvamConfigured()
          ? 'Gemini Flash Lite (Mayura fallback)'
          : 'Gemini Flash Lite (set SARVAM_API_KEY for Mayura)',
        warnings,
      });
    } catch (err) {
      const formatted = formatGeminiError(err, 'translation');
      console.error(`[/api/translate] HTTP ${formatted.status}:`, err instanceof Error ? err.message : err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/tts', async (req, res) => {
    const parsed = ttsRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid text-to-speech request.' });
      return;
    }

    if (!isSarvamConfigured()) {
      res.status(503).json({
        error: 'SARVAM_API_KEY is not configured. Browser speech synthesis can be used as a fallback.',
        code: 'SARVAM_NOT_CONFIGURED',
      });
      return;
    }

    try {
      const audio = await sarvamTextToSpeech(
        parsed.data.text,
        parsed.data.languageCode,
        clampSpeechRate(parsed.data.speechRate),
        parsed.data.speaker as BulbulSpeaker | undefined
      );
      res.json({
        audioBase64: audio.audioBase64,
        mimeType: audio.mimeType,
        provider: `Sarvam Bulbul v3 (${audio.speaker})`,
        speaker: audio.speaker,
        requestId: audio.requestId,
      });
    } catch (err) {
      console.error('[/api/tts] Error:', err instanceof Error ? err.message : err);
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Sarvam Bulbul audio synthesis failed.',
        code: 'SARVAM_TTS_ERROR',
      });
    }
  });

  // Live language verification runner (real Sarvam Mayura v1 + Bulbul v3 calls, never mocked)
  app.post('/api/language/test', async (req, res) => {
    const parsed = languageTestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid language test request.' });
      return;
    }
    const targetLanguage = parsed.data.languageCode as LanguageCode;
    const sampleSource = 'Platform 3 is to your right. Please confirm with station staff.';

    if (!isSarvamConfigured()) {
      res.status(503).json({
        error: 'SARVAM_API_KEY is not configured on the server. Live language tests require Sarvam API access.',
      });
      return;
    }

    let translatedText = sampleSource;
    let translationProvider = 'Native English';
    let translationLatencyMs = 0;
    let translationOk = targetLanguage === 'en-IN';
    let ttsProvider = 'Not run';
    let ttsLatencyMs = 0;
    let ttsAudioBytes = 0;
    let ttsOk = false;
    const errors: string[] = [];

    if (targetLanguage !== 'en-IN') {
      const tStart = Date.now();
      try {
        translatedText = await sarvamTranslateText(sampleSource, targetLanguage, 'en-IN', 'formal');
        translationLatencyMs = Date.now() - tStart;
        translationProvider = 'Sarvam Mayura v1';
        translationOk = true;
      } catch (err) {
        translationLatencyMs = Date.now() - tStart;
        translationProvider = 'Sarvam Mayura v1 (failed)';
        errors.push(err instanceof Error ? err.message : 'Translation failed.');
      }
    }

    const sStart = Date.now();
    try {
      const audio = await sarvamTextToSpeech(
        translatedText,
        targetLanguage,
        1.0,
        parsed.data.speaker as BulbulSpeaker | undefined
      );
      ttsLatencyMs = Date.now() - sStart;
      ttsProvider = `Sarvam Bulbul v3 (${audio.speaker})`;
      ttsAudioBytes = Math.floor((audio.audioBase64.length * 3) / 4);
      ttsOk = ttsAudioBytes > 500;
    } catch (err) {
      ttsLatencyMs = Date.now() - sStart;
      ttsProvider = 'Sarvam Bulbul v3 (failed)';
      errors.push(err instanceof Error ? err.message : 'Speech synthesis failed.');
    }

    res.json({
      languageCode: targetLanguage,
      sampleSource,
      translatedText,
      translationProvider,
      translationLatencyMs,
      translationOk,
      ttsProvider,
      ttsLatencyMs,
      ttsAudioBytes,
      ttsOk,
      error: errors.length > 0 ? errors.join(' | ') : undefined,
    });
  });

  app.post('/api/voice/transcribe', audioUpload.single('audio'), async (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'No audio recording received.' });
      return;
    }

    const mime = (req.file.mimetype || '').toLowerCase();
    const validAudio = ALLOWED_AUDIO_PREFIXES.some((prefix) => mime.startsWith(prefix));
    if (!validAudio) {
      res.status(400).json({ error: 'Unsupported audio format.' });
      return;
    }

    if (!isSarvamConfigured()) {
      res.status(503).json({
        error: 'SARVAM_API_KEY is not configured. Use browser voice input or the touch buttons below.',
        code: 'SARVAM_NOT_CONFIGURED',
      });
      return;
    }

    try {
      const langCandidate = typeof req.body?.languageCode === 'string' ? req.body.languageCode : undefined;
      const languageCode = languageEnum.safeParse(langCandidate).success
        ? (langCandidate as LanguageCode)
        : undefined;
      const result = await sarvamSpeechToText(
        req.file.buffer,
        req.file.mimetype,
        req.file.originalname || 'command.webm',
        languageCode
      );
      res.json({
        transcript: result.transcript,
        languageCode: result.languageCode,
        provider: 'Sarvam Saaras v4',
        requestId: result.requestId,
      });
    } catch (err) {
      console.error('[/api/voice/transcribe] Error:', err instanceof Error ? err.message : err);
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Sarvam Saaras transcription failed.',
      });
    }
  });

  app.post('/api/voice/converse', async (req, res) => {
    const parsed = voiceConverseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please ask a short question between 2 and 500 characters.' });
      return;
    }

    if (!isSarvamConfigured()) {
      res.status(503).json({
        error: 'SARVAM_API_KEY is not configured for live Sarvam voice replies.',
        code: 'SARVAM_NOT_CONFIGURED',
      });
      return;
    }

    try {
      const matchedKnowledge = retrieveTransitKnowledge({
        text: [parsed.data.question, parsed.data.activeContext ?? ''].join(' '),
        limit: 2,
      });
      const replyEn = await sarvamVoiceChat({
        question: parsed.data.question,
        targetLanguage: parsed.data.targetLanguage,
        activeContext: parsed.data.activeContext,
        knowledgeContext: formatKnowledgeContext(matchedKnowledge),
      });

      let replyTranslated = replyEn;
      let provider = 'Sarvam 105B';
      const warnings: string[] = [];

      if (parsed.data.targetLanguage !== 'en-IN') {
        try {
          replyTranslated = await sarvamTranslateText(replyEn, parsed.data.targetLanguage, 'en-IN');
          provider = 'Sarvam 105B + Mayura v1';
        } catch (err) {
          warnings.push(
            `Sarvam Mayura translation failed (${err instanceof Error ? err.message : 'network error'}).`
          );
          if (isGeminiConfigured()) {
            replyTranslated = await translateTextWithGemini(replyEn, parsed.data.targetLanguage);
            provider = 'Sarvam 105B + Gemini Translate fallback';
          }
        }
      }

      res.json({
        replyEn,
        replyTranslated,
        targetLanguage: parsed.data.targetLanguage,
        provider,
        warnings,
      });
    } catch (err) {
      console.error('[/api/voice/converse] Error:', err instanceof Error ? err.message : err);
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Sarvam voice assistant could not respond right now.',
      });
    }
  });

  app.post('/api/notice/analyze', noticeUpload.single('file'), async (req, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please upload a station notice PDF or image file.' });
      return;
    }

    const metaCheck = validateUploadMetadata({
      mimeType: file.mimetype,
      sizeBytes: file.size,
      maxBytes: MAX_IMAGE_BYTES,
      allowedTypes: ALLOWED_NOTICE_TYPES,
    });
    if (!metaCheck.valid) {
      res.status(400).json({ error: metaCheck.error });
      return;
    }

    const rawLang = typeof req.body?.targetLanguage === 'string' ? req.body.targetLanguage : 'en-IN';
    const targetLanguage: LanguageCode = languageEnum.safeParse(rawLang).success
      ? (rawLang as LanguageCode)
      : 'en-IN';

    const warnings: string[] = [];
    let docAiNote = '';
    let docAiExtractedText = '';
    const sarvamReady = isSarvamConfigured();

    if (sarvamReady) {
      try {
        const docJob = await sarvamSubmitDocumentParseJob(
          file.buffer,
          file.mimetype,
          file.originalname || 'notice.pdf',
          targetLanguage
        );
        docAiNote = docJob.note;
        if (docJob.extractedText?.trim()) {
          docAiExtractedText = docJob.extractedText.trim();
        }
      } catch (err) {
        warnings.push(
          `Sarvam Document AI was unavailable (${err instanceof Error ? err.message : 'error'}). Completed extraction with Gemini Document Reader.`
        );
      }
    }

    if (!docAiExtractedText && !isGeminiConfigured()) {
      res.status(503).json({
        error: 'Document reading service is not configured. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      let readable = true;
      let confidence: 'high' | 'medium' | 'low' = 'high';
      let rawText = docAiExtractedText;
      let title = 'Station Notice';
      let warningsAlert: string[] = [];
      let platformTimeDate = {
        platform: 'Not shown in photo',
        time: 'Not shown in photo',
        date: 'Not shown in photo',
      };
      let keyPoints: string[] = [];
      let simpleExplanationEn = '';
      let fallbackTranslated = '';
      let extractionProvider = docAiExtractedText
        ? 'Sarvam Document AI'
        : docAiNote
        ? `Gemini Document Reader · ${docAiNote}`
        : 'Gemini Document Reader (Flash Lite)';
      let explanationProvider = 'Gemini Flash Lite Summarizer';

      if (!docAiExtractedText) {
        const base64Data = file.buffer.toString('base64');
        const extracted = await extractStationNoticeWithGemini(
          base64Data,
          file.mimetype,
          sarvamReady ? 'en-IN' : targetLanguage
        );
        readable = extracted.readable;
        confidence = extracted.confidence;
        rawText = extracted.rawText;
        title = extracted.title;
        warningsAlert = extracted.warningsAlert;
        platformTimeDate = extracted.platformTimeDate;
        keyPoints = extracted.keyPoints;
        simpleExplanationEn = extracted.summaryEn;
        fallbackTranslated = extracted.summaryTranslated || '';
      }

      if (!readable || confidence === 'low' || !rawText.trim()) {
        const unclearMsg =
          'This notice could not be read reliably. Please upload a clearer, straight-on photo or digital PDF, or ask station staff for assistance.';
        let unclearTranslated = unclearMsg;
        let translationProvider = 'Not needed';

        if (targetLanguage !== 'en-IN') {
          if (sarvamReady) {
            try {
              unclearTranslated = await sarvamTranslateText(unclearMsg, targetLanguage, 'en-IN');
              translationProvider = 'Sarvam Mayura v1';
            } catch {
              if (isGeminiConfigured()) {
                unclearTranslated = await translateTextWithGemini(unclearMsg, targetLanguage);
                translationProvider = 'Gemini Flash Lite (Mayura fallback)';
              }
            }
          } else if (isGeminiConfigured()) {
            unclearTranslated = await translateTextWithGemini(unclearMsg, targetLanguage);
            translationProvider = 'Gemini Flash Lite (set SARVAM_API_KEY for Mayura)';
          }
        }

        res.json({
          readable: false,
          confidence: 'low',
          rawText,
          fullExtractedText: rawText,
          title: 'Unreadable Notice',
          warningsAlert: [],
          platformTimeDate: {
            platform: 'Not shown in photo',
            time: 'Not shown in photo',
            date: 'Not shown in photo',
          },
          keyPoints: [],
          summaryEn: unclearMsg,
          summaryTranslated: unclearTranslated,
          simpleExplanationEn: unclearMsg,
          simpleExplanationTranslated: unclearTranslated,
          targetLanguage,
          safetyNote: buildSafetyNote('unclear', 'low'),
          sourceDisclaimer: 'Read from your photo, not live information.',
          providers: {
            extraction: extractionProvider,
            explanation: 'Uncertainty Safety Gate',
            translation: translationProvider,
          },
          warnings,
        });
        return;
      }

      // Use Sarvam 105B notice structurer when configured so warnings appear first and platform/time/date match verbatim OCR
      if (sarvamReady && rawText.trim()) {
        try {
          const structured = await sarvamStructureNoticeText(rawText);
          title = structured.title || title;
          warningsAlert = structured.warningsAlert.length > 0 ? structured.warningsAlert : warningsAlert;
          platformTimeDate = structured.platformTimeDate;
          keyPoints = structured.keyPoints.length > 0 ? structured.keyPoints : keyPoints;
          simpleExplanationEn = structured.simpleExplanationEn;
          explanationProvider = 'Sarvam 105B Notice Structurer';
          if (docAiExtractedText) {
            extractionProvider = 'Sarvam Document AI';
          } else if (docAiNote) {
            extractionProvider = `Gemini Document Reader · ${docAiNote}`;
          }
        } catch (err) {
          warnings.push(
            `Sarvam 105B structuring skipped (${err instanceof Error ? err.message : 'fallback'}). Used Gemini summary.`
          );
          if (!simpleExplanationEn && isGeminiConfigured()) {
            const base64Data = file.buffer.toString('base64');
            const geminiExtracted = await extractStationNoticeWithGemini(base64Data, file.mimetype, 'en-IN');
            title = geminiExtracted.title;
            warningsAlert = geminiExtracted.warningsAlert;
            platformTimeDate = geminiExtracted.platformTimeDate;
            keyPoints = geminiExtracted.keyPoints;
            simpleExplanationEn = geminiExtracted.summaryEn;
          }
        }
      }

      let simpleExplanationTranslated = simpleExplanationEn;
      let localizedWarningsAlert = warningsAlert;
      let translationProvider = 'Not needed';

      if (targetLanguage !== 'en-IN') {
        if (sarvamReady) {
          try {
            simpleExplanationTranslated = await sarvamTranslateText(simpleExplanationEn, targetLanguage, 'en-IN');
            if (warningsAlert.length > 0) {
              localizedWarningsAlert = await Promise.all(
                warningsAlert.slice(0, 3).map((item) => sarvamTranslateText(item, targetLanguage, 'en-IN'))
              );
            }
            translationProvider = 'Sarvam Mayura v1';
          } catch (err) {
            warnings.push(
              `Sarvam Mayura failed (${err instanceof Error ? err.message : 'error'}). Used Gemini translation fallback.`
            );
          }
        }
        if (translationProvider === 'Not needed') {
          if (fallbackTranslated) {
            simpleExplanationTranslated = fallbackTranslated;
          } else if (isGeminiConfigured()) {
            simpleExplanationTranslated = await translateTextWithGemini(simpleExplanationEn, targetLanguage);
          }
          if (warningsAlert.length > 0 && isGeminiConfigured()) {
            try {
              localizedWarningsAlert = await Promise.all(
                warningsAlert.slice(0, 3).map((item) => translateTextWithGemini(item, targetLanguage))
              );
            } catch {
              // Keep English warnings if per-item fallback fails
            }
          }
          translationProvider = sarvamReady
            ? 'Gemini Flash Lite (Mayura fallback)'
            : 'Gemini Flash Lite (set SARVAM_API_KEY for Mayura)';
        }
      }

      res.json({
        readable: true,
        confidence,
        rawText,
        fullExtractedText: rawText,
        title,
        warningsAlert: localizedWarningsAlert,
        platformTimeDate,
        keyPoints,
        summaryEn: simpleExplanationEn,
        summaryTranslated: simpleExplanationTranslated,
        simpleExplanationEn,
        simpleExplanationTranslated,
        targetLanguage,
        safetyNote: 'Confirm train schedules, platform changes, and delays with official station announcements before boarding.',
        sourceDisclaimer: 'Read from your photo, not live information.',
        providers: {
          extraction: extractionProvider,
          explanation: explanationProvider,
          translation: translationProvider,
        },
        warnings,
      });
    } catch (err) {
      const formatted = formatGeminiError(err, 'station notice analysis');
      console.error(`[/api/notice/analyze] HTTP ${formatted.status}:`, err instanceof Error ? err.message : err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MoveSight server running on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start MoveSight server:', err);
  process.exit(1);
});
