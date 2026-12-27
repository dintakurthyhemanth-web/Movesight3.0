# MoveSight — Accessible AI Transit & Sign Reader

> **Turning signs into sound** — Making railway, metro, and bus terminal travel information more accessible through AI and Indian voice technology.

[![Target Event](https://img.shields.io/badge/Sarvam%20AI-Year--End%20Hackathon%202026-0F5C4A)](#8-sarvam-ai-integration-details)
[![Languages](https://img.shields.io/badge/Supported%20Languages-8%20(7%20Indian%20%2B%20English)-8A6420)](#9-supported-languages-matrix)
[![Stack](https://img.shields.io/badge/Stack-React%2019%20%C2%B7%20Express%20%C2%B7%20TypeScript-1F1B16)](#7-technology-stack)
[![Unit Tests](https://img.shields.io/badge/Unit%20Tests-14%2F14%20Passing-0F5C4A)](#15-testing--verification-summary)

---

## 1. Project Overview

**MoveSight** is an AI-powered multilingual accessibility web application built for **blind and visually impaired railway, metro, and bus commuters in India**.

When a commuter captures a station photograph, uploads an image, or submits a railway circular/PDF notice, MoveSight extracts readable text, directional arrows, and safety symbols, checks image clarity through a strict **no-guess safety gate**, retrieves verified Indian transit symbol meanings, and speaks clear instructions aloud in the commuter's preferred Indian language.

- **Hackathon:** Sarvam AI Year-End Hackathon 2026
- **Category:** AI-Powered Accessibility & Assistive Mobility Technology
- **Primary Objective:** Convert visual station signage and notices into calm, reliable, spoken guidance without exposing credentials or fabricating uncertain directions.

---

## 2. Problem Statement

Indian railway stations, metro concourses, and bus terminals rely heavily on visual communication that is often inaccessible to blind and low-vision passengers:

- **Overhead & platform boards** (`PLATFORM 3 →`, coach indicators, foot-over-bridge arrows)
- **Exit, entrance, lift, and accessibility routing signs** (`EXIT →`, `LIFT`, `DIVYANGJAN`)
- **Critical hazard warnings and stop signs** (`WARNING: MIND THE GAP`, `NO ENTRY / DO NOT CROSS`)
- **Printed paper notices and PDF circulars** (train delays, revised departure timings, gate reassignments)

Missing a single sign or arrow can cause missed trains, disorientation, or physical safety risks near stairwells and platform edges. Commuters are frequently forced to wait for bystanders to read basic navigation information.

---

## 3. Solution Overview & Safety Principle

MoveSight separates **visual reading** from **grounded transit explanation**, **regional translation**, and **Indian-accented speech synthesis**:

1. **Client Image Quality Check & Preprocessing** (`src/utils/imagePreprocessing.ts`) — Resizes captures to `<= 1600px`, measures luminance/contrast/edge sharpness, normalizes low-contrast photos, and warns early on dark or blank frames.
2. **Server-Side Vision OCR** (`gemini-3.5-flash-lite`) — Extracts verbatim text, line structure, directional arrows, and warning symbols into a strict JSON schema.
3. **Uncertainty Safety Gate** (`shouldRejectAsUnclear`) — Automatically rejects blurry, dark, unreadable, or non-sign images rather than guessing platform numbers or directions.
4. **Verified Transit Knowledge Retrieval** (`src/data/transitKnowledge.ts`) — Matches 13 verified Indian railway and metro conventions (platform edges, tactile paving, stairs, escalators, lifts, warnings) to ground AI explanations.
5. **Multilingual Reasoning, Translation & Speech (Sarvam AI)** — Generates calm spoken instructions (`sarvam-105b`), translates across **8 languages** (`mayura:v1`), and speaks with natural Indian voices (`bulbul:v3`) with hands-free voice command support (`saaras:v4`).

> **Important Safety Principle:** MoveSight is an assistive information tool, **not** a replacement for a white cane, guide dog, official station public announcements, tactile paving, or station staff assistance. Whenever an image is blurry, poorly lit, or ambiguous, MoveSight refuses to guess and prompts the commuter to recapture or seek staff help.

---

## 4. Key Features

| Module / View | Functionality Implemented in Codebase |
| --- | --- |
| **Home (`HomeView.tsx`)** | Warm ivory editorial landing screen with 8-language selector, one-tap **"Scan a sign"** CTA, Sarvam welcome audio greeting with live waveform, embedded 15-second walkthrough video modal, safety callout, and 3 one-click sample station sign cards. |
| **Scan Environment (`ScanCameraView.tsx`)** | Live `getUserMedia` rear-camera viewfinder (`1280×720` ideal), shutter capture, client-side brightness/contrast/edge preprocessing, quality warnings, retry handling, and sample sign shortcuts. |
| **Image Upload (`ImageUploadView.tsx`)** | Drag-and-drop and file picker for `JPG`, `PNG`, and `WebP` (up to `8 MB`) with header magic-byte validation, preprocessing notes, empty-image guards, and retry controls. |
| **Results & Instructions (`ResultsView.tsx`)** | Separates verbatim OCR text (`originalText`, `detectedLines`) from translated spoken guidance, animates detected arrows, lists verified `knowledgeHits`, lets users switch among all 8 languages on demand, supports *Explain Again*, consent-based Cloud save, and inline 4-button issue reporting. |
| **Commuter Dashboard & Symbol Guide (`DashboardView.tsx`, `SymbolExplainerPanel.tsx`)** | Quick Scan hub, 8-language switcher, accessibility toggles (High Contrast Boost, Large Text Mode, Auto-Speak), recent Cloud scan replay, and searchable/filterable **13-entry Indian Transit Symbol Explainer** with read-aloud audio. |
| **Language Centre (`LanguageCentreView.tsx`)** | Showcases all 8 languages in native scripts, provides **7 selectable Sarvam Bulbul v3 speakers** (`ishita`, `priya`, `kavya`, `ritu`, `simran`, `roopa`, `shubh`), voice preview playback, and a live `POST /api/language/test` diagnostic runner. |
| **Voice Studio (`VoiceAssistantView.tsx`)** | Records voice commands (`Sarvam Saaras v4` STT with Web Speech Recognition browser fallback), parses deterministic multilingual commands (`stop`, `repeat`, `explain`, `change language`, navigation), routes natural follow-up questions to `sarvam-105b` + `mayura:v1` + `bulbul:v3`, and includes 8 large touch command buttons. |
| **Station Notice Reader (`NoticeReaderView.tsx`)** | Reads uploaded `PDF`, `JPG`, `PNG`, or `WebP` railway notices (up to `8 MB`) using Gemini Document Reader paired with Sarvam Document AI job submission, producing structured key bullet points, verbatim text toggle, and translated audio playback. |
| **Scan History (`HistoryView.tsx`)** | Firebase Google Sign-In/Out, explicit `saveHistoryConsent` opt-in, text-only Cloud Firestore scan history (raw photos/audio are never uploaded to storage), replay, and individual deletion. |
| **Settings & Feedback (`SettingsView.tsx`)** | Default language, Bulbul v3 speaker selection, speech rate slider (`0.7×–1.5×`) with live speed test, Auto-Speak, High-Contrast Boost, Large Text Mode, global **Pause animations** toggle, live server capability status, and a 7-category feedback form stored in Firestore. |
| **About MoveSight (`AboutView.tsx`)** | Problem statement, 5-stage system architecture cards, live Sarvam AI service matrix, safety notice, and embedded 15-second walkthrough video. |

---

## 5. Screenshots & Media Preview

### Built-In Media & Sample Test Assets (Present in Repository)
- **15-Second Walkthrough Video (Sarvam Bulbul v3 Voiceover):** [`src/assets/videos/movesight_demo_15s.mp4`](src/assets/videos/movesight_demo_15s.mp4) (`1280×720`, `15.00s`, H.264 + AAC)
- **Sample Station Signs (`src/assets/images/`):**
  - `sample_platform_sign_1798303410072.jpg` (`PLATFORM 3 →`)
  - `sample_exit_sign_1798303410130.jpg` (`EXIT →`)
  - `sample_warning_sign_1798303411723.jpg` (`WARNING: MIND THE GAP`)
  - `sample_station_notice_1798303408560.jpg` (`Train 12723 Delay Notice`)
- **Transit Backdrop & Hero Artwork (`src/assets/images/`):** `commuter_platform_cane_1798365966588.jpg`, `station_golden_hour_1798365965187.jpg`, `transit_terminal_night_1798365966415.jpg`.

### UI Screenshots (Capture Before Submission)
Rendered application screenshots have **not** yet been committed to `docs/screenshots/`. Once captured from a live browser session, place them at the paths below so they render directly on GitHub:

| Screen | Expected Repository Path | Status |
| --- | --- | --- |
| Home Screen (Ivory Light Theme) | `docs/screenshots/home.png` | Pending user capture |
| Camera Scanner / Upload View | `docs/screenshots/scanner.png` | Pending user capture |
| Sign Results & Directions View | `docs/screenshots/results.png` | Pending user capture |
| Language Centre (8 Languages & 7 Speakers) | `docs/screenshots/languages.png` | Pending user capture |
| Voice Studio & Audio Playback Dock | `docs/screenshots/audio-playback.png` | Pending user capture |
| Station Notice Reader | `docs/screenshots/notice-reader.png` | Pending user capture |

---

## 6. System Architecture

All external AI API keys stay strictly on the Express backend (`server.ts`). The React SPA communicates only with `/api/*` proxy routes and (when signed in) Cloud Firestore using Firebase Auth ID tokens enforced by `firestore.rules`.

```mermaid
flowchart TD
    U["Commuter Browser (React 19 SPA)"] -->|"Camera / Upload (<=8 MB)"| PRE["Client Image Preprocessing<br/>Resize <=1600px, Contrast Stretch, Quality Check"]
    U -->|"PDF / Notice Upload"| API
    U -->|"Mic Audio (<=5 MB)"| API
    PRE -->|"POST /api/scan/analyze"| API["Express API Proxy (server.ts, Port 3000)<br/>Zod Validation · Rate Limiters · Magic-Byte Check"]

    API -->|"Image Base64"| VIS["Gemini Vision OCR<br/>gemini-3.5-flash-lite (JSON Schema)"]
    VIS --> GATE{"Uncertainty Safety Gate<br/>shouldRejectAsUnclear()"}
    GATE -->|"Blur / Dark / Low Confidence / Non-Sign"| UNCLEAR["Return Safe Recapture Prompt<br/>(Zero Guesswork)"]
    GATE -->|"Readable Sign"| RAG["Verified Transit Knowledge Retrieval<br/>src/data/transitKnowledge.ts (13 Entries)"]

    RAG -->|"Context + Extracted JSON"| LLM["Sarvam 105B (sarvam-105b)<br/>Fallback: Gemini Flash Lite"]
    LLM -->|"Target != en-IN"| TR["Sarvam Mayura v1 (mayura:v1)<br/>Fallback: Gemini Flash Lite"]
    TR -->|"Spoken Text"| TTS["Sarvam Bulbul v3 (bulbul:v3)<br/>POST /api/tts -> 24 kHz WAV"]
    UNCLEAR --> TR

    API -->|"POST /api/voice/transcribe"| STT["Sarvam Saaras v4 (saaras:v4)<br/>Client Fallback: Web Speech API"]
    API -->|"POST /api/notice/analyze"| DOC["Sarvam Document AI (/doc-ai/v1/job/parse)<br/>+ Gemini Document Reader"]

    U <-->|"Google Auth + Consent Text-Only Saves"| FB["Firebase Auth & Cloud Firestore<br/>/users/{uid}, /scans/{id}, /feedback/{id}"]
```

For detailed module boundaries, data flow, and Firestore security design, see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## 7. Technology Stack

| Layer | Technologies Used (Verified in `package.json` & Config) |
| --- | --- |
| **Frontend** | React `^19.0.1`, TypeScript (`~7.0.2`), Vite `^8.3.0`, Tailwind CSS `^4.3.3` (`@tailwindcss/vite`), `lucide-react` `^0.546.0` |
| **Typography & Fonts** | Google Fonts: `Marcellus` (wordmark), `Noto Serif` & regional serif (`Telugu`, `Devanagari`), `Noto Sans` + `Telugu`, `Devanagari`, `Tamil`, `Kannada`, `Malayalam`, `Bengali`, `IBM Plex Mono` |
| **Backend Server** | Node.js `v22+`, Express `^4.21.2`, `tsx` `^4.21.0`, `zod` `^4.6.7`, `multer` `^2.5.0`, `dotenv` `^17.2.3`, custom fixed-window rate limiter (`server/rateLimit.ts`) |
| **AI & Speech Services** | Sarvam AI REST APIs (`sarvam-105b`, `mayura:v1`, `bulbul:v3`, `saaras:v4`, `/doc-ai/v1/job/parse`) + Google `@google/genai` `^2.4.0` (`gemini-3.5-flash-lite` via `ai.interactions.create`) |
| **Auth & Persistence** | Firebase `^13.5.1` (Firebase Authentication with Google Sign-In, Cloud Firestore database `ai-studio-a959742c-ae74-4279-bf25-eb4dcd6dafbf` in project `subtle-coral-mdrm3`) + `localStorage` for guest/speaker/animation preferences |
| **Testing** | Node.js native test runner (`node:test` via `tsx --test`) + TypeScript `tsc --noEmit` |

---

## 8. Sarvam AI Integration Details

All 5 Sarvam endpoints are integrated in [`server/sarvamClient.ts`](server/sarvamClient.ts) over HTTPS (`https://api.sarvam.ai`) using the server-side `api-subscription-key` header, `18s` timeouts (`12s` for Document AI), and automatic retry once on HTTP `502`/`503`/`504`.

| Sarvam Product | Exact Model / Endpoint Used | Role in MoveSight | Automatic Fallback Behavior |
| --- | --- | --- | --- |
| **Sarvam 105B** | `sarvam-105b`<br/>`POST /v1/chat/completions` (`reasoning_effort: null`) | Converts extracted sign JSON + matched transit knowledge into 2–4 calm spoken sentences; powers Voice Studio follow-up Q&A | Sign interpretation falls back to Gemini Flash Lite; Voice Q&A returns an explicit HTTP `502`/`503` error notice |
| **Sarvam Mayura** | `mayura:v1`<br/>`POST /translate` (`formal`, `modern-colloquial`, `classic-colloquial`, `code-mixed`) | Translates English sign guidance, notices, error prompts, and chat replies into 7 Indian languages while keeping platform/train numbers intact | Falls back transparently to Gemini Flash Lite translation with a warning note |
| **Sarvam Bulbul TTS** | `bulbul:v3`<br/>`POST /text-to-speech` (`24000` Hz WAV) | Generates spoken guidance with **7 selectable Indian voices** (`ishita`, `priya`, `kavya`, `ritu`, `simran`, `roopa`, `shubh`) and `0.7×–1.5×` speed control | Client (`src/lib/speech.ts`) transparently falls back to browser `window.speechSynthesis` if `/api/tts` returns `503`/`502` or audio playback is blocked |
| **Sarvam Saaras STT** | `saaras:v4`<br/>`POST /speech-to-text` (`multipart/form-data`) | Transcribes commuter microphone recordings in Voice Studio across supported Indian languages | Client (`VoiceAssistantView.tsx`) falls back to Web `SpeechRecognition` when Saaras is unconfigured or `MediaRecorder` is unavailable |
| **Sarvam Document AI** | `POST /doc-ai/v1/job/parse` | Submits uploaded station notice PDFs/images for parsing when `SARVAM_API_KEY` is configured | Paired synchronously with Gemini Document Reader (`extractStationNoticeWithGemini`) because Document AI jobs are asynchronous |

For complete API contracts, Zod validation schemas, rate limits, and error codes, see [`docs/API_INTEGRATIONS.md`](docs/API_INTEGRATIONS.md).

---

## 9. Supported Languages Matrix

MoveSight currently implements **8 languages** (`SUPPORTED_LANGUAGES` in `src/utils/movesightLogic.ts`). **Gujarati, Punjabi, and Odia are NOT currently implemented** and are listed below transparently.

| Language | Code | Script | Sign OCR (`gemini-3.5-flash-lite`) | Translation (`mayura:v1`) | Speech (`bulbul:v3`) | Voice Commands (`saaras:v4` + Parser) | Current Verification Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **English** | `en-IN` | Latin | Verified on test signs | Native (no translation needed) | Verified live (`ishita`, 2026-12-26) | Parser unit-tested; live mic hardware pending | Supported & verified (OCR + Bulbul v3 + unit tests) |
| **Telugu** | `te-IN` | Telugu | Multimodal vision; physical script tests pending | Verified live (2026-12-26, `856 ms`) | Verified live (`priya`, 2026-12-26) | Script parser unit-tested; live mic hardware pending | Supported (Translation & TTS verified live) |
| **Hindi** | `hi-IN` | Devanagari | Multimodal vision; physical script tests pending | Verified live (2026-12-26, `806 ms`) | Verified live (`priya`, 2026-12-26) | Script parser unit-tested; live mic hardware pending | Supported (Translation & TTS verified live) |
| **Tamil** | `ta-IN` | Tamil | Multimodal vision; physical script tests pending | Verified live (2026-12-26, `872 ms`) | Verified live (`priya`, 2026-12-26) | Script parser unit-tested; live mic hardware pending | Supported (Translation & TTS verified live) |
| **Kannada** | `kn-IN` | Kannada | Multimodal vision; physical script tests pending | Verified live (2026-12-26, `808 ms`) | Verified live (`priya`, 2026-12-26) | Script parser unit-tested; live mic hardware pending | Supported (Translation & TTS verified live) |
| **Malayalam** | `ml-IN` | Malayalam | Multimodal vision; physical script tests pending | Verified live (2026-12-26, `834 ms`) | Verified live (`priya`, 2026-12-26) | Script parser unit-tested; live mic hardware pending | Supported (Translation & TTS verified live) |
| **Bengali** | `bn-IN` | Bengali | Multimodal vision; physical script tests pending | Verified live (2026-12-26, `772 ms`) | Verified live (`priya`, 2026-12-26) | Script parser unit-tested; live mic hardware pending | Supported (Translation & TTS verified live) |
| **Marathi** | `mr-IN` | Devanagari | Multimodal vision; physical script tests pending | Verified live (2026-12-26, `722 ms`) | Verified live (`priya`, 2026-12-26) | Script parser unit-tested; live mic hardware pending | Supported (Translation & TTS verified live) |
| **Gujarati** | `gu-IN` | Gujarati | Not supported | Not supported | Not supported | Not supported | Planned (Future roadmap) |
| **Punjabi** | `pa-IN` | Gurmukhi | Not supported | Not supported | Not supported | Not supported | Planned (Future roadmap) |
| **Odia** | `or-IN` | Odia | Not supported | Not supported | Not supported | Not supported | Planned (Future roadmap) |

---

## 10. Getting Started / Prerequisites

- **Node.js:** `v22.x` or newer (tested on `v22.24.0`; required for running `"start": "node server.ts"` natively)
- **npm:** `10.x` or newer
- **Gemini API Key:** Required (`GEMINI_API_KEY`) for Vision OCR and document extraction
- **Sarvam AI API Key:** Recommended (`SARVAM_API_KEY`) for live Sarvam 105B, Mayura v1, Bulbul v3, Saaras v4, and Document AI endpoints (fallback behavior activates if omitted)
- **Firebase Project Configuration:** Included in `firebase-applet-config.json` (`subtle-coral-mdrm3`) for optional Google Sign-In and Cloud Firestore history/feedback sync

---

## 11. Installation & Local Development Setup

```bash
# 1. Clone the repository
git clone https://github.com/dintakurthyhemanth-web/transitsight.git
cd transitsight

# 2. Install dependencies
npm install

# 3. Create your local environment file from the template
cp .env.example .env
# Then add GEMINI_API_KEY and SARVAM_API_KEY inside .env (never commit .env)

# 4. Run type checks and unit tests
npm run lint
npx --yes tsx --test src/utils/movesightLogic.test.ts src/utils/imagePreprocessing.test.ts server/rateLimit.test.ts

# 5. Start the development server (Express API + Vite middleware on port 3000)
npm run dev
```

For a production build and run:

```bash
npm run build
NODE_ENV=production npm start
```

Available `package.json` scripts:
- `npm run dev` — Runs `tsx server.ts` on `http://localhost:3000`
- `npm run build` — Builds the Vite client bundle to `dist/` and copies `src/assets/`
- `npm run start` — Starts `node server.ts` (serves `dist/` when `NODE_ENV=production`)
- `npm run lint` — Runs `tsc --noEmit`
- `npm run clean` — Removes `dist/` and `server.js`

---

## 12. Environment Variables

Configure secrets in `.env` locally (or via environment secrets in your hosting runtime). See [`.env.example`](.env.example).

| Variable | Required | Exposure | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes (for OCR & notice reading) | Server-only (`process.env`) | Authenticates server-side `@google/genai` Vision OCR & document reader calls |
| `SARVAM_API_KEY` | Recommended (required for live Sarvam endpoints) | Server-only (`process.env`) | Authenticates `sarvam-105b`, `mayura:v1`, `bulbul:v3`, `saaras:v4`, and Document AI requests |
| `APP_URL` | Optional | Server-only (`process.env`) | Hosted URL reference for the deployment |
| `PORT` | Optional (defaults to `3000`) | Server-only (`process.env`) | HTTP listening port for Express |

> Client-side Firebase configuration (non-secret public Web API identifiers for project `subtle-coral-mdrm3`) resides in `firebase-applet-config.json`. Never commit `.env` or server API keys.

---

## 13. Security, Privacy & Data Handling

- **Zero Client Secret Exposure:** `GEMINI_API_KEY` and `SARVAM_API_KEY` are read only inside `server/geminiVision.ts` and `server/sarvamClient.ts`. The browser only receives boolean service flags from `GET /api/capabilities`.
- **Transient Media Processing:** Camera frames, uploaded images, PDFs, and microphone clips are processed in memory (`multer.memoryStorage()`, `8 MB` image/PDF cap, `5 MB` audio cap) and discarded immediately after inference. Raw photos and audio are **never** stored in Firestore.
- **Consent-First Text-Only History:** Saved scans (`/scans/{scanId}`) require Google Sign-In (`email_verified == true` enforced by `firestore.rules`) and store only recognized text, instructions, arrows, symbols, language code, and provider summary.
- **Immutable Audit Records & Owner Isolation:** `firestore.rules` enforces default-deny globally, strict owner-only reads/deletes on `/users/{userId}`, `/scans/{scanId}`, and `/feedback/{feedbackId}`, and `allow update: if false` on `/scans` and `/feedback`.
- **Input & Abuse Protections:** Zod schema validation, binary magic-byte header checks (`validateImageBufferSignature`) for JPEG/PNG/WebP uploads, security response headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`), and per-IP fixed-window rate limiters (`25/min` scan/notice, `40/min` TTS/translate/voice, `20/min` language diagnostics).

---

## 14. Accessibility & Inclusive Design Highlights

- **Primary First-Screen Action:** Large `56px` **"Scan a sign"** button directly above the fold on mobile and desktop.
- **WCAG Contrast & Sizing:** High-contrast light Ivory (`#FBF7F0`), pure White cards, Charcoal (`#1F1B16`) text, and Emerald (`#0F5C4A`) primary actions; minimum `48px` touch targets; `18px` base body typography with `1.6` line height and optional **Large Text Mode**.
- **Regional Script Typography:** Pairs `Noto Serif` (`Telugu`, `Devanagari`) with `Noto Sans` for Latin, Telugu, Devanagari, Tamil, Kannada, Malayalam, and Bengali.
- **Screen Reader & Keyboard Support:** Skip link (`Skip to main content`), focus management on view changes, `aria-live="polite"` status announcements, semantic headings, and keyboard-accessible touch alternatives for every voice command.
- **Motion Sensitivity Controls:** Honors OS `prefers-reduced-motion` and includes a global **"Pause animations"** button in every screen's header bar (`html.ms-paused`).
- **Clear Playback Feedback:** Live real-time `AudioContext` equalizer waveform (`VoiceWaveform.tsx`), active speech state announcements (`idle` / `synthesizing` / `speaking`), and persistent `SarvamVoiceDock` with one-tap `Stop` and `Replay`.

---

## 15. Testing & Verification Summary

| Check Type | Scope & Result |
| --- | --- |
| **Type Check (`npm run lint`)** | **Pass** — `tsc --noEmit` exits cleanly with 0 errors. |
| **Unit Tests (`tsx --test`)** | **14 / 14 Pass** across `src/utils/movesightLogic.test.ts`, `src/utils/imagePreprocessing.test.ts`, and `server/rateLimit.test.ts` (covers preprocessing, uncertainty safety gate, 8-language script detection, voice command parsing, upload validation, magic-byte signatures, Firestore sanitization, and rate limiting). |
| **Live 8-Language Diagnostic (`POST /api/language/test`)** | **8 / 8 Pass** (executed `2026-12-26` with live `SARVAM_API_KEY`): verified `Mayura v1` translation (`722–872 ms`) and `Bulbul v3` 24 kHz WAV synthesis (`192.6–352.3 KB`) across `en-IN`, `te-IN`, `hi-IN`, `ta-IN`, `kn-IN`, `ml-IN`, `bn-IN`, and `mr-IN`. |
| **Sign-to-Speech Pipeline Checks** | Verified platform board, exit sign, warning board, directional arrow, dark/blurry capture rejection, and non-sign rejection against `POST /api/scan/analyze` + `POST /api/tts`. |
| **Pending Manual Hardware Tests** | Real mobile rear-camera capture under station glare, physical microphone STT (`saaras:v4`) across noisy concourses and regional accents, physical Android TalkBack / iOS VoiceOver sweeps, and interactive Google Sign-In popup + live Firestore writes. |

Full test matrices, commands, and pending test checklists are documented in [`docs/TESTING.md`](docs/TESTING.md).

---

## 16. Known Limitations & Transparency Notes

1. **Sarvam Document AI Asynchronous Behavior:** `POST /api/notice/analyze` submits an async job to `/doc-ai/v1/job/parse`, while Gemini Document Reader performs immediate synchronous extraction so commuters never wait indefinitely for polling.
2. **Online Dependency for AI Inference:** OCR (`gemini-3.5-flash-lite`), `sarvam-105b`, `mayura:v1`, `bulbul:v3`, and `saaras:v4` require internet connectivity; client `window.speechSynthesis` and Web `SpeechRecognition` act only as browser fallbacks.
3. **Partial UI Theme Transition Across Views:** The app shell (`App.tsx`, `SarvamVoiceDock.tsx`, `TransitBackdrop.tsx`, `index.html`, `index.css`) and `HomeView.tsx` use the updated warm Ivory/Emerald light theme, while `TransitPageHeader.tsx` and interior views (`DashboardView`, `ScanCameraView`, `ImageUploadView`, `ResultsView`, `VoiceAssistantView`, `NoticeReaderView`, `HistoryView`, `SettingsView`, `AboutView`, `LanguageCentreView`) still retain some earlier dark navy backdrops and the legacy Settings High-Contrast label (*"Deepens the navy backdrop..."*).
4. **Blueprint Metadata Sync:** `firestore.rules` has already been updated for all **8 languages** and **7 feedback categories**, whereas `firebase-blueprint.json` still reflects the earlier 3-language / 4-category draft schema.
5. **Indic Physical Sign OCR & Live Mic Hardware Coverage:** End-to-end camera OCR on multi-script physical Indian railway signboards and noisy-station `saaras:v4` microphone tests remain pending real-world mobile validation.

---

## 17. Roadmap

- **Phase 1 (Completed):** Core scan-to-speech pipeline, Uncertainty Safety Gate, client image preprocessing, 8-language `Mayura v1` + `Bulbul v3` support, 7 selectable speakers, Voice Studio, Notice Reader, Transit Knowledge Base, unit tests, and Ivory Home screen redesign.
- **Phase 2 (In Progress):** Complete the Ivory/Emerald visual consistency pass across interior views & `TransitPageHeader.tsx`, update `SettingsView.tsx` high-contrast copy, sync `firebase-blueprint.json` with `firestore.rules`, and capture live UI screenshots for `docs/screenshots/`.
- **Phase 3 (Planned):** Evaluate adding **Gujarati (`gu-IN`), Punjabi (`pa-IN`), and Odia (`or-IN`)**; add async Sarvam Document AI job polling for multi-page PDF circulars; run real-station TalkBack/VoiceOver accessibility field testing.

See [`docs/PROJECT_ROADMAP.md`](docs/PROJECT_ROADMAP.md) for the full breakdown.

---

## 18. Project Links

- **GitHub Repository:** [https://github.com/dintakurthyhemanth-web/transitsight](https://github.com/dintakurthyhemanth-web/transitsight)
- **Hosted / Preview URL:** *Pending public deployment confirmation — add final live app URL prior to submission*
- **15-Second Walkthrough Video (Local Repo Asset):** [`src/assets/videos/movesight_demo_15s.mp4`](src/assets/videos/movesight_demo_15s.mp4)
- **Hackathon Submission Link:** *To be added once submitted on the Sarvam AI Year-End Hackathon 2026 portal*

---

## 19. Acknowledgements

- **Sarvam AI** for Indian-language LLM (`sarvam-105b`), translation (`mayura:v1`), natural speech (`bulbul:v3`), speech-to-text (`saaras:v4`), and Document AI APIs.
- **Google AI Studio & Gemini** for multimodal Vision OCR and document extraction.
- **Firebase** for authentication and consent-based, security-rule-enforced scan history storage.
- Open-source UI and runtime tools: React, TypeScript, Vite, Tailwind CSS, Express, Zod, Multer, and Lucide Icons.

---

## 20. License

No `LICENSE` file is currently included in this repository. All rights and licensing terms remain with the repository owner until an explicit open-source license (such as MIT or Apache-2.0) is approved and added.
