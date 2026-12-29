import { useState } from 'react';
import { CheckCircle2, LogIn, LogOut, MessageSquare, Volume2 } from 'lucide-react';
import { TransitPageHeader } from './TransitPageHeader';
import { VoiceWaveform } from './VoiceWaveform';
import { TRANSIT_ARTWORKS } from '../data/sampleAssets';
import { getUiStrings } from '../data/uiStrings';
import { BULBUL_SPEAKERS, SUPPORTED_LANGUAGES, getLanguageOption } from '../utils/movesightLogic';
import type {
  BackendCapabilities,
  BulbulSpeaker,
  FeedbackCategory,
  LanguageCode,
  SpeechPhase,
  UserPreferences,
} from '../types/movesight';

interface SettingsViewProps {
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  capabilities: BackendCapabilities | null;
  userEmail: string | null;
  speechPhase?: SpeechPhase;
  onSignIn: () => void;
  onSignOut: () => void;
  onTestVoice: () => void;
  onSubmitFeedback: (category: FeedbackCategory, message: string) => Promise<void>;
}

export function SettingsView({
  preferences,
  onUpdatePreferences,
  capabilities,
  userEmail,
  speechPhase = 'idle',
  onSignIn,
  onSignOut,
  onTestVoice,
  onSubmitFeedback,
}: SettingsViewProps) {
  const [feedbackCategory, setFeedbackCategory] = useState<FeedbackCategory>('accessibility');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackError(null);
    setFeedbackSent(false);
    const trimmed = feedbackMessage.trim();
    if (trimmed.length < 5) {
      setFeedbackError('Please enter at least 5 characters of feedback.');
      return;
    }
    setIsSubmitting(true);
    try {
      await onSubmitFeedback(feedbackCategory, trimmed);
      setFeedbackMessage('');
      setFeedbackSent(true);
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : 'Could not send feedback right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const ui = getUiStrings(preferences.language);
  const langOpt = getLanguageOption(preferences.language);

  return (
    <div className={`space-y-8 pb-10 ${langOpt.fontClass}`}>
      <TransitPageHeader
        kicker="Audio, Accessibility & Account"
        title={ui.settings.pageTitle}
        description={ui.settings.pageDescription}
        artwork={TRANSIT_ARTWORKS.transitTerminalNight}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Preferences */}
        <section className="space-y-6 rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 lg:col-span-7">
          <h2 className="text-xl font-bold text-[var(--ms-ink)]">Audio and display</h2>

          <div className="space-y-2">
            <label htmlFor="pref-language" className="block text-sm font-semibold text-[var(--ms-ink)]">
              {ui.settings.languageLabel}
            </label>
            <select
              id="pref-language"
              value={preferences.language}
              onChange={(e) => onUpdatePreferences({ language: e.target.value as LanguageCode })}
              className={`min-h-[48px] w-full rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-3.5 py-2.5 text-base font-medium text-[var(--ms-ink)] ${langOpt.fontClass}`}
            >
              {SUPPORTED_LANGUAGES.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label} ({opt.nativeLabel})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="pref-speaker" className="block text-sm font-semibold text-[var(--ms-ink)]">
              {ui.settings.speakerLabel}
            </label>
            <select
              id="pref-speaker"
              value={preferences.preferredSpeaker}
              onChange={(e) =>
                onUpdatePreferences({ preferredSpeaker: e.target.value as BulbulSpeaker })
              }
              className="min-h-[48px] w-full rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-3.5 py-2.5 text-base font-medium text-[var(--ms-ink)]"
            >
              {BULBUL_SPEAKERS.map((spk) => (
                <option key={spk.id} value={spk.id}>
                  {spk.label} — {spk.style}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="pref-speed" className="text-sm font-semibold text-[var(--ms-ink)]">
                {ui.settings.speedLabel}
              </label>
              <span className="font-mono text-sm tabular-nums text-[var(--ms-accent)]">
                {preferences.speechRate.toFixed(1)}×
              </span>
            </div>
            <input
              id="pref-speed"
              type="range"
              min={0.7}
              max={1.5}
              step={0.1}
              value={preferences.speechRate}
              onChange={(e) => onUpdatePreferences({ speechRate: Number(e.target.value) })}
              className="h-3 w-full cursor-pointer accent-[var(--ms-accent)]"
            />
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onTestVoice}
                className="ms-btn-press inline-flex min-h-[52px] items-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-4 py-2 text-base font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)]"
              >
                <Volume2 className="h-4 w-4 text-[var(--ms-accent)]" aria-hidden="true" />
                {ui.settings.testVoiceBtn}
              </button>
              <VoiceWaveform active={speechPhase === 'speaking'} bars={10} size="sm" />
            </div>
          </div>

          <div className="space-y-3 border-t border-[var(--ms-border)] pt-4">
            <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4">
              <div>
                <span className="block text-base font-semibold text-[var(--ms-ink)]">
                  {ui.settings.voiceEnabledLabel}
                </span>
                <span className="block text-sm text-[var(--ms-ink-muted)]">
                  {ui.settings.voiceEnabledDesc}
                </span>
              </div>
              <input
                type="checkbox"
                checked={preferences.voiceEnabled}
                onChange={(e) => onUpdatePreferences({ voiceEnabled: e.target.checked })}
                className="h-7 w-7 shrink-0 accent-[var(--ms-accent)]"
              />
            </label>

            <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4">
              <div>
                <span className="block text-base font-semibold text-[var(--ms-ink)]">
                  {ui.settings.autoSpeakLabel}
                </span>
                <span className="block text-sm text-[var(--ms-ink-muted)]">
                  {ui.settings.autoSpeakDesc}
                </span>
              </div>
              <input
                type="checkbox"
                checked={preferences.autoSpeak}
                onChange={(e) => onUpdatePreferences({ autoSpeak: e.target.checked })}
                className="h-7 w-7 shrink-0 accent-[var(--ms-accent)]"
              />
            </label>

            <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4">
              <div>
                <span className="block text-base font-semibold text-[var(--ms-ink)]">
                  {ui.settings.screenReaderLabel}
                </span>
                <span className="block text-sm text-[var(--ms-ink-muted)]">
                  {ui.settings.screenReaderDesc}
                </span>
              </div>
              <input
                type="checkbox"
                checked={preferences.screenReaderMode}
                onChange={(e) => onUpdatePreferences({ screenReaderMode: e.target.checked })}
                className="h-7 w-7 shrink-0 accent-[var(--ms-accent)]"
              />
            </label>

            <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4">
              <div>
                <span className="block text-base font-semibold text-[var(--ms-ink)]">
                  {ui.settings.largeTextLabel}
                </span>
                <span className="block text-sm text-[var(--ms-ink-muted)]">
                  {ui.settings.largeTextDesc}
                </span>
              </div>
              <input
                type="checkbox"
                checked={preferences.largeText}
                onChange={(e) => onUpdatePreferences({ largeText: e.target.checked })}
                className="h-7 w-7 shrink-0 accent-[var(--ms-accent)]"
              />
            </label>

            <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4">
              <div>
                <span className="block text-base font-semibold text-[var(--ms-ink)]">
                  {ui.settings.highContrastLabel}
                </span>
                <span className="block text-sm text-[var(--ms-ink-muted)]">
                  {ui.settings.highContrastDesc}
                </span>
              </div>
              <input
                type="checkbox"
                checked={preferences.highContrast}
                onChange={(e) => onUpdatePreferences({ highContrast: e.target.checked })}
                className="h-7 w-7 shrink-0 accent-[var(--ms-accent)]"
              />
            </label>

            <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4">
              <div>
                <span className="block text-base font-semibold text-[var(--ms-ink)]">
                  {ui.settings.reducedMotionLabel}
                </span>
                <span className="block text-sm text-[var(--ms-ink-muted)]">
                  {ui.settings.reducedMotionDesc}
                </span>
              </div>
              <input
                type="checkbox"
                checked={preferences.reducedMotion}
                onChange={(e) => onUpdatePreferences({ reducedMotion: e.target.checked })}
                className="h-7 w-7 shrink-0 accent-[var(--ms-accent)]"
              />
            </label>

            <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4">
              <div>
                <span className="block text-base font-semibold text-[var(--ms-ink)]">
                  {ui.settings.consentHistoryLabel}
                </span>
                <span className="block text-sm text-[var(--ms-ink-muted)]">
                  {ui.settings.consentHistoryDesc}
                </span>
              </div>
              <input
                type="checkbox"
                checked={preferences.saveHistoryConsent}
                onChange={(e) => onUpdatePreferences({ saveHistoryConsent: e.target.checked })}
                className="h-7 w-7 shrink-0 accent-[var(--ms-accent)]"
              />
            </label>
          </div>
        </section>

        {/* Account + Service Connections + Privacy */}
        <aside className="space-y-6 lg:col-span-5">
          <section className="space-y-3 rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6">
            <h2 className="text-lg font-bold text-[var(--ms-ink)]">Account</h2>
            {userEmail ? (
              <div className="space-y-3">
                <p className="text-sm text-[var(--ms-ink-muted)]">
                  Signed in as <span className="font-semibold text-[var(--ms-ink)]">{userEmail}</span>
                </p>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-4 py-2 text-sm font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)]"
                >
                  <LogOut className="h-4 w-4 text-[var(--ms-accent)]" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-[var(--ms-ink-muted)]">
                  Sign in with Google to keep your preferences and text-only scan history synced across devices.
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="ms-btn-press inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--ms-accent)] px-5 py-2.5 text-sm font-bold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)]"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Sign in with Google
                </button>
              </div>
            )}
          </section>

          <section className="space-y-3 rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6">
            <h2 className="text-lg font-bold text-[var(--ms-ink)]">Connected AI services</h2>
            <ul className="space-y-2 text-sm text-[var(--ms-ink-muted)]">
              <li className="flex items-center justify-between gap-2">
                <span>Vision OCR extraction</span>
                <span className="font-semibold text-[var(--ms-teal)]">
                  {capabilities?.geminiVisionConfigured ? 'Ready' : 'Not configured'}
                </span>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Sarvam 105B interpretation</span>
                <span className="font-semibold text-[var(--ms-teal)]">
                  {capabilities?.sarvamServices.interpretation105b ? 'Connected' : 'Fallback active'}
                </span>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Sarvam Bulbul v3 speech</span>
                <span className="font-semibold text-[var(--ms-teal)]">
                  {capabilities?.sarvamServices.ttsBulbul ? 'Connected' : 'Browser fallback'}
                </span>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Sarvam Mayura v1 translation</span>
                <span className="font-semibold text-[var(--ms-teal)]">
                  {capabilities?.sarvamServices.translateMayura ? 'Connected' : 'Fallback active'}
                </span>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Sarvam Saaras v4 voice input</span>
                <span className="font-semibold text-[var(--ms-teal)]">
                  {capabilities?.sarvamServices.sttSaaras ? 'Connected' : 'Browser fallback'}
                </span>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Sarvam Document AI</span>
                <span className="font-semibold text-[var(--ms-teal)]">
                  {capabilities?.sarvamServices.documentAi ? 'Connected' : 'Gemini reader'}
                </span>
              </li>
            </ul>
            <p className="border-t border-[var(--ms-border)] pt-3 text-xs leading-relaxed text-[var(--ms-ink-muted)]">
              API credentials remain strictly on the server. Privacy notice: uploaded images and voice clips are processed transiently and never stored permanently.
            </p>
          </section>
        </aside>
      </div>

      {/* Feedback Form */}
      <section className="rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6">
        <div className="mb-4 flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-[var(--ms-teal)]" aria-hidden="true" />
          <h2 className="text-xl font-bold text-[var(--ms-ink)]">Send accessibility feedback</h2>
        </div>

        <form onSubmit={handleFeedbackSubmit} className="space-y-4">
          <div className="max-w-xs space-y-1.5">
            <label htmlFor="feedback-category" className="block text-sm font-semibold text-[var(--ms-ink)]">
              Topic
            </label>
            <select
              id="feedback-category"
              value={feedbackCategory}
              onChange={(e) => setFeedbackCategory(e.target.value as FeedbackCategory)}
              className="min-h-[48px] w-full rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-3 py-2 text-sm font-medium text-[var(--ms-ink)]"
            >
              <option value="accessibility">Accessibility &amp; screen reader</option>
              <option value="recognition">Wrong recognition / OCR accuracy</option>
              <option value="translation">Wrong translation</option>
              <option value="pronunciation">Wrong pronunciation</option>
              <option value="unclear">Unclear instruction</option>
              <option value="audio">Audio &amp; voice quality</option>
              <option value="general">General suggestion</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="feedback-message" className="block text-sm font-semibold text-[var(--ms-ink)]">
              Your feedback
            </label>
            <textarea
              id="feedback-message"
              rows={3}
              value={feedbackMessage}
              onChange={(e) => setFeedbackMessage(e.target.value)}
              placeholder="Tell us what worked well or what should be clearer..."
              className="w-full rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-3 text-base text-[var(--ms-ink)] placeholder:text-[var(--ms-ink-muted)]"
            />
          </div>

          {!userEmail && (
            <p className="text-sm text-[var(--ms-ink-muted)]">
              Sign in with Google above so we can save your feedback securely.
            </p>
          )}

          {feedbackError && (
            <p role="alert" className="text-sm font-medium text-[var(--ms-danger-ink)]">
              {feedbackError}
            </p>
          )}

          {feedbackSent && (
            <p className="inline-flex items-center gap-2 text-sm font-medium text-[var(--ms-teal)]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Thank you — your feedback was saved.
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !userEmail}
            className="ms-btn-press inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[var(--ms-accent)] px-6 py-2.5 text-sm font-bold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:opacity-50"
          >
            {isSubmitting ? 'Sending...' : 'Submit Feedback'}
          </button>
        </form>
      </section>
    </div>
  );
}
