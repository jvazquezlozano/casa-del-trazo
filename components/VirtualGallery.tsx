"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ARTWORKS, TOUR_MEDIA, type Artwork } from "@/data/artworks";
import { Header } from "@/components/Header";
import { SakuraCanvas } from "@/components/SakuraCanvas";
import {
  CORRIDOR_ITEMS,
  CorridorWalkthrough,
} from "@/components/CorridorWalkthrough";
import { ArtworkModal } from "@/components/ArtworkModal";
import { IndexDrawer } from "@/components/IndexDrawer";

type ViewMode = "exterior" | "entering" | "interior";

export function VirtualGallery() {
  const [viewMode, setViewMode] = useState<ViewMode>("exterior");
  const [zoneLabel, setZoneLabel] = useState("El patio exterior");
  const [zoneIdx, setZoneIdx] = useState("00");
  const [targetZ, setTargetZ] = useState<number | null>(null);

  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);

  const sakuraProgressRef = useRef(0);
  const overlayOpen = selectedArtwork !== null || indexOpen;

  const handleEnterGallery = useCallback(() => {
    if (viewMode !== "exterior") return;
    setViewMode("entering");
    setZoneLabel("El vestíbulo");
    sakuraProgressRef.current = 0.6;
    window.setTimeout(() => {
      setViewMode("interior");
      setZoneLabel("Pasillo I — Grafito");
      setZoneIdx("01");
      sakuraProgressRef.current = 1;
    }, 850);
  }, [viewMode]);

  const handleExitToPatio = useCallback(() => {
    setSelectedArtwork(null);
    setIndexOpen(false);
    setTargetZ(null);
    setViewMode("exterior");
    setZoneLabel("El patio exterior");
    setZoneIdx("00");
    sakuraProgressRef.current = 0;
  }, []);

  // Exterior shortcut to enter
  useEffect(() => {
    if (viewMode !== "exterior" || overlayOpen) return;
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 18) handleEnterGallery();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "Enter" ||
        e.key === " " ||
        e.code === "KeyW"
      ) {
        e.preventDefault();
        handleEnterGallery();
      }
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [viewMode, overlayOpen, handleEnterGallery]);

  // Escape closes modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedArtwork) setSelectedArtwork(null);
        else if (indexOpen) setIndexOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedArtwork, indexOpen]);

  // Clicking an artwork in Index Drawer walks straight to it in the corridor
  const handleSelectFromIndex = useCallback((work: Artwork) => {
    setIndexOpen(false);
    setViewMode("interior");
    sakuraProgressRef.current = 1;
    const item = CORRIDOR_ITEMS.find((c) => c.artwork.id === work.id);
    if (item) {
      setTargetZ(Math.max(0, item.zPos - 4.2));
    }
    setSelectedArtwork(work);
  }, []);

  const handleModalNavigate = useCallback((direction: "prev" | "next") => {
    setSelectedArtwork((current) => {
      if (!current) return null;
      const idx = ARTWORKS.findIndex((a) => a.id === current.id);
      if (idx === -1) return current;
      const nextIdx =
        direction === "next"
          ? (idx + 1) % ARTWORKS.length
          : (idx - 1 + ARTWORKS.length) % ARTWORKS.length;
      const nextWork = ARTWORKS[nextIdx];
      const item = CORRIDOR_ITEMS.find((c) => c.artwork.id === nextWork.id);
      if (item) setTargetZ(Math.max(0, item.zPos - 4.2));
      return nextWork;
    });
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0E0E0D] text-[#F4F1EA]">
      <div aria-hidden="true" className="film-grain" />

      {/* Continuous Photorealistic Corridor Walkthrough */}
      {viewMode === "interior" && (
        <CorridorWalkthrough
          active={!overlayOpen}
          targetZ={targetZ}
          onClearTargetZ={() => setTargetZ(null)}
          onSelectArtwork={(work) => setSelectedArtwork(work)}
          onExitToPatio={handleExitToPatio}
          onOpenIndex={() => setIndexOpen(true)}
          onZoneChange={(label, idx) => {
            setZoneLabel(label);
            setZoneIdx(idx);
          }}
        />
      )}

      {/* Exterior Patio Stage */}
      {viewMode !== "interior" && (
        <section
          aria-label="El patio exterior"
          className={`fixed inset-0 z-20 overflow-hidden bg-[#0E0E0D] transition-opacity duration-900 ${
            viewMode === "entering" ? "opacity-0" : "opacity-100"
          }`}
        >
          <div
            className={`absolute inset-0 transition-transform duration-900 ease-in ${
              viewMode === "entering" ? "scale-[2.35]" : "scale-100"
            }`}
            style={{ transformOrigin: "50% 49%" }}
          >
            <Image
              src={TOUR_MEDIA.entranceImage}
              alt="Entrada arquitectónica de Casa del Trazo"
              fill
              priority
              className="object-cover"
              sizes="100vw"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0E0E0D]/80 via-[#0E0E0D]/30 to-[#0E0E0D]/10"
            />
          </div>

          <SakuraCanvas progressRef={sakuraProgressRef} />

          <div
            className={`relative z-30 mx-auto flex h-full max-w-[1600px] items-center px-6 transition-all duration-700 md:px-12 ${
              viewMode === "entering"
                ? "-translate-y-6 opacity-0"
                : "translate-y-0 opacity-100"
            }`}
          >
            <div className="max-w-xl">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#F4F1EA]/80">
                — EXPOSICIÓN 01 / DIBUJO Y PINTURA
              </p>

              <h1 className="mt-5 font-serif text-6xl font-normal leading-[0.94] tracking-[-0.02em] text-[#F4F1EA] sm:text-7xl md:text-[5.75rem]">
                Grafito
                <span className="block italic text-[#C8A96A]">y oro.</span>
              </h1>

              <p className="mt-6 max-w-md text-sm font-light leading-relaxed text-[#F4F1EA]/80 md:text-base">
                Del carboncillo al acrílico. Camina libremente por los pasillos
                fotorrealistas de la galería.
              </p>

              <div className="mt-9">
                <button
                  type="button"
                  onClick={handleEnterGallery}
                  className="group inline-flex items-center gap-3 rounded-full bg-[#F4F1EA] px-7 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-[#0E0E0D] transition-colors duration-300 hover:bg-[#C8A96A]"
                >
                  <span>Cruzar el umbral</span>
                  <span
                    aria-hidden="true"
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  >
                    →
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <Header
        activeLabel={zoneLabel}
        onOpenIndex={() => setIndexOpen(true)}
        onGoHome={handleExitToPatio}
      />

      {/* Bottom HUD */}
      <footer className="pointer-events-none fixed bottom-0 left-0 right-0 z-30">
        <div className="mx-auto flex max-w-[1600px] items-end justify-between px-6 py-4 md:px-12 md:py-5">
          <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA]/75">
            <span className="text-[#C8A96A]">
              {viewMode === "exterior" ? "↓" : "✦"}
            </span>
            <span>
              {viewMode === "exterior"
                ? "Desliza o haz clic para entrar"
                : "WASD / Flechas para caminar · Arrastra para mirar · Clic en un cuadro"}
            </span>
          </div>

          <div className="flex items-end gap-5 text-right">
            <div className="flex flex-col">
              <span className="text-[9px] uppercase tracking-[0.22em] text-[#F4F1EA]/55">
                Punto de vista
              </span>
              <span className="mt-0.5 font-serif text-base italic text-[#F4F1EA] md:text-lg">
                {zoneLabel}
              </span>
            </div>
            <div className="border-l border-[#F4F1EA]/20 pl-4 text-xs tracking-[0.2em]">
              <span className="text-[#C8A96A]">{zoneIdx}</span>
              <span className="mx-1 text-[#F4F1EA]/35">/</span>
              <span>03</span>
            </div>
          </div>
        </div>
      </footer>

      <ArtworkModal
        artwork={selectedArtwork}
        onClose={() => setSelectedArtwork(null)}
        onNavigate={handleModalNavigate}
      />

      <IndexDrawer
        open={indexOpen}
        artworks={ARTWORKS}
        onClose={() => setIndexOpen(false)}
        onSelectArtwork={handleSelectFromIndex}
      />
    </div>
  );
}
