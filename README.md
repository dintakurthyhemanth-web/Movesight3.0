# MoveSight 2.0 — Multilingual Accessible Transit & Sign Reader

## 1. Problem Statement
Blind and visually impaired commuters traveling through Indian railway stations, metro concourses, and bus terminals frequently struggle to access critical visual signage:
- Platform numbers and directional arrows (`PLATFORM 3 →`)
- Exit, entrance, lift, stairs, and emergency exit boards
- Warning and stop signs (`WARNING: MIND THE GAP`)
- Printed railway and metro service notices (delays, gate changes, revised timings)

## 2. Solution & Safety Principle
**MoveSight 2.0** is an AI-powered multilingual accessibility assistant that separates **visual reading (Vision OCR)** from **knowledge-grounded interpretation (`Sarvam 105B`)**, translates across **8 Indian languages (`Sarvam Mayura v1`)**, and speaks guidance aloud using **selectable Indian voices (`Sarvam Bulbul v3`)**.

> **Important Safety Principle:** MoveSight is an assistive information tool, not a replacement for a white cane, guide dog, official station announcements, or human assistance. It refuses to guess when an image is blurry, dark, or low-confidence.

## 3. MoveSight 2.0 Features
1. **Home** — Hero split with 8-language selector, interactive Sarvam voice intro bar, embedded **15-second walkthrough video** narrated with Sarvam Bulbul v3, safety callout, and one-click sample station sign testing.
2. **Commuter Dashboard** — Quick Scan, Voice Studio, Upload, Notice Reader, 8-language grid, accessibility toggles (High Contrast, Large Text, Auto-Speak), Recent Scans replay, and inline **Smart Symbol Explainer**.
3. **Smart Symbol Explainer** — Searchable, filterable knowledge base (`src/data/transitKnowledge.ts`) with 13 verified Indian railway/metro symbols, meanings, recommended commuter actions, safety reminders, and read-aloud playback.
4. **Language Centre** — Native-script showcase for all 8 Indian languages, **7 selectable Bulbul v3 voice speakers** (`ishita`, `priya`, `kavya`, `ritu`, `simran`, `roopa`, `shubh`), live voice preview, and a real **Mayura v1 + Bulbul v3 live diagnostic runner** (`POST /api/language/test`).
5. **Scan Environment & Image Upload** — Live camera capture (`getUserMedia`) and drag-and-drop image picker (`JPG`/`PNG`/`WebP`, max 8 MB).
6. **Results & Instructions** — Preserves verbatim OCR text separately from translated guidance across 8 languages, animates directional arrows, displays **verified transit term guidance** (`knowledgeHits`), and provides inline quick feedback buttons (*Wrong recognition*, *Wrong translation*, *Wrong pronunciation*, *Unclear instruction*).
7. **Interactive Voice Studio** — Live microphone input (`Sarvam Saaras v4`), grounded Q&A (`Sarvam 105B + Mayura v1 + Bulbul v3`), live waveform visualizer, 8-language sample prompts, and large touch command buttons.
8. **Station Notice Reader** — Extracts and summarizes PDF/image railway & metro notices with key bullet points and spoken playback.
9. **Scan History** — Google Sign-In/Out with consent-first text-only history storage in Cloud Firestore (raw images are never saved).
10. **About MoveSight** — Problem statement, mission, 5-stage architecture diagram, live Sarvam AI integration matrix, safety principle, and embedded 15-second demo video (`src/assets/videos/movesight_demo_15s.mp4`).
11. **Settings** — Default language (8 options), Bulbul v3 speaker selection, speech speed (`0.7×–1.5×`), high contrast, large text, auto-speak, history consent, connected service overview, and 7-category accessibility feedback form.

## 4. Architecture Pipeline
```
Camera / Image Upload / PDF Notice
        │
        ▼
Express Backend Proxy (/api/*)  ── all API keys stay server-side
        │
        ├─ 1. Vision OCR Extraction (Gemini Flash Lite / Sarvam Document AI)
        ├─ 2. Uncertainty Safety Gate (blocks blurry, blank, or low-confidence images)
        ├─ 3. Transit Knowledge Retrieval (src/data/transitKnowledge.ts — 13 verified entries)
        ├─ 4. Reasoning & Guidance (Sarvam 105B with knowledge reference & no-guess prompt)
        ├─ 5. Translation (Sarvam Mayura v1 with auto-detect & station/number preservation)
        └─ 6. Speech Synthesis (Sarvam Bulbul v3 WAV audio, 7 selectable speakers)
```

## 5. Live 8-Language Verification Results
Executed live against `POST /api/language/test` on **2026-12-26** with active `SARVAM_API_KEY` (prompt: `"Platform 3 is to your right. Please confirm with station staff."`):

| Language | Code | Script | Translation (`Mayura v1`) | Translation Latency | Speech (`Bulbul v3`) | Audio Latency | WAV Size | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| English | `en-IN` | Latin | Native English | `0 ms` | `ishita` | `2131 ms` | `192.6 KB` | **PASS** |
| Telugu | `te-IN` | Telugu | Verified | `856 ms` | `priya` | `2566 ms` | `323.6 KB` | **PASS** |
| Hindi | `hi-IN` | Devanagari | Verified | `806 ms` | `priya` | `1502 ms` | `295.0 KB` | **PASS** |
| Tamil | `ta-IN` | Tamil | Verified | `872 ms` | `priya` | `1431 ms` | `286.8 KB` | **PASS** |
| Kannada | `kn-IN` | Kannada | Verified | `808 ms` | `priya` | `1672 ms` | `352.3 KB` | **PASS** |
| Malayalam | `ml-IN` | Malayalam | Verified | `834 ms` | `priya` | `2968 ms` | `315.4 KB` | **PASS** |
| Bengali | `bn-IN` | Bengali | Verified | `772 ms` | `priya` | `1258 ms` | `245.8 KB` | **PASS** |
| Marathi | `mr-IN` | Devanagari | Verified | `722 ms` | `priya` | `1317 ms` | `262.2 KB` | **PASS** |

*Every language listed as supported above passed real end-to-end Sarvam translation and Bulbul v3 WAV synthesis with zero errors.*

## 6. Sarvam AI Services Matrix
All 5 services report active via `GET /api/capabilities`:
- **`sarvam-105b`** — Grounded sign interpretation and voice chat (`reasoning_effort: null`).
- **`mayura:v1`** — 8-language translation supporting `source_language_code: "auto"` and mode selection (`formal`, `modern-colloquial`, `classic-colloquial`, `code-mixed`).
- **`bulbul:v3`** — Natural Indian speech synthesis with 7 verified lowercase speakers.
- **`saaras:v4`** — Voice command speech-to-text transcription.
- **Document AI (`/doc-ai/v1/job/parse`)** — Notice parsing job submission paired with Gemini Document Reader.

## 7. Firebase Auth & Firestore Rules
- Project: `subtle-coral-mdrm3` | Collections: `/users/{userId}`, `/scans/{scanId}`, `/feedback/{feedbackId}`.
- Updated `firestore.rules` deployed successfully to allow all **8 language codes** and all **7 feedback categories** (`recognition`, `translation`, `pronunciation`, `unclear`, `audio`, `accessibility`, `general`).
- Selected Bulbul v3 speaker preference (`preferredSpeaker`) is stored in `localStorage` so existing Firestore user preference documents remain 100% schema-compatible.

## 8. Commands & Testing
- Development server: `npm run dev` (Express + Vite on port `3000`)
- Build: `npm run build`
- Type check: `npm run lint` (`tsc --noEmit`)
- Unit tests: `npx --yes tsx --test src/utils/movesightLogic.test.ts` (**9/9 passing**)
- Demo video: `src/assets/videos/movesight_demo_15s.mp4` (`1280×720`, `15.00s`, H.264 + AAC Sarvam Bulbul v3 voiceover)

## 9. Known Limitations
- Interactive Google Sign-In, Firestore saves, camera permissions, and physical microphone recording should be verified manually in an HTTPS browser session on mobile/desktop.
- Sarvam Document AI jobs are asynchronous; multi-page PDFs currently use Gemini Document Reader for immediate synchronous extraction alongside job submission.
