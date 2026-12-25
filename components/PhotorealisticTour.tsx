"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ARTWORKS, type Artwork } from "@/data/artworks";

export interface GalleryRoom {
  id: string;
  index: string;
  name: string;
  subtitle: string;
  background: string;
  artworkIds: string[];
  mirrorBg?: boolean;
  isContact?: boolean;
}

export const GALLERY_ROOMS: GalleryRoom[] = [
  {
    id: "sala-grafito-1",
    index: "01",
    name: "Sala I — Grafito",
    subtitle: "Ala Oeste · Estudios en lápiz y carboncillo",
    background: "/images/rooms/sala-grafito.jpg",
    artworkIds: [
      "raices-que-permanecen",
      "pensamientos-bajo-el-agua",
      "mirada-de-la-selva",
      "samurai",
    ],
  },
  {
    id: "sala-grafito-2",
    index: "02",
    name: "Sala I — Claroscuro",
    subtitle: "Ala Este · Arquitectura, guerra y caballería",
    background: "/images/rooms/sala-grafito.jpg",
    mirrorBg: true,
    artworkIds: [
      "portale-maggiore-duomo-di-milano",
      "rostro-de-guerra",
      "el-ultimo-caballero",
      "don-quijote",
    ],
  },
  {
    id: "sala-oro-1",
    index: "03",
    name: "Sala II — Lienzo y Oro",
    subtitle: "Galería Principal · Acrílicos y cubismo",
    background: "/images/rooms/sala-oro.jpg",
    artworkIds: ["forbes-mcduck", "a-ciegas", "cristo-en-cubismo", "buho"],
  },
  {
    id: "sala-oro-2",
    index: "04",
    name: "Sala II — Ala Final",
    subtitle: "Obras monumentales en hoja de oro",
    background: "/images/rooms/sala-oro.jpg",
    artworkIds: [
      "la-jarocha",
      "mona-lisa-en-cubismo",
      "carmen",
      "angel-de-oro",
    ],
  },
  {
    id: "sala-contacto",
    index: "05",
    name: "Sala de Contacto",
    subtitle: "Salón privado · Adquisiciones y visitas",
    background: "/images/rooms/sala-contacto.jpg",
    artworkIds: [],
    isContact: true,
  },
];

interface PhotorealisticTourProps {
  roomIndex: number;
  transitioning: "none" | "forward" | "backward";
  onStepRoom: (dir: "prev" | "next") => void;
  onExitToPatio: () => void;
  onSelectArtwork: (artwork: Artwork) => void;
  onOpenIndex: () => void;
}

export function PhotorealisticTour({
  roomIndex,
  transitioning,
  onStepRoom,
  onExitToPatio,
  onSelectArtwork,
  onOpenIndex,
}: PhotorealisticTourProps) {
  const room = GALLERY_ROOMS[roomIndex] ?? GALLERY_ROOMS[0];
  const roomArtworks = room.artworkIds
    .map((id) => ARTWORKS.find((a) => a.id === id))
    .filter((a): a is Artwork => Boolean(a));

  // Subtle spatial parallax driven by mouse position
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotion) return;

    const onMouseMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2; // -1 to 1
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setParallax({ x: nx, y: ny });
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMouseMove);
  }, []);

  const dollyClass =
    transitioning === "forward"
      ? "scale-[1.18] opacity-0"
      : transitioning === "backward"
      ? "scale-[0.94] opacity-0"
      : "scale-[1.04] opacity-100";

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0E0E0D]">
      {/* Photorealistic Architectural Room Layer with Spatial Parallax & Dolly Transition */}
      <div
        className={`absolute inset-0 transition-all duration-700 ease-out will-change-transform ${dollyClass}`}
        style={{
          transform:
            transitioning === "none"
              ? `scale(1.04) translate3d(${-parallax.x * 14}px, ${
                  -parallax.y * 8
                }px, 0)`
              : undefined,
        }}
      >
        <Image
          src={room.background}
          alt={room.name}
          fill
          priority
          className={`object-cover ${room.mirrorBg ? "-scale-x-100" : ""}`}
          sizes="100vw"
        />
        {/* Subtle warm atmospheric vignette for museum depth */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#0E0E0D]/45 via-transparent to-[#0E0E0D]/70"
        />
      </div>

      {/* Mounted Framed Artworks on the Photorealistic Wall (aligned under the 4 ceiling spotlights) */}
      {!room.isContact && roomArtworks.length > 0 && (
        <div
          className={`relative z-20 mx-auto flex h-full max-w-[1380px] items-center justify-center px-6 pb-14 pt-16 transition-all duration-700 md:px-14 ${
            transitioning !== "none" ? "opacity-0 scale-105" : "opacity-100"
          }`}
          style={{
            transform:
              transitioning === "none"
                ? `translate3d(${-parallax.x * 20}px, ${
                    -parallax.y * 10
                  }px, 0)`
                : undefined,
          }}
        >
          <div className="grid w-full grid-cols-2 items-center gap-4 sm:gap-6 md:grid-cols-4 md:gap-8 lg:gap-10">
            {roomArtworks.map((work) => (
              <button
                key={work.id}
                type="button"
                onClick={() => onSelectArtwork(work)}
                className="group relative flex flex-col items-center text-left focus:outline-none"
                aria-label={`Inspeccionar ${work.title}`}
              >
                {/* Realistic Museum Frame + Contact Shadow + Linen Mat */}
                <div className="relative w-full transition-transform duration-500 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.03]">
                  {/* Soft wall cast shadow */}
                  <div
                    aria-hidden="true"
                    className="absolute -inset-1 translate-y-2.5 bg-black/55 blur-lg transition-opacity duration-500 group-hover:bg-black/70"
                  />
                  {/* Outer dark bronze/walnut museum frame */}
                  <div className="relative border-[5px] border-[#1c1814] bg-[#f1ece3] p-2 shadow-[inset_0_0_0_1px_rgba(200,169,106,0.45)] sm:border-[6px] sm:p-2.5">
                    <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#141311]">
                      <Image
                        src={work.image}
                        alt={work.title}
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                        sizes="(max-width: 768px) 44vw, 22vw"
                      />
                      {/* Subtle warm overhead museum spotlight glaze */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#fff1d6]/12 via-transparent to-black/15"
                      />
                    </div>
                  </div>
                </div>

                {/* Minimalist Museum Wall Placard */}
                <div className="mt-3.5 w-full rounded-sm bg-[#0E0E0D]/72 px-3 py-2 backdrop-blur-xs transition-colors duration-300 group-hover:bg-[#0E0E0D]/90">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-serif text-sm text-[#F4F1EA] group-hover:text-[#C8A96A] sm:text-base">
                      {work.title}
                    </span>
                    <span className="shrink-0 text-[9px] uppercase tracking-[0.16em] text-[#C8A96A]">
                      {work.index}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[10px] text-[#F4F1EA]/65">
                    <span className="truncate">{work.medium}</span>
                    <span
                      className={
                        work.status === "Disponible"
                          ? "text-[#C8A96A]"
                          : "text-[#F4F1EA]/40"
                      }
                    >
                      {work.status}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Private Viewing Salon / Contact Room */}
      {room.isContact && (
        <div className="relative z-20 mx-auto flex h-full max-w-[1200px] items-center px-6 md:px-12">
          <div className="max-w-xl rounded-sm border border-[#F4F1EA]/15 bg-[#0E0E0D]/78 p-8 backdrop-blur-md md:p-12">
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#C8A96A]">
              — SALA 05 / SALÓN PRIVADO
            </p>
            <h2 className="mt-4 font-serif text-4xl font-normal leading-tight text-[#F4F1EA] md:text-5xl">
              Adquisiciones y{" "}
              <span className="italic text-[#C8A96A]">visitas privadas.</span>
            </h2>
            <p className="mt-5 text-sm font-light leading-relaxed text-[#F4F1EA]/80">
              Todas las obras originales de Casa del Trazo se entregan con
              certificado de autenticidad firmado por el artista y embalaje
              museográfico.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="mailto:galeria@casadeltrazo.art?subject=Consulta%20privada%20%E2%80%94%20Casa%20del%20Trazo"
                className="inline-flex items-center gap-2 rounded-full bg-[#F4F1EA] px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-[#0E0E0D] transition-colors hover:bg-[#C8A96A]"
              >
                <span>Escribir a la galería</span>
                <span aria-hidden="true">↗</span>
              </a>
              <button
                type="button"
                onClick={onOpenIndex}
                className="inline-flex items-center gap-2 rounded-full border border-[#F4F1EA]/30 px-5 py-3 text-xs uppercase tracking-[0.18em] text-[#F4F1EA] transition-colors hover:border-[#C8A96A] hover:text-[#C8A96A]"
              >
                <span>Ver catálogo completo</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Matterport-Style Interactive Floor Hotspots */}
      <div className="pointer-events-none fixed bottom-24 left-0 right-0 z-25 flex items-center justify-center gap-6 px-6">
        <button
          type="button"
          onClick={roomIndex === 0 ? onExitToPatio : () => onStepRoom("prev")}
          className="pointer-events-auto group flex items-center gap-2.5 rounded-full border border-[#F4F1EA]/30 bg-[#0E0E0D]/65 px-4 py-2 text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA] backdrop-blur-sm transition-all hover:border-[#C8A96A] hover:bg-[#0E0E0D]/90"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#C8A96A]/70 text-[#C8A96A]">
            ←
          </span>
          <span>
            {roomIndex === 0
              ? "Salir al patio"
              : GALLERY_ROOMS[roomIndex - 1].name}
          </span>
        </button>

        {roomIndex < GALLERY_ROOMS.length - 1 && (
          <button
            type="button"
            onClick={() => onStepRoom("next")}
            className="pointer-events-auto group flex items-center gap-2.5 rounded-full border border-[#C8A96A]/65 bg-[#0E0E0D]/75 px-5 py-2 text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA] backdrop-blur-sm transition-all hover:bg-[#C8A96A] hover:text-[#0E0E0D]"
          >
            <span>Avanzar a {GALLERY_ROOMS[roomIndex + 1].name}</span>
            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-current">
              →
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
