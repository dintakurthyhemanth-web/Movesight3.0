import { useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  BookmarkPlus,
  FileText,
  Loader2,
  Play,
  Square,
  Upload,
} from 'lucide-react';
import { TransitPageHeader } from './TransitPageHeader';
import { VoiceWaveform } from './VoiceWaveform';
import { SAMPLE_NOTICE_ASSET, TRANSIT_ARTWORKS } from '../data/sampleAssets';
import {
  SUPPORTED_LANGUAGES,
  formatProviderSummary,
  getLanguageOption,
  validateUploadMetadata,
} from '../utils/movesightLogic';
import type { LanguageCode, NoticeAnalysisResponse, SpeechPhase } from '../types/movesight';

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

interface NoticeReaderViewProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  result: NoticeAnalysisResponse | null;
  onAnalyzeNoticeFile: (file: File) => Promise<void>;
  onRunSampleNotice: () => Promise<void>;
  isAnalyzing: boolean;
  errorMessage: string | null;
  isSpeaking: boolean;
  speechPhase?: SpeechPhase;
  onSpeak: (text: string, lang: LanguageCode) => void;
  onStopSpeech: () => void;
  isSignedIn: boolean;
  onSaveNoticeToHistory: () => void;
  savedNotice: boolean;
  isSavingNotice: boolean;
}

export function NoticeReaderView({
  language,
  onLanguageChange,
  result,
  onAnalyzeNoticeFile,
  onRunSampleNotice,
  isAnalyzing,
  errorMessage,
  isSpeaking,
  speechPhase = 'idle',
  onSpeak,
  onStopSpeech,
  isSignedIn,
  onSaveNoticeToHistory,
  savedNotice,
  isSavingNotice,
}: NoticeReaderViewProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [showRawText, setShowRawText] = useState(false);

  const handleFileChange = (file: File | undefined) => {
    setLocalError(null);
    if (!file) return;
    const check = validateUploadMetadata({
      mimeType: file.type,
      sizeBytes: file.size,
      maxBytes: MAX_BYTES,
      allowedTypes: ALLOWED_TYPES,
    });
    if (!check.valid) {
      setLocalError(check.error || 'Please choose a PDF, JPG, PNG, or WebP notice under 8 MB.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const displayError = localError || errorMessage;
  const activeSummary =
    result && result.targetLanguage !== 'en-IN' ? result.summaryTranslated : result?.summaryEn ?? '';
  const summaryLangOpt = getLanguageOption(result?.targetLanguage ?? language);

  return (
    <div className="space-y-8 pb-10">
      <TransitPageHeader
        kicker="Document & Circular Reader · Sarvam Document AI"
        title="Station Notice Reader"
        description="Dedicated reader for printed railway notices, metro service boards, and PDF advisories. Keep short directional sign scanning in Scan Environment."
        artwork={TRANSIT_ARTWORKS.transitTerminalNight}
        rightSlot={
          <div className="flex items-center gap-2.5">
            <label htmlFor="notice-language" className="text-sm font-medium text-[var(--ms-ink-muted)] whitespace-nowrap">
              Summary language
            </label>
            <select
              id="notice-language"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className={`min-h-[48px] rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-3.5 py-2 text-sm font-semibold text-[var(--ms-ink)] ${getLanguageOption(language).fontClass}`}
            >
              {SUPPORTED_LANGUAGES.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label} ({opt.nativeLabel})
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* Upload + Sample Notice */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-5 rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 lg:col-span-7">
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />

          <div className="flex min-h-[200px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--ms-border)] bg-[var(--ms-canvas)] p-6 text-center">
            <FileText className="mb-3 h-10 w-10 text-[var(--ms-teal)]" aria-hidden="true" />
            <p className="text-base font-bold text-[var(--ms-ink)]">
              {selectedFile ? selectedFile.name : 'Upload a station notice (PDF or image)'}
            </p>
            <p className="mt-1 text-sm text-[var(--ms-ink-muted)]">
              {selectedFile
                ? `${Math.round(selectedFile.size / 1024)} KB · ${selectedFile.type}`
                : 'Accepts PDF, JPG, PNG, or WebP up to 8 MB'}
            </p>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-teal)]"
              >
                <Upload className="h-4 w-4 text-[var(--ms-teal)]" aria-hidden="true" />
                {selectedFile ? 'Change File' : 'Choose File'}
              </button>

              <button
                type="button"
                disabled={!selectedFile || isAnalyzing}
                onClick={() => selectedFile && onAnalyzeNoticeFile(selectedFile)}
                className="ms-btn-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-2.5 text-sm font-bold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:opacity-50"
              >
                {isAnalyzing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <FileText className="h-4 w-4" aria-hidden="true" />
                )}
                {isAnalyzing ? 'Reading notice...' : 'Read Notice'}
              </button>
            </div>
          </div>

          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] p-3.5 text-sm text-[var(--ms-danger-ink)]"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>{displayError}</p>
            </div>
          )}
        </section>

        {/* Built-in real sample notice */}
        <aside className="flex flex-col gap-4 rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 lg:col-span-5">
          <h2 className="text-lg font-bold text-[var(--ms-ink)]">Sample railway notice</h2>
          <div className="relative flex gap-4">
            <div className="relative h-36 w-28 shrink-0 overflow-hidden rounded-xl border border-[var(--ms-border)] bg-[#060919]">
              <img
                src={SAMPLE_NOTICE_ASSET.imagePath}
                alt={SAMPLE_NOTICE_ASSET.alt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              {isAnalyzing && (
                <div aria-hidden="true" className="absolute inset-0 bg-[#0B1026]/50">
                  <div className="ms-scan-beam absolute inset-x-1 h-[3px] rounded-full bg-[var(--ms-accent)] shadow-[0_0_12px_rgba(245,158,11,0.95)]" />
                </div>
              )}
            </div>
            <div className="flex flex-col justify-between gap-3">
              <div>
                <p className="text-base font-bold text-[var(--ms-ink)]">{SAMPLE_NOTICE_ASSET.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ms-ink-muted)]">
                  Test real notice extraction, key bullet summaries, and spoken audio instantly.
                </p>
              </div>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={onRunSampleNotice}
                className="ms-btn-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-4 py-2 text-sm font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)] disabled:opacity-60"
              >
                {isAnalyzing ? 'Reading...' : 'Analyze Sample Notice'}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Results Panel */}
      {result && (
        <section
          aria-labelledby="notice-result-heading"
          className="space-y-5 rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <p className="text-sm font-medium text-[var(--ms-teal)]">
                {result.readable ? 'Notice extracted' : 'Unreadable notice'}
                <span aria-hidden="true"> · </span>
                <span className="text-[var(--ms-ink-muted)]">{result.confidence} clarity</span>
              </p>
              <h2 id="notice-result-heading" className="mt-0.5 text-2xl font-bold text-[var(--ms-ink)]">
                {result.title}
              </h2>
            </div>

            {isSignedIn && (
              <button
                type="button"
                disabled={savedNotice || isSavingNotice}
                onClick={onSaveNoticeToHistory}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-4 py-2 text-sm font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-teal)] whitespace-nowrap shrink-0 disabled:opacity-70"
              >
                {savedNotice ? (
                  <>
                    <BookmarkCheck className="h-4 w-4 text-[var(--ms-teal)]" aria-hidden="true" />
                    Saved
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
                    {isSavingNotice ? 'Saving...' : 'Save to History'}
                  </>
                )}
              </button>
            )}
          </div>

          <div
            aria-live="polite"
            className={`rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-5 text-lg leading-relaxed text-[var(--ms-ink)] ${summaryLangOpt.fontClass}`}
          >
            {activeSummary}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => onSpeak(activeSummary, result.targetLanguage)}
              className="ms-btn-press inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-3 text-base font-bold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)]"
            >
              <Play className="h-5 w-5" aria-hidden="true" />
              {isSpeaking ? 'Replay Notice' : 'Read Notice Aloud'}
            </button>
            <button
              type="button"
              onClick={onStopSpeech}
              className="ms-btn-press inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-5 py-3 text-base font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-danger-border)]"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              Stop
            </button>
            <VoiceWaveform active={isSpeaking || speechPhase === 'speaking'} bars={10} size="sm" className="sm:ml-2" />
          </div>

          {result.keyPoints.length > 0 && (
            <div>
              <h3 className="text-base font-bold text-[var(--ms-ink)]">Key details</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--ms-ink)]">
                {result.keyPoints.map((point, idx) => (
                  <li key={`${idx}-${point.slice(0, 12)}`}>{point}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-3 border-t border-[var(--ms-border)] pt-4">
            <button
              type="button"
              onClick={() => setShowRawText((v) => !v)}
              aria-expanded={showRawText}
              className="inline-flex min-h-[48px] items-center text-sm font-semibold text-[var(--ms-teal)] hover:underline"
            >
              {showRawText ? 'Hide exact extracted text' : 'Show exact extracted text'}
            </button>
            {showRawText && (
              <pre className="whitespace-pre-wrap rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-4 font-mono text-xs leading-relaxed text-[var(--ms-ink)]">
                {result.rawText || 'No verbatim text extracted.'}
              </pre>
            )}
            <p className="text-xs text-[var(--ms-ink-muted)]">
              {result.safetyNote} · Services: {formatProviderSummary(result.providers)}
            </p>
            {result.warnings.length > 0 && (
              <p className="text-xs text-[var(--ms-warn-ink)]">{result.warnings.join(' ')}</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
