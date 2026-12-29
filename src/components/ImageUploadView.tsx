import { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  ScanLine,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { TransitPageHeader } from './TransitPageHeader';
import { TRANSIT_ARTWORKS } from '../data/sampleAssets';
import { getUiStrings } from '../data/uiStrings';
import { playFeedbackCue } from '../lib/feedbackCues';
import { preprocessSignImageDataUrl } from '../utils/imagePreprocessing';
import { SUPPORTED_LANGUAGES, getLanguageOption, validateUploadMetadata } from '../utils/movesightLogic';
import type { LanguageCode } from '../types/movesight';

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface ImageUploadViewProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  onAnalyzeImage: (payload: {
    imageBase64: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
    previewUrl: string;
    sourceType: 'upload';
    preprocessingNote?: string;
  }) => Promise<void>;
  onSpeakText?: (text: string, lang?: LanguageCode) => void;
  onRetry?: () => Promise<void>;
  isAnalyzing: boolean;
  errorMessage: string | null;
}

export function ImageUploadView({
  language,
  onLanguageChange,
  onAnalyzeImage,
  onSpeakText,
  onRetry,
  isAnalyzing,
  errorMessage,
}: ImageUploadViewProps) {
  const ui = getUiStrings(language);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [fileName, setFileName] = useState<string>('');
  const [fileSizeKb, setFileSizeKb] = useState<number>(0);
  const [preprocessingNote, setPreprocessingNote] = useState<string | undefined>(undefined);
  const [qualityWarning, setQualityWarning] = useState<string | null>(null);
  const [isPreprocessing, setIsPreprocessing] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    'No image selected yet. Choose a JPG, PNG, or WebP station sign photo.'
  );
  const [isDragging, setIsDragging] = useState(false);

  const readFile = (file: File) => {
    setLocalError(null);
    setQualityWarning(null);
    setPreprocessingNote(undefined);

    const check = validateUploadMetadata({
      mimeType: file.type,
      sizeBytes: file.size,
      maxBytes: MAX_BYTES,
      allowedTypes: ALLOWED_TYPES,
    });
    if (!check.valid) {
      const errMsg = check.error || ui.upload.badFileSpoken;
      setLocalError(errMsg);
      setStatusMessage(errMsg);
      playFeedbackCue('error');
      onSpeakText?.(ui.upload.badFileSpoken, language);
      return;
    }

    setIsPreprocessing(true);
    setStatusMessage(`Loading and preparing ${file.name}...`);

    const reader = new FileReader();
    reader.onload = async () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        const msg = 'Could not read the selected image file.';
        setLocalError(msg);
        setStatusMessage(msg);
        setIsPreprocessing(false);
        return;
      }

      try {
        const pre = await preprocessSignImageDataUrl(
          result,
          file.type as 'image/jpeg' | 'image/png' | 'image/webp'
        );
        const note =
          pre.appliedEnhancements.length > 0 ? pre.appliedEnhancements.join(' · ') : undefined;
        setPreviewUrl(pre.processedDataUrl);
        setMimeType(pre.mimeType);
        setFileName(file.name);
        setFileSizeKb(Math.max(1, Math.round(file.size / 1024)));
        setPreprocessingNote(note);
        setQualityWarning(pre.qualityWarning);
        setStatusMessage(
          pre.qualityWarning
            ? `${file.name} loaded. ${pre.qualityWarning}`
            : `${file.name} is ready. Select Analyze Image to scan the sign.`
        );
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'This image file appears corrupted or empty. Please select another photo.';
        setPreviewUrl(null);
        setLocalError(msg);
        setStatusMessage(msg);
      } finally {
        setIsPreprocessing(false);
      }
    };
    reader.onerror = () => {
      const msg = 'Could not load the selected image file.';
      setLocalError(msg);
      setStatusMessage(msg);
      setIsPreprocessing(false);
    };
    reader.readAsDataURL(file);
  };

  const clearSelection = () => {
    setPreviewUrl(null);
    setFileName('');
    setFileSizeKb(0);
    setPreprocessingNote(undefined);
    setQualityWarning(null);
    setLocalError(null);
    setStatusMessage('Selection cleared. Choose a JPG, PNG, or WebP station sign photo.');
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleAnalyzeClick = async () => {
    if (!previewUrl) {
      const emptyMsg = ui.upload.emptySelectionSpoken;
      setLocalError(emptyMsg);
      setStatusMessage(emptyMsg);
      playFeedbackCue('error');
      onSpeakText?.(emptyMsg, language);
      return;
    }
    setLocalError(null);
    setStatusMessage(ui.scan.analyzingSpoken);
    await onAnalyzeImage({
      imageBase64: previewUrl,
      mimeType,
      previewUrl,
      sourceType: 'upload',
      preprocessingNote,
    });
  };

  const displayError = localError || errorMessage;

  return (
    <div className="space-y-8 pb-10">
      <TransitPageHeader
        kicker="Photo Sign Reader · JPG, PNG & WebP"
        title={ui.upload.pageTitle}
        description={ui.upload.pageDescription}
        artwork={TRANSIT_ARTWORKS.transitTerminalNight}
        rightSlot={
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
            <label htmlFor="upload-language" className="text-sm font-semibold text-[var(--ms-ink)] whitespace-nowrap">
              {ui.home.languageLabel}
            </label>
            <select
              id="upload-language"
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

      {/* Screen-reader live region */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {isAnalyzing ? 'Analyzing uploaded sign image. Please wait.' : statusMessage}
      </div>

      {/* Accessible Dropzone & File Picker */}
      <section aria-label="Upload station sign image" className="rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 shadow-sm">
        <label htmlFor="sign-image-input" className="sr-only">
          Choose station sign image file (JPG, PNG, or WebP)
        </label>
        <input
          ref={inputRef}
          id="sign-image-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) readFile(file);
          }}
        />

        {!previewUrl ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) readFile(file);
            }}
            className={`flex min-h-[260px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all duration-200 ${
              isDragging
                ? 'scale-[1.01] border-[var(--ms-accent)] bg-[var(--ms-accent)]/10 shadow-inner'
                : 'border-[var(--ms-border)] bg-[var(--ms-canvas)] hover:border-[var(--ms-teal)]/70'
            }`}
          >
            {isPreprocessing ? (
              <Loader2 className="mb-4 h-12 w-12 animate-spin text-[var(--ms-accent)]" aria-hidden="true" />
            ) : (
              <ImageIcon
                className={`mb-4 h-12 w-12 transition-transform duration-200 ${
                  isDragging ? '-translate-y-1 scale-110 text-[var(--ms-accent)]' : 'text-[var(--ms-teal)]'
                }`}
                aria-hidden="true"
              />
            )}
            <h2 className="text-xl font-bold text-[var(--ms-ink)]">
              {isPreprocessing ? 'Preparing image...' : 'Choose a photo to analyze'}
            </h2>
            <p className="mt-2 max-w-md text-sm text-[var(--ms-ink-muted)]">
              Drag and drop a sign photo here, or use the button below to browse your device. Large or dim photos are automatically optimized before reading.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled={isPreprocessing}
                onClick={() => inputRef.current?.click()}
                className="ms-btn-press inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-7 py-3 text-base font-bold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:opacity-60"
              >
                <Upload className="h-5 w-5" aria-hidden="true" />
                {ui.upload.selectImage}
              </button>
              <button
                type="button"
                onClick={handleAnalyzeClick}
                aria-disabled="true"
                className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] px-5 py-3 text-sm font-semibold text-[var(--ms-ink-muted)] hover:border-[var(--ms-teal)]"
              >
                <ScanLine className="h-4 w-4" aria-hidden="true" />
                {ui.upload.analyzeImage}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--ms-border)] bg-[#FBF7F0]">
              <img
                src={previewUrl}
                alt={`Preview of uploaded file ${fileName}`}
                className="max-h-[420px] w-full object-contain"
              />
              {isAnalyzing && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#FBF7F0]/60">
                  <div className="ms-shimmer absolute inset-0" />
                  <div className="ms-scan-beam absolute inset-x-4 h-[3px] rounded-full bg-[var(--ms-accent)]" />
                </div>
              )}
            </div>

            {(preprocessingNote || qualityWarning) && (
              <div className="space-y-2 rounded-xl border border-[#8A6420]/25 bg-[#F1E4C9]/55 px-4 py-3">
                {preprocessingNote && (
                  <p className="flex items-center gap-2 text-xs font-medium text-[var(--ms-teal)]">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Image preprocessed: {preprocessingNote}
                  </p>
                )}
                {qualityWarning && (
                  <p role="status" className="flex items-start gap-2 text-xs font-medium text-[var(--ms-warn-ink)]">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B4C14]" aria-hidden="true" />
                    <span>{qualityWarning}</span>
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="text-sm text-[var(--ms-ink-muted)]">
                <span className="font-semibold text-[var(--ms-ink)]">{fileName}</span>
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">{fileSizeKb} KB</span>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleAnalyzeClick}
                  disabled={isAnalyzing || isPreprocessing}
                  aria-busy={isAnalyzing}
                  className="ms-btn-press inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-7 py-3 text-base font-bold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:opacity-60"
                >
                  {isAnalyzing ? (
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  ) : (
                    <ScanLine className="h-5 w-5" aria-hidden="true" />
                  )}
                  {isAnalyzing ? ui.scan.analyzingSpoken : ui.upload.analyzeImage}
                </button>
                <button
                  type="button"
                  onClick={clearSelection}
                  disabled={isAnalyzing}
                  className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-5 py-3 text-base font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-danger-border)] disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  {ui.upload.removeImage}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {displayError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] p-4 text-[var(--ms-danger-ink)] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="text-sm leading-relaxed">{displayError}</p>
          </div>
          {(previewUrl || onRetry) && !localError && (
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => (previewUrl ? handleAnalyzeClick() : onRetry?.())}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--ms-danger-border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--ms-danger-ink)] hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)] disabled:opacity-60"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry Analysis
            </button>
          )}
        </div>
      )}
    </div>
  );
}
