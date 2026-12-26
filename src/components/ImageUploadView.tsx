import { useRef, useState } from 'react';
import { AlertCircle, Image as ImageIcon, Loader2, ScanLine, Trash2, Upload } from 'lucide-react';
import { SUPPORTED_LANGUAGES, validateUploadMetadata } from '../utils/movesightLogic';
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
  }) => Promise<void>;
  isAnalyzing: boolean;
  errorMessage: string | null;
}

export function ImageUploadView({
  language,
  onLanguageChange,
  onAnalyzeImage,
  isAnalyzing,
  errorMessage,
}: ImageUploadViewProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [fileName, setFileName] = useState<string>('');
  const [fileSizeKb, setFileSizeKb] = useState<number>(0);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const readFile = (file: File) => {
    setLocalError(null);
    const check = validateUploadMetadata({
      mimeType: file.type,
      sizeBytes: file.size,
      maxBytes: MAX_BYTES,
      allowedTypes: ALLOWED_TYPES,
    });
    if (!check.valid) {
      setLocalError(check.error || 'Please choose a JPG, PNG, or WebP image under 8 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        setLocalError('Could not read the selected image file.');
        return;
      }
      setPreviewUrl(result);
      setMimeType(file.type as 'image/jpeg' | 'image/png' | 'image/webp');
      setFileName(file.name);
      setFileSizeKb(Math.round(file.size / 1024));
    };
    reader.onerror = () => {
      setLocalError('Could not load the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const clearSelection = () => {
    setPreviewUrl(null);
    setFileName('');
    setFileSizeKb(0);
    setLocalError(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const displayError = localError || errorMessage;

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--ms-ink)]">
            Image Upload
          </h1>
          <p className="mt-1.5 max-w-[60ch] text-base text-[var(--ms-ink-muted)]">
            Upload a clear photo of any station sign, exit arrow, warning board, or direction display (JPG, PNG, or WebP up to 8 MB).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="upload-language" className="text-sm font-medium text-[var(--ms-ink-muted)] whitespace-nowrap">
            Spoken language
          </label>
          <select
            id="upload-language"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
            className="min-h-[44px] rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] px-3 py-2 text-sm font-semibold text-[var(--ms-ink)]"
          >
            {SUPPORTED_LANGUAGES.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label} ({opt.nativeLabel})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Accessible Dropzone & File Picker */}
      <section className="rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6">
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
            className={`flex min-h-[260px] flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-all duration-200 ${
              isDragging
                ? 'scale-[1.01] border-[var(--ms-accent)] bg-[var(--ms-accent)]/8 shadow-inner'
                : 'border-[var(--ms-border)] bg-[var(--ms-canvas)] hover:border-[var(--ms-accent)]/60'
            }`}
          >
            <ImageIcon
              className={`mb-4 h-12 w-12 transition-transform duration-200 ${
                isDragging ? '-translate-y-1 scale-110 text-[var(--ms-accent)]' : 'text-[var(--ms-ink-muted)]'
              }`}
              aria-hidden="true"
            />
            <h2 className="text-xl font-semibold text-[var(--ms-ink)]">
              Choose a photo to analyze
            </h2>
            <p className="mt-2 max-w-md text-sm text-[var(--ms-ink-muted)]">
              Drag and drop a sign photo here, or tap the button below to browse your device.
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="ms-btn-press mt-6 inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-7 py-3 text-base font-semibold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)]"
            >
              <Upload className="h-5 w-5" aria-hidden="true" />
              Select Image
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="relative overflow-hidden rounded-xl border border-[var(--ms-border)] bg-slate-950">
              <img
                src={previewUrl}
                alt={`Preview of uploaded file ${fileName}`}
                className="max-h-[420px] w-full object-contain"
              />
              {isAnalyzing && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-slate-950/35">
                  <div className="ms-shimmer absolute inset-0" />
                  <div className="ms-scan-beam absolute inset-x-4 h-[3px] rounded-full bg-sky-300 shadow-[0_0_16px_rgba(125,211,252,0.95)]" />
                </div>
              )}
            </div>

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="text-sm text-[var(--ms-ink-muted)]">
                <span className="font-semibold text-[var(--ms-ink)]">{fileName}</span>
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">{fileSizeKb} KB</span>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() =>
                    onAnalyzeImage({
                      imageBase64: previewUrl,
                      mimeType,
                      previewUrl,
                      sourceType: 'upload',
                    })
                  }
                  disabled={isAnalyzing}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-7 py-3 text-base font-semibold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:opacity-60"
                >
                  {isAnalyzing ? (
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  ) : (
                    <ScanLine className="h-5 w-5" aria-hidden="true" />
                  )}
                  {isAnalyzing ? 'Analyzing image...' : 'Analyze Image'}
                </button>
                <button
                  type="button"
                  onClick={clearSelection}
                  disabled={isAnalyzing}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] px-5 py-3 text-base font-semibold text-[var(--ms-ink)] disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Remove
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {displayError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] p-4 text-[var(--ms-danger-ink)]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="text-sm leading-relaxed">{displayError}</p>
        </div>
      )}
    </div>
  );
}
