import {
  AlertCircle,
  Camera,
  Loader2,
  LogIn,
  LogOut,
  Play,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { TransitPageHeader } from './TransitPageHeader';
import { TRANSIT_ARTWORKS } from '../data/sampleAssets';
import { getCategoryLabel, getConfidenceLabel, getLanguageOption } from '../utils/movesightLogic';
import type { LanguageCode, SavedScanRecord } from '../types/movesight';

interface HistoryViewProps {
  authReady: boolean;
  userEmail: string | null;
  userDisplayName: string | null;
  scans: SavedScanRecord[];
  isLoading: boolean;
  errorMessage: string | null;
  saveHistoryConsent: boolean;
  onToggleConsent: (next: boolean) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onReadScan: (text: string, lang: LanguageCode) => void;
  onDeleteScan: (scanId: string) => void;
  onGoToScan: () => void;
}

export function HistoryView({
  authReady,
  userEmail,
  userDisplayName,
  scans,
  isLoading,
  errorMessage,
  saveHistoryConsent,
  onToggleConsent,
  onSignIn,
  onSignOut,
  onReadScan,
  onDeleteScan,
  onGoToScan,
}: HistoryViewProps) {
  if (!authReady) {
    return (
      <div className="flex min-h-[260px] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[var(--ms-accent)]" aria-label="Checking account status" />
      </div>
    );
  }

  if (!userEmail) {
    return (
      <div className="space-y-6 pb-10">
        <TransitPageHeader
          kicker="Privacy-First Storage · Text Summaries Only"
          title="Scan History"
          description="Sign in with Google to save and revisit your text-only sign summaries and station notices securely across sessions."
          artwork={TRANSIT_ARTWORKS.stationGoldenHour}
        />

        <section className="max-w-xl space-y-5 rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-[var(--ms-teal)]" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[var(--ms-ink)]">Privacy-first storage</h2>
              <p className="text-sm leading-relaxed text-[var(--ms-ink-muted)]">
                MoveSight never uploads or saves your raw camera photos. Only the recognised sign text,
                spoken instruction, and language are stored privately under your account—and you can
                delete any entry at any time.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignIn}
            className="ms-btn-press inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-3 text-base font-bold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] sm:w-auto"
          >
            <LogIn className="h-5 w-5" aria-hidden="true" />
            Sign in with Google
          </button>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] p-3.5 text-sm text-[var(--ms-danger-ink)]"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>{errorMessage}</p>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <TransitPageHeader
        kicker={`Signed in · ${userDisplayName || userEmail}`}
        title="Scan History"
        description="Replay your saved station sign summaries or manage automatic text-only saving."
        artwork={TRANSIT_ARTWORKS.stationGoldenHour}
        rightSlot={
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-4 py-2 text-sm font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)]"
          >
            <LogOut className="h-4 w-4 text-[var(--ms-accent)]" aria-hidden="true" />
            Sign out
          </button>
        }
      />

      {/* Consent Toggle */}
      <label className="flex min-h-[64px] cursor-pointer items-start justify-between gap-4 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5">
        <div className="space-y-1">
          <span className="block text-base font-semibold text-[var(--ms-ink)]">
            Automatically save text-only scan results
          </span>
          <span className="block text-sm text-[var(--ms-ink-muted)]">
            Raw photos and audio recordings are never stored. Turn this off if you prefer manual saving only.
          </span>
        </div>
        <input
          type="checkbox"
          checked={saveHistoryConsent}
          onChange={(e) => onToggleConsent(e.target.checked)}
          className="mt-1 h-6 w-6 shrink-0 accent-[var(--ms-accent)]"
        />
      </label>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] p-4 text-sm text-[var(--ms-danger-ink)]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>{errorMessage}</p>
        </div>
      )}

      {isLoading ? (
        <div className="flex min-h-[160px] items-center justify-center gap-2 text-sm text-[var(--ms-ink-muted)]">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--ms-accent)]" aria-hidden="true" />
          Loading your saved scans...
        </div>
      ) : scans.length === 0 ? (
        <section className="rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-8 text-center">
          <Camera className="mx-auto mb-3 h-10 w-10 text-[var(--ms-teal)]" aria-hidden="true" />
          <h2 className="text-xl font-bold text-[var(--ms-ink)]">No saved scans yet</h2>
          <p className="mt-1.5 text-sm text-[var(--ms-ink-muted)]">
            Scan a station sign or notice and save the text summary to review it anytime.
          </p>
          <button
            type="button"
            onClick={onGoToScan}
            className="ms-btn-press mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-2.5 text-sm font-bold text-[var(--ms-accent-ink)]"
          >
            Scan a Sign
          </button>
        </section>
      ) : (
        <ul className="space-y-4">
          {scans.map((scan) => {
            const spoken =
              scan.targetLanguage === 'en-IN' ? scan.instructionEn : scan.instructionTranslated;
            const langOpt = getLanguageOption(scan.targetLanguage);
            const dateLabel = new Date(scan.createdAtMs).toLocaleString(undefined, {
              dateStyle: 'medium',
              timeStyle: 'short',
            });
            return (
              <li
                key={scan.id}
                className="ms-card-interactive space-y-3 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5 hover:border-[var(--ms-teal)]"
              >
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <p className="text-sm text-[var(--ms-ink-muted)]">
                    <span className="font-semibold text-[var(--ms-teal)]">
                      {getCategoryLabel(scan.category)}
                    </span>
                    <span aria-hidden="true"> · </span>
                    {getConfidenceLabel(scan.confidence)}
                    <span aria-hidden="true"> · </span>
                    {langOpt.label}
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{dateLabel}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => onDeleteScan(scan.id)}
                    aria-label={`Delete saved scan ${scan.originalText || getCategoryLabel(scan.category)}`}
                    className="inline-flex min-h-[48px] items-center gap-1.5 self-start rounded-xl px-3 py-2 text-xs font-semibold text-[var(--ms-danger-ink)] hover:bg-[var(--ms-danger-bg)] sm:self-auto"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Delete
                  </button>
                </div>

                <p className={`text-base leading-relaxed text-[var(--ms-ink)] ${langOpt.fontClass}`}>{spoken}</p>

                <div className="flex flex-col justify-between gap-3 border-t border-[var(--ms-border)] pt-3 sm:flex-row sm:items-center">
                  <p className="truncate font-mono text-xs text-[var(--ms-ink-muted)]">
                    Original: {scan.originalText || 'No legible text'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onReadScan(spoken, scan.targetLanguage)}
                    className="ms-btn-press inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[var(--ms-accent)] px-4 py-2 text-sm font-bold text-[var(--ms-accent-ink)] whitespace-nowrap shrink-0"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Read Aloud
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
