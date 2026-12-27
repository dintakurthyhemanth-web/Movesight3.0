# MoveSight Project Roadmap

This roadmap tracks completed milestones, current work in progress, and planned enhancements for **MoveSight** beyond the initial Sarvam AI Year-End Hackathon 2026 release.

---

## 1. Completed Milestones

- [x] **End-to-End Sign-to-Speech Pipeline:** Client quality preprocessing (`<= 1600px`, contrast normalization), `gemini-3.5-flash-lite` structured Vision OCR, deterministic `shouldRejectAsUnclear` safety gate, and `sarvam-105b` + `mayura:v1` + `bulbul:v3` guidance generation.
- [x] **8-Language Indian Accessibility Support:** Verified live translation (`Mayura v1`) and 24 kHz WAV synthesis (`Bulbul v3`) across English, Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, and Marathi, with regional Google Fonts (`Noto Sans` / `Noto Serif`).
- [x] **7 Selectable Bulbul v3 Voice Speakers:** `ishita`, `priya`, `kavya`, `ritu`, `simran`, `roopa`, and `shubh` selectable in Language Centre & Settings.
- [x] **Smart Symbol Explainer & Transit Knowledge Base:** 13 verified Indian railway and metro symbol entries (`src/data/transitKnowledge.ts`) powering both search/explain UI and RAG grounding inside `sarvam-105b`.
- [x] **Interactive Voice Studio & Command Parser:** `Sarvam Saaras v4` speech-to-text recording (plus Web Speech fallback), deterministic 8-language command recognition, grounded follow-up Q&A (`sarvam-105b`), real-time `AudioContext` waveform visualizer, and touch command alternatives.
- [x] **Station Notice Reader:** `PDF`/`JPG`/`PNG`/`WebP` railway notice extraction (`Gemini Document Reader` + `Sarvam Document AI` job submission), key bullet points, and translated audio playback.
- [x] **Privacy-First Cloud Persistence:** Google Auth + Cloud Firestore `/users`, `/scans`, and `/feedback` collections with `firestore.rules` enforcing verified-email owner isolation, immutable history/feedback logs, and zero raw image storage.
- [x] **Home Screen Editorial Redesign:** Warm Ivory (`#FBF7F0`), Emerald (`#0F5C4A`), Antique Gold (`#8A6420`), and Champagne (`#F1E4C9`) visual system applied to the app shell and `HomeView.tsx`, paired with global `Pause animations` control and persistent `SarvamVoiceDock`.
- [x] **Automated Unit Tests (`14/14`):** `movesightLogic.test.ts`, `imagePreprocessing.test.ts`, and `server/rateLimit.test.ts`.
- [x] **15-Second Narrated Walkthrough Video:** Embedded in `HomeView.tsx` and `AboutView.tsx` (`src/assets/videos/movesight_demo_15s.mp4`).

---

## 2. In Progress / Immediate Polish Queue

- [ ] **Complete Ivory/Emerald Theme Consistency Across Remaining Views:** Update `TransitPageHeader.tsx` and interior view dark-navy fragments (`#060919`/`#0B1026` inside `DashboardView`, `ScanCameraView`, `ImageUploadView`, `ResultsView`, `VoiceAssistantView`, `NoticeReaderView`, `HistoryView`, `SettingsView`, `AboutView`, `LanguageCentreView`) to match the approved warm Ivory light theme, and update the `SettingsView.tsx` High-Contrast Boost description (*"Deepens the navy backdrop..."*).
- [ ] **Sync `firebase-blueprint.json` Metadata:** Align `firebase-blueprint.json` enums (`language`, `targetLanguage`, `feedback.category`) with the already-deployed `firestore.rules` (8 languages, 7 feedback categories).
- [ ] **Capture Real UI Screenshots & Publish Hosted Demo URL:** Populate `docs/screenshots/` for the GitHub README and verify live public deployment URL.
- [ ] **Physical Mobile & Assistive Tech Field Testing:** Complete TalkBack/VoiceOver, rear-camera station lighting, and live microphone STT tests across all 8 languages.

---

## 3. Planned Post-Hackathon Enhancements

- **Expand to 11+ Languages:** Evaluate adding **Gujarati (`gu-IN`), Punjabi (`pa-IN`), and Odia (`or-IN`)** across `SUPPORTED_LANGUAGES`, Google Fonts, command parsing, `firestore.rules`, and live `Mayura v1` + `Bulbul v3` verification.
- **Asynchronous Sarvam Document AI Polling:** Add non-blocking job status polling (`/doc-ai/v1/job/...`) for multi-page railway PDF timetables when commuters upload lengthy circulars.
- **PWA Offline Fallback Shell:** Cache the static app shell, 13-entry Smart Symbol Explainer knowledge base, and sample guidance locally so basic reference guidance works in zero-signal underground metro tunnels.
- **Continuous Voice-First Camera Mode:** Hands-free audio guidance hints (*"Hold steady"*, *"Move closer"*) before shutter capture for blind solo travelers.
