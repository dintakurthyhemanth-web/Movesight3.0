import React from 'react';
import {
  ArrowRight,
  Camera,
  Eye,
  FileText,
  History,
  Info,
  Languages,
  Mic,
  Settings,
  Type,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  getCategoryLabel,
  getLanguageOption,
} from '../utils/movesightLogic';
import { SymbolExplainerPanel } from './SymbolExplainerPanel';
import type {
  AppSection,
  LanguageCode,
  SavedScanRecord,
  UserPreferences,
} from '../types/movesight';

interface DashboardViewProps {
  preferences: UserPreferences;
  recentScans: SavedScanRecord[];
  onNavigate: (section: AppSection) => void;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onSpeak: (text: string, lang?: LanguageCode) => void;
  onReplayScan: (record: SavedScanRecord) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  preferences,
  recentScans,
  onNavigate,
  onUpdatePreferences,
  onSpeak,
  onReplayScan,
}) => {
  const currentLang = getLanguageOption(preferences.language);

  const quickActions: Array<{
    section: AppSection;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    accent?: boolean;
  }> = [
    {
      section: 'scan',
      title: 'Quick Scan',
      subtitle: 'Live camera sign reader',
      icon: <Camera className="h-6 w-6" aria-hidden="true" />,
      accent: true,
    },
    {
      section: 'voice',
      title: 'Voice Studio',
      subtitle: 'Speak or ask MoveSight',
      icon: <Mic className="h-6 w-6" aria-hidden="true" />,
    },
    {
      section: 'upload',
      title: 'Upload Sign Photo',
      subtitle: 'JPG, PNG, or WebP image',
      icon: <Upload className="h-6 w-6" aria-hidden="true" />,
    },
    {
      section: 'notice',
      title: 'Notice Reader',
      subtitle: 'Read printed notices & PDFs',
      icon: <FileText className="h-6 w-6" aria-hidden="true" />,
    },
  ];

  return (
    <div className="ms-enter space-y-6">
      {/* Header Banner */}
      <section className="rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ms-accent)]">
              Commuter Hub · {currentLang.label} ({currentLang.nativeLabel})
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--ms-ink)] sm:text-4xl">
              Dashboard
            </h1>
            <p className="mt-2 max-w-2xl text-base text-[var(--ms-ink-muted)]">
              Start a sign scan, open the multilingual voice studio, replay recent station reads,
              or look up verified railway and metro symbols.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('languages')}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)]"
            >
              <Languages className="h-4 w-4 text-[var(--ms-accent)]" aria-hidden="true" />
              Language Centre
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)]"
            >
              <Info className="h-4 w-4 text-[var(--ms-accent)]" aria-hidden="true" />
              About MoveSight
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => (
            <button
              key={action.section}
              type="button"
              onClick={() => onNavigate(action.section)}
              className={`ms-card-interactive flex flex-col items-start gap-3 rounded-2xl border p-5 text-left ${
                action.accent
                  ? 'border-[var(--ms-accent)] bg-[var(--ms-accent)] text-[var(--ms-accent-ink)]'
                  : 'border-[var(--ms-border)] bg-[var(--ms-canvas)] text-[var(--ms-ink)] hover:border-[var(--ms-accent)]'
              }`}
            >
              <span
                className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${
                  action.accent
                    ? 'bg-white/20 text-[var(--ms-accent-ink)]'
                    : 'bg-[var(--ms-surface)] text-[var(--ms-accent)] border border-[var(--ms-border)]'
                }`}
              >
                {action.icon}
              </span>
              <div>
                <div className="text-base font-bold">{action.title}</div>
                <div
                  className={`mt-0.5 text-xs ${
                    action.accent ? 'opacity-90' : 'text-[var(--ms-ink-muted)]'
                  }`}
                >
                  {action.subtitle}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Language + Accessibility Quick Controls */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5 shadow-sm sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[var(--ms-ink)]">Active Language</h2>
              <p className="text-xs text-[var(--ms-ink-muted)]">
                Switch spoken guidance across 8 Indian languages.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('languages')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ms-accent)] hover:underline"
            >
              Test voices
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const active = preferences.language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onUpdatePreferences({ language: lang.code })}
                  aria-pressed={active}
                  className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-[var(--ms-accent)] bg-[var(--ms-accent)] text-[var(--ms-accent-ink)]'
                      : 'border-[var(--ms-border)] bg-[var(--ms-canvas)] text-[var(--ms-ink)] hover:border-[var(--ms-accent)]'
                  }`}
                >
                  <div className={`text-base font-bold leading-snug ${lang.fontClass}`}>
                    {lang.nativeLabel}
                  </div>
                  <div
                    className={`text-[11px] ${
                      active ? 'opacity-90' : 'text-[var(--ms-ink-muted)]'
                    }`}
                  >
                    {lang.label}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5 shadow-sm sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[var(--ms-ink)]">Accessibility Toggles</h2>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ms-accent)] hover:underline"
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              All Settings
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              role="switch"
              aria-checked={preferences.highContrast}
              onClick={() => onUpdatePreferences({ highContrast: !preferences.highContrast })}
              className="flex w-full items-center justify-between rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-4 py-3 text-left"
            >
              <span className="flex items-center gap-3">
                <Eye className="h-4 w-4 text-[var(--ms-accent)]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[var(--ms-ink)]">High Contrast Mode</span>
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  preferences.highContrast
                    ? 'bg-[var(--ms-ok-bg)] text-[var(--ms-ok-ink)]'
                    : 'bg-[var(--ms-surface-muted)] text-[var(--ms-ink-muted)]'
                }`}
              >
                {preferences.highContrast ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={preferences.largeText}
              onClick={() => onUpdatePreferences({ largeText: !preferences.largeText })}
              className="flex w-full items-center justify-between rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-4 py-3 text-left"
            >
              <span className="flex items-center gap-3">
                <Type className="h-4 w-4 text-[var(--ms-accent)]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[var(--ms-ink)]">Large Text Mode</span>
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  preferences.largeText
                    ? 'bg-[var(--ms-ok-bg)] text-[var(--ms-ok-ink)]'
                    : 'bg-[var(--ms-surface-muted)] text-[var(--ms-ink-muted)]'
                }`}
              >
                {preferences.largeText ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={preferences.autoSpeak}
              onClick={() => onUpdatePreferences({ autoSpeak: !preferences.autoSpeak })}
              className="flex w-full items-center justify-between rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-4 py-3 text-left"
            >
              <span className="flex items-center gap-3">
                <Volume2 className="h-4 w-4 text-[var(--ms-accent)]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[var(--ms-ink)]">Auto-Speak Results</span>
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  preferences.autoSpeak
                    ? 'bg-[var(--ms-ok-bg)] text-[var(--ms-ok-ink)]'
                    : 'bg-[var(--ms-surface-muted)] text-[var(--ms-ink-muted)]'
                }`}
              >
                {preferences.autoSpeak ? 'On' : 'Off'}
              </span>
            </button>
          </div>
        </section>
      </div>

      {/* Recent Scans Preview */}
      <section className="rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[var(--ms-ink)]">Recent Scans</h2>
            <p className="text-xs text-[var(--ms-ink-muted)]">
              Replay saved station reads straight from your history.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ms-accent)] hover:underline"
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            View Full History
          </button>
        </div>

        {recentScans.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[var(--ms-border)] bg-[var(--ms-canvas)] p-6 text-center">
            <p className="text-sm text-[var(--ms-ink-muted)]">
              No saved scans yet. Sign in and enable history saving in Settings, or run a Quick
              Scan to hear guidance aloud.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {recentScans.slice(0, 3).map((rec) => {
              const langOpt = getLanguageOption(rec.targetLanguage);
              return (
                <article
                  key={rec.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--ms-ink-muted)]">
                      <span className="font-semibold text-[var(--ms-accent)]">
                        {getCategoryLabel(rec.category)}
                      </span>
                      <span className="font-mono">{langOpt.label}</span>
                    </div>
                    <p
                      className={`mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--ms-ink)] ${langOpt.fontClass}`}
                    >
                      {rec.instructionTranslated || rec.instructionEn}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onSpeak(rec.instructionTranslated || rec.instructionEn, rec.targetLanguage)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--ms-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ms-accent-ink)]"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Replay
                    </button>
                    <button
                      type="button"
                      onClick={() => onReplayScan(rec)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--ms-border)] px-3 py-1.5 text-xs font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)]"
                    >
                      Details
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Inline Smart Symbol Explainer */}
      <SymbolExplainerPanel language={preferences.language} onSpeak={onSpeak} compact />
    </div>
  );
};
