# MoveSight API & External Service Integrations

This document details every internal Express route (`server.ts`) and every external Sarvam AI / Google Gemini API call (`server/sarvamClient.ts`, `server/geminiVision.ts`).

---

## 1. Internal Express Proxy Routes (`/api/*`)

All routes run on the Express server (`PORT`, default `3000`) and enforce Zod schema validation plus JSON error responses.

### `GET /api/capabilities`
Returns server configuration status and active Sarvam/Gemini service flags without exposing API keys.

- **Rate Limit:** None
- **Response `200 OK`:**
```json
{
  "geminiVisionConfigured": true,
  "sarvamConfigured": true,
  "supportedLanguages": ["en-IN", "te-IN", "hi-IN", "ta-IN", "kn-IN", "ml-IN", "bn-IN", "mr-IN"],
  "supportedSpeakers": ["ishita", "priya", "shubh", "ritu", "simran", "kavya", "roopa"],
  "sarvamServices": {
    "interpretation105b": true,
    "ttsBulbul": true,
    "translateMayura": true,
    "sttSaaras": true,
    "documentAi": true
  }
}
```

---

### `POST /api/scan/analyze`
Extracts signage text/arrows/symbols from a base64 image, applies the Uncertainty Safety Gate, retrieves grounded transit knowledge, interprets via `sarvam-105b` (with Gemini fallback), and translates via `mayura:v1` (with Gemini fallback).

- **Rate Limit:** `25 req / min` (`scanLimiter`)
- **Request Body (`application/json`):**
  - `imageBase64` (`string`, length `40..12,000,000`, decoded size `<= 8 MB`, magic-byte verified)
  - `mimeType` (`"image/jpeg" | "image/png" | "image/webp"`)
  - `targetLanguage` (one of 8 `LanguageCode` values, default `"en-IN"`)
- **Response `200 OK`:** `ScanAnalysisResponse` (`extraction`, `instructionEn`, `instructionTranslated`, `targetLanguage`, `safetyNote`, `isUnclear`, `knowledgeHits`, `providers`, `warnings`)
- **Error Statuses:** `400` (invalid payload/type/header), `429` (rate limit / Gemini quota), `403` (invalid Gemini key), `502` (upstream AI error), `503` (`GEMINI_API_KEY` missing)

---

### `POST /api/scan/explain`
Produces a fuller 3–4 sentence explanation for an already-extracted clear sign. Blocks requests where `shouldRejectAsUnclear(extraction)` is true.

- **Rate Limit:** `25 req / min` (`scanLimiter`)
- **Request Body (`application/json`):** `{ extraction: ExtractionResult, targetLanguage: LanguageCode }`
- **Response `200 OK`:** `{ instructionEn, instructionTranslated, targetLanguage, knowledgeHits, providers, warnings }`

---

### `POST /api/translate`
Translates accessibility instructions across the 8 supported languages using `Sarvam Mayura v1` with automatic Gemini fallback.

- **Rate Limit:** `40 req / min` (`voiceLimiter`)
- **Request Body (`application/json`):**
  - `text` (`string`, `1..2000` chars)
  - `targetLanguage` (`LanguageCode`)
  - `sourceLanguage` (`LanguageCode | "auto"`, default `"en-IN"`)
  - `mode` (`"formal" | "modern-colloquial" | "classic-colloquial" | "code-mixed"`, default `"formal"`)
- **Response `200 OK`:** `{ translatedText, provider, warnings }`

---

### `POST /api/tts`
Synthesizes natural spoken audio (24 kHz WAV encoded as base64) via `Sarvam Bulbul v3`.

- **Rate Limit:** `40 req / min` (`voiceLimiter`)
- **Request Body (`application/json`):**
  - `text` (`string`, `1..2400` chars)
  - `languageCode` (`LanguageCode`, default `"en-IN"`)
  - `speechRate` (`number`, `0.7..1.5`, default `1.0`)
  - `speaker` (optional: `"ishita" | "priya" | "shubh" | "ritu" | "simran" | "kavya" | "roopa"`)
- **Response `200 OK`:** `{ audioBase64, mimeType: "audio/wav", provider, speaker, requestId }`
- **Error Statuses:** `400` (validation), `502` (`SARVAM_TTS_ERROR`), `503` (`SARVAM_NOT_CONFIGURED`)

---

### `POST /api/language/test`
Runs a live end-to-end verification test (`Mayura v1` translation + `Bulbul v3` WAV synthesis) for a selected language using `"Platform 3 is to your right. Please confirm with station staff."`.

- **Rate Limit:** `20 req / min` (`diagLimiter`)
- **Request Body (`application/json`):** `{ languageCode: LanguageCode, speaker?: BulbulSpeaker }`
- **Response `200 OK`:** `LanguageTestResult` (`languageCode`, `sampleSource`, `translatedText`, `translationProvider`, `translationLatencyMs`, `translationOk`, `ttsProvider`, `ttsLatencyMs`, `ttsAudioBytes`, `ttsOk`, `error?`)

---

### `POST /api/voice/transcribe`
Transcribes commuter speech recordings using `Sarvam Saaras v4`.

- **Rate Limit:** `40 req / min` (`voiceLimiter`)
- **Request Body (`multipart/form-data`):**
  - `audio` (file `<= 5 MB`; allowed MIME prefixes: `audio/webm`, `audio/wav`, `audio/mpeg`, `audio/mp4`, `audio/ogg`, `audio/x-wav`)
  - `languageCode` (optional `LanguageCode`)
- **Response `200 OK`:** `{ transcript, languageCode, provider: "Sarvam Saaras v4", requestId }`

---

### `POST /api/voice/converse`
Answers commuter voice or text follow-up questions grounded in active scan/notice context and up to 2 matched entries from `TRANSIT_KNOWLEDGE_BASE`.

- **Rate Limit:** `40 req / min` (`voiceLimiter`)
- **Request Body (`application/json`):** `{ question: string (2..500), targetLanguage: LanguageCode, activeContext?: string (<=1800) }`
- **Response `200 OK`:** `{ replyEn, replyTranslated, targetLanguage, provider, warnings }`

---

### `POST /api/notice/analyze`
Reads railway/metro PDF circulars or notice photos (`<= 8 MB`, `application/pdf`, `image/jpeg`, `image/png`, `image/webp`). Submits a `Sarvam Document AI` parse job when configured alongside synchronous `Gemini Document Reader` extraction, then translates the summary via `Mayura v1` (or Gemini fallback).

- **Rate Limit:** `25 req / min` (`scanLimiter`)
- **Request Body (`multipart/form-data`):** `file`, `targetLanguage` (default `"en-IN"`)
- **Response `200 OK`:** `NoticeAnalysisResponse` (`readable`, `confidence`, `rawText`, `title`, `keyPoints`, `summaryEn`, `summaryTranslated`, `targetLanguage`, `safetyNote`, `providers`, `warnings`)

---

### `POST /api/path-alert/analyze`
Inspects a transient walking-path camera frame or test photo for surface hazards (`pothole`, `broken road`, `open drain`, `step`, `kerb`, `water`, `mud`, `loose gravel`), slip/trip items (`banana peel`, `litter`, `stone`, `wire`), and obstacles (`pole`, `barrier`, `parked vehicle`, `animal`, `person`, `low branch`, or generic `obstacle`). Returns prioritized hazard JSON and a short localized caution sentence (never claims the path is clear; never persists frames).

- **Rate Limit:** `25 req / min` (`scanLimiter`)
- **Request Body (`application/json`):** `{ imageBase64: string, mimeType: "image/jpeg" | "image/png" | "image/webp", targetLanguage: LanguageCode }`
- **Response `200 OK`:** `PathAlertAnalysisResponse` (`hazards`, `primaryHazard`, `unclear`, `alertSentenceEn`, `alertSentenceTranslated`, `targetLanguage`, `safetyReminder`, `shouldSpeak`, `latencyMs`, `providers`, `warnings`)

---

## 2. External Sarvam AI REST Calls (`server/sarvamClient.ts`)

Base URL: `https://api.sarvam.ai` | Auth Header: `api-subscription-key: <SARVAM_API_KEY>`  
Resilience: `18,000 ms` request timeout (`12,000 ms` for Document AI) with 1 retry after backoff on HTTP `502`, `503`, or `504`.

| Function | Endpoint | Model & Key Parameters |
| --- | --- | --- |
| `sarvamInterpretExtraction` | `POST /v1/chat/completions` | `model: "sarvam-105b"`, `temperature: 0.2`, `max_tokens: 512`, `reasoning_effort: null`, `stream: false` |
| `sarvamVoiceChat` | `POST /v1/chat/completions` | `model: "sarvam-105b"`, `temperature: 0.25`, `max_tokens: 420`, `reasoning_effort: null`, `stream: false` |
| `sarvamTranslateText` | `POST /translate` | `model: "mayura:v1"`, `input` (`<= 950` chars), `source_language_code`, `target_language_code`, `mode` |
| `sarvamTextToSpeech` | `POST /text-to-speech` | `model: "bulbul:v3"`, `target_language_code`, `speaker` (7 verified IDs), `pace` (`0.7..1.5`), `speech_sample_rate: 24000` |
| `sarvamSpeechToText` | `POST /speech-to-text` | `multipart/form-data`: `file`, `model: "saaras:v4"`, optional `language_code` |
| `sarvamSubmitDocumentParseJob` | `POST /doc-ai/v1/job/parse` | `multipart/form-data`: `file`, `language` (returns `job_id` or immediate `markdown`/`text`) |

---

## 3. Google Gemini Vision & Document Calls (`server/geminiVision.ts`)

Uses the official `@google/genai` SDK (`ai.interactions.create`, `store: false`, `thinking_level: "minimal"`) with model ID **`gemini-3.5-flash-lite`**:

- `extractSignWithVision`: Structured JSON OCR extraction (`readable`, `confidence`, `category`, `originalText`, `detectedLines`, `arrows`, `symbols`, `blurOrQualityIssue`); optionally bundles `guidanceEn` & `guidanceTranslated` in one round-trip when `SARVAM_API_KEY` is unset.
- `extractStationNoticeWithGemini`: Structured PDF (`type: "document"`) or image (`type: "image"`) notice reader returning `title`, `rawText`, `keyPoints`, and `summaryEn`.
- `interpretExtractionWithGemini` & `translateTextWithGemini`: Server-side fallbacks when Sarvam 105B or Mayura v1 is unconfigured or returns a transient failure.
