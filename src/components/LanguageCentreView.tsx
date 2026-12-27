import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Languages,
  Loader2,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  BULBUL_SPEAKERS,
  SUPPORTED_LANGUAGES,
  type LanguageOption,
} from '../utils/movesightLogic';
import type {
  BackendCapabilities,
  BulbulSpeaker,
  LanguageCode,
  LanguageTestResult,
} from '../types/movesight';

interface LanguageCentreViewProps {
  selectedLanguage: LanguageCode;
  selectedSpeaker: BulbulSpeaker;
  capabilities: BackendCapabilities | null;
  onSelectLanguage: (lang: LanguageCode) => void;
  onSelectSpeaker: (speaker: BulbulSpeaker) => void;
  onSpeakPreview: (text: string, lang: LanguageCode, speaker: BulbulSpeaker) => void;
}

export const LanguageCentreView: React.FC<LanguageCentreViewProps> = ({
  selectedLanguage,
  selectedSpeaker,
  capabilities,
  onSelectLanguage,
  onSelectSpeaker,
  onSpeakPreview,
}) => {
  const [results, setResults] = useState<Partial<Record<LanguageCode, LanguageTestResult>>>({});
  const [testingCode, setTestingCode] = useState<LanguageCode | null>(null);
  const [batchRunning, setBatchRunning] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const runLanguageTest = async (code: LanguageCode) => {
    setTestingCode(code);
    setGlobalError(null);
    try {
      const res = await fetch('/api/language/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ languageCode: code, speaker: selectedSpeaker }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGlobalError(data?.error || 'Live language test could not complete.');
        return;
      }
      setResults((prev) => ({ ...prev, [code]: data as LanguageTestResult }));
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Network error running language test.');
    } finally {
      setTestingCode(null);
    }
  };

  const runAllTests = async () => {
    setBatchRunning(true);
    setGlobalError(null);
    for (const lang of SUPPORTED_LANGUAGES) {
      await runLanguageTest(lang.code);
    }
    setBatchRunning(false);
  };

  const renderStatus = (lang: LanguageOption) => {
    const res = results[lang.code];
    if (testingCode === lang.code) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ms-surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--ms-accent)]">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Testing live...
        </span>
      );
    }
    if (!res) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ms-border)] px-2.5 py-1 text-xs font-medium text-[var(--ms-ink-muted)]">
          Not tested yet
        </span>
      );
    }
    if (res.translationOk && res.ttsOk) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ms-ok-border)] bg-[var(--ms-ok-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--ms-ok-ink)]">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Verified live
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--ms-danger-ink)]">
        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Partial / Error
      </span>
    );
  };

  const verifiedCount = Object.values(results).filter(
    (r) => r && r.translationOk && r.ttsOk
  ).length;

  return (
    <div className="ms-enter space-y-6">
      <section className="rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ms-accent)]">
              <Languages className="h-4 w-4" aria-hidden="true" />
              Multilingual Voice &amp; Diagnostics
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--ms-ink)] sm:text-4xl">
              Language Centre
            </h1>
            <p className="mt-2 text-base leading-relaxed text-[var(--ms-ink-muted)]">
              Choose your preferred language across 8 Indian scripts, pick a Sarvam Bulbul v3
              voice speaker, preview real audio, and run live Mayura v1 + Bulbul v3 checks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={runAllTests}
              disabled={batchRunning || testingCode !== null || !capabilities?.sarvamConfigured}
              className="ms-btn-press inline-flex items-center gap-2 rounded-2xl bg-[var(--ms-accent)] px-5 py-3 text-sm font-semibold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] disabled:opacity-50"
            >
              {batchRunning ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              )}
              {batchRunning ? 'Testing All 8...' : 'Test All 8 Languages'}
            </button>
          </div>
        </div>

        {/* Bulbul v3 Speaker Selector */}
        <div className="mt-6 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-4 sm:p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-[var(--ms-ink)]">
                Sarvam Bulbul v3 Speaker Voice
              </h2>
              <p className="text-xs text-[var(--ms-ink-muted)]">
                Saved locally for voice previews, sign readouts, and spoken replies.
              </p>
            </div>
            <span className="font-mono text-xs text-[var(--ms-accent)]">
              Active: {selectedSpeaker}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {BULBUL_SPEAKERS.map((spk) => {
              const active = selectedSpeaker === spk.id;
              return (
                <button
                  key={spk.id}
                  type="button"
                  onClick={() => onSelectSpeaker(spk.id)}
                  aria-pressed={active}
                  className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-[var(--ms-accent)] bg-[var(--ms-accent)] text-[var(--ms-accent-ink)]'
                      : 'border-[var(--ms-border)] bg-[var(--ms-surface)] text-[var(--ms-ink)] hover:border-[var(--ms-accent)]'
                  }`}
                >
                  <div className="text-sm font-bold">{spk.label}</div>
                  <div
                    className={`mt-0.5 text-[11px] leading-tight ${
                      active ? 'opacity-90' : 'text-[var(--ms-ink-muted)]'
                    }`}
                  >
                    {spk.style}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Transparency note */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface-muted)] px-4 py-3 text-xs text-[var(--ms-ink-muted)]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--ms-accent)]" aria-hidden="true" />
            <span>
              Mixed-language &amp; station-name preservation enabled: platform numbers, train IDs,
              and gate letters are kept intact during translation.
            </span>
          </div>
          {Object.keys(results).length > 0 && (
            <span className="font-mono font-semibold text-[var(--ms-ink)] tabular-nums">
              {verifiedCount}/{SUPPORTED_LANGUAGES.length} passed live
            </span>
          )}
        </div>

        {globalError && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] px-4 py-3 text-sm text-[var(--ms-danger-ink)]"
          >
            {globalError}
          </div>
        )}
      </section>

      {/* 8 Language Cards */}
      <section aria-label="Supported languages" className="grid gap-4 md:grid-cols-2">
        {SUPPORTED_LANGUAGES.map((lang) => {
          const isDefault = selectedLanguage === lang.code;
          const result = results[lang.code];
          const isTesting = testingCode === lang.code;
          return (
            <article
              key={lang.code}
              className={`ms-card-interactive flex flex-col justify-between rounded-3xl border bg-[var(--ms-surface)] p-5 shadow-sm ${
                isDefault
                  ? 'border-[var(--ms-accent)] ring-2 ring-[var(--ms-accent)]/20'
                  : 'border-[var(--ms-border)]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2
                        className={`text-2xl font-bold text-[var(--ms-ink)] ${lang.fontClass}`}
                      >
                        {lang.nativeLabel}
                      </h2>
                      <span className="text-sm font-medium text-[var(--ms-ink-muted)]">
                        {lang.label}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-[var(--ms-ink-muted)]">
                      {lang.code} · {lang.scriptName} script
                    </p>
                  </div>
                  {renderStatus(lang)}
                </div>

                <p
                  className={`mt-4 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-3.5 text-sm leading-relaxed text-[var(--ms-ink)] ${lang.fontClass}`}
                >
                  {lang.sampleGreeting}
                </p>

                {result && (
                  <div className="mt-3 space-y-2 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface-muted)] p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[var(--ms-ink-muted)]">
                      <span>{result.translationProvider}</span>
                      <span className="tabular-nums">{result.translationLatencyMs} ms</span>
                    </div>
                    <p className={`text-sm font-medium text-[var(--ms-ink)] ${lang.fontClass}`}>
                      {result.translatedText}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ms-border)] pt-2 font-mono text-[var(--ms-ink-muted)]">
                      <span>{result.ttsProvider}</span>
                      <span className="tabular-nums">
                        {result.ttsLatencyMs} ms · {(result.ttsAudioBytes / 1024).toFixed(1)} KB WAV
                      </span>
                    </div>
                    {result.error && (
                      <p className="font-medium text-[var(--ms-danger-ink)]">{result.error}</p>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectLanguage(lang.code)}
                  className={`ms-btn-press inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                    isDefault
                      ? 'bg-[var(--ms-ok-bg)] text-[var(--ms-ok-ink)] border border-[var(--ms-ok-border)]'
                      : 'bg-[var(--ms-accent)] text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)]'
                  }`}
                >
                  {isDefault ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Active Default
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Set as Default
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onSpeakPreview(lang.sampleGreeting, lang.code, selectedSpeaker)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)]"
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Play Voice Preview
                </button>

                <button
                  type="button"
                  onClick={() => runLanguageTest(lang.code)}
                  disabled={isTesting || batchRunning || !capabilities?.sarvamConfigured}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)] disabled:opacity-50"
                >
                  {isTesting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Test Language Live
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
};
