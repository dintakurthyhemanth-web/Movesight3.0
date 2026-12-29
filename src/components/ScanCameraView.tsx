import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CameraOff,
  Loader2,
  RefreshCw,
  RotateCcw,
  ScanLine,
  ShieldAlert,
  Sparkles,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import { TransitPageHeader } from './TransitPageHeader';
import { SAMPLE_SIGN_ASSETS, TRANSIT_ARTWORKS, type SampleTransitAsset } from '../data/sampleAssets';
import { getUiStrings } from '../data/uiStrings';
import { playFeedbackCue } from '../lib/feedbackCues';
import { preprocessSignImageDataUrl } from '../utils/imagePreprocessing';
import { SUPPORTED_LANGUAGES, getLanguageOption } from '../utils/movesightLogic';
import {
  LOCALIZED_PATH_ALERT_PROMPTS,
  PATH_ALERT_CANE_SAFETY_RULE,
  buildAlertDedupKey,
  shouldSuppressRepeatedAlert,
} from '../utils/pathAlertLogic';
import type { LanguageCode, PathAlertAnalysisResponse } from '../types/movesight';

type ScannerMode = 'sign_reader' | 'path_alert';

interface ScanCameraViewProps {
  language: LanguageCode;
  initialMode?: ScannerMode;
  onLanguageChange: (lang: LanguageCode) => void;
  onAnalyzeImage: (payload: {
    imageBase64: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
    previewUrl: string;
    sourceType: 'camera';
    preprocessingNote?: string;
  }) => Promise<void>;
  onSpeakText: (text: string, lang: LanguageCode) => void;
  onStopSpeech: () => void;
  onRunSampleSign: (sample: SampleTransitAsset) => void;
  onSwitchToUpload: () => void;
  onRetry?: () => Promise<void>;
  isAnalyzing: boolean;
  errorMessage: string | null;
}

const PATH_ALERT_SCAN_INTERVAL_MS = 1800;

export function ScanCameraView({
  language,
  initialMode = 'sign_reader',
  onLanguageChange,
  onAnalyzeImage,
  onSpeakText,
  onStopSpeech,
  onRunSampleSign,
  onSwitchToUpload,
  onRetry,
  isAnalyzing,
  errorMessage,
}: ScanCameraViewProps) {
  const ui = getUiStrings(language);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pathFileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Path Alert real-time tracking refs (never persisted)
  const pathAlertTimerRef = useRef<number | null>(null);
  const pathAlertActiveRef = useRef(false);
  const pathInFlightRef = useRef(false);
  const lastSpokenRef = useRef<{ key: string; atMs: number }>({ key: '', atMs: 0 });
  const languageRef = useRef<LanguageCode>(language);
  languageRef.current = language;

  const [mode, setMode] = useState<ScannerMode>(initialMode);
  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const [cameraState, setCameraState] = useState<
    'idle' | 'requesting' | 'active' | 'denied' | 'unavailable'
  >('idle');
  const [cameraError, setCameraError] = useState<string>('');
  const [capturedDataUrl, setCapturedDataUrl] = useState<string | null>(null);
  const [capturedMime, setCapturedMime] = useState<'image/jpeg' | 'image/png' | 'image/webp'>(
    'image/jpeg'
  );
  const [preprocessingNote, setPreprocessingNote] = useState<string | undefined>(undefined);
  const [qualityWarning, setQualityWarning] = useState<string | null>(null);
  const [isPreprocessing, setIsPreprocessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Camera is off. Select Open Camera, upload a photo, or choose a sample sign below.'
  );
  const [showShutterFlash, setShowShutterFlash] = useState(false);

  // Path Alert UI state
  const [pathAlertRunning, setPathAlertRunning] = useState(false);
  const [pathAlertBusy, setPathAlertBusy] = useState(false);
  const [pathAlertResult, setPathAlertResult] = useState<PathAlertAnalysisResponse | null>(null);
  const [pathAlertError, setPathAlertError] = useState<string | null>(null);
  const [cooldownNote, setCooldownNote] = useState<string | null>(null);
  const [showRawJson, setShowRawJson] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopPathAlert = useCallback(
    (announceStop = true) => {
      const wasRunning = pathAlertActiveRef.current;
      pathAlertActiveRef.current = false;
      if (pathAlertTimerRef.current !== null) {
        window.clearTimeout(pathAlertTimerRef.current);
        pathAlertTimerRef.current = null;
      }
      setPathAlertRunning(false);
      stopCamera();
      setCameraState('idle');

      if (wasRunning && announceStop) {
        const stopMsg = LOCALIZED_PATH_ALERT_PROMPTS[languageRef.current].stopReminder;
        setStatusMessage(stopMsg);
        onStopSpeech();
        onSpeakText(stopMsg, languageRef.current);
      }
    },
    [onSpeakText, onStopSpeech, stopCamera]
  );

  useEffect(() => {
    return () => {
      if (pathAlertTimerRef.current !== null) {
        window.clearTimeout(pathAlertTimerRef.current);
        pathAlertTimerRef.current = null;
      }
      const wasRunning = pathAlertActiveRef.current;
      pathAlertActiveRef.current = false;
      stopCamera();
      if (wasRunning) {
        onStopSpeech();
        onSpeakText(LOCALIZED_PATH_ALERT_PROMPTS[languageRef.current].stopReminder, languageRef.current);
      }
    };
  }, [onSpeakText, onStopSpeech, stopCamera]);

  const handleModeSwitch = (nextMode: ScannerMode) => {
    if (nextMode === mode) return;
    if (pathAlertActiveRef.current) {
      stopPathAlert(true);
    } else {
      stopCamera();
      setCameraState('idle');
    }
    setCameraError('');
    setPathAlertError(null);
    setCapturedDataUrl(null);
    setMode(nextMode);
    setStatusMessage(
      nextMode === 'path_alert'
        ? 'Path Alert ready. Keep using your cane or guide dog. Select Start Path Alert or test a photo.'
        : 'Sign Reader ready. Frame a station sign or upload a photo.'
    );
  };

  const analyzeTransientPathFrame = useCallback(
    async (imageBase64: string, mimeType: 'image/jpeg' | 'image/png' | 'image/webp') => {
      if (pathInFlightRef.current) return;
      pathInFlightRef.current = true;
      setPathAlertBusy(true);
      setPathAlertError(null);
      setCooldownNote(null);

      try {
        const activeLang = languageRef.current;
        const res = await fetch('/api/path-alert/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64,
            mimeType,
            targetLanguage: activeLang,
          }),
        });
        const data = (await res.json()) as PathAlertAnalysisResponse & { error?: string };
        if (!res.ok) {
          setPathAlertError(data.error || 'Could not inspect this path frame right now.');
          return;
        }

        setPathAlertResult(data);

        const spokenSentence =
          activeLang === 'en-IN' ? data.alertSentenceEn : data.alertSentenceTranslated;
        const dedupKey = buildAlertDedupKey({
          primaryHazard: data.primaryHazard,
          unclear: data.unclear,
        });
        const nowMs = Date.now();
        const suppressed = shouldSuppressRepeatedAlert({
          alertKey: dedupKey,
          nowMs,
          lastSpokenKey: lastSpokenRef.current.key,
          lastSpokenAtMs: lastSpokenRef.current.atMs,
        });

        if (data.shouldSpeak && spokenSentence) {
          if (suppressed) {
            setCooldownNote(
              `Same warning ("${dedupKey.replace(':', ', ')}") held under 5s repeat cooldown.`
            );
            setStatusMessage(`${spokenSentence} (Repeat held within 5s)`);
          } else {
            lastSpokenRef.current = { key: dedupKey, atMs: nowMs };
            setStatusMessage(spokenSentence);
            onSpeakText(spokenSentence, activeLang);
          }
        } else {
          setStatusMessage(
            'Monitoring forward path. Continue using your white cane or guide dog.'
          );
        }
      } catch {
        setPathAlertError('Network error while checking the path frame.');
      } finally {
        pathInFlightRef.current = false;
        setPathAlertBusy(false);
      }
    },
    [onSpeakText]
  );

  const scheduleNextPathFrame = useCallback(() => {
    if (!pathAlertActiveRef.current) return;
    pathAlertTimerRef.current = window.setTimeout(async () => {
      if (!pathAlertActiveRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        const scale = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
        const w = Math.max(1, Math.round(video.videoWidth * scale));
        const h = Math.max(1, Math.round(video.videoHeight * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, w, h);
          const transientDataUrl = canvas.toDataURL('image/jpeg', 0.72);
          await analyzeTransientPathFrame(transientDataUrl, 'image/jpeg');
        }
      }
      if (pathAlertActiveRef.current) {
        scheduleNextPathFrame();
      }
    }, PATH_ALERT_SCAN_INTERVAL_MS);
  }, [analyzeTransientPathFrame]);

  const startPathAlert = async () => {
    setCameraError('');
    setPathAlertError(null);
    setCooldownNote(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraState('unavailable');
      const msg =
        'Live camera is unavailable in this browser. You can test Path Alert with a photo below.';
      setCameraError(msg);
      setStatusMessage(msg);
      return;
    }

    setCameraState('requesting');
    setStatusMessage('Opening rear camera for Path Alert...');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 960 },
          height: { ideal: 540 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraState('active');
      pathAlertActiveRef.current = true;
      setPathAlertRunning(true);
      lastSpokenRef.current = { key: '', atMs: 0 };

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }

      const startReminder = LOCALIZED_PATH_ALERT_PROMPTS[languageRef.current].startReminder;
      setStatusMessage(startReminder);
      onSpeakText(startReminder, languageRef.current);
      scheduleNextPathFrame();
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      const msg =
        name === 'NotAllowedError' || name === 'PermissionDeniedError'
          ? 'Camera permission was denied. Enable camera access or test a photo below.'
          : 'Could not open live camera. You can test Path Alert with a photo below.';
      setCameraState(name === 'NotAllowedError' ? 'denied' : 'unavailable');
      setCameraError(msg);
      setStatusMessage(msg);
    }
  };

  const handleTestPathPhoto = async (file: File | undefined) => {
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setPathAlertError('Please upload a JPG, PNG, or WebP photo for Path Alert.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setPathAlertError('Image must be under 8 MB.');
      return;
    }

    setPathAlertError(null);
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read image.'));
      reader.readAsDataURL(file);
    });
    await analyzeTransientPathFrame(dataUrl, file.type as 'image/jpeg' | 'image/png' | 'image/webp');
  };

  const startSignCamera = async () => {
    setCameraError('');
    setCapturedDataUrl(null);
    setPreprocessingNote(undefined);
    setQualityWarning(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraState('unavailable');
      const msg = ui.scan.cameraUnavailableSpoken;
      setCameraError(msg);
      setStatusMessage(msg);
      playFeedbackCue('error');
      onSpeakText(msg, languageRef.current);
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
      setStatusMessage(ui.scan.cameraOpeningSpoken);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      onSpeakText(ui.scan.cameraOpeningSpoken, languageRef.current);
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      playFeedbackCue('error');
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraState('denied');
        const msg = ui.scan.cameraDeniedSpoken;
        setCameraError(msg);
        setStatusMessage(msg);
        onSpeakText(msg, languageRef.current);
      } else {
        setCameraState('unavailable');
        const msg = ui.scan.cameraUnavailableSpoken;
        setCameraError(msg);
        setStatusMessage(msg);
        onSpeakText(msg, languageRef.current);
      }
    }
  };

  const capturePhoto = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      const waitMsg =
        'Camera video frame is still warming up. Please wait a second and tap Capture Photo again.';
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
      playFeedbackCue('capture');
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
      const readyMsg = pre.qualityWarning
        ? `${ui.scan.qualityBlurrySpoken}`
        : ui.scan.cameraCapturedSpoken;
      setStatusMessage(readyMsg);
      onSpeakText(readyMsg, languageRef.current);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not capture photo from camera.';
      setCameraError(msg);
      setStatusMessage(msg);
      playFeedbackCue('error');
    } finally {
      setIsPreprocessing(false);
    }
  };

  const handleAnalyzeSign = async () => {
    if (!capturedDataUrl) {
      const emptyMsg = ui.upload.emptySelectionSpoken;
      setCameraError(emptyMsg);
      setStatusMessage(emptyMsg);
      playFeedbackCue('error');
      onSpeakText(emptyMsg, languageRef.current);
      return;
    }
    setStatusMessage(ui.scan.analyzingSpoken);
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
        kicker={
          mode === 'path_alert'
            ? `${ui.home.obstacleTitle} · ${ui.home.experimentalBadge}`
            : ui.scan.pageTitle
        }
        title={mode === 'path_alert' ? `${ui.home.obstacleTitle} (${ui.home.experimentalBadge})` : ui.scan.pageTitle}
        description={
          mode === 'path_alert'
            ? 'Experimental hazard detector for surface drops, small trip items, and blockers. Never replaces your white cane.'
            : ui.scan.pageDescription
        }
        artwork={TRANSIT_ARTWORKS.stationGoldenHour}
        rightSlot={
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
            <label
              htmlFor="scan-language"
              className="text-sm font-semibold text-[var(--ms-ink)] whitespace-nowrap"
            >
              {ui.home.languageLabel}
            </label>
            <select
              id="scan-language"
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
        bottomSlot={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Scanner mode"
              className="inline-flex rounded-2xl border border-[#8A6420]/30 bg-white p-1.5 shadow-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'sign_reader'}
                onClick={() => handleModeSwitch('sign_reader')}
                className={`min-h-[48px] rounded-xl px-5 py-2 text-sm font-semibold whitespace-nowrap ${
                  mode === 'sign_reader'
                    ? 'bg-[var(--ms-accent)] text-white shadow-xs'
                    : 'text-[var(--ms-ink-muted)] hover:text-[var(--ms-ink)]'
                }`}
              >
                {ui.scan.pageTitle}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'path_alert'}
                onClick={() => handleModeSwitch('path_alert')}
                className={`min-h-[48px] rounded-xl px-5 py-2 text-sm font-semibold whitespace-nowrap ${
                  mode === 'path_alert'
                    ? 'bg-[var(--ms-accent)] text-white shadow-xs'
                    : 'text-[var(--ms-ink-muted)] hover:text-[var(--ms-ink)]'
                }`}
              >
                {ui.home.obstacleTitle} ({ui.home.experimentalBadge})
              </button>
            </div>

            {mode === 'sign_reader' && (
              <button
                type="button"
                onClick={() => onSpeakText(ui.scan.framingHintSpoken, language)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--ms-accent)]/40 bg-[#ECF5F2] px-4 py-2 text-sm font-semibold text-[var(--ms-accent)] hover:bg-[var(--ms-accent)] hover:text-white"
              >
                <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{ui.scan.framingHintButton}</span>
              </button>
            )}
          </div>
        }
      />

      {/* Screen-reader live status announcement */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {isAnalyzing ? ui.scan.analyzingSpoken : statusMessage}
      </div>

      {/* PATH ALERT MODE */}
      {mode === 'path_alert' ? (
        <div className="space-y-6">
          {/* Mandatory Safety Banner */}
          <section
            aria-label="Path Alert safety reminder"
            className="ms-champagne-band flex items-start gap-4 rounded-2xl p-5 text-[var(--ms-ink)]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8A6420]/35 bg-white text-[#6B4C14]">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[var(--ms-ink)]">
                Safety reminder · Always use your cane or guide dog
              </h2>
              <p className="text-sm leading-relaxed text-[var(--ms-ink)]">
                {PATH_ALERT_CANE_SAFETY_RULE} Open drains, potholes, drop-offs, and vehicles take highest spoken priority.
              </p>
            </div>
          </section>

          {/* Path Alert Camera Stage + Photo Test Input */}
          <section
            aria-label="Path Alert live viewfinder and controls"
            className="ms-card-surface overflow-hidden rounded-3xl border border-[#8A6420]/30 bg-white"
          >
            <div className="relative aspect-[4/3] max-h-[420px] w-full bg-[#FBF7F0] sm:aspect-[16/9]">
              <video
                ref={videoRef}
                playsInline
                muted
                aria-label="Live camera preview for Path Alert hazard detection"
                className={`h-full w-full bg-[#1F1B16] object-cover ${cameraState === 'active' ? 'block' : 'hidden'}`}
              />

              {cameraState !== 'active' && (
                <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-[var(--ms-ink)]">
                  {cameraState === 'denied' || cameraState === 'unavailable' ? (
                    <CameraOff className="mb-3 h-12 w-12 text-[var(--ms-accent)]" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="ms-breathe mb-3 h-12 w-12 text-[var(--ms-accent)]" aria-hidden="true" />
                  )}
                  <p className="max-w-lg text-base font-semibold text-[var(--ms-ink)]">
                    {cameraState === 'requesting'
                      ? 'Opening camera for Path Alert...'
                      : cameraError ||
                        'Path Alert monitors your walking corridor for potholes, open drains, small trip items, and obstacles without saving frames.'}
                  </p>
                </div>
              )}

              {cameraState === 'active' && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-4 sm:inset-6">
                  <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-lg border-l-[3px] border-t-[3px] border-[#8A6420]" />
                  <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-lg border-r-[3px] border-t-[3px] border-[#8A6420]" />
                  <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-[3px] border-l-[3px] border-[#8A6420]" />
                  <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-lg border-b-[3px] border-r-[3px] border-[#8A6420]" />
                </div>
              )}
            </div>

            <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
            <input
              ref={pathFileInputRef}
              type="file"
              tabIndex={-1}
              aria-hidden="true"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                const selected = e.target.files?.[0];
                e.target.value = '';
                void handleTestPathPhoto(selected);
              }}
            />

            <div className="flex flex-col gap-3 border-t border-[#8A6420]/20 p-5 sm:flex-row sm:flex-wrap sm:items-center">
              {!pathAlertRunning ? (
                <button
                  type="button"
                  onClick={startPathAlert}
                  disabled={cameraState === 'requesting'}
                  className="ms-btn-press inline-flex min-h-[56px] flex-1 items-center justify-center gap-2.5 rounded-2xl bg-[var(--ms-accent)] px-6 py-3 text-base font-semibold text-white hover:bg-[var(--ms-accent-hover)] disabled:opacity-60"
                >
                  {cameraState === 'requesting' ? (
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Camera className="h-5 w-5" aria-hidden="true" />
                  )}
                  Start Path Alert
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => stopPathAlert(true)}
                  className="ms-btn-press inline-flex min-h-[56px] flex-1 items-center justify-center gap-2.5 rounded-2xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] px-6 py-3 text-base font-semibold text-[var(--ms-danger-ink)] hover:opacity-90"
                >
                  <Square className="h-5 w-5 fill-current" aria-hidden="true" />
                  Stop Path Alert
                </button>
              )}

              <button
                type="button"
                disabled={pathAlertBusy}
                onClick={() => pathFileInputRef.current?.click()}
                className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-[#8A6420]/35 bg-[#FBF7F0] px-5 py-3 text-sm font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)] disabled:opacity-60"
              >
                {pathAlertBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--ms-accent)]" aria-hidden="true" />
                ) : (
                  <Upload className="h-4 w-4 text-[var(--ms-accent)]" aria-hidden="true" />
                )}
                {pathAlertBusy ? 'Checking photo...' : 'Test Photo in Path Alert'}
              </button>
            </div>
            <p className="border-t border-[#8A6420]/15 bg-[#FBF7F0]/70 px-5 py-2.5 text-sm font-medium text-[var(--ms-ink-muted)]">
              {statusMessage}
            </p>
          </section>

          {pathAlertError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] p-4 text-sm text-[var(--ms-danger-ink)]"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>{pathAlertError}</p>
            </div>
          )}

          {/* Path Alert Detection Output Panel */}
          {pathAlertResult && (
            <section
              aria-labelledby="path-alert-result-heading"
              className="ms-card-surface space-y-5 rounded-3xl border border-[#8A6420]/30 bg-white p-6"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-[#8A6420]/20 pb-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-[#6B4C14]">
                    {pathAlertResult.unclear
                      ? 'Unclear view · Safe uncertainty fallback'
                      : pathAlertResult.primaryHazard
                      ? `${pathAlertResult.primaryHazard.urgency.toUpperCase()} urgency · ${pathAlertResult.primaryHazard.confidence} confidence`
                      : 'Monitoring frame'}
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono text-[var(--ms-ink-muted)] tabular-nums">
                      {pathAlertResult.latencyMs} ms
                    </span>
                  </p>
                  <h2 id="path-alert-result-heading" className="mt-1 text-xl font-semibold text-[var(--ms-ink)]">
                    {pathAlertResult.primaryHazard
                      ? `${pathAlertResult.primaryHazard.hazardType} (${pathAlertResult.primaryHazard.position})`
                      : pathAlertResult.unclear
                      ? 'Possible obstacle ahead'
                      : 'No specific hazard named in frame'}
                  </h2>
                </div>

                {pathAlertResult.shouldSpeak && (
                  <button
                    type="button"
                    onClick={() =>
                      onSpeakText(
                        language === 'en-IN'
                          ? pathAlertResult.alertSentenceEn
                          : pathAlertResult.alertSentenceTranslated,
                        language
                      )
                    }
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--ms-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--ms-accent-hover)] whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    Speak Alert
                  </button>
                )}
              </div>

              <div className="rounded-2xl border border-[#8A6420]/25 bg-[#FBF7F0] p-4 text-base font-semibold text-[var(--ms-ink)]">
                {pathAlertResult.shouldSpeak
                  ? language === 'en-IN'
                    ? pathAlertResult.alertSentenceEn
                    : pathAlertResult.alertSentenceTranslated
                  : 'Keep using your white cane or guide dog. No hazard spoken for this frame.'}
              </div>

              {cooldownNote && (
                <p className="text-sm font-medium text-[#6B4C14]">{cooldownNote}</p>
              )}

              {pathAlertResult.hazards.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-[var(--ms-ink-muted)]">
                    All hazards detected in frame (priority ordered)
                  </h3>
                  <ul className="divide-y divide-[#8A6420]/20 rounded-2xl border border-[#8A6420]/20 bg-[#FBF7F0]">
                    {pathAlertResult.hazards.map((item, idx) => (
                      <li
                        key={`${item.hazardType}-${item.position}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm"
                      >
                        <span className="font-semibold text-[var(--ms-ink)]">
                          {item.hazardType} · <span className="text-[var(--ms-accent)]">{item.position}</span>
                        </span>
                        <span className="font-mono text-xs text-[var(--ms-ink-muted)]">
                          {item.category} · urgency: {item.urgency} · confidence: {item.confidence}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="border-t border-[#8A6420]/20 pt-3">
                <button
                  type="button"
                  onClick={() => setShowRawJson((v) => !v)}
                  aria-expanded={showRawJson}
                  className="inline-flex min-h-[48px] items-center text-sm font-semibold text-[var(--ms-accent)] hover:underline"
                >
                  {showRawJson ? 'Hide detection JSON' : 'Show detection JSON'}
                </button>
                {showRawJson && (
                  <pre className="mt-2 overflow-x-auto rounded-xl border border-[#8A6420]/25 bg-[#FBF7F0] p-4 font-mono text-xs text-[var(--ms-ink)]">
                    {JSON.stringify(
                      {
                        primaryHazard: pathAlertResult.primaryHazard,
                        hazards: pathAlertResult.hazards,
                        unclear: pathAlertResult.unclear,
                        alertSentenceEn: pathAlertResult.alertSentenceEn,
                        latencyMs: pathAlertResult.latencyMs,
                      },
                      null,
                      2
                    )}
                  </pre>
                )}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* SIGN READER MODE (existing sign-to-speech workflow preserved cleanly) */
        <>
          <section
            aria-label="Camera scanner viewfinder and controls"
            className="ms-card-surface overflow-hidden rounded-3xl border border-[#8A6420]/30 bg-white"
          >
            <div className="relative aspect-[4/3] max-h-[440px] w-full bg-[#FBF7F0] sm:aspect-[16/9]">
              <video
                ref={videoRef}
                playsInline
                muted
                aria-label="Live camera preview for scanning transit signs"
                className={`h-full w-full bg-[#1F1B16] object-cover ${cameraState === 'active' && !capturedDataUrl ? 'block' : 'hidden'}`}
              />

              {capturedDataUrl && (
                <img
                  src={capturedDataUrl}
                  alt="Captured station sign preview ready for analysis"
                  className="h-full w-full bg-[#1F1B16] object-contain"
                />
              )}

              {cameraState !== 'active' && !capturedDataUrl && (
                <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-[var(--ms-ink)]">
                  {cameraState === 'denied' || cameraState === 'unavailable' ? (
                    <CameraOff className="mb-3 h-12 w-12 text-[var(--ms-accent)]" aria-hidden="true" />
                  ) : (
                    <ScanLine className="ms-breathe mb-3 h-12 w-12 text-[var(--ms-accent)]" aria-hidden="true" />
                  )}
                  <p className="max-w-md text-base font-medium text-[var(--ms-ink)]">
                    {cameraState === 'requesting'
                      ? 'Requesting camera permission...'
                      : cameraError ||
                        'Camera is currently off. Select Open Camera to begin scanning, or upload a photo.'}
                  </p>
                </div>
              )}

              {(cameraState === 'active' || isAnalyzing) && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-4 sm:inset-6">
                  <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-lg border-l-[3px] border-t-[3px] border-[#8A6420]" />
                  <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-lg border-r-[3px] border-t-[3px] border-[#8A6420]" />
                  <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-[3px] border-l-[3px] border-[#8A6420]" />
                  <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-lg border-b-[3px] border-r-[3px] border-[#8A6420]" />
                  <div className="ms-scan-beam absolute inset-x-2 h-[3px] rounded-full bg-gradient-to-r from-transparent via-[#8A6420] to-transparent" />
                </div>
              )}

              {isAnalyzing && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#FBF7F0]/60">
                  <div className="ms-shimmer absolute inset-0" />
                </div>
              )}

              {showShutterFlash && (
                <div aria-hidden="true" className="ms-shutter-flash pointer-events-none absolute inset-0 bg-white/70" />
              )}
            </div>

            <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

            {(preprocessingNote || qualityWarning) && (
              <div className="space-y-2 border-t border-[#8A6420]/20 bg-[#F1E4C9]/45 px-5 py-3">
                {preprocessingNote && (
                  <p className="flex items-center gap-2 text-xs font-medium text-[var(--ms-accent)]">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Image preprocessed: {preprocessingNote}
                  </p>
                )}
                {qualityWarning && (
                  <p
                    role="status"
                    className="flex items-start gap-2 text-xs font-medium text-[var(--ms-warn-ink)]"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B4C14]" aria-hidden="true" />
                    <span>{qualityWarning}</span>
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-[#8A6420]/20 p-5 sm:flex-row sm:flex-wrap sm:items-center">
              {!capturedDataUrl && cameraState !== 'active' && (
                <button
                  type="button"
                  onClick={startSignCamera}
                  disabled={cameraState === 'requesting' || isAnalyzing}
                  className="ms-btn-press inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-3 text-base font-semibold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:opacity-60"
                >
                  {cameraState === 'requesting' ? (
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  ) : cameraState === 'denied' || cameraState === 'unavailable' ? (
                    <RefreshCw className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Camera className="h-5 w-5" aria-hidden="true" />
                  )}
                  {cameraState === 'denied' || cameraState === 'unavailable'
                    ? ui.scan.openCamera
                    : ui.scan.openCamera}
                </button>
              )}

              {cameraState === 'active' && !capturedDataUrl && (
                <>
                  <button
                    type="button"
                    onClick={capturePhoto}
                    disabled={isPreprocessing}
                    className="ms-btn-press inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-3 text-base font-semibold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:opacity-60"
                  >
                    {isPreprocessing ? (
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Camera className="h-5 w-5" aria-hidden="true" />
                    )}
                    {isPreprocessing ? 'Preparing Photo...' : ui.scan.capturePhoto}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      setCameraState('idle');
                      setStatusMessage('Camera closed.');
                    }}
                    className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-[#8A6420]/35 bg-[#FBF7F0] px-5 py-3 text-base font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)]"
                  >
                    {ui.scan.closeCamera}
                  </button>
                </>
              )}

              {capturedDataUrl && (
                <>
                  <button
                    type="button"
                    onClick={handleAnalyzeSign}
                    disabled={isAnalyzing || isPreprocessing}
                    aria-busy={isAnalyzing}
                    className="ms-btn-press inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-3 text-base font-semibold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:opacity-60"
                  >
                    {isAnalyzing ? (
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    ) : (
                      <ScanLine className="h-5 w-5" aria-hidden="true" />
                    )}
                    {isAnalyzing ? ui.scan.analyzingSpoken : ui.scan.analyzeImage}
                  </button>
                  <button
                    type="button"
                    onClick={startSignCamera}
                    disabled={isAnalyzing}
                    className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-[#8A6420]/35 bg-[#FBF7F0] px-5 py-3 text-base font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)] disabled:opacity-60"
                  >
                    <RotateCcw className="h-5 w-5" aria-hidden="true" />
                    {ui.scan.retakePhoto}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={onSwitchToUpload}
                disabled={isAnalyzing}
                className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-[#8A6420]/35 bg-[#FBF7F0] px-5 py-3 text-base font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)] disabled:opacity-60"
              >
                <Upload className="h-5 w-5 text-[var(--ms-accent)]" aria-hidden="true" />
                {ui.scan.uploadInstead}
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
                  onClick={() => (capturedDataUrl ? handleAnalyzeSign() : onRetry?.())}
                  className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--ms-danger-border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--ms-danger-ink)] hover:border-[var(--ms-accent)] disabled:opacity-60"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Retry Analysis
                </button>
              )}
            </div>
          )}

          {/* Sample signs for quick testing without a camera */}
          <section aria-labelledby="sample-scan-heading" className="space-y-4">
            <h2 id="sample-scan-heading" className="text-xl font-semibold text-[var(--ms-ink)]">
              Or test with a sample sign photo
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {SAMPLE_SIGN_ASSETS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => onRunSampleSign(sample)}
                  className="ms-card-interactive group flex min-h-[84px] items-center gap-3.5 rounded-2xl border border-[#8A6420]/25 bg-white p-3.5 text-left hover:border-[var(--ms-accent)] disabled:opacity-60"
                >
                  <img
                    src={sample.imagePath}
                    alt={sample.alt}
                    referrerPolicy="no-referrer"
                    className="h-16 w-20 shrink-0 rounded-xl bg-[#F1E4C9] object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--ms-ink)] group-hover:text-[var(--ms-accent)]">
                      {sample.title}
                    </p>
                    <p className="text-xs text-[var(--ms-ink-muted)]">{sample.subtitle}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
