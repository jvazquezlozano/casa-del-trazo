"use client";

interface HeaderProps {
  onOpenIndex: () => void;
  onGoHome: () => void;
  activeLabel: string;
}

export function Header({ onOpenIndex, onGoHome, activeLabel }: HeaderProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-40 pointer-events-none">
      {/* Subtle top scrim for legibility over bright sky or artworks */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#0E0E0D]/80 via-[#0E0E0D]/30 to-transparent"
      />

      <div className="relative mx-auto flex max-w-[1600px] items-center justify-between px-6 py-5 md:px-12 md:py-7">
        {/* Left: Minimal geometric monogram + Casa del Trazo */}
        <button
          type="button"
          onClick={onGoHome}
          className="pointer-events-auto group flex items-center gap-3.5 text-left focus:outline-none"
          aria-label="Volver al inicio — Casa del Trazo"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#F4F1EA]/25 transition-colors duration-300 group-hover:border-[#C8A96A]">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="text-[#F4F1EA] transition-colors duration-300 group-hover:text-[#C8A96A]"
            >
              <rect
                x="4"
                y="4"
                width="16"
                height="16"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <line
                x1="12"
                y1="4"
                x2="12"
                y2="20"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <line
                x1="4"
                y1="12"
                x2="20"
                y2="12"
                stroke="#C8A96A"
                strokeWidth="1.2"
              />
            </svg>
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-serif text-lg tracking-wide text-[#F4F1EA] md:text-xl">
              Casa del Trazo
            </span>
            <span className="mt-1 text-[9px] uppercase tracking-[0.22em] text-[#F4F1EA]/65">
              Galería Virtual
            </span>
          </span>
        </button>

        {/* Right: Recorrido indicator + Index drawer pill */}
        <div className="pointer-events-auto flex items-center gap-4 md:gap-7">
          <div className="hidden items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#F4F1EA]/80 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C8A96A]" />
            <span>Recorrido</span>
            <span className="text-[#F4F1EA]/35">/</span>
            <span className="text-[#F4F1EA]/60">{activeLabel}</span>
          </div>

          <button
            type="button"
            onClick={onOpenIndex}
            className="inline-flex items-center gap-2 rounded-full border border-[#F4F1EA]/25 bg-[#0E0E0D]/40 px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-[#F4F1EA] transition-colors duration-300 hover:border-[#C8A96A] hover:text-[#C8A96A] md:px-5 md:py-2.5"
          >
            <span>Índice de obras</span>
            <span aria-hidden="true" className="text-xs leading-none">
              ↗
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
