import {
  AlertCircle,
  AlertTriangle,
  Camera,
  ChevronRight,
  FileText,
  Mic,
  ShieldAlert,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import { VoiceWaveform } from './VoiceWaveform';
import { SAMPLE_SIGN_ASSETS, TRANSIT_ARTWORKS, type SampleTransitAsset } from '../data/sampleAssets';
import { getUiStrings } from '../data/uiStrings';
import { SUPPORTED_LANGUAGES, getLanguageOption } from '../utils/movesightLogic';
import type { AppSection, BackendCapabilities, LanguageCode, SpeechPhase } from '../types/movesight';

interface HomeViewProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  speechPhase: SpeechPhase;
  speechProvider: string;
  onSpeakText: (text: string, lang: LanguageCode) => void;
  onStopSpeech: () => void;
  onNavigate: (section: AppSection, options?: { scannerMode?: 'sign_reader' | 'path_alert' }) => void;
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
  errorMessage,
}: HomeViewProps) {
  const ui = getUiStrings(language);
  const langOption = getLanguageOption(language);
  const isSpeakingNow = speechPhase === 'speaking' || speechPhase === 'synthesizing';

  const handleToggleWelcomeVoice = () => {
    if (isSpeakingNow) {
      onStopSpeech();
      return;
    }
    onSpeakText(ui.home.welcomeScript, language);
  };

  const fourActions = [
    {
      id: 'scan-sign',
      title: ui.home.scanSignTitle,
      description: ui.home.scanSignDesc,
      icon: Camera,
      primary: true,
      experimental: false,
      onClick: () => onNavigate('scan', { scannerMode: 'sign_reader' }),
    },
    {
      id: 'read-notice',
      title: ui.home.readNoticeTitle,
      description: ui.home.readNoticeDesc,
      icon: FileText,
      primary: false,
      experimental: false,
      onClick: () => onNavigate('notice'),
    },
    {
      id: 'obstacle-awareness',
      title: ui.home.obstacleTitle,
      description: ui.home.obstacleDesc,
      icon: AlertTriangle,
      primary: false,
      experimental: true,
      onClick: () => onNavigate('scan', { scannerMode: 'path_alert' }),
    },
    {
      id: 'ask-movesight',
      title: ui.home.askTitle,
      description: ui.home.askDesc,
      icon: Mic,
      primary: false,
      experimental: true,
      onClick: () => onNavigate('voice'),
    },
  ];

  return (
    <div className={`space-y-8 pb-8 ${langOption.fontClass}`}>
      {/* Clean Voice-First Home Stage */}
      <section
        aria-labelledby="home-hero-heading"
        className="ms-card-surface relative overflow-hidden rounded-[24px] p-5 text-[var(--ms-ink)] sm:p-8"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <img
            src={TRANSIT_ARTWORKS.stationGoldenHour.path}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-22"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#FBF7F0]/95 via-[#FBF7F0]/92 to-[#FBF7F0]/96" />
        </div>

        <div className="relative z-10 space-y-6">
          {/* Language & Voice Greeting Strip */}
          <div className="flex flex-col gap-3 border-b border-[#8A6420]/25 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[0.9375rem] font-semibold text-[var(--ms-ink)]">
                {ui.home.languageLabel}:
              </span>
              <div className="flex flex-wrap gap-2" role="group" aria-label={ui.home.languageLabel}>
                {SUPPORTED_LANGUAGES.map((opt) => {
                  const selected = opt.code === language;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => onLanguageChange(opt.code)}
                      aria-pressed={selected}
                      className={`min-h-[48px] rounded-xl border px-3.5 py-2 text-[1rem] font-semibold transition-colors ${opt.fontClass} ${
                        selected
                          ? 'border-[var(--ms-accent)] bg-[var(--ms-accent)] text-white'
                          : 'border-[#8A6420]/35 bg-white text-[var(--ms-ink)] hover:border-[var(--ms-accent)]'
                      }`}
                    >
                      {opt.nativeLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleToggleWelcomeVoice}
                className={`ms-btn-press inline-flex min-h-[48px] items-center gap-2 rounded-xl px-4 py-2 text-[1rem] font-semibold ${
                  isSpeakingNow
                    ? 'border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] text-[var(--ms-danger-ink)]'
                    : 'border border-[var(--ms-accent)]/40 bg-[#ECF5F2] text-[var(--ms-accent)] hover:bg-[var(--ms-accent)] hover:text-white'
                }`}
              >
                {isSpeakingNow ? (
                  <>
                    <Square className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
                    <span>{ui.home.stopVoice}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{ui.home.hearWelcome}</span>
                  </>
                )}
              </button>
              {speechPhase === 'speaking' && (
                <VoiceWaveform active bars={8} size="sm" barClassName="bg-[var(--ms-accent)]" />
              )}
            </div>
          </div>

          <div className="space-y-2">
            <h1
              id="home-hero-heading"
              className="text-[2.1875rem] font-semibold leading-[1.25] tracking-tight text-[var(--ms-ink)] md:text-[2.625rem]"
            >
              {ui.home.heading}
            </h1>
            <p className="max-w-[60ch] text-[1.125rem] leading-[1.6] text-[var(--ms-ink-muted)]">
              {ui.home.subheading}
            </p>
            {isSpeakingNow && (
              <p role="status" aria-live="polite" className="text-[0.9375rem] font-semibold text-[var(--ms-accent)]">
                {speechPhase === 'synthesizing'
                  ? 'Synthesizing voice via Sarvam Bulbul...'
                  : speechProvider || 'Speaking'}
              </p>
            )}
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

          {/* 4 Fixed Primary Action Buttons */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {fourActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={action.onClick}
                  className={`ms-btn-press group flex min-h-[104px] w-full items-center justify-between gap-4 rounded-2xl border-2 p-5 text-left transition-all ${
                    action.primary
                      ? 'border-[var(--ms-accent)] bg-[var(--ms-accent)] text-white shadow-[var(--ms-shadow-elevated)] hover:bg-[var(--ms-accent-hover)]'
                      : 'border-[#8A6420]/35 bg-white text-[var(--ms-ink)] shadow-[var(--ms-shadow-card)] hover:border-[var(--ms-accent)]'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                        action.primary
                          ? 'bg-white/15 text-white'
                          : 'border border-[#8A6420]/25 bg-[#FBF7F0] text-[var(--ms-accent)]'
                      }`}
                    >
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[1.375rem] font-semibold leading-[1.25]">
                          {action.title}
                        </span>
                        {action.experimental && (
                          <span className="rounded-md border border-[#B45309]/40 bg-[#FEF3C7] px-2 py-0.5 text-[0.75rem] font-semibold text-[#78350F]">
                            {ui.home.experimentalBadge}
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-[1rem] leading-[1.5] ${
                          action.primary ? 'text-white/95' : 'text-[var(--ms-ink-muted)]'
                        }`}
                      >
                        {action.description}
                      </p>
                    </div>
                  </div>
                  <ChevronRight
                    className={`h-6 w-6 shrink-0 transition-transform group-hover:translate-x-1 ${
                      action.primary ? 'text-white' : 'text-[var(--ms-accent)]'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#8A6420]/35 bg-white px-4 py-2 text-[1rem] font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)]"
            >
              <Upload className="h-4 w-4 text-[var(--ms-accent)]" aria-hidden="true" />
              <span>{ui.home.uploadPhotoLink}</span>
            </button>

            <button
              type="button"
              onClick={onRunSampleNotice}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl px-3 py-2 text-[1rem] font-semibold text-[var(--ms-accent)] hover:underline"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>{ui.notice.sampleNoticeBtn}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Safety reminder band */}
      <section
        aria-label={ui.safetyModal.title}
        className="ms-champagne-band flex flex-col items-start gap-3 rounded-2xl p-5 text-[var(--ms-ink)] sm:flex-row sm:items-center"
      >
        <ShieldAlert className="h-6 w-6 shrink-0 text-[#5E4110]" aria-hidden="true" />
        <p className="text-[1rem] leading-[1.6]">
          {ui.safetyModal.caneRule} {ui.safetyModal.uncertaintyRule}
        </p>
      </section>

      {/* Sample Station Photos for Quick Testing */}
      <section aria-labelledby="sample-photos-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="sample-photos-heading" className="text-[1.25rem] font-semibold text-[var(--ms-ink)]">
            {ui.home.testSamplesLabel}
          </h2>
          {busySampleId && (
            <span role="status" aria-live="polite" className="text-[1rem] font-semibold text-[var(--ms-accent)]">
              {ui.scan.analyzingSpoken}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {SAMPLE_SIGN_ASSETS.map((sample) => {
            const isBusy = busySampleId === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                disabled={busySampleId !== null}
                onClick={() => onRunSampleSign(sample)}
                className="ms-card-surface group flex items-center gap-4 rounded-2xl p-3.5 text-left transition-colors hover:border-[var(--ms-accent)] disabled:opacity-60"
              >
                <img
                  src={sample.imagePath}
                  alt={sample.alt}
                  className="h-20 w-24 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-[1.0625rem] font-semibold text-[var(--ms-ink)] group-hover:text-[var(--ms-accent)]">
                    {sample.title}
                  </p>
                  <p className="line-clamp-2 text-[0.875rem] text-[var(--ms-ink-muted)]">
                    {isBusy ? ui.scan.analyzingSpoken : sample.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
