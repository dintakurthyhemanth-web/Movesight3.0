import type { ReactNode } from 'react';

interface TransitPageHeaderProps {
  kicker: string;
  title: string;
  description: string;
  artwork?: {
    path: string;
    alt: string;
  };
  rightSlot?: ReactNode;
  bottomSlot?: ReactNode;
}

export function TransitPageHeader({
  kicker,
  title,
  description,
  artwork,
  rightSlot,
  bottomSlot,
}: TransitPageHeaderProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 shadow-lg sm:p-8">
      {artwork && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <img
            src={artwork.path}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1026]/95 via-[#0B1026]/90 to-[#0B1026]/75" />
        </div>
      )}

      {/* Subtle acoustic wave accent */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 120"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 right-0 z-0 h-28 w-2/3 opacity-30"
        fill="none"
      >
        <path
          d="M0 90 Q 90 30, 180 78 T 360 64 T 600 42"
          stroke="rgba(45, 212, 191, 0.35)"
          strokeWidth="1.5"
        />
        <path
          d="M40 105 Q 150 55, 250 88 T 460 72 T 600 62"
          stroke="rgba(245, 158, 11, 0.3)"
          strokeWidth="1.5"
        />
      </svg>

      <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold tracking-wider text-[var(--ms-teal)]">
            {kicker}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--ms-ink)] sm:text-4xl">
            {title}
          </h1>
          <p className="text-base leading-relaxed text-[var(--ms-ink-muted)]">
            {description}
          </p>
        </div>

        {rightSlot && <div className="relative z-10 shrink-0">{rightSlot}</div>}
      </div>

      {bottomSlot && <div className="relative z-10 mt-6">{bottomSlot}</div>}
    </section>
  );
}
