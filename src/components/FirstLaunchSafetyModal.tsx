import { CheckCircle2, ShieldAlert, Volume2 } from 'lucide-react';
import { getUiStrings } from '../data/uiStrings';
import { SUPPORTED_LANGUAGES, getLanguageOption } from '../utils/movesightLogic';
import type { LanguageCode, SpeechPhase } from '../types/movesight';

interface FirstLaunchSafetyModalProps {
  language: LanguageCode;
  screenReaderMode: boolean;
  speechPhase: SpeechPhase;
  onLanguageChange: (lang: LanguageCode) => void;
  onScreenReaderChange: (next: boolean) => void;
  onSpeakSummary: (text: string, lang: LanguageCode) => void;
  onStopSpeech: () => void;
  onAcknowledge: () => void;
}

export function FirstLaunchSafetyModal({
  language,
  screenReaderMode,
  speechPhase,
  onLanguageChange,
  onScreenReaderChange,
  onSpeakSummary,
  onStopSpeech,
  onAcknowledge,
}: FirstLaunchSafetyModalProps) {
  const ui = getUiStrings(language);
  const langOpt = getLanguageOption(language);
  const isSpeaking = speechPhase === 'speaking' || speechPhase === 'synthesizing';

  const summarySpeech = `${ui.safetyModal.title}. ${ui.safetyModal.caneRule} ${ui.safetyModal.uncertaintyRule}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="safety-modal-title"
      aria-describedby="safety-modal-desc"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#171410]/80 p-3 backdrop-blur-xs sm:p-6"
    >
      <div
        className={`ms-sheet-enter my-auto w-full max-w-xl rounded-3xl border-2 border-[#8A6420]/50 bg-white p-5 text-[var(--ms-ink)] shadow-2xl sm:p-7 ${langOpt.fontClass}`}
      >
        <div className="flex items-start gap-3.5 border-b border-[#8A6420]/25 pb-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--ms-accent)] text-white">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[0.9375rem] font-semibold text-[#5E4110]">
              <span className="ms-brand-wordmark text-[var(--ms-ink)]">MoveSight</span> · {ui.safetyModal.subtitle}
            </p>
            <h1 id="safety-modal-title" className="text-[1.75rem] font-semibold leading-[1.25] text-[var(--ms-ink)]">
              {ui.safetyModal.title}
            </h1>
          </div>
        </div>

        <div id="safety-modal-desc" className="mt-4 space-y-3.5 text-[1.0625rem] leading-[1.6]">
          <p className="rounded-2xl border border-[#8A6420]/30 bg-[#FBF7F0] p-4 font-medium text-[var(--ms-ink)]">
            {ui.safetyModal.caneRule}
          </p>
          <p className="rounded-2xl border border-[#991B1B]/30 bg-[#FEF2F2] p-4 font-medium text-[#7F1D1D]">
            {ui.safetyModal.uncertaintyRule}
          </p>
        </div>

        {/* Language selector inside first-launch modal */}
        <div className="mt-5 space-y-2">
          <p className="text-[1rem] font-semibold text-[var(--ms-ink)]">
            {ui.safetyModal.languageLabel}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {SUPPORTED_LANGUAGES.map((opt) => {
              const selected = opt.code === language;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onLanguageChange(opt.code)}
                  aria-pressed={selected}
                  className={`min-h-[52px] rounded-xl border px-3 py-2 text-center text-[1rem] font-semibold transition-colors ${opt.fontClass} ${
                    selected
                      ? 'border-[var(--ms-accent)] bg-[var(--ms-accent)] text-white'
                      : 'border-[#8A6420]/35 bg-[#FBF7F0] text-[var(--ms-ink)] hover:border-[var(--ms-accent)]'
                  }`}
                >
                  <span className="block">{opt.nativeLabel}</span>
                  <span className="block text-[0.75rem] opacity-90">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Screen Reader Mode toggle */}
        <div className="mt-4 rounded-2xl border border-[#8A6420]/30 bg-[#FBF7F0] p-4">
          <label className="flex cursor-pointer items-start justify-between gap-4">
            <div className="space-y-1">
              <span className="block text-[1rem] font-semibold text-[var(--ms-ink)]">
                {ui.safetyModal.screenReaderLabel}
              </span>
              <span className="block text-[0.9375rem] leading-[1.5] text-[var(--ms-ink-muted)]">
                {ui.safetyModal.screenReaderHelp}
              </span>
            </div>
            <input
              type="checkbox"
              checked={screenReaderMode}
              onChange={(e) => onScreenReaderChange(e.target.checked)}
              className="mt-1 h-7 w-7 shrink-0 accent-[var(--ms-accent)]"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              if (isSpeaking) {
                onStopSpeech();
              } else {
                onSpeakSummary(summarySpeech, language);
              }
            }}
            className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-[#8A6420]/40 bg-white px-5 py-3 text-[1rem] font-semibold text-[var(--ms-accent)] hover:bg-[#ECF5F2]"
          >
            <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{isSpeaking ? ui.home.stopVoice : ui.safetyModal.hearSummaryButton}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onStopSpeech();
              onAcknowledge();
            }}
            className="ms-btn-press inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--ms-accent)] px-6 py-3 text-[1.0625rem] font-semibold text-white hover:bg-[var(--ms-accent-hover)]"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{ui.safetyModal.continueButton}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
