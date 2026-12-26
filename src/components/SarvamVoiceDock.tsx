import { Mic, RotateCcw, Square, Volume2 } from 'lucide-react';
import { VoiceWaveform } from './VoiceWaveform';
import type { SpeechPhase } from '../types/movesight';

interface SarvamVoiceDockProps {
  speechPhase: SpeechPhase;
  speechProvider: string;
  speechPreview: string;
  hasLastSpoken: boolean;
  sarvamReady: boolean;
  hideIdleButton?: boolean;
  onStop: () => void;
  onReplay: () => void;
  onOpenVoice: () => void;
  onSpeakWelcome: () => void;
}

export function SarvamVoiceDock({
  speechPhase,
  speechProvider,
  speechPreview,
  hasLastSpoken,
  sarvamReady,
  hideIdleButton = false,
  onStop,
  onReplay,
  onOpenVoice,
  onSpeakWelcome,
}: SarvamVoiceDockProps) {
  const isBusy = speechPhase === 'synthesizing' || speechPhase === 'speaking';

  if (!isBusy && hideIdleButton && !hasLastSpoken) {
    return null;
  }

  if (isBusy) {
    return (
      <aside
        aria-live="polite"
        aria-label="Active voice playback controls"
        className="ms-sheet-enter fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-[var(--ms-accent)] bg-[var(--ms-surface)]/95 px-4 py-3 shadow-xl backdrop-blur-md md:bottom-6 md:left-auto md:right-6 md:w-[390px]"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ms-accent)] text-[var(--ms-accent-ink)]">
          {speechPhase === 'synthesizing' ? (
            <div className="flex items-center gap-1" aria-hidden="true">
              <span className="ms-dot-1 h-1.5 w-1.5 rounded-full bg-current" />
              <span className="ms-dot-2 h-1.5 w-1.5 rounded-full bg-current" />
              <span className="ms-dot-3 h-1.5 w-1.5 rounded-full bg-current" />
            </div>
          ) : (
            <VoiceWaveform active bars={4} size="sm" barClassName="bg-[var(--ms-accent-ink)]" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold text-[var(--ms-accent)]">
            {speechPhase === 'synthesizing'
              ? 'Generating Sarvam voice...'
              : speechProvider || 'Speaking aloud'}
          </p>
          <p className="truncate text-xs text-[var(--ms-ink-muted)]">
            {speechPreview || 'MoveSight audio guide'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenVoice}
            aria-label="Open Voice Assistant"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface-muted)] text-[var(--ms-ink)] transition-colors hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)]"
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop speaking"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[var(--ms-danger-bg)] px-3 text-xs font-bold text-[var(--ms-danger-ink)] transition-colors hover:opacity-90"
          >
            <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Stop
          </button>
        </div>
      </aside>
    );
  }

  return (
    <div className="fixed bottom-20 right-4 z-30 flex items-center gap-2 md:bottom-6 md:right-6">
      {hasLastSpoken && (
        <button
          type="button"
          onClick={onReplay}
          aria-label="Replay last spoken guidance"
          title="Replay last audio"
          className="ms-btn-press inline-flex h-11 items-center gap-1.5 rounded-full border border-[var(--ms-border)] bg-[var(--ms-surface)]/95 px-3.5 text-xs font-semibold text-[var(--ms-ink)] shadow-lg backdrop-blur-md hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Replay</span>
        </button>
      )}
      {!hideIdleButton && (
        <button
          type="button"
          onClick={sarvamReady ? onOpenVoice : onSpeakWelcome}
          aria-label="Open Sarvam Voice Assistant"
          title="Sarvam Voice Assistant"
          className="ms-btn-press group relative inline-flex h-12 w-12 items-center justify-center gap-2.5 rounded-full bg-[var(--ms-accent)] text-sm font-semibold text-[var(--ms-accent-ink)] shadow-xl hover:bg-[var(--ms-accent-hover)] sm:h-14 sm:w-auto sm:px-5"
        >
          <span
            aria-hidden="true"
            className="ms-breathe pointer-events-none absolute inset-0 rounded-full border-2 border-[var(--ms-accent)]/60"
          />
          {sarvamReady ? (
            <Mic className="h-5 w-5 transition-transform group-hover:scale-110" aria-hidden="true" />
          ) : (
            <Volume2 className="h-5 w-5 transition-transform group-hover:scale-110" aria-hidden="true" />
          )}
          <span className="hidden whitespace-nowrap sm:inline">Voice</span>
        </button>
      )}
    </div>
  );
}
