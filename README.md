# MoveSight — AI-Powered Accessible Transit & Sign Reader

## 1. Problem Statement
Blind and visually impaired commuters traveling through railway stations, metro concourses, and bus terminals frequently struggle to read critical visual signage:
- Platform numbers and directional arrows (`PLATFORM 3 →`)
- Exit and entrance boards (`EXIT →`)
- Warning and stop signs (`WARNING: MIND THE GAP`)
- Printed railway and metro service notices (delays, gate changes, revised timings)

## 2. Proposed Solution
**MoveSight** is a mobile-first, high-contrast web accessibility assistant that separates **visual reading (Vision OCR)** from **language interpretation**, applies a strict **uncertainty safety gate**, and delivers short, clear spoken guidance in **English, Hindi, and Telugu** with full keyboard, screen-reader, and touch controls.

> **Important Safety Principle:** MoveSight is an assistive information tool, not a replacement for a white cane, guide dog, official station announcements, or human assistance. It never claims to guarantee safe navigation or detect every hazard, and it refuses to guess when an image is blurry or unreadable.

## 3. Main Features
1. **Home** — Problem overview, safety principle, interactive 3-step workflow, and one-click sample station sign testing.
2. **Scan Environment** — Live browser camera preview (`getUserMedia`), capture, retake, preview, permission-denied recovery, and sample sign fallback.
3. **Image Upload** — Accessible drag-and-drop and button picker (`JPG`/`PNG`/`WebP`, max 8 MB) with validation and preview.
4. **Results & Instructions** — Preserves **original recognised text** separately from translated guidance (`EN` / `HI` / `TE`), detected arrows/symbols, clarity badge, `Read Aloud` / `Replay` / `Stop` / `Explain Again` controls, and consent-based saving.
5. **Voice Assistant** — Microphone voice command recording wired to Sarvam Saaras v4 (with browser Speech Recognition fallback) plus full **large-button touch alternatives** (*Read the result*, *Repeat*, *Explain again*, *Change language*, *Stop speaking*, navigation).
6. **Station Notice Reader** — Dedicated Document AI reader for PDF and image railway/metro notices displaying title, key bullet details, spoken summary, and verbatim extracted text.
7. **Scan History** — Google Sign-In/Out with consent-first text-only history storage (raw images are never saved), per-item read-aloud, and delete controls.
8. **Settings** — Language preference (`en-IN`, `hi-IN`, `te-IN`), speech speed (`0.7×–1.5×`) with voice test, auto-speak toggle, dark high-contrast theme, enlarged text mode, history consent, connected service overview, privacy notice, and feedback form.

## 4. Technology Stack
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4 (`Outfit`, `Public Sans`, `IBM Plex Mono`)
- **Backend:** Express (`server.ts`) running as a secure server-side API proxy with Zod validation and Multer upload limits
- **Vision / OCR:** Server-side Gemini (`gemini-3.5-flash-lite`) multimodal vision via `@google/genai` Interactions API (single-request OCR + fallback guidance when `SARVAM_API_KEY` is unset to save quota and latency)
- **Sarvam AI REST Integrations:** `sarvam-105b`, `bulbul:v3`, `mayura:v1`, `saaras:v4`, and Document AI `/doc-ai/v1/job/parse`
- **Auth & Database:** Firebase Authentication (Google Sign-In) + Cloud Firestore with zero-trust security rules

## 5. Architecture & Workflow
```
Camera / Image Upload / PDF Notice
        │
        ▼
Express Backend Proxy (/api/*)  ── secrets stay server-side only
        │
        ├─ 1. Vision/OCR Extraction (Gemini Multimodal Vision / Sarvam Document AI)
        ├─ 2. Uncertainty Safety Gate (rejects blurry, blank, or low-confidence captures)
        ├─ 3. Interpretation (Sarvam 105B when SARVAM_API_KEY is set; transparent Gemini fallback otherwise)
        ├─ 4. Translation (Sarvam Mayura v1 en-IN ↔ hi-IN / te-IN; preserves original text separately)
        └─ 5. Speech Output (Sarvam Bulbul v3 WAV audio; transparent Web Speech API fallback otherwise)
```

## 6. Sarvam AI Integrations Matrix
All endpoints were verified against `https://docs.sarvam.ai/api-reference-docs`:

| Sarvam Service | Verified Endpoint & Model | MoveSight Status | Behavior When `SARVAM_API_KEY` Is Unset |
| --- | --- | --- | --- |
| **Sarvam 105B** | `POST /v1/chat/completions` (`sarvam-105b`) | **Genuinely integrated** | Transparent Gemini text interpretation fallback (clearly labeled) |
| **Sarvam Bulbul** | `POST /text-to-speech` (`bulbul:v3`) | **Genuinely integrated** | Returns HTTP `503 SARVAM_NOT_CONFIGURED`; client uses Browser Speech fallback |
| **Sarvam Mayura** | `POST /translate` (`mayura:v1`) | **Genuinely integrated** | Transparent Gemini translation fallback (clearly labeled) |
| **Sarvam Saaras** | `POST /speech-to-text` (`saaras:v4`) | **Genuinely integrated** | Browser Speech Recognition fallback + full touch command buttons |
| **Sarvam Document AI** | `POST /doc-ai/v1/job/parse` | **Genuinely integrated** (job submit) | Gemini Document Reader performs immediate synchronous extraction |

> **Why Gemini for Vision/OCR?** `sarvam-105b` is a text reasoning model, not an image recognition model. MoveSight never pretends an LLM sees images directly—actual pixels are read by multimodal Vision OCR first.

## 7. Authentication & Database (Firebase Instead of Supabase)
The project template runs in Google AI Studio Cloud with native **Firebase Authentication (Google Sign-In)** and **Cloud Firestore** provisioned automatically (`projectId: subtle-coral-mdrm3`). Rather than requiring separate manual Supabase credentials, MoveSight uses Firestore with hardened zero-trust rules (`firestore.rules`):
- `/users/{userId}` — Private per-user language, audio, contrast, large-text, and consent preferences (`userId == request.auth.uid`).
- `/scans/{scanId}` — Consent-saved **text-only** scan summaries (raw photos and audio clips are **never** stored). Isolated per owner (`resource.data.userId == request.auth.uid`). No updates allowed after creation; owners can delete anytime.
- `/feedback/{feedbackId}` — Accessibility and accuracy feedback submitted by signed-in users.

*(Please review and audit `firestore.rules` before sharing the app broadly.)*

## 8. Setup Instructions
1. Dependencies are pre-installed in this cloud workspace (`npm install` if running externally).
2. Configure environment variables via **Settings → Secrets** in AI Studio (or local `.env` based on `.env.example`).
3. Development server: `npm run dev` (starts `tsx server.ts` on port `3000`).
4. Production build: `npm run build` followed by `npm start`.
5. Run logic unit tests: `npx --yes tsx --test src/utils/movesightLogic.test.ts`.

## 9. Environment Variable Names (No Secret Values)
- `GEMINI_API_KEY` — Required for server-side Vision/OCR and fallback text/document processing.
- `SARVAM_API_KEY` — Optional Sarvam AI subscription key enabling live `sarvam-105b`, `bulbul:v3`, `mayura:v1`, `saaras:v4`, and Document AI requests.
- `APP_URL` — Public hosted URL provided by the runtime.

## 10. Real Testing Report
Executed in this environment on **2026-12-26** with `GEMINI_API_KEY` active and `SARVAM_API_KEY` **not yet configured**:

| # | Scenario | Method | Expected Result | Actual Result | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Unit logic (`movesightLogic.test.ts`) | `tsx --test` | 6/6 pass (uncertainty gate, EN/HI/TE voice commands, upload validation, sanitization) | 6/6 passed (`592ms`) | **PASS** |
| 2 | Backend capabilities check | `GET /api/capabilities` | Honest boolean status without leaking secrets | `200`, `geminiVisionConfigured: true`, `sarvamConfigured: false` | **PASS** |
| 3 | Clear Platform 3 sign (`en-IN`) | `POST /api/scan/analyze` | Extracts `PLATFORM 3` + right arrow + safety reminder | `200`, `category: "platform"`, `confidence: "high"`, exact text & arrow | **PASS** |
| 4 | Clear EXIT sign (`hi-IN`) | `POST /api/scan/analyze` | Extracts `EXIT` + arrow + Hindi Devanagari translation | `200`, exact Hindi instruction returned (`Gemini` fallback labeled) | **PASS** |
| 5 | Warning sign (`te-IN`) | `POST /api/scan/analyze` | Extracts `WARNING MIND THE GAP` + triangle symbol + Telugu | `200`, exact Telugu warning instruction returned | **PASS** |
| 6 | Station Notice Reader | `POST /api/notice/analyze` | Extracts Train 12723 delay, Platform 3, Gate B, 10:45 AM | `200`, all 4 details accurately extracted in summary & key points | **PASS** |
| 7 | Blank / no-text image | `POST /api/scan/analyze` | Refuse to guess; return `isUnclear: true` | `200`, `readable: false`, `confidence: "low"`, Uncertainty Safety Gate triggered | **PASS** |
| 8 | Sarvam Bulbul TTS without key | `POST /api/tts` | Honest `503` without faking audio | `503`, `code: "SARVAM_NOT_CONFIGURED"` (`70ms`) | **PASS** |
| 9 | Desktop & Mobile UI inspection | `playwright-cli` (`1440×900`, `390×844`) | Zero console errors, high contrast, readable hierarchy, `<=15%` sticky mobile bars | Verified Home, Sample gallery, Voice Assistant, Settings, Mobile bottom bar; 0 errors | **PASS** |
| 10 | Live Sarvam APIs (`105B`, `Bulbul`, `Mayura`, `Saaras`, `Doc AI`) | Not executed (no key) | Requires user `SARVAM_API_KEY` | Skipped honestly until key is added in Secrets | **PENDING KEY** |
| 11 | Interactive Google Sign-In / Firestore write-read-delete | Not executed in headless sandbox | Popup OAuth requires interactive browser session | Rules deployed (`DeployRules` succeeded); ready for user verification | **MANUAL CHECK** |

## 11. Known Limitations & Remaining Tasks
- Live Sarvam AI calls activate as soon as `SARVAM_API_KEY` is added in **Settings → Secrets**.
- Sarvam Document AI jobs are asynchronous; long multi-page PDFs should add status polling if full Sarvam-only PDF parsing is needed.
- Camera capture and microphone recording should be tested manually on a physical mobile device over HTTPS.
- Verify interactive Google Sign-In, saving a scan, and deleting a scan in your live browser session.

## 12. Screenshots Section
During browser verification, screenshots were captured for:
- Desktop Home & Hero (`1440×900`)
- Desktop Sample Station Signs & 3-Step Workflow (`1440×900`)
- Desktop Settings & Connected AI Services (`1440×900`)
- Mobile Home & Bottom Thumb Navigation (`390×844`)

## 13. Hackathon Demonstration Checklist
1. Open **Home** — explain the safety principle and why Vision OCR is strictly separated from LLM interpretation.
2. Click **Analyze Platform 3 Board** — show verbatim extracted text, detected arrow, and safety reminder.
3. Toggle **English / हिन्दी / తెలుగు** on **Results** — show original sign text remains preserved separately from the translated guidance.
4. Click **Read Aloud** and **Stop** — demonstrate audio playback controls.
5. Open **Station Notice Reader** and click **Analyze Sample Notice** — show Train 12723 delay summary & verbatim toggle.
6. Open **Voice Assistant** — show touch command alternatives for hands-free and noisy stations.
7. Open **Settings** — toggle **Dark high-contrast theme** and **Larger readable text**.
8. Open **Scan History** — sign in with Google to demonstrate private, consent-first text-only saving.

**Live App URL:** Available in AI Studio's deployment/share panel (`APP_URL`).
