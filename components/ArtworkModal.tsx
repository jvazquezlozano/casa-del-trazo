"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import type { Artwork } from "@/data/artworks";

interface ArtworkModalProps {
  artwork: Artwork | null;
  onClose: () => void;
  onNavigate: (direction: "prev" | "next") => void;
}

export function ArtworkModal({
  artwork,
  onClose,
  onNavigate,
}: ArtworkModalProps) {
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });

  useEffect(() => {
    setZoomed(false);
    setOrigin({ x: 50, y: 50 });
  }, [artwork?.id]);

  if (!artwork) return null;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!zoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setOrigin({
      x: Math.min(100, Math.max(0, x)),
      y: Math.min(100, Math.max(0, y)),
    });
  };

  const mailtoSubject = encodeURIComponent(
    `Consulta de obra — "${artwork.title}" (${artwork.index})`
  );
  const mailtoBody = encodeURIComponent(
    `Hola Casa del Trazo,\n\nMe interesa recibir información sobre la obra "${artwork.title}" (${artwork.medium}, ${artwork.dimensions}).\n\nGracias.`
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Ficha técnica de ${artwork.title}`}
      data-lenis-prevent
      className="fixed inset-0 z-50 flex flex-col bg-[#0E0E0D]/96 text-[#F4F1EA] backdrop-blur-sm"
    >
      {/* Top Bar */}
      <div className="hairline-b flex items-center justify-between px-6 py-4 md:px-10">
        <div className="flex items-center gap-4 text-[11px] uppercase tracking-[0.2em] text-[#F4F1EA]/65">
          <span className="text-[#C8A96A]">{artwork.index} / 16</span>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">{artwork.room}</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate("prev")}
            className="rounded-full border border-[#F4F1EA]/20 px-3.5 py-1.5 text-[11px] uppercase tracking-[0.16em] text-[#F4F1EA]/80 transition-colors hover:border-[#C8A96A] hover:text-[#C8A96A]"
            aria-label="Obra anterior"
          >
            ← Anterior
          </button>
          <button
            type="button"
            onClick={() => onNavigate("next")}
            className="rounded-full border border-[#F4F1EA]/20 px-3.5 py-1.5 text-[11px] uppercase tracking-[0.16em] text-[#F4F1EA]/80 transition-colors hover:border-[#C8A96A] hover:text-[#C8A96A]"
            aria-label="Siguiente obra"
          >
            Siguiente →
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ml-2 rounded-full border border-[#F4F1EA]/25 px-4 py-1.5 text-[11px] uppercase tracking-[0.18em] text-[#F4F1EA] transition-colors hover:border-[#C8A96A] hover:text-[#C8A96A]"
          >
            Cerrar ✕
          </button>
        </div>
      </div>

      {/* Main Split Content */}
      <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
        {/* Left: Interactive Texture Zoom Stage */}
        <div
          onClick={() => setZoomed((z) => !z)}
          onMouseMove={handleMouseMove}
          style={{ touchAction: "pinch-zoom" }}
          className={`relative flex min-h-[48vh] items-center justify-center overflow-hidden bg-[#141311] p-6 md:p-12 lg:col-span-8 ${
            zoomed ? "cursor-zoom-out" : "cursor-zoom-in"
          }`}
        >
          <div
            className="relative max-h-[76vh] w-full max-w-3xl transition-transform duration-300 ease-out"
            style={{
              transform: zoomed ? "scale(2.15)" : "scale(1)",
              transformOrigin: `${origin.x}% ${origin.y}%`,
            }}
          >
            <Image
              src={artwork.image}
              alt={artwork.title}
              width={artwork.width}
              height={artwork.height}
              className="mx-auto h-auto max-h-[74vh] w-auto object-contain"
              priority
            />
          </div>

          <span className="pointer-events-none absolute bottom-5 left-6 rounded-full border border-[#F4F1EA]/20 bg-[#0E0E0D]/80 px-3.5 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA]/75">
            {zoomed
              ? "Mueve el cursor · Clic para alejar"
              : "Clic para acercar textura"}
          </span>
        </div>

        {/* Right: Curatorial Placard */}
        <aside className="hairline-l flex flex-col justify-between p-6 md:p-10 lg:col-span-4">
          <div>
            <span
              className={`inline-block rounded-full border px-3 py-1 text-[10px] uppercase tracking-[0.18em] ${
                artwork.status === "Disponible"
                  ? "border-[#C8A96A]/60 text-[#C8A96A]"
                  : "border-[#F4F1EA]/20 text-[#F4F1EA]/50"
              }`}
            >
              {artwork.status}
            </span>

            <h2 className="mt-5 font-serif text-4xl font-normal leading-tight text-[#F4F1EA]">
              {artwork.title}
            </h2>

            <p className="mt-5 text-sm font-light leading-relaxed text-[#F4F1EA]/75">
              {artwork.notes}
            </p>

            {/* Technical Metadata Table */}
            <dl className="hairline-t mt-8 divide-y divide-[#F4F1EA]/14 text-xs">
              <div className="flex justify-between py-3.5">
                <dt className="uppercase tracking-[0.18em] text-[#F4F1EA]/50">
                  Categoría
                </dt>
                <dd className="text-[#F4F1EA]">{artwork.category}</dd>
              </div>
              <div className="flex justify-between py-3.5">
                <dt className="uppercase tracking-[0.18em] text-[#F4F1EA]/50">
                  Técnica
                </dt>
                <dd className="text-right text-[#F4F1EA]">{artwork.medium}</dd>
              </div>
              <div className="flex justify-between py-3.5">
                <dt className="uppercase tracking-[0.18em] text-[#F4F1EA]/50">
                  Dimensiones
                </dt>
                <dd className="text-[#F4F1EA]">{artwork.dimensions}</dd>
              </div>
              <div className="flex justify-between py-3.5">
                <dt className="uppercase tracking-[0.18em] text-[#F4F1EA]/50">
                  Año
                </dt>
                <dd className="text-[#F4F1EA]">{artwork.year}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-10 flex flex-col gap-3">
            <a
              href={`mailto:galeria@casadeltrazo.art?subject=${mailtoSubject}&body=${mailtoBody}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#F4F1EA] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-[#0E0E0D] transition-colors duration-300 hover:bg-[#C8A96A]"
            >
              <span>
                {artwork.status === "Disponible"
                  ? "Consultar adquisición"
                  : "Solicitar obra similar"}
              </span>
              <span aria-hidden="true">↗</span>
            </a>
            <p className="text-center text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA]/45">
              Certificado de autenticidad incluido
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
