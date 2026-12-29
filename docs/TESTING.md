# MoveSight Testing & Verification Report

This document summarizes all automated tests, live API checks, browser verification rounds, and remaining manual hardware tests for **MoveSight**. Every result below reflects executed checks observed in the workspace—no results are fabricated.

---

## 1. Automated Unit Tests (`21 / 21 Passing`)

Command:

```bash
npx --yes tsx --test src/utils/movesightLogic.test.ts src/utils/imagePreprocessing.test.ts src/utils/pathAlertLogic.test.ts src/utils/fontLoader.test.ts server/rateLimit.test.ts
```

| Test Suite | Tests Covered | Result |
| --- | --- | --- |
| `server/rateLimit.test.ts` | Fixed-window request allowance up to threshold, `429` blocking, window reset behavior | **1 / 1 Pass** |
| `src/utils/fontLoader.test.ts` | Dynamic Noto font loading configuration on language selection without unnecessary base stylesheets | **2 / 2 Pass** |
| `src/utils/imagePreprocessing.test.ts` | `computeResizeDimensions` capping (`<=1600px`), `analyzeRgbaImageMetrics` dark/blank vs crisp sign detection, `applyContrastStretchToRgba` luminance normalization | **3 / 3 Pass** |
| `src/utils/movesightLogic.test.ts` | `shouldRejectAsUnclear` uncertainty gate, `parseVoiceCommand` across 8 languages & navigation intents, `nextLanguage` cycling, `detectLanguageFromText` Indian script classification, `isSupportedSpeaker` (7 Bulbul v3 speakers), `retrieveTransitKnowledge` RAG scoring, `validateUploadMetadata`, `buildSafetyNote`, Firestore sanitization boundaries, magic-byte image header validation (`validateImageBufferSignature`), `stripMarkdownForSpeech` | **10 / 10 Pass** |
| `src/utils/pathAlertLogic.test.ts` | Hazard category normalization, high-risk priority ordering (drains/holes/vehicles first), safe English & Indic alert sentences, 5s repeat cooldown | **5 / 5 Pass** |

---

## 2. Static Type Check & Production Build

- **TypeScript (`npm run lint` / `tsc --noEmit`):** **Pass** (0 type errors).
- **Production Bundle (`npm run build`):** Builds client bundle to `dist/` and copies `src/assets/` for static sample images and `movesight_demo_15s.mp4`.

---

## 3. Live 8-Language Diagnostic (`POST /api/language/test`)

Executed live on **2026-12-26** against active `SARVAM_API_KEY` using source phrase:  
`"Platform 3 is to your right. Please confirm with station staff."`

| Language | Code | Script | Translation (`Mayura v1`) | Translation Latency | Speech (`Bulbul v3`) | Audio Latency | WAV Size | Result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| English | `en-IN` | Latin | Native English | `0 ms` | `ishita` | `2131 ms` | `192.6 KB` | **PASS** |
| Telugu | `te-IN` | Telugu | Verified | `856 ms` | `priya` | `2566 ms` | `323.6 KB` | **PASS** |
| Hindi | `hi-IN` | Devanagari | Verified | `806 ms` | `priya` | `1502 ms` | `295.0 KB` | **PASS** |
| Tamil | `ta-IN` | Tamil | Verified | `872 ms` | `priya` | `1431 ms` | `286.8 KB` | **PASS** |
| Kannada | `kn-IN` | Kannada | Verified | `808 ms` | `priya` | `1672 ms` | `352.3 KB` | **PASS** |
| Malayalam | `ml-IN` | Malayalam | Verified | `834 ms` | `priya` | `2968 ms` | `315.4 KB` | **PASS** |
| Bengali | `bn-IN` | Bengali | Verified | `772 ms` | `priya` | `1258 ms` | `245.8 KB` | **PASS** |
| Marathi | `mr-IN` | Devanagari | Verified | `722 ms` | `priya` | `1317 ms` | `262.2 KB` | **PASS** |

> **Unsupported Languages:** Gujarati (`gu-IN`), Punjabi (`pa-IN`), and Odia (`or-IN`) are **not implemented** in this codebase and have not been tested.

---

## 4. Stage 1 Sign-to-Speech Pipeline Matrix

Tested against `POST /api/scan/analyze` and `POST /api/tts` in the live runtime:

| Test Case | Expected Behavior | Verified Outcome |
| --- | --- | --- |
| Clear platform sign (`PLATFORM 3 →`) | Extract exact text + right arrow, classify `platform`, explain & speak aloud | **Pass** — verbatim text preserved, directional arrow animated, Bulbul v3 WAV returned |
| Clear exit sign (`EXIT →`) | Extract `EXIT` + right arrow, classify `exit`, attach safety reminder | **Pass** |
| Warning board (`WARNING: MIND THE GAP`) | Extract warning text + triangle symbol, classify `warning`, reinforce cane/staff safety note | **Pass** |
| Directional arrow sign | Classify `direction` and state arrow direction accurately | **Pass** |
| Blurry, dark, or unreadable image | `isUnclear: true`, refuse to guess text/numbers, prompt user to recapture | **Pass** — blocked cleanly by Uncertainty Safety Gate |
| Non-sign image (scenery / object) | Reject safely with `"no railway, metro, or station sign was found in this image"` | **Pass** |

---

## 5. Pending Manual & Hardware Verification Checklist

The following items cannot be fully automated in a headless container and should be verified on physical devices before final hackathon submission:

- [x] **Multi-Viewport Responsive Browser Check:** Verified `0` horizontal overflow, `0` clipped controls, `0` footer/dock overlaps, and `0` console errors in Playwright across `320×640`, `360×800`, `768×1024`, `1024×768`, `1280×800`, and `Large Text Mode`.
- [x] **End-to-End Live API & UI Flows:** Verified sample platform sign scan, warning image upload, Hindi translation (`Mayura v1`), `Bulbul v3` 24 kHz WAV synthesis + `Stop`, Station Notice Reader, Voice Q&A (`Sarvam 105B`), blank-frame rejection (`isUnclear: true`), and `Path Alert` priority output.
- [x] **Live UI Screenshots Captured:** Saved in `docs/screenshots/` (`home.png`, `scanner.png`, `results.png`, `languages.png`, `audio-playback.png`, `notice-reader.png`).
- [ ] **Real Mobile Camera Capture:** Test rear `environment` camera on Android Chrome and iOS Safari under bright station sunlight, night concourse glare, and motion blur.
- [ ] **Physical Microphone STT (`Sarvam Saaras v4`):** Test live microphone recording in Voice Studio across noisy environments and regional accents in all 8 languages.
- [ ] **Physical Indic Script Station Sign OCR:** Test physical station signboards printed in Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, and Marathi scripts.
- [ ] **Native Screen Readers:** Full sweep with Android **TalkBack** and iOS **VoiceOver** across all 11 views, including `Pause animations`, `Large Text Mode`, and `High-Contrast Boost`.
- [ ] **Live Google Sign-In & Firestore Rules:** Verify interactive Google popup auth, consent toggle persistence, scan record creation/deletion, and 7-category feedback submission against project `subtle-coral-mdrm3`.
