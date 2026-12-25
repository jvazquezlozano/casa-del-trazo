"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import type { Artwork } from "@/data/artworks";

type FilterKey = "Todos" | "Dibujo" | "Pintura" | "Disponibles";

interface IndexDrawerProps {
  open: boolean;
  artworks: Artwork[];
  onClose: () => void;
  onSelectArtwork: (artwork: Artwork) => void;
}

const FILTERS: FilterKey[] = ["Todos", "Dibujo", "Pintura", "Disponibles"];

export function IndexDrawer({
  open,
  artworks,
  onClose,
  onSelectArtwork,
}: IndexDrawerProps) {
  const [filter, setFilter] = useState<FilterKey>("Todos");
  const [hovered, setHovered] = useState<Artwork | null>(null);

  const filtered = useMemo(() => {
    if (filter === "Todos") return artworks;
    if (filter === "Disponibles") {
      return artworks.filter((a) => a.status === "Disponible");
    }
    return artworks.filter((a) => a.category === filter);
  }, [artworks, filter]);

  if (!open) return null;

  const previewWork = hovered ?? filtered[0] ?? artworks[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Índice de obras"
      data-lenis-prevent
      className="fixed inset-0 z-50 flex justify-end bg-[#0E0E0D]/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="hairline-l flex h-full w-full max-w-4xl flex-col bg-[#0E0E0D] text-[#F4F1EA]"
      >
        {/* Drawer Header */}
        <div className="hairline-b flex items-center justify-between px-6 py-5 md:px-10">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#C8A96A]">
              Catálogo Completo
            </p>
            <h2 className="mt-1 font-serif text-2xl font-normal md:text-3xl">
              Índice de obras
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#F4F1EA]/25 px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-[#F4F1EA] transition-colors hover:border-[#C8A96A] hover:text-[#C8A96A]"
          >
            Cerrar ✕
          </button>
        </div>

        {/* Filter Bar */}
        <div className="hairline-b flex flex-wrap items-center justify-between gap-4 px-6 py-4 md:px-10">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((key) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`rounded-full border px-4 py-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors ${
                    active
                      ? "border-[#C8A96A] bg-[#C8A96A] text-[#0E0E0D]"
                      : "border-[#F4F1EA]/20 text-[#F4F1EA]/75 hover:border-[#F4F1EA]/50 hover:text-[#F4F1EA]"
                  }`}
                >
                  {key}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] uppercase tracking-[0.18em] text-[#F4F1EA]/50">
            {filtered.length} {filtered.length === 1 ? "pieza" : "piezas"}
          </span>
        </div>

        {/* Body: Tabular List + Hover Preview */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden md:grid-cols-12">
          <div className="no-scrollbar overflow-y-auto px-6 py-2 md:col-span-7 md:px-10">
            <ul className="divide-y divide-[#F4F1EA]/12">
              {filtered.map((work) => (
                <li key={work.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setHovered(work)}
                    onFocus={() => setHovered(work)}
                    onClick={() => {
                      onClose();
                      onSelectArtwork(work);
                    }}
                    className="group flex w-full items-center justify-between gap-4 py-4 text-left transition-colors hover:text-[#C8A96A]"
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-[#F4F1EA]/45 group-hover:text-[#C8A96A]">
                        {work.index}
                      </span>
                      <div>
                        <p className="font-serif text-xl font-normal leading-tight">
                          {work.title}
                        </p>
                        <p className="mt-1 text-[11px] font-light text-[#F4F1EA]/55">
                          {work.medium} · {work.dimensions}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 text-[10px] uppercase tracking-[0.18em] ${
                        work.status === "Disponible"
                          ? "text-[#C8A96A]"
                          : "text-[#F4F1EA]/40"
                      }`}
                    >
                      {work.status}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Desktop Hover Preview Pane */}
          <div className="hairline-l hidden flex-col justify-between bg-[#141311] p-8 md:col-span-5 md:flex">
            {previewWork && (
              <>
                <div className="flex flex-1 items-center justify-center overflow-hidden">
                  <Image
                    src={previewWork.image}
                    alt={previewWork.title}
                    width={previewWork.width}
                    height={previewWork.height}
                    className="max-h-[46vh] w-auto object-contain transition-opacity duration-300"
                  />
                </div>
                <div className="hairline-t mt-6 pt-4">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#C8A96A]">
                    {previewWork.index} · {previewWork.category}
                  </p>
                  <p className="mt-1 font-serif text-2xl text-[#F4F1EA]">
                    {previewWork.title}
                  </p>
                  <p className="mt-1 text-xs text-[#F4F1EA]/60">
                    {previewWork.medium} — {previewWork.dimensions}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
