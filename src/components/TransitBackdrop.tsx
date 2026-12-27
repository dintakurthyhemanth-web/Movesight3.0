export function TransitBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Lightweight radial sunlight & emerald mist (GPU-friendly on low-end phones, no heavy blur filters) */}
      <div
        className="ms-light-drift absolute -top-36 right-[-8%] h-[480px] w-[480px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(241, 228, 201, 0.72) 0%, rgba(241, 228, 201, 0) 70%)',
        }}
      />
      <div
        className="ms-light-drift absolute bottom-[-16%] left-[-8%] h-[440px] w-[440px] rounded-full"
        style={{
          animationDelay: '6s',
          background:
            'radial-gradient(circle, rgba(15, 92, 74, 0.08) 0%, rgba(15, 92, 74, 0) 70%)',
        }}
      />

      {/* Subtle architectural transit route lines & acoustic waves in antique gold & emerald */}
      <svg
        viewBox="0 0 1440 700"
        preserveAspectRatio="none"
        className="ms-wave-glide absolute inset-x-0 top-10 h-[560px] w-[104%] -left-[2%] opacity-65"
        fill="none"
      >
        <path
          d="M-40 160 C 260 95, 480 230, 780 165 C 1040 110, 1240 210, 1480 145"
          stroke="rgba(138, 100, 32, 0.16)"
          strokeWidth="1.25"
          strokeDasharray="5 9"
        />
        <path
          d="M-40 250 C 280 315, 520 185, 840 255 C 1100 310, 1280 215, 1480 270"
          stroke="rgba(15, 92, 74, 0.10)"
          strokeWidth="1.25"
        />
        <path
          d="M-40 340 C 310 280, 560 390, 880 330 C 1140 285, 1290 365, 1480 325"
          stroke="rgba(138, 100, 32, 0.10)"
          strokeWidth="1"
        />
        <circle cx="310" cy="148" r="3.5" fill="rgba(138, 100, 32, 0.25)" />
        <circle cx="780" cy="165" r="4" fill="rgba(15, 92, 74, 0.22)" />
        <circle cx="1140" cy="182" r="3.5" fill="rgba(138, 100, 32, 0.22)" />
      </svg>
    </div>
  );
}
