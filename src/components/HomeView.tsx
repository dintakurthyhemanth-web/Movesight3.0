import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Download,
  FileText,
  Mic,
  Play,
  ShieldAlert,
  Square,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { VoiceWaveform } from './VoiceWaveform';
import { HERO_STATION_IMAGE, SAMPLE_SIGN_ASSETS, type SampleTransitAsset } from '../data/sampleAssets';
import {
  SUPPORTED_LANGUAGES,
  getLanguageOption,
} from '../utils/movesightLogic';
import type { AppSection, BackendCapabilities, LanguageCode, SpeechPhase } from '../types/movesight';

const WELCOME_SCRIPTS: Record<LanguageCode, string> = {
  'en-IN':
    'Welcome to MoveSight. Point your camera at any station sign, platform number, or notice board, and I will read it aloud clearly. Please always confirm directions with station announcements or staff assistance.',
  'te-IN':
    'మూవ్‌సైట్‌కు స్వాగతం. ఏదైనా స్టేషన్ బోర్డు, ప్లాట్‌ఫారమ్ నంబర్ లేదా నోటీసు ఫోటో తీయండి, నేను దాన్ని స్పష్టంగా చదివి వినిపిస్తాను. దయచేసి ఎల్లప్పుడూ స్టేషన్ ప్రకటనలు లేదా సిబ్బందితో నిర్ధారించుకోండి.',
  'hi-IN':
    'मूवसाइट में आपका स्वागत है। किसी भी स्टेशन साइन, प्लेटफॉर्म नंबर या सूचना बोर्ड की फोटो लें, मैं उसे स्पष्ट आवाज़ में पढ़कर सुनाऊँगा। कृपया हमेशा स्टेशन घोषणाओं या कर्मचारियों से पुष्टि करें।',
  'ta-IN':
    'மூவ்சைட்டிற்கு வரவேற்கிறோம். எந்தவொரு ரயில் நிலையப் பலகையையும் படம் எடுத்துத் தெளிவான குரலில் கேட்டுத் தெரிந்துகொள்ளுங்கள். எப்போதும் நிலைய அறிவிப்புகள் அல்லது ஊழியர்களுடன் உறுதிப்படுத்தவும்.',
  'kn-IN':
    'ಮೂವ್‌ಸೈಟ್‌ಗೆ ಸ್ವಾಗತ. ಯಾವುದೇ ರೈಲು ನಿಲ್ದಾಣದ ಫಲಕವನ್ನು ಫೋಟೋ ತೆಗೆದು ಸ್ಪಷ್ಟ ಧ್ವನಿಯಲ್ಲಿ ಕೇಳಿ ತಿಳಿಯಿರಿ. ದಯವಿಟ್ಟು ನಿಲ್ದಾಣದ ಪ್ರಕಟಣೆಗಳು ಅಥವಾ ಸಿಬ್ಬಂದಿಯೊಂದಿಗೆ ದೃಢೀಕರಿಸಿ.',
  'ml-IN':
    'മൂവ്‌സൈറ്റിലേക്ക് സ്വാഗതം. സ്റ്റേഷൻ ബോർഡുകളുടെ ഫോട്ടോ എടുത്ത് വ്യക്തമായ ശബ്ദത്തിൽ കേട്ട് മനസ്സിലാക്കൂ. ദയവായി സ്റ്റേഷൻ അറിയിപ്പുകളോ ജീവനക്കാരോടോ ഉറപ്പാക്കുക.',
  'bn-IN':
    'মুভসাইটে স্বাগতম। যেকোনো স্টেশন সাইন বা নোটিশ বোর্ডের ছবি তুলুন, আমি স্পষ্ট কণ্ঠে পড়ে শোনাবো। অনুগ্রহ করে সর্বদা স্টেশন ঘোষণা বা কর্মীদের সাথে নিশ্চিত করুন।',
  'mr-IN':
    'मूव्हसाईटमध्ये आपले स्वागत आहे. कोणत्याही स्टेशनच्या पाटीचा फोटो काढा आणि स्पष्ट आवाजात ऐका. कृपया नेहमी स्टेशनच्या घोषणा किंवा कर्मचाऱ्यांकडून खात्री करून घ्या.',
};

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

  const handleToggleWelcomeVoice = () => {
    if (isSpeakingNow) {
      onStopSpeech();
      return;
    }
    onSpeakText(WELCOME_SCRIPTS[language], language);
  };

  return (
    <div className="space-y-12 pb-10">
      {/* Hero Split */}
      <section
        aria-labelledby="hero-heading"
        className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-8"
      >
        <div className="ms-enter flex flex-col justify-center space-y-5 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-[var(--ms-accent)]">
              MoveSight 2.0 · Accessible transit voice assistant
            </p>
            <div className="inline-flex items-center gap-2">
              <label htmlFor="home-language-select" className="sr-only">
                Choose spoken language
              </label>
              <select
                id="home-language-select"
                value={language}
                onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                className={`min-h-[38px] rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ms-ink)] ${getLanguageOption(language).fontClass}`}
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
                className="text-xs font-semibold text-[var(--ms-accent)] hover:underline whitespace-nowrap"
              >
                Test 8 voices
              </button>
            </div>
          </div>

          <h1
            id="hero-heading"
            className="text-[clamp(2rem,4.5vw,3.6rem)] font-bold leading-[1.08] tracking-tight text-[var(--ms-ink)]"
          >
            Read station signs aloud with clarity and confidence
          </h1>
          <p className="max-w-[58ch] text-base leading-relaxed text-[var(--ms-ink-muted)] sm:text-lg">
            MoveSight helps blind and visually impaired commuters identify platform numbers, exit
            arrows, warning boards, and railway notices by turning clear photos into short spoken
            instructions across 8 Indian languages.
          </p>

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={() => onNavigate('scan')}
              className="ms-btn-press inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl bg-[var(--ms-accent)] px-7 py-3 text-base font-semibold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] whitespace-nowrap shrink-0"
            >
              <Camera className="h-5 w-5" aria-hidden="true" />
              Scan Environment
            </button>
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="ms-btn-press inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] px-6 py-3 text-base font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)] hover:bg-[var(--ms-surface-muted)] whitespace-nowrap shrink-0"
            >
              <Upload className="h-5 w-5" aria-hidden="true" />
              Upload Image
            </button>
          </div>

          {/* Interactive Sarvam Voice Greeting Bar */}
          <div className="space-y-3 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-3.5 shadow-xs transition-colors hover:border-[var(--ms-accent)]/60">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleToggleWelcomeVoice}
                className={`ms-btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 ${
                  isSpeakingNow
                    ? 'bg-[var(--ms-danger-bg)] text-[var(--ms-danger-ink)]'
                    : 'bg-[var(--ms-accent)]/12 text-[var(--ms-accent)] hover:bg-[var(--ms-accent)]/20'
                }`}
              >
                {isSpeakingNow ? (
                  <>
                    <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                    Stop Voice
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    Hear Sarvam Intro
                  </>
                )}
              </button>

              <VoiceWaveform
                active={speechPhase === 'speaking'}
                bars={14}
                size="sm"
                className="flex-1 min-w-[90px]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ms-border)]/70 pt-2.5">
              <button
                type="button"
                onClick={() => {
                  onStopSpeech();
                  setShowDemoVideo(true);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--ms-border)] bg-[var(--ms-surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--ms-ink)] transition-colors hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)] whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Watch 15s Demo
              </button>

              <button
                type="button"
                onClick={() => onNavigate('voice')}
                className="inline-flex min-h-[38px] items-center gap-1.5 px-1 text-xs font-semibold text-[var(--ms-accent)] hover:underline whitespace-nowrap"
              >
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                Ask by voice
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <p className="pr-14 text-xs text-[var(--ms-ink-muted)] md:pr-0">
            {isSpeakingNow
              ? speechPhase === 'synthesizing'
                ? 'Connecting to Sarvam Bulbul v3 speech...'
                : `Speaking via ${speechProvider || 'Sarvam Bulbul v3'}`
              : capabilities?.sarvamConfigured
              ? 'Vision OCR active · Sarvam 105B, Bulbul v3, Mayura v1 & Saaras v4 connected · 8 Indian languages'
              : 'Supports 8 Indian languages · Keyboard and screen-reader ready'}
          </p>
        </div>

        {/* Animated Optical Viewfinder Hero Photo */}
        <div className="ms-stagger-1 lg:col-span-6">
          <div className="group relative h-full min-h-[260px] overflow-hidden rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface-muted)] shadow-sm sm:min-h-[320px]">
            <img
              src={HERO_STATION_IMAGE.path}
              alt={HERO_STATION_IMAGE.alt}
              referrerPolicy="no-referrer"
              className="ms-hero-drift h-full w-full object-cover"
            />
            {/* Optical viewfinder corner brackets */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-4">
              <span className="absolute left-0 top-0 h-7 w-7 rounded-tl-lg border-l-2 border-t-2 border-white/75 transition-all duration-300 group-hover:h-9 group-hover:w-9 group-hover:border-sky-300" />
              <span className="absolute right-0 top-0 h-7 w-7 rounded-tr-lg border-r-2 border-t-2 border-white/75 transition-all duration-300 group-hover:h-9 group-hover:w-9 group-hover:border-sky-300" />
              <span className="absolute bottom-0 left-0 h-7 w-7 rounded-bl-lg border-b-2 border-l-2 border-white/75 transition-all duration-300 group-hover:h-9 group-hover:w-9 group-hover:border-sky-300" />
              <span className="absolute bottom-0 right-0 h-7 w-7 rounded-br-lg border-b-2 border-r-2 border-white/75 transition-all duration-300 group-hover:h-9 group-hover:w-9 group-hover:border-sky-300" />
            </div>
            {/* Sweeping soft optical beam */}
            <div
              aria-hidden="true"
              className="ms-scan-beam pointer-events-none absolute inset-x-4 h-[2px] rounded-full bg-gradient-to-r from-transparent via-sky-300/85 to-transparent shadow-[0_0_12px_rgba(125,211,252,0.85)]"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent p-5 text-white">
              <div className="flex items-end justify-between gap-4">
                <p className="max-w-[38ch] text-sm font-medium leading-snug">
                  Built for railway stations, metro concourses, bus terminals, and public transit boards.
                </p>
                {speechPhase === 'speaking' && (
                  <VoiceWaveform
                    active
                    bars={6}
                    size="sm"
                    barClassName="bg-sky-300"
                    className="shrink-0"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Safety Principle Callout */}
      <section
        aria-label="Important safety principle"
        className="ms-stagger-2 flex flex-col gap-3 rounded-2xl border border-[var(--ms-warn-border)] bg-[var(--ms-warn-bg)] p-5 text-[var(--ms-warn-ink)] sm:flex-row sm:items-start sm:gap-4"
      >
        <ShieldAlert className="h-6 w-6 shrink-0 sm:mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-base font-bold">Important safety principle</h2>
          <p className="text-sm leading-relaxed">
            MoveSight is an assistive information tool, not a replacement for a white cane, guide
            dog, official station announcements, or human assistance. If an image is blurry or
            unclear, MoveSight refuses to guess and asks you to recapture.
          </p>
        </div>
      </section>

      {/* Interactive Demo Gallery: real end-to-end sample sign testing */}
      <section aria-labelledby="demo-heading" className="ms-stagger-3 space-y-5">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 id="demo-heading" className="text-2xl font-bold text-[var(--ms-ink)] sm:text-3xl">
              Try a station sign right now
            </h2>
            <p className="mt-1 text-sm text-[var(--ms-ink-muted)] sm:text-base">
              Select any photograph below to run real optical character recognition and Sarvam spoken guidance.
            </p>
            {busySampleId && (
              <p
                role="status"
                aria-live="polite"
                className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-[var(--ms-accent)]"
              >
                <span className="inline-flex gap-1" aria-hidden="true">
                  <span className="ms-dot-1 h-1.5 w-1.5 rounded-full bg-current" />
                  <span className="ms-dot-2 h-1.5 w-1.5 rounded-full bg-current" />
                  <span className="ms-dot-3 h-1.5 w-1.5 rounded-full bg-current" />
                </span>
                Reading selected sign photo — your spoken instruction will open shortly.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onRunSampleNotice}
            className="group inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[var(--ms-accent)] hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Try Station Notice Reader
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="ms-enter flex items-start gap-3 rounded-2xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] p-4 text-[var(--ms-danger-ink)]"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="text-sm leading-relaxed">{errorMessage}</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {SAMPLE_SIGN_ASSETS.map((sample) => {
            const isBusy = busySampleId === sample.id;
            return (
              <article
                key={sample.id}
                className={`ms-card-interactive group flex flex-col overflow-hidden rounded-2xl border bg-[var(--ms-surface)] ${
                  isBusy ? 'border-[var(--ms-accent)] ring-2 ring-[var(--ms-accent)]/25' : 'border-[var(--ms-border)] hover:border-[var(--ms-accent)]'
                }`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--ms-surface-muted)]">
                  <img
                    src={sample.imagePath}
                    alt={sample.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  {/* Hover viewfinder corners */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                  >
                    <span className="absolute left-0 top-0 h-5 w-5 rounded-tl border-l-2 border-t-2 border-white/90" />
                    <span className="absolute right-0 top-0 h-5 w-5 rounded-tr border-r-2 border-t-2 border-white/90" />
                    <span className="absolute bottom-0 left-0 h-5 w-5 rounded-bl border-b-2 border-l-2 border-white/90" />
                    <span className="absolute bottom-0 right-0 h-5 w-5 rounded-br border-b-2 border-r-2 border-white/90" />
                  </div>
                  {/* Active scanning beam when analyzing this sample */}
                  {isBusy && (
                    <div aria-hidden="true" className="absolute inset-0 bg-slate-950/35">
                      <div className="ms-shimmer absolute inset-0" />
                      <div className="ms-scan-beam absolute inset-x-2 h-[3px] rounded-full bg-sky-300 shadow-[0_0_16px_rgba(125,211,252,0.95)]" />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div>
                    <h3 className="text-lg font-semibold text-[var(--ms-ink)]">{sample.title}</h3>
                    <p className="mt-1 text-sm text-[var(--ms-ink-muted)]">{sample.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busySampleId !== null}
                    onClick={() => onRunSampleSign(sample)}
                    className="ms-btn-press inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface-muted)] px-4 py-2.5 text-sm font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)] hover:bg-[var(--ms-accent)] hover:text-[var(--ms-accent-ink)] disabled:opacity-60"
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

      {/* 3-Step Workflow */}
      <section aria-labelledby="workflow-heading" className="grid grid-cols-1 gap-8 border-t border-[var(--ms-border)] pt-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <h2 id="workflow-heading" className="text-2xl font-bold text-[var(--ms-ink)]">
            How MoveSight works
          </h2>
          <p className="text-sm leading-relaxed text-[var(--ms-ink-muted)] sm:text-base">
            We separate visual reading from Sarvam language explanation so an AI language model
            never pretends to see what is not legible.
          </p>
        </div>

        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
          {[
            {
              num: '01',
              title: 'Capture or upload',
              body: 'Point your phone camera at a sign or notice board, or pick an existing image or PDF.',
            },
            {
              num: '02',
              title: 'Verify clarity',
              body: 'Vision OCR extracts text, arrows, and symbols. Low-clarity frames are stopped safely.',
            },
            {
              num: '03',
              title: 'Speak with Sarvam',
              body: 'Sarvam 105B, Mayura, and Bulbul v3 deliver natural audio across 8 Indian languages.',
            },
          ].map((step) => (
            <li
              key={step.num}
              className="ms-card-interactive space-y-2 rounded-2xl border border-transparent bg-[var(--ms-surface)]/70 p-4 hover:border-[var(--ms-border)]"
            >
              <span className="font-mono text-sm font-semibold tabular-nums text-[var(--ms-accent)]">
                {step.num}
              </span>
              <h3 className="text-lg font-semibold text-[var(--ms-ink)]">{step.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--ms-ink-muted)]">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Secondary Tools Grid */}
      <section aria-labelledby="tools-heading" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="ms-card-interactive group flex min-h-[104px] items-start gap-4 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5 text-left hover:border-[var(--ms-accent)]"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--ms-accent)]/10 text-[var(--ms-accent)] transition-transform group-hover:scale-105">
            <Volume2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-lg font-semibold text-[var(--ms-ink)] group-hover:text-[var(--ms-accent)]">
              Commuter Dashboard &amp; Symbol Explainer
            </h3>
            <p className="mt-1 text-sm text-[var(--ms-ink-muted)]">
              Quick scan hub, accessibility toggles, recent scan replay, and verified railway &amp; metro symbol meanings.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('languages')}
          className="ms-card-interactive group flex min-h-[104px] items-start gap-4 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5 text-left hover:border-[var(--ms-accent)]"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--ms-accent)]/10 text-[var(--ms-accent)] transition-transform group-hover:scale-105">
            <Play className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-lg font-semibold text-[var(--ms-ink)] group-hover:text-[var(--ms-accent)]">
              Language Centre (8 Indian Scripts)
            </h3>
            <p className="mt-1 text-sm text-[var(--ms-ink-muted)]">
              Preview Bulbul v3 speakers and run live Mayura v1 + Bulbul v3 voice checks across English, Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, and Marathi.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('notice')}
          className="ms-card-interactive group flex min-h-[104px] items-start gap-4 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5 text-left hover:border-[var(--ms-accent)]"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--ms-accent)]/10 text-[var(--ms-accent)] transition-transform group-hover:scale-105">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-lg font-semibold text-[var(--ms-ink)] group-hover:text-[var(--ms-accent)]">
              Station Notice Reader
            </h3>
            <p className="mt-1 text-sm text-[var(--ms-ink-muted)]">
              Upload railway or metro PDF notices and service boards to hear train delays, gates, and platform changes.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('voice')}
          className="ms-card-interactive group flex min-h-[104px] items-start gap-4 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5 text-left hover:border-[var(--ms-accent)]"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--ms-accent)]/10 text-[var(--ms-accent)] transition-transform group-hover:scale-105">
            <Mic className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-lg font-semibold text-[var(--ms-ink)] group-hover:text-[var(--ms-accent)]">
              Interactive Voice Studio
            </h3>
            <p className="mt-1 text-sm text-[var(--ms-ink-muted)]">
              Converse live using Sarvam Saaras v4, Sarvam 105B, and Bulbul v3—or trigger any command with one tap.
            </p>
          </div>
        </button>
      </section>

      {/* 15-Second Walkthrough Video Modal (Sarvam Bulbul v3 Human Voiceover) */}
      {showDemoVideo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-video-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onClick={() => setShowDemoVideo(false)}
        >
          <div
            className="ms-sheet-enter w-full max-w-4xl overflow-hidden rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-[var(--ms-border)] px-5 py-3.5">
              <div>
                <h2 id="demo-video-title" className="text-lg font-bold text-[var(--ms-ink)]">
                  MoveSight 15-Second Walkthrough
                </h2>
                <p className="text-xs text-[var(--ms-ink-muted)]">
                  Narrated with natural human voice via Sarvam Bulbul v3
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/src/assets/videos/movesight_demo_15s.mp4"
                  download="movesight_demo_15s.mp4"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface-muted)] px-3.5 text-xs font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download MP4
                </a>
                <button
                  type="button"
                  onClick={() => setShowDemoVideo(false)}
                  aria-label="Close demo video"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[var(--ms-ink-muted)] hover:bg-[var(--ms-surface-muted)] hover:text-[var(--ms-ink)]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="bg-slate-950">
              <video
                src="/src/assets/videos/movesight_demo_15s.mp4"
                controls
                autoPlay
                playsInline
                preload="metadata"
                className="aspect-video w-full"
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
