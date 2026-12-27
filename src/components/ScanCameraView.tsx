import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CameraOff,
  Loader2,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Sparkles,
  Upload,
} from 'lucide-react';
import { TransitPageHeader } from './TransitPageHeader';
import { SAMPLE_SIGN_ASSETS, TRANSIT_ARTWORKS, type SampleTransitAsset } from '../data/sampleAssets';
import { preprocessSignImageDataUrl } from '../utils/imagePreprocessing';
import { SUPPORTED_LANGUAGES, getLanguageOption } from '../utils/movesightLogic';
import type { LanguageCode } from '../types/movesight';

interface ScanCameraViewProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  onAnalyzeImage: (payload: {
    imageBase64: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
    previewUrl: string;
    sourceType: 'camera';
    preprocessingNote?: string;
  }) => Promise<void>;
  onRunSampleSign: (sample: SampleTransitAsset) => void;
  onSwitchToUpload: () => void;
  onRetry?: () => Promise<void>;
  isAnalyzing: boolean;
  errorMessage: string | null;
}

export function ScanCameraView({
  language,
  onLanguageChange,
  onAnalyzeImage,
  onRunSampleSign,
  onSwitchToUpload,
  onRetry,
  isAnalyzing,
  errorMessage,
}: ScanCameraViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraState, setCameraState] = useState<'idle' | 'requesting' | 'active' | 'denied' | 'unavailable'>('idle');
  const [cameraError, setCameraError] = useState<string>('');
  const [capturedDataUrl, setCapturedDataUrl] = useState<string | null>(null);
  const [capturedMime, setCapturedMime] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [preprocessingNote, setPreprocessingNote] = useState<string | undefined>(undefined);
  const [qualityWarning, setQualityWarning] = useState<string | null>(null);
  const [isPreprocessing, setIsPreprocessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Camera is off. Select Open Camera, upload a photo, or choose a sample sign below.'
  );
  const [showShutterFlash, setShowShutterFlash] = useState(false);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError('');
    setCapturedDataUrl(null);
    setPreprocessingNote(undefined);
    setQualityWarning(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraState('unavailable');
      const msg = 'Live camera access is not available in this browser. Please upload an image instead.';
      setCameraError(msg);
      setStatusMessage(msg);
      return;
    }

    setCameraState('requesting');
    setStatusMessage('Requesting camera permission...');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraState('active');
      setStatusMessage('Camera is live. Frame the station sign and select Capture Photo.');
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraState('denied');
        const msg =
          'Camera permission was denied. Enable camera access in your browser settings, or upload a photo below.';
        setCameraError(msg);
        setStatusMessage(msg);
      } else {
        setCameraState('unavailable');
        const msg =
          'Could not open a camera on this device. You can retry camera access, upload a photo, or try a sample sign below.';
        setCameraError(msg);
        setStatusMessage(msg);
      }
    }
  };

  const capturePhoto = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      const waitMsg = 'Camera video frame is still warming up. Please wait a second and tap Capture Photo again.';
      setCameraError(waitMsg);
      setStatusMessage(waitMsg);
      return;
    }

    setCameraError('');
    setIsPreprocessing(true);
    setStatusMessage('Capturing and optimizing image clarity...');
    try {
      const width = video.videoWidth;
      const height = video.videoHeight;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, width, height);
      const rawDataUrl = canvas.toDataURL('image/jpeg', 0.92);
      setShowShutterFlash(true);
      setTimeout(() => setShowShutterFlash(false), 380);
      stopCamera();
      setCameraState('idle');

      const pre = await preprocessSignImageDataUrl(rawDataUrl, 'image/jpeg');
      const note =
        pre.appliedEnhancements.length > 0 ? pre.appliedEnhancements.join(' · ') : undefined;
      setCapturedDataUrl(pre.processedDataUrl);
      setCapturedMime(pre.mimeType);
      setPreprocessingNote(note);
      setQualityWarning(pre.qualityWarning);
      setStatusMessage(
        pre.qualityWarning
          ? `Photo captured. ${pre.qualityWarning}`
          : 'Photo captured and ready. Select Analyze Image to hear the sign.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not capture photo from camera.';
      setCameraError(msg);
      setStatusMessage(msg);
    } finally {
      setIsPreprocessing(false);
    }
  };

  const handleAnalyze = async () => {
    if (!capturedDataUrl) {
      const emptyMsg = 'No photo has been captured yet. Open the camera or upload a sign photo first.';
      setCameraError(emptyMsg);
      setStatusMessage(emptyMsg);
      return;
    }
    setStatusMessage('Analyzing captured station sign with OCR and Sarvam AI...');
    await onAnalyzeImage({
      imageBase64: capturedDataUrl,
      mimeType: capturedMime,
      previewUrl: capturedDataUrl,
      sourceType: 'camera',
      preprocessingNote,
    });
  };

  return (
    <div className="space-y-8 pb-10">
      <TransitPageHeader
        kicker="Live Optical Reader · Camera Viewfinder"
        title="Scan Environment"
        description="Frame a station sign, platform number, directional arrow, or warning board clearly inside the viewfinder."
        artwork={TRANSIT_ARTWORKS.stationGoldenHour}
        rightSlot={
          <div className="flex items-center gap-2.5">
            <label htmlFor="scan-language" className="text-sm font-medium text-[var(--ms-ink-muted)] whitespace-nowrap">
              Spoken language
            </label>
            <select
              id="scan-language"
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

      {/* Screen-reader live status announcement */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {isAnalyzing ? 'Analyzing captured station sign. Please wait.' : statusMessage}
      </div>

      {/* Camera / Preview Panel */}
      <section
        aria-label="Camera scanner viewfinder and controls"
        className="overflow-hidden rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] shadow-lg"
      >
        <div className="relative aspect-[4/3] max-h-[440px] w-full bg-[#060919] sm:aspect-[16/9]">
          <video
            ref={videoRef}
            playsInline
            muted
            aria-label="Live camera preview for scanning transit signs"
            className={`h-full w-full object-cover ${cameraState === 'active' && !capturedDataUrl ? 'block' : 'hidden'}`}
          />

          {capturedDataUrl && (
            <img
              src={capturedDataUrl}
              alt="Captured station sign preview ready for analysis"
              className="h-full w-full bg-[#060919] object-contain"
            />
          )}

          {cameraState !== 'active' && !capturedDataUrl && (
            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-[var(--ms-ink)]">
              {cameraState === 'denied' || cameraState === 'unavailable' ? (
                <CameraOff className="mb-3 h-12 w-12 text-[var(--ms-accent)]" aria-hidden="true" />
              ) : (
                <ScanLine className="ms-breathe mb-3 h-12 w-12 text-[var(--ms-teal)]" aria-hidden="true" />
              )}
              <p className="max-w-md text-base font-medium text-[var(--ms-ink)]">
                {cameraState === 'requesting'
                  ? 'Requesting camera permission...'
                  : cameraError || 'Camera is currently off. Select Open Camera to begin scanning, or upload a photo.'}
              </p>
            </div>
          )}

          {/* Optical viewfinder corners & sweeping scan beam while camera is live or analyzing */}
          {(cameraState === 'active' || isAnalyzing) && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-4 sm:inset-6">
              <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-lg border-l-[3px] border-t-[3px] border-amber-400" />
              <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-lg border-r-[3px] border-t-[3px] border-amber-400" />
              <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-[3px] border-l-[3px] border-amber-400" />
              <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-lg border-b-[3px] border-r-[3px] border-amber-400" />
              <div className="ms-scan-beam absolute inset-x-2 h-[3px] rounded-full bg-gradient-to-r from-transparent via-amber-400 to-transparent shadow-[0_0_16px_rgba(245,158,11,0.95)]" />
            </div>
          )}

          {isAnalyzing && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#0B1026]/55">
              <div className="ms-shimmer absolute inset-0" />
            </div>
          )}

          {showShutterFlash && (
            <div aria-hidden="true" className="ms-shutter-flash pointer-events-none absolute inset-0 bg-white/70" />
          )}
        </div>

        <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

        {/* Preprocessing / Quality Status Strip */}
        {(preprocessingNote || qualityWarning) && (
          <div className="space-y-2 border-t border-[var(--ms-border)] bg-[#060919]/75 px-5 py-3">
            {preprocessingNote && (
              <p className="flex items-center gap-2 text-xs font-medium text-[var(--ms-teal)]">
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Image preprocessed: {preprocessingNote}
              </p>
            )}
            {qualityWarning && (
              <p
                role="status"
                className="flex items-start gap-2 text-xs font-medium text-[var(--ms-warn-ink)]"
              >
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ms-accent)]" aria-hidden="true" />
                <span>{qualityWarning}</span>
              </p>
            )}
          </div>
        )}

        {/* Primary Action Controls */}
        <div className="flex flex-col gap-3 border-t border-[var(--ms-border)] p-5 sm:flex-row sm:flex-wrap sm:items-center">
          {!capturedDataUrl && cameraState !== 'active' && (
            <button
              type="button"
              onClick={startCamera}
              disabled={cameraState === 'requesting' || isAnalyzing}
              className="ms-btn-press inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-3 text-base font-bold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:opacity-60"
            >
              {cameraState === 'requesting' ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : cameraState === 'denied' || cameraState === 'unavailable' ? (
                <RefreshCw className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Camera className="h-5 w-5" aria-hidden="true" />
              )}
              {cameraState === 'denied' || cameraState === 'unavailable' ? 'Retry Camera' : 'Open Camera'}
            </button>
          )}

          {cameraState === 'active' && !capturedDataUrl && (
            <>
              <button
                type="button"
                onClick={capturePhoto}
                disabled={isPreprocessing}
                className="ms-btn-press inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-3 text-base font-bold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:opacity-60"
              >
                {isPreprocessing ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="h-5 w-5" aria-hidden="true" />
                )}
                {isPreprocessing ? 'Preparing Photo...' : 'Capture Photo'}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setCameraState('idle');
                  setStatusMessage('Camera closed.');
                }}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-5 py-3 text-base font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-teal)]"
              >
                Close Camera
              </button>
            </>
          )}

          {capturedDataUrl && (
            <>
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={isAnalyzing || isPreprocessing}
                aria-busy={isAnalyzing}
                className="ms-btn-press inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-3 text-base font-bold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:opacity-60"
              >
                {isAnalyzing ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <ScanLine className="h-5 w-5" aria-hidden="true" />
                )}
                {isAnalyzing ? 'Analyzing sign...' : 'Analyze Image'}
              </button>
              <button
                type="button"
                onClick={startCamera}
                disabled={isAnalyzing}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-5 py-3 text-base font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-teal)] disabled:opacity-60"
              >
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
                Retake
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onSwitchToUpload}
            disabled={isAnalyzing}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface-muted)] px-5 py-3 text-base font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-teal)] disabled:opacity-60"
          >
            <Upload className="h-5 w-5 text-[var(--ms-teal)]" aria-hidden="true" />
            Upload Instead
          </button>
        </div>
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] p-4 text-[var(--ms-danger-ink)] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="text-sm leading-relaxed">{errorMessage}</p>
          </div>
          {(capturedDataUrl || onRetry) && (
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => (capturedDataUrl ? handleAnalyze() : onRetry?.())}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--ms-danger-border)] bg-[#0B1026]/80 px-4 py-2 text-sm font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)] disabled:opacity-60"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry Analysis
            </button>
          )}
        </div>
      )}

      {/* Sample signs for quick testing without a camera */}
      <section aria-labelledby="sample-scan-heading" className="space-y-4">
        <h2 id="sample-scan-heading" className="text-xl font-bold text-[var(--ms-ink)]">
          Or test with a sample sign photo
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {SAMPLE_SIGN_ASSETS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              disabled={isAnalyzing}
              onClick={() => onRunSampleSign(sample)}
              className="ms-card-interactive group flex min-h-[84px] items-center gap-3.5 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-3.5 text-left hover:border-[var(--ms-accent)] disabled:opacity-60"
            >
              <img
                src={sample.imagePath}
                alt={sample.alt}
                referrerPolicy="no-referrer"
                className="h-16 w-20 shrink-0 rounded-xl bg-[#070B1A] object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[var(--ms-ink)] group-hover:text-[var(--ms-accent)]">
                  {sample.title}
                </p>
                <p className="text-xs text-[var(--ms-ink-muted)]">{sample.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
