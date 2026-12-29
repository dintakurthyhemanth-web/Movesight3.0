import {
  clampSpeechRate,
  getLanguageOption,
  isSupportedSpeaker,
  stripMarkdownForSpeech,
} from '../src/utils/movesightLogic.ts';
import type {
  BulbulSpeaker,
  ExtractionResult,
  LanguageCode,
  NoticePlatformTimeDate,
} from '../src/types/movesight.ts';

const SARVAM_BASE_URL = 'https://api.sarvam.ai';
const DEFAULT_TIMEOUT_MS = 18000;

export function isSarvamConfigured(): boolean {
  const key = process.env.SARVAM_API_KEY?.trim();
  return Boolean(key && key.length > 5 && key !== 'MY_SARVAM_API_KEY');
}

function getSarvamKey(): string {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key || key === 'MY_SARVAM_API_KEY') {
    throw new Error('SARVAM_API_KEY is not configured on the server.');
  }
  return key;
}

const TRANSIENT_HTTP_STATUSES = new Set([502, 503, 504]);

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  retries = 1
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { ...init, signal: controller.signal });
      if (!TRANSIENT_HTTP_STATUSES.has(response.status) || attempt === retries) {
        return response;
      }
      lastError = new Error(`Transient HTTP ${response.status} from Sarvam API.`);
    } catch (err) {
      lastError = err;
      if (attempt === retries) {
        throw err;
      }
    } finally {
      clearTimeout(timer);
    }
    await new Promise((resolve) => setTimeout(resolve, 450 * (attempt + 1)));
  }
  throw lastError instanceof Error ? lastError : new Error('Sarvam API request failed.');
}

export async function sarvamInterpretExtraction(
  extraction: ExtractionResult,
  detailed = false,
  knowledgeContext?: string
): Promise<string> {
  const key = getSarvamKey();
  const systemPrompt = detailed
    ? [
        'You are MoveSight, a voice-first companion for blind and visually impaired commuters.',
        'Explain the already-extracted sign text and symbols clearly in 3 to 4 short spoken sentences.',
        'NEVER invent text, numbers, directions, exits, or hazards not present in the extracted data.',
        'If verified transit symbol context is provided, use it only to clarify standard symbol meanings without adding fake directions or platform numbers.',
        'If any detail is missing or uncertain, say so plainly.',
        'End with a reminder to check carefully and verify with station announcements, tactile paving, or staff.',
      ].join(' ')
    : [
        'You are MoveSight, a voice-first companion for blind and visually impaired commuters.',
        'Put the short spoken summary FIRST in 1 to 2 plain sentences strictly from the recognized text, symbols, and arrows.',
        'Example style: "Exit sign seen. Arrow points left. Please check before moving."',
        'Preserve exact station names, train numbers, gate letters, and platform numbers.',
        'NEVER invent missing words, distances, platform numbers, or directions.',
        'Do not use markdown, bullets, or filler phrases.',
      ].join(' ');

  const userContent = JSON.stringify({
    category: extraction.category,
    confidence: extraction.confidence,
    originalText: extraction.originalText,
    detectedLines: extraction.detectedLines,
    detectedSignTypes: extraction.detectedSignTypes,
    arrows: extraction.arrows,
    symbols: extraction.symbols,
    qualityNote: extraction.blurOrQualityIssue,
    verifiedKnowledgeReference: knowledgeContext?.trim() || undefined,
  });

  const res = await fetchWithTimeout(`${SARVAM_BASE_URL}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'api-subscription-key': key,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'sarvam-105b',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Extracted visual information: ${userContent}` },
      ],
      temperature: 0.2,
      max_tokens: 512,
      reasoning_effort: null,
      stream: false,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Sarvam 105B returned HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = stripMarkdownForSpeech(data.choices?.[0]?.message?.content ?? '');
  if (!content) {
    throw new Error('Sarvam 105B returned an empty interpretation.');
  }
  return content;
}

export async function sarvamStructureNoticeText(rawText: string): Promise<{
  title: string;
  warningsAlert: string[];
  platformTimeDate: NoticePlatformTimeDate;
  simpleExplanationEn: string;
  keyPoints: string[];
}> {
  const key = getSarvamKey();
  const systemPrompt = [
    'You are MoveSight Station Notice Structurer for blind and low-vision commuters.',
    'Given verbatim OCR text from a printed railway or metro notice photo, return strictly valid JSON (no markdown fences) with keys:',
    '"title" (string),',
    '"warningsAlert" (array of strings: urgent warnings, cancellations, safety alerts, or delays stated in the notice; empty array if none),',
    '"platformTimeDate" (object with "platform", "time", "date" strings—use exact values from the text or "Not shown in photo" when missing),',
    '"keyPoints" (array of up to 6 short factual bullet strings),',
    '"simpleExplanationEn" (2 to 4 short plain spoken sentences with warnings FIRST, then platform/time/date, then key action; no markdown; never invent unseen details).',
  ].join(' ');

  const res = await fetchWithTimeout(`${SARVAM_BASE_URL}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'api-subscription-key': key,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'sarvam-105b',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Notice text:\n${rawText.slice(0, 3500)}` },
      ],
      temperature: 0.1,
      max_tokens: 650,
      reasoning_effort: null,
      stream: false,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Sarvam 105B notice structuring returned HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawContent = (data.choices?.[0]?.message?.content ?? '').trim();
  const jsonText = rawContent
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  const parsed = JSON.parse(jsonText) as Partial<{
    title: string;
    warningsAlert: string[];
    platformTimeDate: Partial<NoticePlatformTimeDate>;
    keyPoints: string[];
    simpleExplanationEn: string;
  }>;

  const simpleExplanationEn = stripMarkdownForSpeech(String(parsed.simpleExplanationEn ?? ''));
  if (!simpleExplanationEn) {
    throw new Error('Sarvam 105B returned empty simple explanation for notice.');
  }

  return {
    title: String(parsed.title ?? 'Station Notice').trim().slice(0, 160),
    warningsAlert: Array.isArray(parsed.warningsAlert)
      ? parsed.warningsAlert.map((s) => stripMarkdownForSpeech(String(s))).filter(Boolean).slice(0, 6)
      : [],
    platformTimeDate: {
      platform: String(parsed.platformTimeDate?.platform ?? '').trim() || 'Not shown in photo',
      time: String(parsed.platformTimeDate?.time ?? '').trim() || 'Not shown in photo',
      date: String(parsed.platformTimeDate?.date ?? '').trim() || 'Not shown in photo',
    },
    keyPoints: Array.isArray(parsed.keyPoints)
      ? parsed.keyPoints.map((s) => stripMarkdownForSpeech(String(s))).filter(Boolean).slice(0, 6)
      : [],
    simpleExplanationEn: simpleExplanationEn.slice(0, 1200),
  };
}

export async function sarvamVoiceChat(params: {
  question: string;
  targetLanguage: LanguageCode;
  activeContext?: string;
  knowledgeContext?: string;
}): Promise<string> {
  const key = getSarvamKey();
  const langLabel = getLanguageOption(params.targetLanguage).label;
  const systemPrompt = [
    'You are MoveSight, a calm, friendly voice accessibility assistant for blind and visually impaired transit commuters.',
    'Answer the commuter in 2 short, clear spoken sentences without markdown, bullets, emojis, or symbols.',
    'If active sign or station notice context is provided, answer strictly from that context.',
    'Preserve exact station names, platform numbers, gate letters, and train numbers.',
    'NEVER invent platform numbers, arrows, train times, exits, or hazards that are not present in the context.',
    'If asked about a general railway/metro symbol or sign, use the verified knowledge reference when provided.',
    'Always keep safety in mind: remind users briefly to confirm with station announcements or staff when asking about physical navigation.',
    params.targetLanguage === 'en-IN'
      ? 'Respond in clear Indian English.'
      : `Respond in clear English first so it can be translated accurately into ${langLabel}.`,
  ].join(' ');

  const sections: string[] = [];
  if (params.activeContext?.trim()) {
    sections.push(`Active station context:\n${params.activeContext.trim().slice(0, 1500)}`);
  } else {
    sections.push('No sign or notice has been scanned yet.');
  }
  if (params.knowledgeContext?.trim()) {
    sections.push(`Verified transit terminology reference:\n${params.knowledgeContext.trim().slice(0, 900)}`);
  }
  sections.push(`Commuter question: ${params.question.trim().slice(0, 400)}`);
  const userMessage = sections.join('\n\n');

  const res = await fetchWithTimeout(`${SARVAM_BASE_URL}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'api-subscription-key': key,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'sarvam-105b',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.25,
      max_tokens: 420,
      reasoning_effort: null,
      stream: false,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Sarvam 105B voice chat returned HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = stripMarkdownForSpeech(data.choices?.[0]?.message?.content ?? '');
  if (!content) {
    throw new Error('Sarvam 105B returned an empty voice reply.');
  }
  return content;
}

export async function sarvamTranslateText(
  text: string,
  targetLanguage: LanguageCode,
  sourceLanguage: LanguageCode | 'auto' = 'en-IN',
  mode: 'formal' | 'modern-colloquial' | 'classic-colloquial' | 'code-mixed' = 'formal'
): Promise<string> {
  if ((sourceLanguage !== 'auto' && targetLanguage === sourceLanguage) || !text.trim()) {
    return text.trim();
  }
  const key = getSarvamKey();
  const payloadText = text.trim().slice(0, 950);

  const res = await fetchWithTimeout(`${SARVAM_BASE_URL}/translate`, {
    method: 'POST',
    headers: {
      'api-subscription-key': key,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      input: payloadText,
      source_language_code: sourceLanguage,
      target_language_code: targetLanguage,
      model: 'mayura:v1',
      mode,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Sarvam Mayura returned HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as { translated_text?: string };
  if (!data.translated_text?.trim()) {
    throw new Error('Sarvam Mayura returned empty translated text.');
  }
  return data.translated_text.trim();
}

export async function sarvamTextToSpeech(
  text: string,
  languageCode: LanguageCode,
  speechRate = 1.0,
  speakerOverride?: BulbulSpeaker
): Promise<{ audioBase64: string; mimeType: string; requestId?: string; speaker: string }> {
  const key = getSarvamKey();
  const langOption = getLanguageOption(languageCode);
  const chosenSpeaker: BulbulSpeaker =
    speakerOverride && isSupportedSpeaker(speakerOverride) ? speakerOverride : langOption.bulbulSpeaker;
  const cleanText = text.trim().slice(0, 2400);
  if (!cleanText) {
    throw new Error('No text provided for speech synthesis.');
  }

  const res = await fetchWithTimeout(`${SARVAM_BASE_URL}/text-to-speech`, {
    method: 'POST',
    headers: {
      'api-subscription-key': key,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text: cleanText,
      target_language_code: langOption.code,
      model: 'bulbul:v3',
      speaker: chosenSpeaker,
      pace: clampSpeechRate(speechRate),
      speech_sample_rate: 24000,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Sarvam Bulbul returned HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as { request_id?: string; audios?: string[] };
  const audioBase64 = data.audios?.[0];
  if (!audioBase64) {
    throw new Error('Sarvam Bulbul did not return any audio bytes.');
  }
  return {
    audioBase64,
    mimeType: 'audio/wav',
    requestId: data.request_id,
    speaker: chosenSpeaker,
  };
}

export async function sarvamSpeechToText(
  buffer: Buffer,
  mimeType: string,
  filename: string,
  languageCode?: LanguageCode
): Promise<{ transcript: string; languageCode: string; requestId?: string }> {
  const key = getSarvamKey();
  const form = new FormData();
  const safeBytes = new Uint8Array(buffer);
  const blob = new Blob([safeBytes], { type: mimeType || 'audio/webm' });
  form.append('file', blob, filename || 'command.webm');
  form.append('model', 'saaras:v4');
  if (languageCode) {
    form.append('language_code', languageCode);
  }

  const res = await fetchWithTimeout(`${SARVAM_BASE_URL}/speech-to-text`, {
    method: 'POST',
    headers: {
      'api-subscription-key': key,
    },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Sarvam Saaras returned HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as {
    transcript?: string;
    language_code?: string;
    request_id?: string;
  };
  return {
    transcript: (data.transcript ?? '').trim(),
    languageCode: data.language_code ?? 'unknown',
    requestId: data.request_id,
  };
}

/**
 * Submits a Sarvam Document AI parse job (`POST /doc-ai/v1/job/parse`),
 * polls `GET /doc-ai/v1/job/{job_id}/status` within a bounded 10s budget,
 * and fetches `GET /doc-ai/v1/job/{job_id}/results` when ready.
 */
export async function sarvamSubmitDocumentParseJob(
  buffer: Buffer,
  mimeType: string,
  filename: string,
  languageCode: LanguageCode = 'en-IN'
): Promise<{ submitted: boolean; jobId?: string; extractedText?: string; note: string }> {
  const key = getSarvamKey();
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(buffer)], { type: mimeType }), filename || 'notice.pdf');
  form.append('language', languageCode);
  form.append('output_format', 'md');

  const res = await fetchWithTimeout(
    `${SARVAM_BASE_URL}/doc-ai/v1/job/parse`,
    {
      method: 'POST',
      headers: {
        'api-subscription-key': key,
      },
      body: form,
    },
    10000
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Sarvam Document AI returned HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as {
    job_id?: string;
    id?: string;
    text?: string;
    markdown?: string;
    output?: { markdown?: string; text?: string };
  };
  const immediateText = data.markdown ?? data.text ?? data.output?.markdown ?? data.output?.text;
  if (immediateText?.trim()) {
    return {
      submitted: true,
      jobId: data.job_id ?? data.id,
      extractedText: immediateText.trim(),
      note: 'Parsed directly by Sarvam Document AI.',
    };
  }

  const jobId = data.job_id ?? data.id;
  if (!jobId) {
    return {
      submitted: true,
      note: 'Sarvam Document AI job submitted without job ID.',
    };
  }

  // Bounded polling (~9s max) for status completion before fetching results
  const deadline = Date.now() + 9000;
  let terminalState = '';
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const statusRes = await fetchWithTimeout(
      `${SARVAM_BASE_URL}/doc-ai/v1/job/${encodeURIComponent(jobId)}/status`,
      {
        method: 'GET',
        headers: { 'api-subscription-key': key },
      },
      4000,
      0
    );
    if (!statusRes.ok) break;
    const statusJson = (await statusRes.json()) as {
      job_state?: string;
      status?: string;
    };
    const state = String(statusJson.job_state ?? statusJson.status ?? '').toLowerCase();
    if (state === 'completed' || state === 'partiallycompleted' || state === 'succeeded') {
      terminalState = state;
      break;
    }
    if (state === 'failed' || state === 'cancelled') {
      terminalState = state;
      break;
    }
  }

  if (terminalState === 'completed' || terminalState === 'partiallycompleted' || terminalState === 'succeeded') {
    try {
      const resultsRes = await fetchWithTimeout(
        `${SARVAM_BASE_URL}/doc-ai/v1/job/${encodeURIComponent(jobId)}/results`,
        {
          method: 'GET',
          headers: { 'api-subscription-key': key },
        },
        5000,
        0
      );
      if (resultsRes.ok) {
        const contentType = (resultsRes.headers.get('content-type') || '').toLowerCase();
        if (contentType.includes('application/json')) {
          const resultJson = (await resultsRes.json()) as {
            markdown?: string;
            text?: string;
            output?: { markdown?: string; text?: string };
            content?: string;
          };
          const fetchedText =
            resultJson.markdown ??
            resultJson.text ??
            resultJson.output?.markdown ??
            resultJson.output?.text ??
            resultJson.content;
          if (fetchedText?.trim()) {
            return {
              submitted: true,
              jobId,
              extractedText: fetchedText.trim(),
              note: `Sarvam Document AI (${jobId})`,
            };
          }
        } else if (contentType.includes('text/')) {
          const plain = (await resultsRes.text()).trim();
          if (plain) {
            return {
              submitted: true,
              jobId,
              extractedText: plain,
              note: `Sarvam Document AI (${jobId})`,
            };
          }
        }
      }
    } catch {
      // Fall back smoothly to Gemini Document extraction if results endpoint returns archive or times out
    }
  }

  return {
    submitted: true,
    jobId,
    note: `Sarvam Document AI job ${terminalState || 'queued'} (${jobId}).`,
  };
}
