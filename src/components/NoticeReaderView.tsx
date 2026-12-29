import { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  Calendar,
  Clock,
  FileText,
  Info,
  Loader2,
  Play,
  Square,
  TrainFront,
  Upload,
} from 'lucide-react';
import { TransitPageHeader } from './TransitPageHeader';
import { VoiceWaveform } from './VoiceWaveform';
import { SAMPLE_NOTICE_ASSET, TRANSIT_ARTWORKS } from '../data/sampleAssets';
import { getUiStrings } from '../data/uiStrings';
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
  const [isDragging, setIsDragging] = useState(false);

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

  const ui = getUiStrings(language);
  const resultUi = getUiStrings(result?.targetLanguage ?? language);
  const displayError = localError || errorMessage;
  const activeExplanation = result
    ? result.targetLanguage !== 'en-IN'
      ? result.simpleExplanationTranslated || result.summaryTranslated
      : result.simpleExplanationEn || result.summaryEn
    : '';
  const summaryLangOpt = getLanguageOption(result?.targetLanguage ?? language);
  const fullTextValue = result ? result.fullExtractedText || result.rawText : '';

  return (
    <div className="space-y-8 pb-10">
      <TransitPageHeader
        kicker="Document & Circular Reader · Sarvam Document AI"
        title={ui.notice.pageTitle}
        description={ui.notice.pageDescription}
        artwork={TRANSIT_ARTWORKS.transitTerminalNight}
        rightSlot={
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
            <label htmlFor="notice-language" className="text-sm font-semibold text-[var(--ms-ink)] whitespace-nowrap">
              {ui.home.languageLabel}
            </label>
            <select
              id="notice-language"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className={`min-h-[48px] w-full max-w-full rounded-xl border border-[#8A6420]/35 bg-white px-3.5 py-2 text-sm font-semibold text-[var(--ms-ink)] shadow-xs sm:w-auto ${getLanguageOption(language).fontClass}`}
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

      {/* Always visible honesty disclaimer */}
      <div className="flex items-center gap-3 rounded-2xl border-2 border-[#B45309]/40 bg-[#FEF3C7] px-4 py-3 text-[#78350F]">
        <Info className="h-5 w-5 shrink-0" aria-hidden="true" />
        <p className="text-[1rem] font-semibold">{ui.notice.disclaimerBanner}</p>
      </div>

      {/* Upload + Sample Notice */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="ms-card-surface space-y-5 rounded-3xl border border-[#8A6420]/25 bg-white p-6 lg:col-span-7">
          <input
            ref={inputRef}
            type="file"
            tabIndex={-1}
            aria-hidden="true"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFileChange(e.dataTransfer.files?.[0]);
            }}
            className={`flex min-h-[220px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
              isDragging
                ? 'border-[var(--ms-accent)] bg-[#ECF5F2]'
                : 'border-[#8A6420]/35 bg-[#FBF7F0] hover:border-[var(--ms-accent)]/60'
            }`}
          >
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#0F5C4A]/20 bg-[#ECF5F2] text-[var(--ms-accent)] shadow-xs">
              <FileText className="h-7 w-7" aria-hidden="true" />
            </div>
            <p className="text-[1.125rem] font-semibold text-[var(--ms-ink)]">
              {selectedFile ? selectedFile.name : ui.notice.chooseFile}
            </p>
            <p className="mt-1 text-sm text-[var(--ms-ink-muted)]">
              {selectedFile
                ? `${Math.round(selectedFile.size / 1024)} KB · ${selectedFile.type}`
                : 'PDF, JPG, PNG, or WebP up to 8 MB'}
            </p>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="ms-btn-press inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#8A6420]/35 bg-white px-5 py-2.5 text-sm font-semibold text-[var(--ms-ink)] shadow-xs hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)]"
              >
                <Upload className="h-4 w-4 text-[var(--ms-accent)]" aria-hidden="true" />
                {selectedFile ? 'Change File' : ui.notice.chooseFile}
              </button>

              <button
                type="button"
                disabled={!selectedFile || isAnalyzing}
                onClick={() => selectedFile && onAnalyzeNoticeFile(selectedFile)}
                className="ms-btn-press inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-2.5 text-sm font-semibold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:cursor-not-allowed disabled:bg-[#0F5C4A]/55 disabled:text-white"
              >
                {isAnalyzing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <FileText className="h-4 w-4" aria-hidden="true" />
                )}
                {isAnalyzing ? 'Reading notice...' : ui.notice.readNotice}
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

        {/* Built-in real sample notice in warm Champagne band */}
        <aside className="ms-champagne-band flex flex-col justify-between gap-4 rounded-3xl p-6 shadow-[var(--ms-shadow-card)] lg:col-span-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold tracking-wide text-[#6B4C14]">
              Instant Walkthrough Demo
            </p>
            <h2 className="text-[1.25rem] font-semibold text-[var(--ms-ink)]">
              Sample railway notice
            </h2>
          </div>

          <div className="relative flex flex-col gap-4 sm:flex-row lg:flex-row">
            <div className="relative h-36 w-28 shrink-0 overflow-hidden rounded-xl border border-[#8A6420]/35 bg-white shadow-xs">
              <img
                src={SAMPLE_NOTICE_ASSET.imagePath}
                alt={SAMPLE_NOTICE_ASSET.alt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              {isAnalyzing && (
                <div aria-hidden="true" className="absolute inset-0 bg-[#FBF7F0]/60">
                  <div className="ms-scan-beam absolute inset-x-1 h-[3px] rounded-full bg-[var(--ms-accent)]" />
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col justify-between gap-3">
              <div>
                <p className="text-base font-semibold text-[var(--ms-ink)]">{SAMPLE_NOTICE_ASSET.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ms-ink-muted)]">
                  Test real notice extraction, key bullet summaries, and spoken audio instantly.
                </p>
              </div>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={onRunSampleNotice}
                className="ms-btn-press inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-4 py-2.5 text-sm font-semibold text-[var(--ms-accent-ink)] shadow-xs hover:bg-[var(--ms-accent-hover)] disabled:opacity-60"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                {isAnalyzing ? 'Reading...' : ui.notice.sampleNoticeBtn}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Ordered 4-Part Results Panel */}
      {result && (
        <section
          aria-labelledby="notice-result-heading"
          className={`ms-card-surface space-y-6 rounded-3xl border border-[#8A6420]/30 bg-white p-6 sm:p-8 ${summaryLangOpt.fontClass}`}
        >
          <div className="flex flex-col justify-between gap-3 border-b border-[#8A6420]/20 pb-4 sm:flex-row sm:items-start">
            <div>
              <p className="text-sm font-semibold text-[var(--ms-accent)]">
                {result.sourceDisclaimer || resultUi.notice.disclaimerBanner}
                <span aria-hidden="true"> · </span>
                <span className="font-normal text-[var(--ms-ink-muted)]">{result.confidence} clarity</span>
              </p>
              <h2 id="notice-result-heading" className="mt-1 text-[1.5rem] font-semibold text-[var(--ms-ink)]">
                {result.title}
              </h2>
            </div>

            {isSignedIn && (
              <button
                type="button"
                disabled={savedNotice || isSavingNotice}
                onClick={onSaveNoticeToHistory}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#8A6420]/35 bg-[#FBF7F0] px-4 py-2 text-sm font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)] whitespace-nowrap shrink-0 disabled:opacity-70"
              >
                {savedNotice ? (
                  <>
                    <BookmarkCheck className="h-4 w-4 text-[var(--ms-accent)]" aria-hidden="true" />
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

          {/* 1. Warnings & Urgent Alerts FIRST */}
          <div className="space-y-2">
            <h3 className="text-[1.125rem] font-semibold text-[var(--ms-ink)]">
              {resultUi.notice.warningsHeading}
            </h3>
            {result.warningsAlert && result.warningsAlert.length > 0 ? (
              <div
                role="alert"
                className="space-y-2 rounded-2xl border-2 border-[#991B1B]/45 bg-[#FEF2F2] p-4 text-[#7F1D1D]"
              >
                {result.warningsAlert.map((warnItem, idx) => (
                  <p key={`${idx}-${warnItem.slice(0, 12)}`} className="flex items-start gap-2.5 text-[1.0625rem] font-semibold">
                    <AlertTriangle className="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{warnItem}</span>
                  </p>
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-[#8A6420]/25 bg-[#FBF7F0] px-4 py-3 text-[1rem] text-[var(--ms-ink-muted)]">
                {resultUi.notice.noWarningsLabel}
              </p>
            )}
          </div>

          {/* 2. Platform, Time & Date */}
          <div className="space-y-2.5">
            <h3 className="text-[1.125rem] font-semibold text-[var(--ms-ink)]">
              {resultUi.notice.platformTimeDateHeading}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                {
                  label: resultUi.notice.platformLabel,
                  value: result.platformTimeDate?.platform || resultUi.notice.notShownLabel,
                  icon: TrainFront,
                },
                {
                  label: resultUi.notice.timeLabel,
                  value: result.platformTimeDate?.time || resultUi.notice.notShownLabel,
                  icon: Clock,
                },
                {
                  label: resultUi.notice.dateLabel,
                  value: result.platformTimeDate?.date || resultUi.notice.notShownLabel,
                  icon: Calendar,
                },
              ].map((cell) => {
                const CellIcon = cell.icon;
                return (
                  <div
                    key={cell.label}
                    className="rounded-2xl border border-[#8A6420]/25 bg-[#FBF7F0] p-4"
                  >
                    <p className="flex items-center gap-2 text-[0.875rem] font-semibold text-[#5E4110]">
                      <CellIcon className="h-4 w-4 text-[var(--ms-accent)]" aria-hidden="true" />
                      <span>{cell.label}</span>
                    </p>
                    <p className="mt-1 text-[1.0625rem] font-semibold text-[var(--ms-ink)]">
                      {cell.value}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Simple Explanation + Spoken Controls */}
          <div className="space-y-3">
            <h3 className="text-[1.125rem] font-semibold text-[var(--ms-ink)]">
              {resultUi.notice.simpleExplanationHeading}
            </h3>
            <div
              aria-live="polite"
              className="rounded-2xl border-2 border-[var(--ms-accent)]/30 bg-[#FBF7F0] p-5 text-[1.1875rem] font-medium leading-[1.6] text-[var(--ms-ink)]"
            >
              {activeExplanation}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => onSpeak(activeExplanation, result.targetLanguage)}
                className="ms-btn-press inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-3 text-base font-semibold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)]"
              >
                <Play className="h-5 w-5" aria-hidden="true" />
                {isSpeaking ? resultUi.notice.repeatNotice : resultUi.notice.readNoticeAloud}
              </button>
              <button
                type="button"
                onClick={onStopSpeech}
                className="ms-btn-press inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-[#8A6420]/35 bg-[#FBF7F0] px-5 py-3 text-base font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-danger-border)]"
              >
                <Square className="h-4 w-4" aria-hidden="true" />
                {resultUi.notice.stopButton}
              </button>
              <VoiceWaveform active={isSpeaking || speechPhase === 'speaking'} bars={10} size="sm" barClassName="bg-[var(--ms-accent)]" className="sm:ml-2" />
            </div>

            {result.keyPoints.length > 0 && (
              <div className="rounded-2xl border border-[#8A6420]/25 bg-[#F1E4C9]/45 p-5">
                <ul className="list-disc space-y-1.5 pl-5 text-[1rem] leading-relaxed text-[var(--ms-ink)]">
                  {result.keyPoints.map((point, idx) => (
                    <li key={`${idx}-${point.slice(0, 12)}`}>{point}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* 4. Full Extracted Text (Collapsible verbatim OCR) */}
          <div className="space-y-3 border-t border-[#8A6420]/20 pt-4">
            <button
              type="button"
              onClick={() => setShowRawText((v) => !v)}
              aria-expanded={showRawText}
              className="inline-flex min-h-[48px] items-center text-[1rem] font-semibold text-[var(--ms-accent)] hover:underline"
            >
              {showRawText ? resultUi.notice.fullTextHide : resultUi.notice.fullTextShow}
            </button>
            {showRawText && (
              <pre className="whitespace-pre-wrap rounded-xl border border-[#8A6420]/25 bg-[#FBF7F0] p-4 font-mono text-xs leading-relaxed text-[var(--ms-ink)]">
                {fullTextValue || 'No verbatim text extracted.'}
              </pre>
            )}
            <p className="text-xs text-[var(--ms-ink-muted)]">
              {result.safetyNote} · Services: {formatProviderSummary(result.providers)}
            </p>
            {result.warnings.length > 0 && (
              <p className="rounded-xl border border-[var(--ms-warn-border)] bg-[var(--ms-warn-bg)] px-3 py-2 text-xs text-[var(--ms-warn-ink)]">
                {result.warnings.join(' ')}
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
