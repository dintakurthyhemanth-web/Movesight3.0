import { useEffect, useState } from 'react';
import { speechController } from '../lib/speech';

interface VoiceWaveformProps {
  active: boolean;
  /** Optional external levels (0..1) such as live microphone amplitude */
  levels?: number[];
  bars?: number;
  className?: string;
  barClassName?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function VoiceWaveform({
  active,
  levels: externalLevels,
  bars = 12,
  className = '',
  barClassName = 'bg-[var(--ms-accent)]',
  size = 'md',
}: VoiceWaveformProps) {
  const [streamLevels, setStreamLevels] = useState<number[]>(() => Array(bars).fill(0.16));

  useEffect(() => {
    if (externalLevels || !active) return;
    const unsubscribe = speechController.subscribeAudioLevels((incoming) => {
      if (incoming.length === bars) {
        setStreamLevels(incoming);
      } else {
        const resampled: number[] = [];
        for (let i = 0; i < bars; i += 1) {
          const idx = Math.floor((i / bars) * incoming.length);
          resampled.push(incoming[Math.min(incoming.length - 1, idx)] ?? 0.16);
        }
        setStreamLevels(resampled);
      }
    });
    return unsubscribe;
  }, [active, bars, externalLevels]);

  const heightClass = size === 'sm' ? 'h-5' : size === 'lg' ? 'h-12' : 'h-8';
  const widthClass = size === 'sm' ? 'w-1' : size === 'lg' ? 'w-1.5' : 'w-1';

  const renderedLevels = externalLevels
    ? Array.from({ length: bars }, (_, idx) => {
        const mapped = Math.floor((idx / bars) * externalLevels.length);
        return Math.max(0.14, Math.min(1, externalLevels[mapped] ?? 0.14));
      })
    : streamLevels;

  return (
    <div
      aria-hidden="true"
      className={`inline-flex items-center justify-center gap-1 ${heightClass} ${className}`}
    >
      {renderedLevels.map((lvl, idx) => (
        <span
          key={idx}
          className={`ms-eq-bar rounded-full ${widthClass} h-full ${barClassName} ${
            active && !externalLevels && lvl < 0.18 ? 'ms-eq-idle' : ''
          }`}
          style={{
            transform: `scaleY(${active ? lvl.toFixed(2) : '0.2'})`,
            opacity: active ? Math.max(0.45, lvl) : 0.35,
            animationDelay: active && !externalLevels ? `${(idx % 5) * 90}ms` : undefined,
          }}
        />
      ))}
    </div>
  );
}
