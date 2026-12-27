import React, { useMemo, useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  ArrowUpDown,
  DoorOpen,
  Footprints,
  HelpCircle,
  OctagonAlert,
  Search,
  ShieldAlert,
  Ticket,
  Train,
  Volume2,
  Waves,
} from 'lucide-react';
import { TRANSIT_KNOWLEDGE_BASE, type TransitSymbolEntry } from '../data/transitKnowledge';
import type { LanguageCode, SignCategory } from '../types/movesight';

interface SymbolExplainerPanelProps {
  language: LanguageCode;
  onSpeak: (text: string, language?: LanguageCode) => void;
  compact?: boolean;
}

const FILTER_OPTIONS: ReadonlyArray<{ id: 'all' | SignCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'platform', label: 'Platforms' },
  { id: 'exit', label: 'Exits' },
  { id: 'direction', label: 'Access & Path' },
  { id: 'warning', label: 'Warnings' },
  { id: 'stop', label: 'Stop' },
  { id: 'general', label: 'Station Help' },
];

function renderSymbolIcon(iconKey: TransitSymbolEntry['iconKey']) {
  const cls = 'h-5 w-5';
  switch (iconKey) {
    case 'exit':
      return <DoorOpen className={cls} aria-hidden="true" />;
    case 'emergency_exit':
      return <ShieldAlert className={cls} aria-hidden="true" />;
    case 'platform':
      return <Train className={cls} aria-hidden="true" />;
    case 'stairs':
      return <Footprints className={cls} aria-hidden="true" />;
    case 'lift':
      return <ArrowUpDown className={cls} aria-hidden="true" />;
    case 'escalator':
      return <ArrowUpDown className={cls} aria-hidden="true" />;
    case 'warning':
      return <AlertTriangle className={cls} aria-hidden="true" />;
    case 'stop':
      return <OctagonAlert className={cls} aria-hidden="true" />;
    case 'tactile':
      return <Waves className={cls} aria-hidden="true" />;
    case 'wheelchair':
      return <Accessibility className={cls} aria-hidden="true" />;
    case 'ticket':
      return <Ticket className={cls} aria-hidden="true" />;
    case 'restroom':
    case 'help':
    default:
      return <HelpCircle className={cls} aria-hidden="true" />;
  }
}

function getToneClasses(category: SignCategory): string {
  if (category === 'stop') {
    return 'bg-[var(--ms-danger-bg)] text-[var(--ms-danger-ink)] border-[var(--ms-danger-border)]';
  }
  if (category === 'warning') {
    return 'bg-[var(--ms-warn-bg)] text-[var(--ms-warn-ink)] border-[var(--ms-warn-border)]';
  }
  if (category === 'exit') {
    return 'bg-[var(--ms-ok-bg)] text-[var(--ms-ok-ink)] border-[var(--ms-ok-border)]';
  }
  return 'bg-[var(--ms-surface-muted)] text-[var(--ms-accent)] border-[var(--ms-border)]';
}

export const SymbolExplainerPanel: React.FC<SymbolExplainerPanelProps> = ({
  language,
  onSpeak,
  compact = false,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | SignCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(TRANSIT_KNOWLEDGE_BASE[0].id);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TRANSIT_KNOWLEDGE_BASE.filter((entry) => {
      if (filter !== 'all' && entry.category !== filter) return false;
      if (!q) return true;
      return (
        entry.label.toLowerCase().includes(q) ||
        entry.meaning.toLowerCase().includes(q) ||
        entry.keywords.some((kw) => kw.includes(q))
      );
    });
  }, [query, filter]);

  const activeEntry = useMemo(() => {
    return (
      filteredEntries.find((e) => e.id === selectedId) ??
      filteredEntries[0] ??
      TRANSIT_KNOWLEDGE_BASE[0]
    );
  }, [filteredEntries, selectedId]);

  const handleExplainAloud = (entry: TransitSymbolEntry) => {
    const spoken = `${entry.label}. ${entry.meaning} ${entry.commuterAction} ${entry.safetyReminder}`;
    onSpeak(spoken, 'en-IN');
  };

  return (
    <section
      aria-labelledby="symbol-explainer-heading"
      className="rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[var(--ms-teal)]">
            Verified Transit Knowledge Base
          </p>
          <h2
            id="symbol-explainer-heading"
            className="mt-1 text-xl font-bold tracking-tight text-[var(--ms-ink)] sm:text-2xl"
          >
            Smart Symbol Explainer
          </h2>
          <p className="mt-1 text-sm text-[var(--ms-ink-muted)]">
            Select any railway or metro symbol to hear its meaning and safety reminder.
          </p>
        </div>

        <label className="relative block w-full sm:w-64">
          <span className="sr-only">Search transit symbols</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ms-ink-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search exit, lift, tactile..."
            className="min-h-[48px] w-full rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] py-2.5 pl-9 pr-3 text-sm text-[var(--ms-ink)] placeholder:text-[var(--ms-ink-muted)]"
          />
        </label>
      </div>

      <div
        role="tablist"
        aria-label="Filter transit symbols by category"
        className="mt-4 flex flex-wrap gap-1.5 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-1.5"
      >
        {FILTER_OPTIONS.map((opt) => {
          const active = filter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(opt.id)}
              className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[var(--ms-accent)] text-[var(--ms-accent-ink)]'
                  : 'text-[var(--ms-ink-muted)] hover:bg-[var(--ms-surface)] hover:text-[var(--ms-ink)]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className={`mt-5 grid gap-5 ${compact ? 'lg:grid-cols-12' : 'lg:grid-cols-12'}`}>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:col-span-7">
          {filteredEntries.length === 0 ? (
            <p className="col-span-full rounded-2xl border border-dashed border-[var(--ms-border)] p-6 text-center text-sm text-[var(--ms-ink-muted)]">
              No symbols match "{query}". Try searching for "exit", "platform", or "warning".
            </p>
          ) : (
            filteredEntries.map((entry) => {
              const isSelected = activeEntry.id === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedId(entry.id)}
                  aria-pressed={isSelected}
                  className={`ms-card-interactive flex min-h-[96px] flex-col items-start gap-2 rounded-2xl border p-3.5 text-left ${
                    isSelected
                      ? 'border-[var(--ms-accent)] bg-[var(--ms-surface-muted)] ring-2 ring-[var(--ms-accent)]/25'
                      : 'border-[var(--ms-border)] bg-[var(--ms-canvas)] hover:border-[var(--ms-teal)]'
                  }`}
                >
                  <span
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${getToneClasses(entry.category)}`}
                  >
                    {renderSymbolIcon(entry.iconKey)}
                  </span>
                  <span className="text-sm font-semibold leading-snug text-[var(--ms-ink)]">
                    {entry.label}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <article
          aria-live="polite"
          className="flex flex-col justify-between rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-5 lg:col-span-5"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${getToneClasses(activeEntry.category)}`}
                >
                  {renderSymbolIcon(activeEntry.iconKey)}
                </span>
                <div>
                  <h3 className="text-lg font-bold text-[var(--ms-ink)]">{activeEntry.label}</h3>
                  <p className="font-mono text-xs text-[var(--ms-teal)]">
                    {activeEntry.category}
                  </p>
                </div>
              </div>
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="font-semibold text-[var(--ms-ink)]">Meaning</dt>
                <dd className="mt-0.5 leading-relaxed text-[var(--ms-ink-muted)]">
                  {activeEntry.meaning}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[var(--ms-ink)]">Recommended action</dt>
                <dd className="mt-0.5 leading-relaxed text-[var(--ms-ink-muted)]">
                  {activeEntry.commuterAction}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--ms-warn-border)] bg-[var(--ms-warn-bg)] px-3.5 py-2.5 text-[var(--ms-warn-ink)]">
                <dt className="text-xs font-bold">Safety reminder</dt>
                <dd className="mt-0.5 text-xs leading-relaxed">{activeEntry.safetyReminder}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleExplainAloud(activeEntry)}
              className="ms-btn-press inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--ms-accent)] px-5 py-2.5 text-sm font-bold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)]"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              Read Meaning Aloud
            </button>
            {language !== 'en-IN' && (
              <span className="text-xs text-[var(--ms-ink-muted)]">
                Reference text spoken clearly in English
              </span>
            )}
          </div>
        </article>
      </div>
    </section>
  );
};
