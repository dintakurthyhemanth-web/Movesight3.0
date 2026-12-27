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
    <section className="ms-card-surface relative overflow-hidden rounded-[24px] border border-[#8A6420]/30 bg-white p-6 sm:rounded-[28px] sm:p-8">
      {artwork && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <img
            src={artwork.path}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-32"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#FBF7F0]/96 via-[#FBF7F0]/90 to-[#F1E4C9]/82" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#FBF7F0]/92 via-transparent to-[#FBF7F0]/65" />
        </div>
      )}

      {/* Subtle acoustic wave accent in antique gold and emerald */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 120"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 right-0 z-0 h-28 w-2/3 opacity-75"
        fill="none"
      >
        <path
          d="M0 90 Q 90 30, 180 78 T 360 64 T 600 42"
          stroke="rgba(15, 92, 74, 0.24)"
          strokeWidth="1.5"
        />
        <path
          d="M40 105 Q 150 55, 250 88 T 460 72 T 600 62"
          stroke="rgba(138, 100, 32, 0.28)"
          strokeWidth="1.5"
        />
      </svg>

      <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-[0.9375rem] font-semibold tracking-wide text-[#6B4C14]">
            {kicker}
          </p>
          <h1 className="text-[2rem] font-semibold leading-[1.25] tracking-tight text-[var(--ms-ink)] sm:text-[2.5rem]">
            {title}
          </h1>
          <p className="text-[1.0625rem] leading-[1.6] text-[var(--ms-ink-muted)]">
            {description}
          </p>
        </div>

        {rightSlot && <div className="relative z-10 w-full min-w-0 lg:w-auto lg:shrink-0">{rightSlot}</div>}
      </div>

      {bottomSlot && <div className="relative z-10 mt-6">{bottomSlot}</div>}
    </section>
  );
}
