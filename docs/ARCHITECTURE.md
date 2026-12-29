# MoveSight Architecture

This document describes the verified technical architecture of **MoveSight** as implemented in the repository (`server.ts`, `server/`, `src/`, and Firestore configuration).

---

## 1. High-Level Separation of Concerns

MoveSight enforces a strict security and reliability boundary between the **Browser Client** (`src/`) and the **Express Proxy Server** (`server.ts` + `server/`):

- **Browser Client (React 19 SPA):**
  - Captures camera frames (`getUserMedia`), uploaded photos, PDF notices, and microphone audio (`MediaRecorder`).
  - Runs fast client-side image quality evaluation and contrast preprocessing (`src/utils/imagePreprocessing.ts`) before transmitting payloads.
  - Manages accessibility state (`Large Text Mode`, `High-Contrast Boost`, `Auto-Speak`, `Pause animations`), playback lifecycle (`src/lib/speech.ts`), and consent-gated Firebase Auth + Firestore history (`src/lib/firebase.ts`).
  - **Never** accesses `GEMINI_API_KEY` or `SARVAM_API_KEY`.
- **Express Backend (`server.ts`):**
  - Serves `/api/*` endpoints protected by Zod input validation, binary upload checks, security HTTP headers, and per-IP fixed-window rate limiting (`server/rateLimit.ts`).
  - Coordinates Vision OCR (`server/geminiVision.ts`), deterministic Uncertainty Safety Checks & Transit Knowledge RAG (`src/utils/movesightLogic.ts`, `src/data/transitKnowledge.ts`), and Sarvam AI endpoints (`server/sarvamClient.ts`).
  - In development, mounts Vite middleware (`createViteServer`). In production (`NODE_ENV=production`), serves the built static SPA from `dist/`.

---

## 2. Client Module Architecture (`src/`)

| File / Directory | Responsibility |
| --- | --- |
| `src/App.tsx` | Top-level application state, section router (`home`, `dashboard`, `scan`, `upload`, `results`, `voice`, `languages`, `notice`, `history`, `about`, `settings`), Firebase Auth listener, Firestore preference/scan/feedback handlers, voice command dispatcher, sticky 3-zone header, mobile bottom navigation sheet, and global accessibility bar. |
| `src/types/movesight.ts` | Shared TypeScript contracts for `LanguageCode` (8 codes), `BulbulSpeaker` (7 IDs), `ExtractionResult`, `ScanAnalysisResponse`, `NoticeAnalysisResponse`, `SavedScanRecord`, `VoiceCommandAction`, and `BackendCapabilities`. |
| `src/utils/movesightLogic.ts` | Deterministic shared helpers used on both client and server: `SUPPORTED_LANGUAGES`, `BULBUL_SPEAKERS`, `shouldRejectAsUnclear`, `detectLanguageFromText`, `parseVoiceCommand`, `validateUploadMetadata`, `validateImageBufferSignature`, `buildSafetyNote`, `clampSpeechRate`, `truncateForFirestore`, and `stripMarkdownForSpeech`. |
| `src/utils/pathAlertLogic.ts` | Hazard taxonomy, priority ranking (open drains/holes/drop-offs/vehicles first), safe uncertainty fallback (`Possible obstacle ahead`), localized alert formatting, and 5-second repeat cooldown helper. |
| `src/utils/fontLoader.ts` | Dynamic `lang`/`dir` document synchronization and on-demand Noto script font loading. |
| `src/utils/imagePreprocessing.ts` | Pure RGBA quality analytics (`computeResizeDimensions`, `analyzeRgbaImageMetrics`, `applyContrastStretchToRgba`) + browser canvas pipeline (`preprocessSignImageDataUrl`). |
| `src/data/transitKnowledge.ts` | 13 verified Indian railway & metro symbol rules (`TRANSIT_KNOWLEDGE_BASE`) plus keyword/category retrieval (`retrieveTransitKnowledge`, `formatKnowledgeContext`). |
| `src/data/sampleAssets.ts` | Built-in sample station sign photographs and illustrated transit backdrops under `src/assets/images/`. |
| `src/lib/speech.ts` | Singleton `MoveSightSpeechController` calling `POST /api/tts`, decoding 24 kHz WAV base64 audio, driving an `AudioContext` `AnalyserNode` for real-time bar levels, and falling back to browser `window.speechSynthesis` on failure/unavailable states. |
| `src/lib/firebase.ts` | Initializes Firebase App, Google Auth (`GoogleAuthProvider`), and Firestore (`ai-studio-a959742c-ae74-4279-bf25-eb4dcd6dafbf`), plus structured `handleFirestoreError` logging. |
| `src/components/*` | Modular views (`HomeView`, `DashboardView`, `ScanCameraView`, `ImageUploadView`, `ResultsView`, `LanguageCentreView`, `VoiceAssistantView`, `NoticeReaderView`, `HistoryView`, `AboutView`, `SettingsView`), reusable `SymbolExplainerPanel`, `SarvamVoiceDock`, `VoiceWaveform`, `TransitBackdrop`, `TransitPageHeader`, and `ErrorBoundary`. |

---

## 3. Core Processing Pipelines

### 3.1 Station Sign Scan Pipeline (`POST /api/scan/analyze`)
1. **Client Capture & Preprocessing:** User captures a `1280×720` frame or drops a `JPG`/`PNG`/`WebP` file (`<= 8 MB`). `preprocessSignImageDataUrl` caps the longest edge at `1600px`, checks luminance (`meanLuminance`), contrast spread (`contrastStdDev`), and edge sharpness (`edgeEnergy`), stretches low-contrast images in-place while preserving warning sign colors, and attaches a `qualityWarning` if dark/soft.
2. **Server Validation:** `server.ts` validates base64 length via Zod, checks byte size (`<= 8 MB`), and verifies magic bytes (`FF D8 FF`, `89 50 4E 47`, or `RIFF...WEBP`).
3. **Vision OCR (`extractSignWithVision`):** Calls Gemini `gemini-3.5-flash-lite` via `ai.interactions.create` (`store: false`, `thinking_level: 'minimal'`) with a strict JSON response schema to extract `readable`, `confidence`, `category`, `originalText`, `detectedLines`, `arrows`, `symbols`, and `blurOrQualityIssue`.
4. **Uncertainty Safety Gate (`shouldRejectAsUnclear`):** Rejects any capture where `!readable`, `confidence === 'low'`, or neither text (`>= 2` chars) nor arrows/symbols exist. Returns `isUnclear: true` with a safe recapture instruction (translated to `targetLanguage` via `mayura:v1` or Gemini fallback).
5. **Transit Knowledge Retrieval (`retrieveTransitKnowledge`):** Matches up to 3 relevant railway/metro symbol entries to supply grounded factual context.
6. **Interpretation & Translation (`resolveInterpretationAndTranslation`):**
   - If `SARVAM_API_KEY` is configured: sends extracted JSON + knowledge context to `sarvam-105b` (`/v1/chat/completions`, `temperature: 0.2`, `reasoning_effort: null`). Falls back to `interpretExtractionWithGemini` on error.
   - If `targetLanguage !== 'en-IN'`: translates via `mayura:v1` (`/translate`), falling back to `translateTextWithGemini` on error.
7. **Audio Playback (`POST /api/tts`):** Frontend requests `bulbul:v3` 24 kHz WAV synthesis (`speaker` chosen by user or language default) or falls back to browser speech synthesis.

### 3.2 Station Notice Reader Pipeline (`POST /api/notice/analyze`)
1. Accepts `multipart/form-data` (`file` up to `8 MB`, `application/pdf` or `JPG`/`PNG`/`WebP`).
2. When `SARVAM_API_KEY` is set, submits an async parse job to `POST https://api.sarvam.ai/doc-ai/v1/job/parse` and records the returned `job_id` or immediate text.
3. Concurrently runs `extractStationNoticeWithGemini` (`gemini-3.5-flash-lite`) for immediate synchronous extraction (`title`, `rawText`, `keyPoints`, `summaryEn`) and uncertainty checking.
4. Translates `summaryEn` into `targetLanguage` via `mayura:v1` (with Gemini fallback).

### 3.3 Voice Studio Pipeline (`VoiceAssistantView.tsx`)
1. Captures microphone audio via `MediaRecorder` and uploads to `POST /api/voice/transcribe` (`saaras:v4`), falling back to browser `SpeechRecognition` when Saaras or `MediaRecorder` is unavailable.
2. Runs `parseVoiceCommand(transcript)` locally for deterministic navigation/playback commands across all 8 languages (`stop`, `repeat`, `explain`, `read result`, `change language`, screen routes).
3. Routes natural-language questions (`intent === 'unknown'`) to `POST /api/voice/converse`, grounding `sarvam-105b` in the currently active scan/notice context + up to 2 `TRANSIT_KNOWLEDGE_BASE` entries, translating via `mayura:v1`, and speaking via `bulbul:v3`.

---

## 4. Rate Limiting & HTTP Hardening

`server/rateLimit.ts` implements an in-memory fixed-window rate limiter (`60_000 ms` window, pruning when `store.size >= 500`) applied via Express middleware using `X-Forwarded-For` / `req.ip` (`app.set('trust proxy', 1)`):
- `scanLimiter` (`25 req/min`): `/api/scan`, `/api/notice`
- `voiceLimiter` (`40 req/min`): `/api/tts`, `/api/translate`, `/api/voice`
- `diagLimiter` (`20 req/min`): `/api/language/test`

Global response headers set on every route:
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(self), microphone=(self)`

---

## 5. Firebase Authentication & Firestore Schema

- **Project:** `subtle-coral-mdrm3` | **Database ID:** `ai-studio-a959742c-ae74-4279-bf25-eb4dcd6dafbf`
- **Collections:**
  - `/users/{userId}` — Private commuter preferences (`uid`, `displayName`, `language`, `speechRate`, `autoSpeak`, `highContrast`, `largeText`, `saveHistoryConsent`, `updatedAt`). Note: `preferredSpeaker` and `animationsPaused` are stored in browser `localStorage` so cloud user documents remain schema-compatible with `firestore.rules`.
  - `/scans/{scanId}` — Consent-saved text-only scan records (`sourceType`, `category`, `confidence`, `originalText`, `instructionEn`, `instructionTranslated`, `targetLanguage`, `arrows`, `symbols`, `providerSummary`, `createdAt`). **Raw images are never persisted.** Updates are denied (`allow update: if false`).
  - `/feedback/{feedbackId}` — User issue reports across 7 categories (`recognition`, `translation`, `pronunciation`, `unclear`, `audio`, `accessibility`, `general`). Updates are denied (`allow update: if false`).
- **Rule Enforcement (`firestore.rules`):** Global default-deny (`allow read, write: if false`), verified Google email (`request.auth.token.email_verified == true`) required for all creates/updates/deletes, strict field allow-lists (`hasOnly`), string length limits, and `isValidLanguage()` covering all **8** language codes.
- **Blueprint Metadata Sync:** `firebase-blueprint.json` is aligned with `firestore.rules` across all **8** language codes (`en-IN`, `hi-IN`, `te-IN`, `ta-IN`, `kn-IN`, `ml-IN`, `bn-IN`, `mr-IN`) and all **7** feedback categories.
