"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ARTWORKS, TOUR_MEDIA, type Artwork } from "@/data/artworks";
import { Header } from "@/components/Header";
import { SakuraCanvas } from "@/components/SakuraCanvas";
import {
  GALLERY_ROOMS,
  PhotorealisticTour,
} from "@/components/PhotorealisticTour";
import { ArtworkModal } from "@/components/ArtworkModal";
import { IndexDrawer } from "@/components/IndexDrawer";

type ViewMode = "exterior" | "entering" | "interior";

export function VirtualGallery() {
  const [viewMode, setViewMode] = useState<ViewMode>("exterior");
  const [roomIndex, setRoomIndex] = useState(0);
  const [transitioning, setTransitioning] = useState<
    "none" | "forward" | "backward"
  >("none");

  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);

  const sakuraProgressRef = useRef(0);
  const overlayOpen = selectedArtwork !== null || indexOpen;

  const currentRoom = GALLERY_ROOMS[roomIndex] ?? GALLERY_ROOMS[0];
  const activeLabel =
    viewMode === "exterior"
      ? "El patio exterior"
      : viewMode === "entering"
      ? "El vestíbulo"
      : currentRoom.name;

  // Enter the gallery with a smooth axial dolly-in through the open glass pivot doors
  const handleEnterGallery = useCallback(() => {
    if (viewMode !== "exterior") return;
    setViewMode("entering");
    sakuraProgressRef.current = 0.6;
    window.setTimeout(() => {
      setRoomIndex(0);
      setViewMode("interior");
      sakuraProgressRef.current = 1;
    }, 850);
  }, [viewMode]);

  const handleExitToPatio = useCallback(() => {
    setSelectedArtwork(null);
    setIndexOpen(false);
    setViewMode("exterior");
    sakuraProgressRef.current = 0;
  }, []);

  // Spatial dolly-in / dolly-out room transition
  const handleStepRoom = useCallback(
    (dir: "prev" | "next") => {
      if (transitioning !== "none") return;
      const targetIdx =
        dir === "next"
          ? Math.min(GALLERY_ROOMS.length - 1, roomIndex + 1)
          : Math.max(0, roomIndex - 1);
      if (targetIdx === roomIndex) return;

      setTransitioning(dir === "next" ? "forward" : "backward");
      window.setTimeout(() => {
        setRoomIndex(targetIdx);
        setTransitioning("none");
      }, 420);
    },
    [roomIndex, transitioning]
  );

  // Jump directly to a specific room + open artwork when selected from Index Drawer
  const handleSelectFromIndex = useCallback((work: Artwork) => {
    setIndexOpen(false);
    const targetRoomIdx = GALLERY_ROOMS.findIndex((r) =>
      r.artworkIds.includes(work.id)
    );
    if (targetRoomIdx !== -1) {
      setRoomIndex(targetRoomIdx);
    }
    setViewMode("interior");
    sakuraProgressRef.current = 1;
    setSelectedArtwork(work);
  }, []);

  // Wheel & Keyboard navigation across exterior + photorealistic rooms
  useEffect(() => {
    if (overlayOpen) return;

    let wheelLock = false;
    const onWheel = (e: WheelEvent) => {
      if (wheelLock || Math.abs(e.deltaY) < 28) return;
      wheelLock = true;
      window.setTimeout(() => {
        wheelLock = false;
      }, 750);

      if (viewMode === "exterior" && e.deltaY > 0) {
        handleEnterGallery();
      } else if (viewMode === "interior") {
        if (e.deltaY > 0) handleStepRoom("next");
        else if (roomIndex === 0) handleExitToPatio();
        else handleStepRoom("prev");
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " ") {
        e.preventDefault();
        if (viewMode === "exterior") handleEnterGallery();
        else handleStepRoom("next");
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        if (viewMode === "interior") {
          if (roomIndex === 0) handleExitToPatio();
          else handleStepRoom("prev");
        }
      }
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [
    viewMode,
    roomIndex,
    overlayOpen,
    handleEnterGallery,
    handleExitToPatio,
    handleStepRoom,
  ]);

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

  // Lightbox prev/next navigation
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
      const targetRoomIdx = GALLERY_ROOMS.findIndex((r) =>
        r.artworkIds.includes(nextWork.id)
      );
      if (targetRoomIdx !== -1) setRoomIndex(targetRoomIdx);
      return nextWork;
    });
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0E0E0D] text-[#F4F1EA]">
      {/* Subtle Film Grain Overlay */}
      <div aria-hidden="true" className="film-grain" />

      {/* Photorealistic Interior Rooms */}
      {viewMode === "interior" && (
        <PhotorealisticTour
          roomIndex={roomIndex}
          transitioning={transitioning}
          onStepRoom={handleStepRoom}
          onExitToPatio={handleExitToPatio}
          onSelectArtwork={(work) => setSelectedArtwork(work)}
          onOpenIndex={() => setIndexOpen(true)}
        />
      )}

      {/* Exterior Patio Stage (6ab12de0.jpeg + Sakura + Dolly-In) */}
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
                Del carboncillo al acrílico. Un recorrido virtual fotorrealista
                por los dibujos y lienzos del artista.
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

      {/* Fixed Editorial Header */}
      <Header
        activeLabel={activeLabel}
        onOpenIndex={() => setIndexOpen(true)}
        onGoHome={handleExitToPatio}
      />

      {/* Fixed Bottom HUD */}
      <footer className="pointer-events-none fixed bottom-0 left-0 right-0 z-30">
        <div className="mx-auto flex max-w-[1600px] items-end justify-between px-6 py-5 md:px-12 md:py-6">
          <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-[#F4F1EA]/75">
            <span className="text-[#C8A96A]">
              {viewMode === "exterior" ? "↓" : "↔"}
            </span>
            <span>
              {viewMode === "exterior"
                ? "Desliza o haz clic para entrar"
                : "Haz clic en cualquier obra o usa las flechas"}
            </span>
          </div>

          <div className="flex items-end gap-5 text-right">
            <div className="flex flex-col">
              <span className="text-[9px] uppercase tracking-[0.22em] text-[#F4F1EA]/55">
                Punto de vista
              </span>
              <span className="mt-0.5 font-serif text-base italic text-[#F4F1EA] md:text-lg">
                {activeLabel}
              </span>
            </div>
            <div className="border-l border-[#F4F1EA]/20 pl-4 text-xs tracking-[0.2em]">
              <span className="text-[#C8A96A]">
                {viewMode === "exterior" ? "00" : currentRoom.index}
              </span>
              <span className="mx-1 text-[#F4F1EA]/35">/</span>
              <span>05</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Lightbox Modal with Texture Zoom */}
      <ArtworkModal
        artwork={selectedArtwork}
        onClose={() => setSelectedArtwork(null)}
        onNavigate={handleModalNavigate}
      />

      {/* Catalog Index Drawer */}
      <IndexDrawer
        open={indexOpen}
        artworks={ARTWORKS}
        onClose={() => setIndexOpen(false)}
        onSelectArtwork={handleSelectFromIndex}
      />
    </div>
  );
}
