/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Download,
  FileText,
  Languages,
  Mic,
  Play,
  ShieldAlert,
  Square,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { VoiceWaveform } from './VoiceWaveform';
import {
  HERO_STATION_IMAGE,
  SAMPLE_SIGN_ASSETS,
  TRANSIT_ARTWORKS,
  type SampleTransitAsset,
} from '../data/sampleAssets';
import {
  SUPPORTED_LANGUAGES,
  getLanguageOption,
} from '../utils/movesightLogic';
import type { AppSection, BackendCapabilities, LanguageCode, SpeechPhase } from '../types/movesight';

const WELCOME_SCRIPTS: Record<LanguageCode, string> = {
  'en-IN':
    'Welcome to MoveSight. Turning signs into sound. Point your camera at any station sign, platform number, or notice board, and I will read it aloud clearly. Please always confirm directions with station announcements or staff assistance.',
  'te-IN':
    'మూవ్‌సైట్‌కు స్వాగతం. సైన్‌లను ధ్వనిగా మారుస్తోంది. ఏదైనా స్టేషన్ బోర్డు, ప్లాట్‌ఫారమ్ నంబర్ లేదా నోటీసు ఫోటో తీయండి, నేను దాన్ని స్పష్టంగా చదివి వినిపిస్తాను. దయచేసి ఎల్లప్పుడూ స్టేషన్ ప్రకటనలు లేదా సిబ్బందితో నిర్ధారించుకోండి.',
  'hi-IN':
    'मूवसाइट में आपका स्वागत है। संकेतों को आवाज़ में बदलना। किसी भी स्टेशन साइन, प्लेटफॉर्म नंबर या सूचना बोर्ड की फोटो लें, मैं उसे स्पष्ट आवाज़ में पढ़कर सुनाऊँगा। कृपया हमेशा स्टेशन घोषणाओं या कर्मचारियों से पुष्टि करें।',
  'ta-IN':
    'மூவ்சைட்டிற்கு வரவேற்கிறோம். பலகைகளை ஒலியாக மாற்றுதல். எந்தவொரு ரயில் நிலையப் பலகையையும் படம் எடுத்துத் தெளிவான குரலில் கேட்டுத் தெரிந்துகொள்ளுங்கள். எப்போதும் நிலைய அறிவிப்புகள் அல்லது ஊழியர்களுடன் உறுதிப்படுத்தவும்.',
  'kn-IN':
    'ಮೂವ್‌ಸೈಟ್‌ಗೆ ಸ್ವಾಗತ. ಚಿಹ್ನೆಗಳನ್ನು ಧ್ವನಿಯನ್ನಾಗಿ ಮಾಡುವುದು. ಯಾವುದೇ ರೈಲು ನಿಲ್ದಾಣದ ಫಲಕವನ್ನು ಫೋಟೋ ತೆಗೆದು ಸ್ಪಷ್ಟ ಧ್ವನಿಯಲ್ಲಿ ಕೇಳಿ ತಿಳಿಯಿರಿ. ದಯವಿಟ್ಟು ನಿಲ್ದಾಣದ ಪ್ರಕಟಣೆಗಳು ಅಥವಾ ಸಿಬ್ಬಂದಿಯೊಂದಿಗೆ ದೃಢೀಕರಿಸಿ.',
  'ml-IN':
    'മൂവ്‌സൈറ്റിലേക്ക് സ്വാഗതം. അടയാളങ്ങളെ ശബ്ദമാക്കി മാറ്റുന്നു. സ്റ്റേഷൻ ബോർഡുകളുടെ ഫോട്ടോ എടുത്ത് വ്യക്തമായ ശബ്ദത്തിൽ കേട്ട് മനസ്സിലാക്കൂ. ദയവായി സ്റ്റേഷൻ അറിയിപ്പുകളോ ജീവനക്കാരോടോ ഉറപ്പാക്കുക.',
  'bn-IN':
    'মুভসাইটে স্বাগতম। সাইন থেকে শব্দে রূপান্তর। যেকোনো স্টেশন সাইন বা নোটিশ বোর্ডের ছবি তুলুন, আমি স্পষ্ট কণ্ঠে পড়ে শোনাবো। অনুগ্রহ করে সর্বদা স্টেশন ঘোষণা বা কর্মীদের সাথে নিশ্চিত করুন।',
  'mr-IN':
    'मूव्हसाईटमध्ये आपले स्वागत आहे. पाटीचा आवाज करणे. कोणत्याही स्टेशनच्या पाटीचा फोटो काढा आणि स्पष्ट आवाजात ऐका. कृपया नेहमी स्टेशनच्या घोषणा किंवा कर्मचाऱ्यांकडून खात्री करून घ्या.',
};

function useScrollReveal() {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    observer.observe(el);

    const safetyTimer = window.setTimeout(() => setVisible(true), 1200);
    return () => {
      observer.disconnect();
      window.clearTimeout(safetyTimer);
    };
  }, []);

  return { ref, visible };
}

interface HomeViewProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  speechPhase: SpeechPhase;
  speechProvider: string;
  onSpeakText: (text: string, lang: LanguageCode) => void;
  onStopSpeech: () => void;
  onNavigate: (section: AppSection) => void;
  onRunSampleSign: (sample: SampleTransitAsset) => void;
  onRunSampleNotice: () => void;
  busySampleId: string | null;
  capabilities: BackendCapabilities | null;
  errorMessage?: string | null;
}

export function HomeView({
  language,
  onLanguageChange,
  speechPhase,
  speechProvider,
  onSpeakText,
  onStopSpeech,
  onNavigate,
  onRunSampleSign,
  onRunSampleNotice,
  busySampleId,
  capabilities,
  errorMessage,
}: HomeViewProps) {
  const [showDemoVideo, setShowDemoVideo] = useState(false);
  const isSpeakingNow = speechPhase === 'speaking' || speechPhase === 'synthesizing';
  const langOption = getLanguageOption(language);

  const galleryReveal = useScrollReveal();
  const workflowReveal = useScrollReveal();
  const toolsReveal = useScrollReveal();

  const handleToggleWelcomeVoice = () => {
    if (isSpeakingNow) {
      onStopSpeech();
      return;
    }
    onSpeakText(WELCOME_SCRIPTS[language], language);
  };

  return (
    <div className="space-y-12 pb-12 sm:space-y-16">
      {/* Hero Section: Warm Ivory Luxury Editorial with Soft Ivory Backdrop Overlay */}
      <section
        aria-labelledby="hero-heading"
        className="ms-card-surface relative overflow-hidden rounded-[24px] p-5 text-[var(--ms-ink)] sm:rounded-[28px] sm:p-8 lg:p-10"
      >
        {/* Preserved Golden Hour Anime Station Backdrop with Soft Ivory Overlay & Gentle Parallax */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <img
            src={TRANSIT_ARTWORKS.stationGoldenHour.path}
            alt=""
            referrerPolicy="no-referrer"
            className="ms-hero-drift h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#FBF7F0]/96 via-[#FBF7F0]/90 to-[#FBF7F0]/72" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#FBF7F0]/92 via-transparent to-[#FBF7F0]/65" />
        </div>

        <div className="relative z-10 grid grid-cols-1 items-stretch gap-7 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Mission, Language Selector, Dominant "Scan a sign" CTA, Live Welcome Speech */}
          <div className="flex flex-col justify-center space-y-4 sm:space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#8A6420]/25 pb-3">
              <p className="text-[1rem] text-[var(--ms-ink-muted)]">
                <span className="font-semibold text-[#6B4C14]">Turning signs into sound</span>
                <span className="hidden sm:inline" aria-hidden="true"> · </span>
                <span className="hidden sm:inline">Accessible transit voice guide</span>
              </p>

              <div className="flex items-center gap-2">
                <label htmlFor="home-language-select" className="sr-only sm:not-sr-only sm:text-[1rem] sm:font-semibold sm:text-[var(--ms-ink)]">
                  Language
                </label>
                <select
                  id="home-language-select"
                  value={language}
                  onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                  className={`min-h-[48px] rounded-xl border border-[#8A6420]/35 bg-white px-3 py-2 text-[1rem] font-semibold text-[var(--ms-ink)] shadow-xs ${langOption.fontClass}`}
                >
                  {SUPPORTED_LANGUAGES.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label} ({opt.nativeLabel})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onNavigate('languages')}
                  className="hidden min-h-[48px] items-center px-2 text-[1rem] font-semibold text-[var(--ms-accent)] hover:underline whitespace-nowrap sm:inline-flex"
                >
                  Test 8 voices
                </button>
              </div>
            </div>

            {/* Scale: 35px (2.1875rem) on phones, 44px (2.75rem) on desktop; line-height 1.3; Noto Serif 600 */}
            <h1
              id="hero-heading"
              className={`text-[2.1875rem] font-semibold leading-[1.3] tracking-tight text-[var(--ms-ink)] md:text-[2.75rem] ${langOption.fontClass}`}
            >
              Hear railway &amp; metro signs clearly in your language
            </h1>

            <p className="max-w-[60ch] text-[1.125rem] leading-[1.6] text-[var(--ms-ink-muted)]">
              <span className="ms-brand-wordmark text-[var(--ms-ink)]">MoveSight</span> turns platform
              numbers, exit arrows, and station notices into calm spoken instructions across 8 Indian
              languages.
            </p>

            {/* Primary Focal Action: "Scan a sign" in Emerald #0F5C4A with crisp White text */}
            <div className="flex flex-col gap-3 pt-0.5 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={() => onNavigate('scan')}
                className="ms-btn-press inline-flex min-h-[56px] items-center justify-center gap-3 rounded-2xl bg-[var(--ms-accent)] px-8 py-3.5 text-[1.125rem] font-semibold text-[var(--ms-accent-ink)] shadow-[var(--ms-shadow-elevated)] hover:bg-[var(--ms-accent-hover)] whitespace-nowrap shrink-0"
              >
                <Camera className="h-5 w-5" aria-hidden="true" />
                Scan a sign
              </button>

              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="ms-btn-press inline-flex min-h-[54px] items-center justify-center gap-3 rounded-2xl border border-[#8A6420]/35 bg-white px-7 py-3 text-[1rem] font-semibold text-[var(--ms-ink)] shadow-xs hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)] whitespace-nowrap shrink-0"
              >
                <Upload className="h-5 w-5 text-[var(--ms-accent)]" aria-hidden="true" />
                Upload image or PDF
              </button>
            </div>

            {/* Interactive Sarvam Voice Welcome Card with Live Audio Waveform */}
            <div className="rounded-2xl border border-[#8A6420]/25 bg-white/95 p-4 shadow-[var(--ms-shadow-card)]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={handleToggleWelcomeVoice}
                  className={`ms-btn-press inline-flex min-h-[48px] items-center gap-2.5 rounded-xl px-5 py-2.5 text-[1rem] font-semibold whitespace-nowrap shrink-0 ${
                    isSpeakingNow
                      ? 'border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] text-[var(--ms-danger-ink)]'
                      : 'border border-[var(--ms-accent)]/35 bg-[#ECF5F2] text-[var(--ms-accent)] hover:bg-[var(--ms-accent)] hover:text-white'
                  }`}
                >
                  {isSpeakingNow ? (
                    <>
                      <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                      Stop voice greeting
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      Hear welcome speech
                    </>
                  )}
                </button>

                <VoiceWaveform
                  active={speechPhase === 'speaking'}
                  bars={16}
                  size="sm"
                  barClassName="bg-[var(--ms-accent)]"
                  className="min-w-[110px] max-w-xs flex-1"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#8A6420]/20 pt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onStopSpeech();
                    setShowDemoVideo(true);
                  }}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#8A6420]/30 bg-[var(--ms-canvas)] px-4 py-2 text-[1rem] font-semibold text-[var(--ms-ink)] transition-colors hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)] whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-current text-[#8A6420]" aria-hidden="true" />
                  Watch 15s walkthrough
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('voice')}
                  className="inline-flex min-h-[48px] items-center gap-2 px-2 text-[1rem] font-semibold text-[var(--ms-accent)] hover:underline whitespace-nowrap"
                >
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  Open voice assistant
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <p role="status" aria-live="polite" className="text-[1rem] text-[var(--ms-ink-muted)]">
              {isSpeakingNow
                ? speechPhase === 'synthesizing'
                  ? 'Synthesizing voice via Sarvam Bulbul v3...'
                  : `Speaking aloud via ${speechProvider || 'Sarvam Bulbul v3'}`
                : capabilities?.sarvamConfigured
                ? 'Vision OCR active · Sarvam 105B, Bulbul v3, Mayura v1 & Saaras v4 connected · 8 Indian languages'
                : 'Keyboard and screen-reader ready across 8 Indian languages'}
            </p>
          </div>

          {/* Right Column: Preserved Commuter Illustration with Soft Ivory Scrim & Subtle Gold Scan Beam */}
          <div className="lg:col-span-5">
            <div className="group relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-[#8A6420]/30 bg-[#F1E4C9] shadow-[var(--ms-shadow-elevated)]">
              <img
                src={HERO_STATION_IMAGE.path}
                alt={HERO_STATION_IMAGE.alt}
                referrerPolicy="no-referrer"
                className="ms-hero-drift h-full w-full object-cover"
              />

              {/* Soft Ivory Overlay Scrim */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#FBF7F0]/95 via-[#FBF7F0]/22 to-transparent"
              />

              {/* Subtle Gold Optical Viewfinder Corner Brackets */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-4">
                <span className="absolute left-0 top-0 h-7 w-7 rounded-tl-lg border-l-2 border-t-2 border-[#8A6420]/80" />
                <span className="absolute right-0 top-0 h-7 w-7 rounded-tr-lg border-r-2 border-t-2 border-[#8A6420]/80" />
                <span className="absolute bottom-0 left-0 h-7 w-7 rounded-bl-lg border-b-2 border-l-2 border-[#8A6420]/80" />
                <span className="absolute bottom-0 right-0 h-7 w-7 rounded-br-lg border-b-2 border-r-2 border-[#8A6420]/80" />
              </div>

              {/* Gentle Scanning Light Beam */}
              <div
                aria-hidden="true"
                className="ms-scan-beam pointer-events-none absolute inset-x-4 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#8A6420] to-transparent opacity-80"
              />

              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-5">
                <div className="flex-1 rounded-xl border border-[#8A6420]/30 bg-white/94 p-4 shadow-sm backdrop-blur-md">
                  <p className="text-[1rem] font-semibold text-[var(--ms-accent)]">
                    Optical scan to speech
                  </p>
                  <p className="mt-1 text-[1rem] leading-[1.5] text-[var(--ms-ink)]">
                    Built for railway stations, metro concourses, and bus terminals across India.
                  </p>
                </div>
                {speechPhase === 'speaking' && (
                  <div className="rounded-xl border border-[#8A6420]/30 bg-white/94 p-2.5 shadow-sm">
                    <VoiceWaveform
                      active
                      bars={6}
                      size="sm"
                      barClassName="bg-[var(--ms-accent)]"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Champagne Section Band: Important Safety Principle */}
      <section
        aria-label="Important safety principle"
        className="ms-champagne-band ms-stagger-1 flex flex-col items-start gap-4 rounded-2xl p-6 text-[var(--ms-ink)] sm:flex-row sm:items-center sm:p-7"
      >
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#8A6420]/35 bg-white text-[#6B4C14]">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h2 className="text-[1.375rem] font-semibold leading-[1.3] text-[var(--ms-ink)]">
            Important safety principle
          </h2>
          <p className="text-[1rem] leading-[1.6] text-[var(--ms-ink)]">
            <span className="ms-brand-wordmark">MoveSight</span> is an assistive information tool, not
            a replacement for a white cane, guide dog, official station announcements, or human
            assistance. If an image is blurry or unclear, <span className="ms-brand-wordmark">MoveSight</span> refuses to guess and asks you to recapture.
          </p>
        </div>
      </section>

      <div className="ms-gold-divider" aria-hidden="true" />

      {/* Interactive Demo Gallery: Try a station sign right now */}
      <section
        ref={galleryReveal.ref}
        aria-labelledby="demo-heading"
        className={`ms-reveal ${galleryReveal.visible ? 'is-visible' : ''} space-y-6`}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 id="demo-heading" className="text-[1.75rem] font-semibold leading-[1.3] text-[var(--ms-ink)]">
              Try a station sign right now
            </h2>
            <p className="mt-1.5 text-[1.125rem] leading-[1.6] text-[var(--ms-ink-muted)]">
              Select any photograph below to run real optical character recognition and spoken guidance.
            </p>
            {busySampleId && (
              <p
                role="status"
                aria-live="polite"
                className="mt-2 inline-flex items-center gap-2 text-[1rem] font-semibold text-[var(--ms-accent)]"
              >
                <span className="inline-flex gap-1" aria-hidden="true">
                  <span className="ms-dot-1 h-1.5 w-1.5 rounded-full bg-current" />
                  <span className="ms-dot-2 h-1.5 w-1.5 rounded-full bg-current" />
                  <span className="ms-dot-3 h-1.5 w-1.5 rounded-full bg-current" />
                </span>
                Scanning sign photo — your spoken instruction will open shortly.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onRunSampleNotice}
            className="group inline-flex min-h-[48px] items-center gap-2 text-[1rem] font-semibold text-[var(--ms-accent)] hover:underline whitespace-nowrap shrink-0"
          >
            Try Station Notice Reader
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] p-4 text-[var(--ms-danger-ink)]"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="text-[1rem] leading-[1.6]">{errorMessage}</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {SAMPLE_SIGN_ASSETS.map((sample) => {
            const isBusy = busySampleId === sample.id;
            return (
              <article
                key={sample.id}
                className={`ms-card-surface ms-card-interactive group flex flex-col overflow-hidden rounded-2xl ${
                  isBusy
                    ? 'border-[var(--ms-accent)] ring-2 ring-[var(--ms-accent)]/25'
                    : 'hover:border-[#8A6420]/50'
                }`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1E4C9]">
                  <img
                    src={sample.imagePath}
                    alt={sample.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                  >
                    <span className="absolute left-0 top-0 h-5 w-5 rounded-tl border-l-2 border-t-2 border-white" />
                    <span className="absolute right-0 top-0 h-5 w-5 rounded-tr border-r-2 border-t-2 border-white" />
                    <span className="absolute bottom-0 left-0 h-5 w-5 rounded-bl border-b-2 border-l-2 border-white" />
                    <span className="absolute bottom-0 right-0 h-5 w-5 rounded-br border-b-2 border-r-2 border-white" />
                  </div>
                  {isBusy && (
                    <div aria-hidden="true" className="absolute inset-0 bg-[#FBF7F0]/55">
                      <div className="ms-shimmer absolute inset-0" />
                      <div className="ms-scan-beam absolute inset-x-2 h-[3px] rounded-full bg-[var(--ms-accent)]" />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between gap-5 p-6">
                  <div>
                    <h3 className="text-[1.375rem] font-semibold leading-[1.3] text-[var(--ms-ink)]">
                      {sample.title}
                    </h3>
                    <p className="mt-1.5 text-[1rem] leading-[1.6] text-[var(--ms-ink-muted)]">
                      {sample.subtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busySampleId !== null}
                    onClick={() => onRunSampleSign(sample)}
                    className="ms-btn-press inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-4 py-3 text-[1rem] font-semibold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:opacity-60"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    {isBusy ? 'Analyzing sign...' : `Analyze ${sample.title}`}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Champagne Section Band: "How MoveSight works" */}
      <section
        ref={workflowReveal.ref}
        aria-labelledby="workflow-heading"
        className={`ms-champagne-band ms-reveal ${workflowReveal.visible ? 'is-visible' : ''} space-y-8 rounded-[28px] p-6 sm:p-10`}
      >
        <div className="max-w-2xl">
          <h2 id="workflow-heading" className="text-[1.75rem] font-semibold leading-[1.3] text-[var(--ms-ink)]">
            How <span className="ms-brand-wordmark">MoveSight</span> works
          </h2>
          <p className="mt-2 text-[1.125rem] leading-[1.6] text-[var(--ms-ink-muted)]">
            A calm four-step pipeline designed for clarity, regional language accuracy, and zero guesswork.
          </p>
        </div>

        <ol className="grid grid-cols-1 divide-y divide-[#8A6420]/25 rounded-2xl border border-[#8A6420]/25 bg-white shadow-[var(--ms-shadow-card)] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {[
            {
              num: '01',
              title: 'Scan',
              body: 'Capture a sign with your camera or upload an image or notice PDF.',
            },
            {
              num: '02',
              title: 'Read',
              body: 'Vision OCR extracts text, platform numbers, and arrows with clarity checks.',
            },
            {
              num: '03',
              title: 'Translate',
              body: 'Mayura v1 translates instructions into your selected regional Indian language.',
            },
            {
              num: '04',
              title: 'Listen',
              body: 'Bulbul v3 speaks clear guidance aloud with interactive playback controls.',
            },
          ].map((step) => (
            <li key={step.num} className="flex flex-col justify-between p-6 sm:p-7">
              <div className="space-y-3">
                <span className="font-mono text-[1rem] font-semibold tabular-nums tracking-wider text-[#6B4C14]">
                  {step.num}
                </span>
                <h3 className="text-[1.375rem] font-semibold leading-[1.3] text-[var(--ms-ink)]">
                  {step.title}
                </h3>
                <p className="text-[1rem] leading-[1.6] text-[var(--ms-ink-muted)]">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Secondary Feature Navigation Grid */}
      <section
        ref={toolsReveal.ref}
        aria-label="Additional MoveSight tools"
        className={`ms-reveal ${toolsReveal.visible ? 'is-visible' : ''} space-y-6`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[1.75rem] font-semibold leading-[1.3] text-[var(--ms-ink)]">
            More tools for independent travel
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="ms-card-surface ms-card-interactive group flex min-h-[120px] items-start gap-5 rounded-2xl p-6 text-left hover:border-[var(--ms-accent)]"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#8A6420]/25 bg-[#FBF7F0] text-[var(--ms-accent)] transition-colors group-hover:bg-[var(--ms-accent)] group-hover:text-white">
              <Volume2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-[1.375rem] font-semibold leading-[1.3] text-[var(--ms-ink)] group-hover:text-[var(--ms-accent)]">
                Commuter Dashboard &amp; Symbol Guide
              </h3>
              <p className="mt-1.5 text-[1rem] leading-[1.6] text-[var(--ms-ink-muted)]">
                Quick scan hub, accessibility preferences, recent scan replay, and verified railway &amp; metro symbol explanations.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('languages')}
            className="ms-card-surface ms-card-interactive group flex min-h-[120px] items-start gap-5 rounded-2xl p-6 text-left hover:border-[var(--ms-accent)]"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#8A6420]/25 bg-[#FBF7F0] text-[var(--ms-accent)] transition-colors group-hover:bg-[var(--ms-accent)] group-hover:text-white">
              <Languages className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-[1.375rem] font-semibold leading-[1.3] text-[var(--ms-ink)] group-hover:text-[var(--ms-accent)]">
                Language Centre (8 Indian Languages)
              </h3>
              <p className="mt-1.5 text-[1rem] leading-[1.6] text-[var(--ms-ink-muted)]">
                Test Mayura v1 translation and Bulbul v3 voice speakers across English, Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, and Marathi.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('notice')}
            className="ms-card-surface ms-card-interactive group flex min-h-[120px] items-start gap-5 rounded-2xl p-6 text-left hover:border-[var(--ms-accent)]"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#8A6420]/25 bg-[#FBF7F0] text-[var(--ms-accent)] transition-colors group-hover:bg-[var(--ms-accent)] group-hover:text-white">
              <FileText className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-[1.375rem] font-semibold leading-[1.3] text-[var(--ms-ink)] group-hover:text-[var(--ms-accent)]">
                Station Notice Reader
              </h3>
              <p className="mt-1.5 text-[1rem] leading-[1.6] text-[var(--ms-ink-muted)]">
                Upload railway or metro PDF notices and schedule boards to hear train delays, gate assignments, and platform changes.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('voice')}
            className="ms-card-surface ms-card-interactive group flex min-h-[120px] items-start gap-5 rounded-2xl p-6 text-left hover:border-[var(--ms-accent)]"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#8A6420]/25 bg-[#FBF7F0] text-[var(--ms-accent)] transition-colors group-hover:bg-[var(--ms-accent)] group-hover:text-white">
              <Mic className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-[1.375rem] font-semibold leading-[1.3] text-[var(--ms-ink)] group-hover:text-[var(--ms-accent)]">
                Interactive Voice Studio
              </h3>
              <p className="mt-1.5 text-[1rem] leading-[1.6] text-[var(--ms-ink-muted)]">
                Converse live using Sarvam Saaras v4 speech recognition, Sarvam 105B reasoning, and Bulbul v3 voice synthesis.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* 15-Second Walkthrough Video Modal */}
      {showDemoVideo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-video-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1B16]/65 p-4 backdrop-blur-sm"
          onClick={() => setShowDemoVideo(false)}
        >
          <div
            className="ms-sheet-enter w-full max-w-4xl overflow-hidden rounded-3xl border border-[#8A6420]/35 bg-[var(--ms-surface)] text-[var(--ms-ink)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#8A6420]/25 px-6 py-4">
              <div>
                <h2 id="demo-video-title" className="text-[1.375rem] font-semibold text-[var(--ms-ink)]">
                  <span className="ms-brand-wordmark">MoveSight</span> 15-Second Walkthrough Video
                </h2>
                <p className="text-[1rem] text-[var(--ms-ink-muted)]">
                  Explained with humanizer voice via Sarvam Bulbul v3
                </p>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href="/src/assets/videos/movesight_demo_15s.mp4"
                  download="movesight_demo_15s.mp4"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#8A6420]/35 bg-[var(--ms-canvas)] px-4 text-[1rem] font-semibold text-[var(--ms-ink)] transition-colors hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)] whitespace-nowrap"
                >
                  <Download className="h-4 w-4 text-[var(--ms-accent)]" aria-hidden="true" />
                  Download MP4
                </a>
                <button
                  type="button"
                  onClick={() => setShowDemoVideo(false)}
                  aria-label="Close demo video"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-xl text-[var(--ms-ink-muted)] hover:bg-[var(--ms-surface-muted)] hover:text-[var(--ms-ink)]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="bg-[#1F1B16] p-2">
              <video
                src="/src/assets/videos/movesight_demo_15s.mp4"
                controls
                playsInline
                preload="metadata"
                className="aspect-video w-full rounded-xl"
              >
                Your browser does not support embedded video playback.
              </video>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
