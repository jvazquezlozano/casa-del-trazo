"use client";

import type { ViewpointMeta } from "@/data/artworks";

interface TourHudProps {
  viewpoint: ViewpointMeta;
  progress: number;
}

export function TourHud({ viewpoint, progress }: TourHudProps) {
  const isAtEnd = progress > 0.92;

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-40 pointer-events-none">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0E0E0D]/85 via-[#0E0E0D]/35 to-transparent"
      />

      <div className="relative mx-auto flex max-w-[1600px] items-end justify-between px-6 py-5 md:px-12 md:py-7">
        {/* Left: Scroll cue + minimal progress hairline */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-[#F4F1EA]/75">
            <span
              aria-hidden="true"
              className="inline-block text-[#C8A96A] transition-transform duration-500"
            >
              {isAtEnd ? "↑" : "↓"}
            </span>
            <span>
              {isAtEnd ? "Fin del recorrido" : "Desliza para entrar"}
            </span>
          </div>
          <div className="h-px w-28 overflow-hidden bg-[#F4F1EA]/15 md:w-36">
            <div
              className="h-full bg-[#C8A96A] transition-[width] duration-150 ease-out"
              style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
            />
          </div>
        </div>

        {/* Right: Dynamic viewpoint counter */}
        <div className="flex items-end gap-5 text-right">
          <div className="flex flex-col">
            <span className="text-[9px] uppercase tracking-[0.22em] text-[#F4F1EA]/50">
              Punto de vista
            </span>
            <span className="mt-0.5 font-serif text-base italic text-[#F4F1EA] md:text-lg">
              {viewpoint.label}
            </span>
          </div>
          <div className="border-l border-[#F4F1EA]/15 pl-4 font-sans text-xs tracking-[0.2em] text-[#F4F1EA]/90">
            <span className="text-[#C8A96A]">{viewpoint.index}</span>
            <span className="mx-1 text-[#F4F1EA]/35">/</span>
            <span>{viewpoint.total}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
