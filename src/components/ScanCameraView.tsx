import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CameraOff,
  Loader2,
  RotateCcw,
  ScanLine,
  Upload,
} from 'lucide-react';
import { SAMPLE_SIGN_ASSETS, type SampleTransitAsset } from '../data/sampleAssets';
import { SUPPORTED_LANGUAGES } from '../utils/movesightLogic';
import type { LanguageCode } from '../types/movesight';

interface ScanCameraViewProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  onAnalyzeImage: (payload: {
    imageBase64: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
    previewUrl: string;
    sourceType: 'camera';
  }) => Promise<void>;
  onRunSampleSign: (sample: SampleTransitAsset) => void;
  onSwitchToUpload: () => void;
  isAnalyzing: boolean;
  errorMessage: string | null;
}

export function ScanCameraView({
  language,
  onLanguageChange,
  onAnalyzeImage,
  onRunSampleSign,
  onSwitchToUpload,
  isAnalyzing,
  errorMessage,
}: ScanCameraViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraState, setCameraState] = useState<'idle' | 'requesting' | 'active' | 'denied' | 'unavailable'>('idle');
  const [cameraError, setCameraError] = useState<string>('');
  const [capturedDataUrl, setCapturedDataUrl] = useState<string | null>(null);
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

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraState('unavailable');
      setCameraError('Live camera access is not available in this browser. Please upload an image instead.');
      return;
    }

    setCameraState('requesting');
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
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraState('denied');
        setCameraError(
          'Camera permission was denied. Enable camera access in your browser settings, or upload a photo below.'
        );
      } else {
        setCameraState('unavailable');
        setCameraError(
          'Could not open a camera on this device. You can upload a photo or try one of the sample signs below.'
        );
      }
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setShowShutterFlash(true);
    setTimeout(() => setShowShutterFlash(false), 380);
    setCapturedDataUrl(dataUrl);
    stopCamera();
    setCameraState('idle');
  };

  const handleAnalyze = async () => {
    if (!capturedDataUrl) return;
    await onAnalyzeImage({
      imageBase64: capturedDataUrl,
      mimeType: 'image/jpeg',
      previewUrl: capturedDataUrl,
      sourceType: 'camera',
    });
  };

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--ms-ink)]">
            Scan Environment
          </h1>
          <p className="mt-1.5 max-w-[60ch] text-base text-[var(--ms-ink-muted)]">
            Frame a station sign, platform number, directional arrow, or warning board clearly inside the viewfinder.
          </p>
        </div>

        {/* Language selector */}
        <div className="flex items-center gap-2">
          <label htmlFor="scan-language" className="text-sm font-medium text-[var(--ms-ink-muted)] whitespace-nowrap">
            Spoken language
          </label>
          <select
            id="scan-language"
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

      {/* Camera / Preview Panel */}
      <section className="overflow-hidden rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)]">
        <div className="relative aspect-[4/3] w-full bg-slate-950 sm:aspect-[16/9] max-h-[430px]">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`h-full w-full object-cover ${cameraState === 'active' && !capturedDataUrl ? 'block' : 'hidden'}`}
          />

          {capturedDataUrl && (
            <img
              src={capturedDataUrl}
              alt="Captured station sign preview ready for analysis"
              className="h-full w-full object-contain bg-slate-950"
            />
          )}

          {cameraState !== 'active' && !capturedDataUrl && (
            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-slate-200">
              {cameraState === 'denied' || cameraState === 'unavailable' ? (
                <CameraOff className="mb-3 h-12 w-12 text-amber-300" aria-hidden="true" />
              ) : (
                <ScanLine className="ms-breathe mb-3 h-12 w-12 text-sky-300" aria-hidden="true" />
              )}
              <p className="max-w-md text-base font-medium">
                {cameraState === 'requesting'
                  ? 'Requesting camera permission...'
                  : cameraError || 'Camera is currently off. Select Open Camera to begin scanning.'}
              </p>
            </div>
          )}

          {/* Optical viewfinder corners & sweeping scan beam while camera is live or analyzing */}
          {(cameraState === 'active' || isAnalyzing) && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-4 sm:inset-6">
              <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-lg border-l-[3px] border-t-[3px] border-sky-300/90" />
              <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-lg border-r-[3px] border-t-[3px] border-sky-300/90" />
              <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-[3px] border-l-[3px] border-sky-300/90" />
              <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-lg border-b-[3px] border-r-[3px] border-sky-300/90" />
              <div className="ms-scan-beam absolute inset-x-2 h-[3px] rounded-full bg-gradient-to-r from-transparent via-sky-300 to-transparent shadow-[0_0_16px_rgba(125,211,252,0.95)]" />
            </div>
          )}

          {isAnalyzing && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-slate-950/35">
              <div className="ms-shimmer absolute inset-0" />
            </div>
          )}

          {showShutterFlash && (
            <div aria-hidden="true" className="ms-shutter-flash pointer-events-none absolute inset-0 bg-white" />
          )}
        </div>

        <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

        {/* Primary Action Controls */}
        <div className="flex flex-col gap-3 border-t border-[var(--ms-border)] p-5 sm:flex-row sm:flex-wrap sm:items-center">
          {!capturedDataUrl && cameraState !== 'active' && (
            <button
              type="button"
              onClick={startCamera}
              disabled={cameraState === 'requesting'}
              className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-3 text-base font-semibold text-[var(--ms-accent-ink)] transition-colors hover:bg-[var(--ms-accent-hover)] disabled:opacity-60"
            >
              {cameraState === 'requesting' ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <Camera className="h-5 w-5" aria-hidden="true" />
              )}
              Open Camera
            </button>
          )}

          {cameraState === 'active' && !capturedDataUrl && (
            <>
              <button
                type="button"
                onClick={capturePhoto}
                className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-3 text-base font-semibold text-[var(--ms-accent-ink)] transition-colors hover:bg-[var(--ms-accent-hover)]"
              >
                <Camera className="h-5 w-5" aria-hidden="true" />
                Capture Photo
              </button>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setCameraState('idle');
                }}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] px-5 py-3 text-base font-semibold text-[var(--ms-ink)]"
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
                disabled={isAnalyzing}
                className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-3 text-base font-semibold text-[var(--ms-accent-ink)] transition-colors hover:bg-[var(--ms-accent-hover)] disabled:opacity-60"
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
                onClick={startCamera}
                disabled={isAnalyzing}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] px-5 py-3 text-base font-semibold text-[var(--ms-ink)] disabled:opacity-60"
              >
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
                Retake
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onSwitchToUpload}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface-muted)] px-5 py-3 text-base font-semibold text-[var(--ms-ink)]"
          >
            <Upload className="h-5 w-5" aria-hidden="true" />
            Upload Instead
          </button>
        </div>
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] p-4 text-[var(--ms-danger-ink)]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="text-sm leading-relaxed">{errorMessage}</p>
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
              className="ms-card-interactive group flex items-center gap-3 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-3 text-left hover:border-[var(--ms-accent)] disabled:opacity-60"
            >
              <img
                src={sample.imagePath}
                alt={sample.alt}
                referrerPolicy="no-referrer"
                className="h-16 w-20 shrink-0 rounded-lg object-cover bg-[var(--ms-surface-muted)] transition-transform duration-300 group-hover:scale-105"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--ms-ink)] group-hover:text-[var(--ms-accent)]">{sample.title}</p>
                <p className="text-xs text-[var(--ms-ink-muted)]">{sample.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
