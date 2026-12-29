import { clampSpeechRate, getLanguageOption } from '../utils/movesightLogic';
import type { BulbulSpeaker, LanguageCode, SpeechPhase } from '../types/movesight';

export interface SpeakOutcome {
  provider: string;
  usedFallback: boolean;
  error?: string;
}

export interface SpeechStatePayload {
  phase: SpeechPhase;
  speaking: boolean;
  provider: string;
  textPreview: string;
}

const DEFAULT_BARS = 14;

class MoveSightSpeechController {
  private currentAudio: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;
  private onStateChange: ((state: SpeechStatePayload) => void) | null = null;
  private levelSubscribers = new Set<(levels: number[]) => void>();
  private audioCtx: AudioContext | null = null;
  private rafId: number | null = null;
  private activePhase: SpeechPhase = 'idle';
  private activeProvider = '';
  private activePreview = '';
  private abortController: AbortController | null = null;

  setListener(cb: ((state: SpeechStatePayload) => void) | null) {
    this.onStateChange = cb;
  }

  subscribeAudioLevels(cb: (levels: number[]) => void): () => void {
    this.levelSubscribers.add(cb);
    return () => {
      this.levelSubscribers.delete(cb);
    };
  }

  private emitState(phase: SpeechPhase, provider: string, textPreview: string) {
    this.activePhase = phase;
    this.activeProvider = provider;
    this.activePreview = textPreview;
    this.onStateChange?.({
      phase,
      speaking: phase === 'speaking',
      provider,
      textPreview,
    });
  }

  private emitLevels(levels: number[]) {
    this.levelSubscribers.forEach((cb) => cb(levels));
  }

  private stopMeter() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.emitLevels(Array(DEFAULT_BARS).fill(0.14));
  }

  private startAudioElementMeter(audio: HTMLAudioElement) {
    this.stopMeter();
    try {
      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxCtor) {
        this.startSyntheticMeter();
        return;
      }
      if (!this.audioCtx) {
        this.audioCtx = new AudioCtxCtor();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => undefined);
      }
      const source = this.audioCtx.createMediaElementSource(audio);
      const analyser = this.audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);
      analyser.connect(this.audioCtx.destination);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (this.activePhase !== 'speaking') {
          this.stopMeter();
          return;
        }
        analyser.getByteFrequencyData(data);
        const levels: number[] = [];
        for (let i = 0; i < DEFAULT_BARS; i += 1) {
          const bin = data[Math.min(data.length - 1, Math.floor((i / DEFAULT_BARS) * (data.length * 0.7)))];
          const normalized = Math.max(0.16, Math.min(1, (bin / 255) * 1.18));
          levels.push(normalized);
        }
        this.emitLevels(levels);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    } catch {
      this.startSyntheticMeter();
    }
  }

  private startSyntheticMeter() {
    this.stopMeter();
    const start = performance.now();
    const tick = (now: number) => {
      if (this.activePhase !== 'speaking') {
        this.stopMeter();
        return;
      }
      const t = (now - start) / 1000;
      const levels: number[] = [];
      for (let i = 0; i < DEFAULT_BARS; i += 1) {
        const wave =
          Math.abs(Math.sin(t * 7.2 + i * 0.65)) * 0.55 +
          Math.abs(Math.sin(t * 3.1 + i * 1.1)) * 0.35;
        levels.push(Math.max(0.16, Math.min(0.98, 0.16 + wave)));
      }
      this.emitLevels(levels);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  getSnapshot(): SpeechStatePayload {
    return {
      phase: this.activePhase,
      speaking: this.activePhase === 'speaking',
      provider: this.activeProvider,
      textPreview: this.activePreview,
    };
  }

  stop() {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.stopMeter();
    this.emitState('idle', '', '');
  }

  async speak(params: {
    text: string;
    languageCode: LanguageCode;
    speechRate: number;
    preferSarvam: boolean;
    speaker?: BulbulSpeaker;
    enabled?: boolean;
  }): Promise<SpeakOutcome> {
    if (params.enabled === false) {
      this.stop();
      return { provider: 'Muted', usedFallback: false };
    }
    const cleanText = params.text.trim();
    if (!cleanText) {
      return { provider: 'None', usedFallback: false, error: 'Nothing to read aloud.' };
    }

    this.stop();
    const rate = clampSpeechRate(params.speechRate);
    const preview = cleanText.length > 96 ? `${cleanText.slice(0, 93)}...` : cleanText;

    if (params.preferSarvam) {
      const controller = new AbortController();
      this.abortController = controller;
      this.emitState('synthesizing', 'Sarvam Bulbul v3', preview);
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleanText,
            languageCode: params.languageCode,
            speechRate: rate,
            ...(params.speaker ? { speaker: params.speaker } : {}),
          }),
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return { provider: 'Cancelled', usedFallback: false };
        }

        if (res.ok) {
          const data = (await res.json()) as {
            audioBase64: string;
            mimeType: string;
            provider: string;
          };
          const binary = atob(data.audioBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i += 1) {
            bytes[i] = binary.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
          const objectUrl = URL.createObjectURL(blob);
          this.activeObjectUrl = objectUrl;
          const audio = new Audio(objectUrl);
          this.currentAudio = audio;
          this.abortController = null;

          return await new Promise<SpeakOutcome>((resolve) => {
            this.emitState('speaking', data.provider, preview);
            audio.onended = () => {
              this.stop();
              resolve({ provider: data.provider, usedFallback: false });
            };
            audio.onerror = () => {
              this.stop();
              resolve(this.speakBrowserFallback(cleanText, params.languageCode, rate, preview, 'Audio decode failed'));
            };
            audio
              .play()
              .then(() => {
                this.startAudioElementMeter(audio);
              })
              .catch(() => {
                this.stop();
                resolve(
                  this.speakBrowserFallback(cleanText, params.languageCode, rate, preview, 'Playback blocked by browser')
                );
              });
          });
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return { provider: 'Cancelled', usedFallback: false };
        }
        // Fall through to browser speech synthesis with transparent attribution
      } finally {
        if (this.abortController === controller) {
          this.abortController = null;
        }
      }
    }

    return this.speakBrowserFallback(
      cleanText,
      params.languageCode,
      rate,
      preview,
      params.preferSarvam ? 'Sarvam Bulbul unavailable' : undefined
    );
  }

  private speakBrowserFallback(
    text: string,
    languageCode: LanguageCode,
    rate: number,
    preview: string,
    note?: string
  ): SpeakOutcome {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.emitState('idle', '', '');
      return {
        provider: 'Unavailable',
        usedFallback: true,
        error: 'Speech synthesis is not supported in this browser.',
      };
    }
    const langOption = getLanguageOption(languageCode);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = langOption.speechLang;
    utterance.rate = rate;
    utterance.pitch = 1.0;

    const providerLabel = note
      ? `Browser Speech Fallback (${note})`
      : 'Browser Speech Synthesis';

    utterance.onstart = () => {
      this.emitState('speaking', providerLabel, preview);
      this.startSyntheticMeter();
    };
    utterance.onend = () => {
      this.stopMeter();
      this.emitState('idle', '', '');
    };
    utterance.onerror = () => {
      this.stopMeter();
      this.emitState('idle', '', '');
    };

    window.speechSynthesis.speak(utterance);
    return {
      provider: providerLabel,
      usedFallback: true,
    };
  }
}

export const speechController = new MoveSightSpeechController();
