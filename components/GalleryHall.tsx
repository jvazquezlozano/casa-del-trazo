"use client";

import Image from "next/image";
import type { Artwork } from "@/data/artworks";

interface GalleryHallProps {
  artworks: Artwork[];
  onSelectArtwork: (artwork: Artwork) => void;
}

export function GalleryHall({ artworks, onSelectArtwork }: GalleryHallProps) {
  return (
    <section
      id="galeria-principal"
      aria-label="Sala 01 — Galería Principal"
      className="relative z-10 bg-[#0E0E0D] px-6 pb-28 pt-20 md:px-12 md:pb-40 md:pt-28"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Section Editorial Header */}
        <div className="hairline-b pb-10 md:flex md:items-end md:justify-between md:pb-14">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#C8A96A]">
              — SALA 01 / GALERÍA PRINCIPAL
            </p>
            <h2 className="mt-4 font-serif text-4xl font-normal tracking-tight text-[#F4F1EA] md:text-6xl">
              Catálogo curatorial
              <span className="ml-3 italic text-[#C8A96A]">(16 obras)</span>
            </h2>
          </div>
          <p className="mt-5 max-w-md text-sm font-light leading-relaxed text-[#F4F1EA]/65 md:mt-0 md:text-right">
            Selección de estudios en grafito, carboncillo y acrílicos intervenidos
            con hoja de oro. Haz clic en cualquier pieza para inspeccionar su
            textura y ficha técnica.
          </p>
        </div>

        {/* Asymmetric Museum Layout with generous negative space */}
        <div className="mt-16 grid grid-cols-1 gap-y-24 md:mt-24 md:grid-cols-12 md:gap-x-10 md:gap-y-32">
          {artworks.map((work, idx) => {
            // Curatorial rhythm: alternate wide/narrow columns and subtle vertical offsets
            const pattern = idx % 4;
            const colClass =
              pattern === 0
                ? "md:col-span-7"
                : pattern === 1
                ? "md:col-span-5 md:mt-24"
                : pattern === 2
                ? "md:col-span-5"
                : "md:col-span-7 md:mt-16";

            return (
              <article
                key={work.id}
                id={`obra-${work.id}`}
                className={`group flex flex-col ${colClass}`}
              >
                <button
                  type="button"
                  onClick={() => onSelectArtwork(work)}
                  className="relative block w-full overflow-hidden bg-[#161513] text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C8A96A]"
                  aria-label={`Inspeccionar ${work.title}`}
                >
                  {/* Subtle museum frame padding */}
                  <div className="relative flex items-center justify-center p-5 sm:p-8 md:p-10">
                    <div className="relative w-full overflow-hidden">
                      <Image
                        src={work.image}
                        alt={`${work.title} — ${work.medium}`}
                        width={work.width}
                        height={work.height}
                        className="h-auto max-h-[68vh] w-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.025]"
                        sizes="(max-width: 768px) 100vw, 55vw"
                      />
                    </div>
                  </div>

                  {/* Subtle corner hotspot cue */}
                  <span className="pointer-events-none absolute right-4 top-4 rounded-full border border-[#F4F1EA]/20 bg-[#0E0E0D]/70 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA]/80 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    Inspeccionar ↗
                  </span>
                </button>

                {/* Museum Placard / Metadata */}
                <div className="hairline-t mt-5 flex items-start justify-between gap-4 pt-4">
                  <div>
                    <div className="flex items-baseline gap-3">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-[#C8A96A]">
                        {work.index}
                      </span>
                      <h3 className="font-serif text-2xl font-normal text-[#F4F1EA] transition-colors duration-300 group-hover:text-[#C8A96A] md:text-[1.75rem]">
                        {work.title}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-xs font-light tracking-wide text-[#F4F1EA]/65">
                      {work.medium} · {work.dimensions} · {work.year}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full border px-3 py-1 text-[10px] uppercase tracking-[0.18em] ${
                      work.status === "Disponible"
                        ? "border-[#C8A96A]/50 text-[#C8A96A]"
                        : "border-[#F4F1EA]/15 text-[#F4F1EA]/45"
                    }`}
                  >
                    {work.status}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
