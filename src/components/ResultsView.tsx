import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookmarkCheck,
  BookmarkPlus,
  Camera,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Play,
  RotateCcw,
  ShieldAlert,
  Square,
  Upload,
} from 'lucide-react';
import { VoiceWaveform } from './VoiceWaveform';
import {
  SUPPORTED_LANGUAGES,
  formatProviderSummary,
  getCategoryLabel,
  getConfidenceLabel,
  getLanguageOption,
} from '../utils/movesightLogic';
import type {
  FeedbackCategory,
  LanguageCode,
  ScanAnalysisResponse,
  SpeechPhase,
} from '../types/movesight';

interface ResultsViewProps {
  result: ScanAnalysisResponse | null;
  previewUrl: string | null;
  isSpeaking: boolean;
  speechPhase?: SpeechPhase;
  activeSpeechProvider: string;
  isTranslating: boolean;
  isExplaining: boolean;
  savedToHistory: boolean;
  isSavingHistory: boolean;
  isSignedIn: boolean;
  saveHistoryConsent: boolean;
  onSpeak: (text: string, lang: LanguageCode) => void;
  onStopSpeech: () => void;
  onTranslateTo: (lang: LanguageCode) => void;
  onExplainAgain: () => void;
  onSaveToHistory: () => void;
  onScanAgain: () => void;
  onUploadAnother?: () => void;
  onAskByVoice?: () => void;
  onSignInPrompt: () => void;
  onQuickFeedback?: (category: FeedbackCategory, detail: string) => Promise<void>;
}

export function ResultsView({
  result,
  previewUrl,
  isSpeaking,
  speechPhase = 'idle',
  activeSpeechProvider,
  isTranslating,
  isExplaining,
  savedToHistory,
  isSavingHistory,
  isSignedIn,
  saveHistoryConsent,
  onSpeak,
  onStopSpeech,
  onTranslateTo,
  onExplainAgain,
  onSaveToHistory,
  onScanAgain,
  onUploadAnother,
  onAskByVoice,
  onSignInPrompt,
  onQuickFeedback,
}: ResultsViewProps) {
  const [quickStatus, setQuickStatus] = useState<string | null>(null);
  const [sendingFeedback, setSendingFeedback] = useState(false);

  const handleReport = async (category: FeedbackCategory, label: string) => {
    if (!result || !onQuickFeedback) return;
    if (!isSignedIn) {
      setQuickStatus('Please sign in via Scan History or Settings to submit feedback.');
      return;
    }
    setSendingFeedback(true);
    setQuickStatus(null);
    try {
      await onQuickFeedback(
        category,
        `[${label}] (${result.targetLanguage}) Sign: "${result.extraction.originalText.slice(0, 120)}"`
      );
      setQuickStatus(`Saved feedback: ${label}. Thank you!`);
    } catch (err) {
      setQuickStatus(err instanceof Error ? err.message : 'Could not save feedback right now.');
    } finally {
      setSendingFeedback(false);
    }
  };
  if (!result) {
    return (
      <section className="mx-auto max-w-xl py-12 text-center">
        <div className="rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-8 shadow-lg">
          <Camera className="mx-auto mb-4 h-11 w-11 text-[var(--ms-teal)]" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-[var(--ms-ink)]">No scan result yet</h1>
          <p className="mt-2 text-base text-[var(--ms-ink-muted)]">
            Capture or upload a station sign photo to see recognised text and hear clear spoken instructions.
          </p>
          <button
            type="button"
            onClick={onScanAgain}
            className="ms-btn-press mt-6 inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-3 text-base font-bold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)]"
          >
            Open Camera Scanner
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </section>
    );
  }

  const activeInstruction =
    result.targetLanguage === 'en-IN' ? result.instructionEn : result.instructionTranslated;
  const langOption = getLanguageOption(result.targetLanguage);
  const categoryLabel = getCategoryLabel(result.extraction.category);
  const confidenceLabel = getConfidenceLabel(result.extraction.confidence);

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-[var(--ms-teal)]">
            {categoryLabel}
            <span aria-hidden="true"> · </span>
            <span className="text-[var(--ms-ink-muted)]">{confidenceLabel}</span>
          </p>
          <h1 className="mt-0.5 text-3xl font-bold tracking-tight text-[var(--ms-ink)]">
            {result.isUnclear ? 'Please recapture this sign' : 'Results and Instructions'}
          </h1>
        </div>

        <button
          type="button"
          onClick={onScanAgain}
          className="ms-btn-press inline-flex min-h-[48px] items-center justify-center gap-2 self-start rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-teal)] sm:self-auto"
        >
          <Camera className="h-4 w-4 text-[var(--ms-teal)]" aria-hidden="true" />
          Scan Another Sign
        </button>
      </div>

      {/* Primary Clarity Banner */}
      {result.isUnclear ? (
        <div
          role="alert"
          className="flex flex-col gap-4 rounded-2xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] p-5 text-[var(--ms-danger-ink)] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-base font-bold">Could not recognise confidently</h2>
              <p className="text-sm leading-relaxed">
                MoveSight never guesses unreadable text, platform numbers, or directions. Hold the
                camera steady in better light and capture again, or upload a clearer photo.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={onScanAgain}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-4 py-2 text-sm font-bold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)]"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              Retake Photo
            </button>
            {onUploadAnother && (
              <button
                type="button"
                onClick={onUploadAnother}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-danger-border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--ms-danger-ink)] hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)]"
              >
                <Upload className="h-4 w-4 text-[var(--ms-teal)]" aria-hidden="true" />
                Upload Photo
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-2xl border border-[var(--ms-ok-border)] bg-[var(--ms-ok-bg)] p-4 text-[var(--ms-ok-ink)]">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="text-sm font-medium">
            Recognised with {confidenceLabel.toLowerCase()}. Read the spoken guidance below and verify with station announcements.
          </p>
        </div>
      )}

      {/* Main Split: Spoken Instruction + Original Captured Evidence */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Spoken Instruction Card */}
        <section
          aria-labelledby="spoken-instruction-heading"
          className="space-y-5 rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 lg:col-span-7"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 id="spoken-instruction-heading" className="text-xl font-bold text-[var(--ms-ink)]">
              Spoken instruction ({langOption.label})
            </h2>

            {/* 8-language selector */}
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
              <label htmlFor="result-language-select" className="text-xs font-medium text-[var(--ms-ink-muted)] whitespace-nowrap">
                Language
              </label>
              <select
                id="result-language-select"
                value={result.targetLanguage}
                disabled={isTranslating}
                onChange={(e) => onTranslateTo(e.target.value as LanguageCode)}
                className={`min-h-[48px] w-full max-w-full rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-3 py-2 text-sm font-semibold text-[var(--ms-ink)] sm:w-auto ${langOption.fontClass}`}
              >
                {SUPPORTED_LANGUAGES.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label} ({opt.nativeLabel})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            aria-live="polite"
            className={`min-h-[96px] rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-5 text-lg font-medium leading-relaxed text-[var(--ms-ink)] sm:text-xl ${langOption.fontClass}`}
          >
            {isTranslating ? (
              <span className="inline-flex items-center gap-2 text-[var(--ms-ink-muted)]">
                <Loader2 className="h-5 w-5 animate-spin text-[var(--ms-accent)]" aria-hidden="true" />
                Translating instruction...
              </span>
            ) : (
              activeInstruction
            )}
          </div>

          {/* Primary Audio Playback Controls */}
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              disabled={isTranslating}
              aria-busy={speechPhase === 'synthesizing'}
              onClick={() => onSpeak(activeInstruction, result.targetLanguage)}
              className="ms-btn-press inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-3 text-base font-bold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:opacity-60"
            >
              <Play className="h-5 w-5" aria-hidden="true" />
              {isSpeaking ? 'Replay Audio' : 'Read Aloud'}
            </button>

            <button
              type="button"
              onClick={onStopSpeech}
              className="ms-btn-press inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-5 py-3 text-base font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-danger-border)]"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              Stop
            </button>

            {!result.isUnclear && (
              <button
                type="button"
                disabled={isExplaining}
                onClick={onExplainAgain}
                className="ms-btn-press inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface-muted)] px-5 py-3 text-base font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-teal)] disabled:opacity-60"
              >
                {isExplaining ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <RotateCcw className="h-4 w-4 text-[var(--ms-teal)]" aria-hidden="true" />
                )}
                Explain Again
              </button>
            )}
          </div>

          {/* Live Sarvam Waveform Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-4 py-3">
            <div className="flex items-center gap-3">
              <VoiceWaveform active={isSpeaking || speechPhase === 'speaking'} bars={12} size="sm" />
              <span className="text-xs font-medium text-[var(--ms-ink-muted)]">
                {speechPhase === 'synthesizing'
                  ? 'Synthesizing Sarvam Bulbul v3 speech...'
                  : isSpeaking && activeSpeechProvider
                  ? `Speaking via ${activeSpeechProvider}`
                  : 'Ready to speak via Sarvam Bulbul v3'}
              </span>
            </div>

            {onAskByVoice && (
              <button
                type="button"
                onClick={onAskByVoice}
                className="inline-flex min-h-[48px] items-center gap-1.5 px-2 text-xs font-semibold text-[var(--ms-teal)] hover:underline whitespace-nowrap"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Ask a follow-up by voice
              </button>
            )}
          </div>

          {/* Safety Note */}
          <div className="flex items-start gap-2.5 border-t border-[var(--ms-border)] pt-4 text-sm text-[var(--ms-ink-muted)]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ms-accent)]" aria-hidden="true" />
            <p>{result.safetyNote}</p>
          </div>

          {/* Consent-based Save to History */}
          <div className="flex flex-col gap-3 border-t border-[var(--ms-border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[var(--ms-ink-muted)]">
              {isSignedIn
                ? saveHistoryConsent
                  ? 'Only text results are saved—raw photos are never stored.'
                  : 'Turn on history consent in Settings or save this text summary manually.'
                : 'Sign in with Google in Scan History to save text-only results.'}
            </p>
            {isSignedIn ? (
              <button
                type="button"
                disabled={savedToHistory || isSavingHistory}
                onClick={onSaveToHistory}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-4 py-2 text-sm font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-teal)] whitespace-nowrap shrink-0 disabled:opacity-70"
              >
                {savedToHistory ? (
                  <>
                    <BookmarkCheck className="h-4 w-4 text-[var(--ms-teal)]" aria-hidden="true" />
                    Saved
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
                    {isSavingHistory ? 'Saving...' : 'Save to History'}
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignInPrompt}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-4 py-2 text-sm font-semibold text-[var(--ms-accent)] hover:border-[var(--ms-accent)] whitespace-nowrap shrink-0"
              >
                Sign in to save
              </button>
            )}
          </div>

          {/* Inline Quick Feedback */}
          {onQuickFeedback && (
            <div className="space-y-2 border-t border-[var(--ms-border)] pt-4">
              <p className="text-xs font-semibold text-[var(--ms-ink-muted)]">
                Report an issue with this result
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { category: 'recognition' as FeedbackCategory, label: 'Wrong recognition' },
                  { category: 'translation' as FeedbackCategory, label: 'Wrong translation' },
                  { category: 'pronunciation' as FeedbackCategory, label: 'Wrong pronunciation' },
                  { category: 'unclear' as FeedbackCategory, label: 'Unclear instruction' },
                ].map((item) => (
                  <button
                    key={item.category}
                    type="button"
                    disabled={sendingFeedback}
                    onClick={() => handleReport(item.category, item.label)}
                    className="min-h-[44px] rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--ms-ink)] transition-colors hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)] disabled:opacity-60"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {quickStatus && (
                <p aria-live="polite" className="text-xs font-medium text-[var(--ms-teal)]">
                  {quickStatus}
                </p>
              )}
            </div>
          )}
        </section>

        {/* Original Recognised Text & Photo Evidence */}
        <aside className="space-y-5 rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 lg:col-span-5">
          <h2 className="text-lg font-bold text-[var(--ms-ink)]">
            Original recognised sign
          </h2>

          {previewUrl && (
            <div className="overflow-hidden rounded-xl border border-[var(--ms-border)] bg-[#FBF7F0]">
              <img
                src={previewUrl}
                alt="Analyzed station sign photograph"
                referrerPolicy="no-referrer"
                className="max-h-[220px] w-full object-contain"
              />
            </div>
          )}

          <div className="space-y-3 text-sm">
            <div>
              <h3 className="font-semibold text-[var(--ms-ink-muted)]">Exact extracted text</h3>
              <p className="mt-1 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-3 font-mono text-sm text-[var(--ms-ink)]">
                {result.extraction.originalText || 'No legible text detected'}
              </p>
              {result.extraction.detectedLines.length > 1 && (
                <ul className="mt-2 space-y-1 text-xs text-[var(--ms-ink-muted)]">
                  {result.extraction.detectedLines.map((line, i) => (
                    <li key={`${i}-${line}`} className="rounded-lg bg-[var(--ms-canvas)]/70 px-2.5 py-1 font-mono text-[var(--ms-ink)]">
                      Line {i + 1}: {line}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {result.extraction.arrows.length > 0 && (
              <div>
                <h3 className="font-semibold text-[var(--ms-ink-muted)]">Directional arrows</h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[var(--ms-ink)]">
                  {result.extraction.arrows.map((arrow, idx) => {
                    const low = arrow.toLowerCase();
                    const ArrowIcon = low.includes('left')
                      ? ArrowLeft
                      : low.includes('up') || low.includes('straight') || low.includes('forward')
                      ? ArrowUp
                      : low.includes('down')
                      ? ArrowDown
                      : ArrowRight;
                    const animClass = low.includes('left')
                      ? 'ms-arrow-left'
                      : low.includes('up') || low.includes('straight') || low.includes('forward')
                      ? 'ms-arrow-up'
                      : low.includes('down')
                      ? 'ms-arrow-down'
                      : 'ms-arrow-right';
                    return (
                      <span
                        key={`${idx}-${arrow}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-2.5 py-1 text-xs font-semibold"
                      >
                        <ArrowIcon className={`h-4 w-4 text-[var(--ms-accent)] ${animClass}`} aria-hidden="true" />
                        {arrow}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {result.extraction.symbols.length > 0 && (
              <div>
                <h3 className="font-semibold text-[var(--ms-ink-muted)]">Recognised symbols</h3>
                <p className="mt-1 text-[var(--ms-ink)]">
                  {result.extraction.symbols.join(' · ')}
                </p>
              </div>
            )}

            {result.targetLanguage !== 'en-IN' && (
              <div>
                <h3 className="font-semibold text-[var(--ms-ink-muted)]">English interpretation</h3>
                <p className="mt-1 leading-relaxed text-[var(--ms-ink)]">
                  {result.instructionEn}
                </p>
              </div>
            )}

            {result.knowledgeHits && result.knowledgeHits.length > 0 && (
              <div className="border-t border-[var(--ms-border)] pt-3">
                <h3 className="text-xs font-semibold text-[var(--ms-teal)]">
                  Verified transit term guidance
                </h3>
                <ul className="mt-1.5 space-y-1.5">
                  {result.knowledgeHits.map((hit) => (
                    <li
                      key={hit.id}
                      className="rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-3 py-2 text-xs text-[var(--ms-ink-muted)]"
                    >
                      <span className="font-semibold text-[var(--ms-ink)]">{hit.label}: </span>
                      {hit.meaning}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="border-t border-[var(--ms-border)] pt-3">
              <h3 className="text-xs font-semibold text-[var(--ms-ink-muted)]">Services used</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ms-ink-muted)]">
                {formatProviderSummary(result.providers)}
              </p>
              {result.preprocessingNote && (
                <p className="mt-1 text-xs text-[var(--ms-teal)]">
                  Preprocessing: {result.preprocessingNote}
                </p>
              )}
            </div>

            {result.warnings.length > 0 && (
              <div className="rounded-xl border border-[var(--ms-warn-border)] bg-[var(--ms-warn-bg)] p-3 text-xs text-[var(--ms-warn-ink)]">
                {result.warnings.join(' ')}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
