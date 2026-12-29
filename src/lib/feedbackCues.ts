export type CueKind = 'capture' | 'success' | 'error' | 'warning';

let sharedCtx: AudioContext | null = null;

function playToneSequence(notes: Array<{ freq: number; durationMs: number; delayMs: number }>, volume = 0.08) {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedCtx) {
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => undefined);
    }

    const now = sharedCtx.currentTime;
    for (const note of notes) {
      const osc = sharedCtx.createOscillator();
      const gain = sharedCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.delayMs / 1000);
      gain.gain.setValueAtTime(0.001, now + note.delayMs / 1000);
      gain.gain.exponentialRampToValueAtTime(volume, now + note.delayMs / 1000 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (note.delayMs + note.durationMs) / 1000);
      osc.connect(gain);
      gain.connect(sharedCtx.destination);
      osc.start(now + note.delayMs / 1000);
      osc.stop(now + (note.delayMs + note.durationMs) / 1000 + 0.02);
    }
  } catch {
    // Ignore audio context restrictions
  }
}

export function playFeedbackCue(kind: CueKind, options?: { soundEnabled?: boolean }) {
  const soundEnabled = options?.soundEnabled !== false;

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      if (kind === 'capture') navigator.vibrate(45);
      else if (kind === 'success') navigator.vibrate([45, 50, 75]);
      else if (kind === 'warning') navigator.vibrate([70, 50, 70]);
      else if (kind === 'error') navigator.vibrate([110, 60, 110]);
    } catch {
      // Ignore unsupported vibrate
    }
  }

  if (!soundEnabled) return;

  if (kind === 'capture') {
    playToneSequence([{ freq: 640, durationMs: 80, delayMs: 0 }]);
  } else if (kind === 'success') {
    playToneSequence([
      { freq: 523.25, durationMs: 90, delayMs: 0 },
      { freq: 659.25, durationMs: 130, delayMs: 95 },
    ]);
  } else if (kind === 'warning') {
    playToneSequence([
      { freq: 440, durationMs: 110, delayMs: 0 },
      { freq: 392, durationMs: 130, delayMs: 120 },
    ]);
  } else if (kind === 'error') {
    playToneSequence([
      { freq: 330, durationMs: 130, delayMs: 0 },
      { freq: 247, durationMs: 180, delayMs: 140 },
    ]);
  }
}
