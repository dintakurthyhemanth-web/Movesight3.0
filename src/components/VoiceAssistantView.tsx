import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  FileText,
  Globe,
  History,
  Loader2,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Send,
  Square,
  Volume2,
} from 'lucide-react';
import { TransitPageHeader } from './TransitPageHeader';
import { VoiceWaveform } from './VoiceWaveform';
import { TRANSIT_ARTWORKS } from '../data/sampleAssets';
import { SUPPORTED_LANGUAGES, getLanguageOption, parseVoiceCommand } from '../utils/movesightLogic';
import type {
  BackendCapabilities,
  LanguageCode,
  SpeechPhase,
  VoiceChatMessage,
  VoiceCommandAction,
} from '../types/movesight';

interface VoiceAssistantViewProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  hasActiveResult: boolean;
  activeContextLabel?: string;
  capabilities: BackendCapabilities | null;
  speechPhase: SpeechPhase;
  speechProvider: string;
  chatMessages: VoiceChatMessage[];
  isThinking: boolean;
  onExecuteCommand: (action: VoiceCommandAction) => void;
  onAskSarvam: (question: string) => Promise<void>;
  onSpeakText: (text: string, lang: LanguageCode) => void;
  onStopSpeech: () => void;
}

const SAMPLE_PROMPTS: Record<LanguageCode, string[]> = {
  'en-IN': [
    'What does this sign tell me to do?',
    'What safety tips should I keep in mind at the station?',
    'What does the yellow tactile strip mean?',
  ],
  'hi-IN': [
    'यह साइन मुझे क्या करने के लिए कह रहा है?',
    'स्टेशन पर किन सुरक्षा बातों का ध्यान रखना चाहिए?',
    'रेलवे सूचना बोर्ड कैसे स्कैन करें?',
  ],
  'te-IN': [
    'ఈ బోర్డు నాకు ఏమి చేయమని చెబుతోంది?',
    'స్టేషన్‌లో ఏ భద్రతా జాగ్రత్తలు తీసుకోవాలి?',
    'రైల్వే నోటీసు బోర్డును ఎలా స్కాన్ చేయాలి?',
  ],
  'ta-IN': [
    'இந்தப் பலகை எனக்கு என்ன செய்யச் சொல்கிறது?',
    'ரயில் நிலையத்தில் என்ன பாதுகாப்பு குறிப்புகளைப் பின்பற்ற வேண்டும்?',
    'அறிவிப்புப் பலகையை எவ்வாறு ஸ்கேன் செய்வது?',
  ],
  'kn-IN': [
    'ಈ ಫಲಕ ನನಗೆ ಏನು ಮಾಡಲು ಹೇಳುತ್ತಿದೆ?',
    'ನಿಲ್ದಾಣದಲ್ಲಿ ಯಾವ ಸುರಕ್ಷತಾ ಕ್ರಮಗಳನ್ನು ಪಾಲಿಸಬೇಕು?',
    'ರೈಲ್ವೆ ಸೂಚನಾ ಫಲಕವನ್ನು ಹೇಗೆ ಸ್ಕ್ಯಾನ್ ಮಾಡುವುದು?',
  ],
  'ml-IN': [
    'ഈ ബോർഡ് എന്നോട് എന്ത് ചെയ്യാനാണ് പറയുന്നത്?',
    'സ്റ്റേഷനിൽ എന്ത് സുരക്ഷാ നിർദ്ദേശങ്ങൾ പാലിക്കണം?',
    'നോട്ടീസ് ബോർഡ് എങ്ങനെ സ്കാൻ ചെയ്യാം?',
  ],
  'bn-IN': [
    'এই সাইনবোর্ডটি আমাকে কী করতে বলছে?',
    'স্টেশনে কী কী নিরাপত্তা সতর্কতা মেনে চলা উচিত?',
    'রেলওয়ের নোটিশ বোর্ড কীভাবে স্ক্যান করব?',
  ],
  'mr-IN': [
    'हा फलक मला काय करायला सांगत आहे?',
    'स्टेशनवर कोणत्या सुरक्षा सूचना पाळाव्यात?',
    'सूचना फलक कसा स्कॅन करावा?',
  ],
};

export function VoiceAssistantView({
  language,
  onLanguageChange,
  hasActiveResult,
  activeContextLabel,
  capabilities,
  speechPhase,
  speechProvider,
  chatMessages,
  isThinking,
  onExecuteCommand,
  onAskSarvam,
  onSpeakText,
  onStopSpeech,
}: VoiceAssistantViewProps) {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micLevels, setMicLevels] = useState<number[]>(() => Array(14).fill(0.16));
  const [questionInput, setQuestionInput] = useState('');
  const [lastTranscript, setLastTranscript] = useState('');
  const [lastActionLabel, setLastActionLabel] = useState('');
  const [lastProvider, setLastProvider] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chatMessages, isThinking]);

  const stopMicMeter = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setMicLevels(Array(14).fill(0.16));
  };

  const stopTracks = () => {
    stopMicMeter();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopTracks();
    };
  }, []);

  const startMicMeter = (stream: MediaStream) => {
    try {
      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxCtor) return;
      const ctx = new AudioCtxCtor();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.65;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        const next: number[] = [];
        for (let i = 0; i < 14; i += 1) {
          const val = data[Math.min(data.length - 1, Math.floor((i / 14) * data.length * 0.75))];
          next.push(Math.max(0.16, Math.min(1, (val / 255) * 1.35)));
        }
        setMicLevels(next);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // Optional meter
    }
  };

  const handleParsedTranscript = async (transcript: string, provider: string) => {
    const clean = transcript.trim();
    setLastTranscript(clean);
    setLastProvider(provider);
    if (!clean) {
      setErrorMessage('Could not hear clear speech. Please tap the microphone and try again.');
      return;
    }
    const action = parseVoiceCommand(clean);
    if (action.intent !== 'unknown') {
      setLastActionLabel(action.confidenceLabel);
      onExecuteCommand(action);
      return;
    }
    // Natural spoken question -> Route directly to Sarvam 105B + Bulbul v3!
    setLastActionLabel('Asked Sarvam Voice Assistant');
    await onAskSarvam(clean);
  };

  const startBrowserSpeechRecognition = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((event: { error: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((event: { error: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };

    const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecognitionCtor) {
      setErrorMessage(
        'Voice recognition is not supported in this browser. Type a question or use the command buttons below.'
      );
      return;
    }

    setErrorMessage(null);
    onStopSpeech();
    const recognition = new RecognitionCtor();
    recognition.lang = getLanguageOption(language).speechLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsRecording(true);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      handleParsedTranscript(transcript, 'Browser Speech Recognition fallback');
    };
    recognition.onerror = (event) => {
      setErrorMessage(`Could not hear command (${event.error}). Try again or tap a button below.`);
    };
    recognition.onend = () => {
      setIsRecording(false);
    };
    recognition.start();
  };

  const startSarvamRecording = async () => {
    setErrorMessage(null);
    onStopSpeech();
    if (!capabilities?.sarvamServices.sttSaaras) {
      startBrowserSpeechRecognition();
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      startBrowserSpeechRecognition();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      startMicMeter(stream);
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = async () => {
        stopTracks();
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 200) {
          setErrorMessage('Recording was too short. Please tap and speak clearly.');
          return;
        }
        setIsTranscribing(true);
        try {
          const form = new FormData();
          form.append('audio', blob, 'command.webm');
          form.append('languageCode', language);
          const res = await fetch('/api/voice/transcribe', {
            method: 'POST',
            body: form,
          });
          const data = (await res.json()) as {
            transcript?: string;
            provider?: string;
            error?: string;
          };
          if (!res.ok) {
            setErrorMessage(data.error || 'Voice command transcription failed.');
            return;
          }
          await handleParsedTranscript(data.transcript || '', data.provider || 'Sarvam Saaras v4');
        } catch {
          setErrorMessage('Network error sending voice recording. Please try typing or using the buttons below.');
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      setErrorMessage('Microphone permission denied. You can type a question or use the buttons below.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleSubmitTextQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = questionInput.trim();
    if (!trimmed || isThinking) return;
    setQuestionInput('');
    setErrorMessage(null);
    await handleParsedTranscript(trimmed, 'Typed question');
  };

  const quickButtons: Array<{
    id: string;
    label: string;
    description: string;
    icon: typeof Play;
    action: VoiceCommandAction;
  }> = [
    {
      id: 'read',
      label: 'Read the result',
      description: 'Speak the latest sign or notice',
      icon: Play,
      action: { intent: 'read_result', confidenceLabel: 'Read the result', transcript: 'Read the result' },
    },
    {
      id: 'repeat',
      label: 'Repeat',
      description: 'Replay the previous spoken message',
      icon: Volume2,
      action: { intent: 'repeat', confidenceLabel: 'Repeat instruction', transcript: 'Repeat' },
    },
    {
      id: 'explain',
      label: 'Explain again',
      description: 'Request a fuller explanation',
      icon: RotateCcw,
      action: { intent: 'explain', confidenceLabel: 'Explain again', transcript: 'Explain again' },
    },
    {
      id: 'language',
      label: 'Change language',
      description: 'Cycle through 8 Indian languages',
      icon: Globe,
      action: { intent: 'change_language', confidenceLabel: 'Change language', transcript: 'Change language' },
    },
    {
      id: 'stop',
      label: 'Stop speaking',
      description: 'Silence audio immediately',
      icon: Square,
      action: { intent: 'stop_audio', confidenceLabel: 'Stop speech', transcript: 'Stop' },
    },
    {
      id: 'scan',
      label: 'Open camera scanner',
      description: 'Jump to live sign scanning',
      icon: Camera,
      action: { intent: 'navigate_scan', confidenceLabel: 'Open camera scanner', transcript: 'Open camera' },
    },
    {
      id: 'notice',
      label: 'Open notice reader',
      description: 'Read a railway or metro notice',
      icon: FileText,
      action: { intent: 'navigate_notice', confidenceLabel: 'Open station notice reader', transcript: 'Open notice' },
    },
    {
      id: 'history',
      label: 'Open scan history',
      description: 'Review your saved text scans',
      icon: History,
      action: { intent: 'navigate_history', confidenceLabel: 'Open scan history', transcript: 'Open history' },
    },
  ];

  const isBusySpeaking = speechPhase === 'speaking' || speechPhase === 'synthesizing';

  return (
    <div className="ms-enter space-y-6 pb-10">
      <TransitPageHeader
        kicker="Spoken Assistant · Saaras v4 · Sarvam 105B · Bulbul v3"
        title="Voice Studio"
        description="Speak commands like Repeat or ask natural questions across 8 Indian languages using Sarvam AI."
        artwork={TRANSIT_ARTWORKS.transitTerminalNight}
        rightSlot={
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
            <label
              htmlFor="voice-language-select"
              className="text-sm font-semibold text-[var(--ms-ink)] whitespace-nowrap"
            >
              Active language
            </label>
            <select
              id="voice-language-select"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className={`min-h-[48px] w-full max-w-full rounded-xl border border-[#8A6420]/35 bg-white px-3.5 py-2 text-sm font-semibold text-[var(--ms-ink)] shadow-xs focus:border-[var(--ms-accent)] sm:w-auto ${getLanguageOption(language).fontClass}`}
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

      {/* Main Split: Animated Mic Orb + Live Sarvam Conversation */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Acoustic Microphone Orb */}
        <section className="flex flex-col items-center justify-center gap-5 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 sm:p-7 text-center lg:col-span-5">
          {activeContextLabel && (
            <p className="border-l-2 border-[var(--ms-teal)] pl-3 text-left text-xs font-semibold text-[var(--ms-teal)]">
              Context loaded: {activeContextLabel}
            </p>
          )}

          {/* Concentric sonar rings around the main orb */}
          <div className="relative flex h-44 w-44 items-center justify-center">
            {isRecording && (
              <>
                <span
                  aria-hidden="true"
                  className="ms-ripple-1 pointer-events-none absolute inset-3 rounded-full border-2 border-[var(--ms-danger-border)]/75"
                />
                <span
                  aria-hidden="true"
                  className="ms-ripple-2 pointer-events-none absolute inset-3 rounded-full border-2 border-[var(--ms-danger-border)]/50"
                />
                <span
                  aria-hidden="true"
                  className="ms-ripple-3 pointer-events-none absolute inset-3 rounded-full border-2 border-[var(--ms-danger-border)]/35"
                />
              </>
            )}

            {!isRecording && speechPhase === 'speaking' && (
              <>
                <span
                  aria-hidden="true"
                  className="ms-ripple-1 pointer-events-none absolute inset-3 rounded-full border-2 border-[var(--ms-teal)]/70"
                />
                <span
                  aria-hidden="true"
                  className="ms-ripple-2 pointer-events-none absolute inset-3 rounded-full border-2 border-[var(--ms-teal)]/45"
                />
              </>
            )}

            <button
              type="button"
              disabled={isTranscribing || isThinking}
              onClick={isRecording ? stopRecording : startSarvamRecording}
              aria-pressed={isRecording}
              className={`ms-btn-press relative z-10 flex h-28 w-28 items-center justify-center rounded-full border-4 shadow-xl disabled:opacity-70 ${
                isRecording
                  ? 'border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] text-[var(--ms-danger-ink)]'
                  : 'border-[var(--ms-accent)] bg-[var(--ms-accent)] text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)]'
              }`}
              aria-label={isRecording ? 'Stop listening for voice command' : 'Start listening for voice command'}
            >
              {isTranscribing || isThinking ? (
                <Loader2 className="h-11 w-11 animate-spin" aria-hidden="true" />
              ) : isRecording ? (
                <MicOff className="h-11 w-11" aria-hidden="true" />
              ) : (
                <Mic className="h-11 w-11" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Live Microphone or Sarvam Speech Waveform */}
          <div className="flex min-h-[48px] w-full max-w-[260px] flex-col items-center justify-center gap-2">
            <VoiceWaveform
              active={isRecording || speechPhase === 'speaking'}
              levels={isRecording ? micLevels : undefined}
              bars={14}
              size="lg"
              barClassName={isRecording ? 'bg-[var(--ms-danger-border)]' : 'bg-[var(--ms-teal)]'}
            />
          </div>

          <div className="space-y-1">
            <p className="text-lg font-semibold text-[var(--ms-ink)]">
              {isTranscribing
                ? 'Transcribing with Sarvam Saaras...'
                : isThinking
                ? 'Thinking with Sarvam 105B...'
                : isRecording
                ? 'Listening — tap to finish'
                : speechPhase === 'synthesizing'
                ? 'Generating Sarvam Bulbul voice...'
                : speechPhase === 'speaking'
                ? 'Speaking aloud...'
                : 'Tap to speak to MoveSight'}
            </p>
            <p className="text-xs font-medium text-[var(--ms-teal)]">
              {speechPhase === 'speaking' && speechProvider
                ? speechProvider
                : capabilities?.sarvamServices.sttSaaras
                ? 'Sarvam Saaras v4 · 105B · Bulbul v3 ready'
                : 'Browser speech recognition fallback active'}
            </p>
          </div>

          {isBusySpeaking && (
            <button
              type="button"
              onClick={onStopSpeech}
              className="ms-btn-press inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] px-5 py-2.5 text-sm font-semibold text-[var(--ms-danger-ink)]"
            >
              <Square className="h-4 w-4 fill-current" aria-hidden="true" />
              Stop Speaking
            </button>
          )}

          {(lastTranscript || lastActionLabel) && (
            <div
              aria-live="polite"
              className="ms-enter w-full rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-3.5 text-left text-xs"
            >
              <p className="text-[var(--ms-ink-muted)]">
                Heard: <span className="font-semibold text-[var(--ms-ink)]">&ldquo;{lastTranscript}&rdquo;</span>
              </p>
              <p className="mt-1 text-[var(--ms-ink-muted)]">
                Action: <span className="font-semibold text-[var(--ms-teal)]">{lastActionLabel}</span>
                {lastProvider ? ` · ${lastProvider}` : ''}
              </p>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="ms-enter flex w-full items-start gap-2.5 rounded-xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] p-3 text-left text-xs text-[var(--ms-danger-ink)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{errorMessage}</p>
            </div>
          )}
        </section>

        {/* Right: Interactive Conversation Feed with Sarvam 105B + Bulbul v3 */}
        <section
          aria-labelledby="voice-chat-heading"
          className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5 sm:p-6 lg:col-span-7"
        >
          <div className="space-y-1">
            <h2 id="voice-chat-heading" className="text-xl font-bold text-[var(--ms-ink)]">
              Live Sarvam Voice Conversation
            </h2>
            <p className="text-sm text-[var(--ms-ink-muted)]">
              Ask a follow-up question by voice or text. Replies stay grounded in your scanned sign or station notice and play aloud automatically.
            </p>
          </div>

          <div
            aria-live="polite"
            className="flex min-h-[260px] max-h-[380px] flex-1 flex-col gap-3 overflow-y-auto rounded-xl border border-[#8A6420]/25 bg-[#FBF7F0] p-4"
          >
            {chatMessages.length === 0 && !isThinking ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
                <p className="text-sm font-medium text-[var(--ms-ink-muted)]">
                  Try asking one of these questions:
                </p>
                <div className="flex w-full max-w-md flex-col gap-2">
                  {SAMPLE_PROMPTS[language].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleParsedTranscript(prompt, 'Quick prompt')}
                      className={`ms-card-interactive min-h-[48px] rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] px-4 py-2.5 text-left text-sm font-medium text-[var(--ms-ink)] hover:border-[var(--ms-teal)] hover:text-[var(--ms-teal)] ${getLanguageOption(language).fontClass}`}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`ms-enter flex flex-col gap-1.5 ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${getLanguageOption(msg.language).fontClass} ${
                        msg.role === 'user'
                          ? 'bg-[var(--ms-accent)] font-medium text-[var(--ms-accent-ink)]'
                          : 'border border-[var(--ms-border)] bg-[var(--ms-surface)] text-[var(--ms-ink)]'
                      }`}
                    >
                      <p>{msg.text}</p>
                    </div>
                    <div className="flex items-center gap-3 px-1 text-xs text-[var(--ms-ink-muted)]">
                      <span>{msg.provider}</span>
                      {msg.role === 'assistant' && (
                        <button
                          type="button"
                          onClick={() => onSpeakText(msg.text, msg.language)}
                          className="inline-flex min-h-[48px] items-center gap-1.5 px-2 font-semibold text-[var(--ms-teal)] hover:underline"
                        >
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                          Replay
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {isThinking && (
                  <div className="ms-enter flex items-center gap-2.5 self-start rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] px-4 py-3 text-sm text-[var(--ms-ink-muted)]">
                    <span className="inline-flex gap-1" aria-hidden="true">
                      <span className="ms-dot-1 h-2 w-2 rounded-full bg-[var(--ms-teal)]" />
                      <span className="ms-dot-2 h-2 w-2 rounded-full bg-[var(--ms-teal)]" />
                      <span className="ms-dot-3 h-2 w-2 rounded-full bg-[var(--ms-teal)]" />
                    </span>
                    Sarvam 105B is preparing your spoken answer...
                  </div>
                )}
                <div ref={feedEndRef} />
              </>
            )}
          </div>

          <form onSubmit={handleSubmitTextQuestion} className="flex items-center gap-2">
            <label htmlFor="sarvam-question-input" className="sr-only">
              Ask MoveSight a question
            </label>
            <input
              id="sarvam-question-input"
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder={
                language === 'hi-IN'
                  ? 'कोई प्रश्न पूछें या कमांड लिखें...'
                  : language === 'te-IN'
                  ? 'ప్రశ్న అడగండి లేదా కమాండ్ టైప్ చేయండి...'
                  : 'Ask a question or type a command...'
              }
              className="min-h-[48px] flex-1 rounded-xl border border-[#8A6420]/35 bg-white px-4 text-sm text-[var(--ms-ink)] placeholder:text-[var(--ms-ink-muted)] focus:border-[var(--ms-accent)]"
            />
            <button
              type="submit"
              disabled={!questionInput.trim() || isThinking}
              aria-label="Send question to Sarvam Voice Assistant"
              className="ms-btn-press inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--ms-accent)] text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:opacity-50"
            >
              <Send className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>
        </section>
      </div>

      {/* Large Touch Controls Alternative */}
      <section aria-labelledby="touch-commands-heading" className="space-y-4">
        <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-end">
          <h2 id="touch-commands-heading" className="text-xl font-bold text-[var(--ms-ink)]">
            Touch command buttons
          </h2>
          {!hasActiveResult && (
            <p className="text-sm text-[var(--ms-ink-muted)]">
              Scan a sign first to enable Read and Explain commands.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickButtons.map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => {
                  setLastTranscript(btn.action.transcript);
                  setLastActionLabel(btn.action.confidenceLabel);
                  setLastProvider('Touch button control');
                  onExecuteCommand(btn.action);
                }}
                className="ms-card-interactive group flex min-h-[78px] flex-col items-start justify-center gap-1 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-4 text-left hover:border-[var(--ms-teal)]"
              >
                <span className="flex items-center gap-2 text-base font-semibold text-[var(--ms-ink)] group-hover:text-[var(--ms-teal)]">
                  <Icon className="h-5 w-5 text-[var(--ms-accent)] transition-transform group-hover:scale-110" aria-hidden="true" />
                  {btn.label}
                </span>
                <span className="text-xs text-[var(--ms-ink-muted)]">{btn.description}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
