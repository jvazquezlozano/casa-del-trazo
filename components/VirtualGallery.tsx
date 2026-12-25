"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ARTWORKS, TOUR_MEDIA, type Artwork } from "@/data/artworks";
import { Header } from "@/components/Header";
import { SakuraCanvas } from "@/components/SakuraCanvas";
import { VirtualMuseum3D } from "@/components/VirtualMuseum3D";
import { ArtworkModal } from "@/components/ArtworkModal";
import { IndexDrawer } from "@/components/IndexDrawer";
import { ContactRoom } from "@/components/ContactRoom";

type ViewMode = "exterior" | "entering" | "interior";

export function VirtualGallery() {
  const [viewMode, setViewMode] = useState<ViewMode>("exterior");
  const [roomLabel, setRoomLabel] = useState("El patio exterior");
  const [focusedArtwork, setFocusedArtwork] = useState<Artwork | null>(null);
  const [focusArtworkId, setFocusArtworkId] = useState<string | null>(null);

  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  // Progress ref for SakuraCanvas (0 = full petals outside, 1 = faded inside)
  const sakuraProgressRef = useRef(0);

  const overlayOpen = selectedArtwork !== null || indexOpen || contactOpen;

  // Enter the 3D gallery with an axial dolly-in through the glass pivot doors
  const handleEnterGallery = useCallback(() => {
    if (viewMode !== "exterior") return;
    setViewMode("entering");
    setRoomLabel("El vestíbulo");
    sakuraProgressRef.current = 0.5;
    window.setTimeout(() => {
      setViewMode("interior");
      sakuraProgressRef.current = 1;
    }, 950);
  }, [viewMode]);

  // Return to the exterior patio
  const handleExitToPatio = useCallback(() => {
    setContactOpen(false);
    setSelectedArtwork(null);
    setIndexOpen(false);
    setFocusedArtwork(null);
    setFocusArtworkId(null);
    setViewMode("exterior");
    setRoomLabel("El patio exterior");
    sakuraProgressRef.current = 0;
  }, []);

  // Wheel / key shortcut on exterior patio to cross the threshold
  useEffect(() => {
    if (viewMode !== "exterior" || overlayOpen) return;

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 18) {
        handleEnterGallery();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "ArrowDown" ||
        e.key === "ArrowUp" ||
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

  // Global Escape to close any overlay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedArtwork) setSelectedArtwork(null);
        else if (indexOpen) setIndexOpen(false);
        else if (contactOpen) setContactOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedArtwork, indexOpen, contactOpen]);

  // Guided tour stepper inside 3D museum
  const stepGuidedArtwork = useCallback(
    (dir: "prev" | "next") => {
      const currentIdx = focusedArtwork
        ? ARTWORKS.findIndex((a) => a.id === focusedArtwork.id)
        : -1;
      const nextIdx =
        dir === "next"
          ? (currentIdx + 1) % ARTWORKS.length
          : currentIdx <= 0
          ? ARTWORKS.length - 1
          : currentIdx - 1;
      const target = ARTWORKS[nextIdx];
      setFocusedArtwork(target);
      setFocusArtworkId(target.id);
    },
    [focusedArtwork]
  );

  // When user picks an artwork from the Index Drawer, enter 3D gallery & glide straight to it!
  const handleSelectFromIndex = useCallback(
    (work: Artwork) => {
      setIndexOpen(false);
      setContactOpen(false);
      if (viewMode === "exterior") {
        setViewMode("interior");
        sakuraProgressRef.current = 1;
      }
      setFocusedArtwork(work);
      setFocusArtworkId(work.id);
    },
    [viewMode]
  );

  // Lightbox next/prev navigation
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
      setFocusedArtwork(nextWork);
      setFocusArtworkId(nextWork.id);
      return nextWork;
    });
  }, []);

  const isInside = viewMode === "interior";

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0E0E0D] text-[#F4F1EA]">
      {/* Subtle Film Grain Overlay */}
      <div aria-hidden="true" className="film-grain" />

      {/* Live 3D WebGL Virtual Museum (always mounted so entering is instant & seamless) */}
      <div
        className={`fixed inset-0 z-10 transition-opacity duration-1000 ${
          isInside ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <VirtualMuseum3D
          active={isInside && !overlayOpen}
          focusArtworkId={focusArtworkId}
          onInspectArtwork={(work) => setSelectedArtwork(work)}
          onFocusedChange={(work) => setFocusedArtwork(work)}
          onRoomChange={(room) => {
            if (viewMode === "interior") setRoomLabel(room);
          }}
        />
      </div>

      {/* Exterior Patio Entrance Stage (dolly-in through glass doors on enter) */}
      {viewMode !== "interior" && (
        <section
          aria-label="El patio exterior"
          className={`fixed inset-0 z-20 overflow-hidden bg-[#0E0E0D] transition-opacity duration-1000 ${
            viewMode === "entering" ? "opacity-0" : "opacity-100"
          }`}
        >
          <div
            className={`absolute inset-0 transition-transform duration-1000 ease-in ${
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

          {/* Sakura Petals Overlay */}
          <SakuraCanvas progressRef={sakuraProgressRef} />

          {/* Editorial Hero Content */}
          <div
            className={`relative z-30 mx-auto flex h-full max-w-[1600px] items-center px-6 transition-all duration-700 md:px-12 ${
              viewMode === "entering"
                ? "-translate-y-6 opacity-0"
                : "translate-y-0 opacity-100"
            }`}
          >
            <div className="max-w-xl">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#F4F1EA]/80">
                — EXPOSICIÓN 01 / RECORRIDO VIRTUAL 3D
              </p>

              <h1 className="mt-5 font-serif text-6xl font-normal leading-[0.94] tracking-[-0.02em] text-[#F4F1EA] sm:text-7xl md:text-[5.75rem]">
                Grafito
                <span className="block italic text-[#C8A96A]">y oro.</span>
              </h1>

              <p className="mt-6 max-w-md text-sm font-light leading-relaxed text-[#F4F1EA]/80 md:text-base">
                Del carboncillo al acrílico. Entra a la galería y recorre
                libremente las 16 obras en espacio tridimensional.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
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

          {/* Exterior Bottom HUD */}
          <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-30">
            <div className="mx-auto flex max-w-[1600px] items-end justify-between px-6 py-5 md:px-12 md:py-7">
              <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-[#F4F1EA]/75">
                <span className="text-[#C8A96A]">↓</span>
                <span>Desliza o haz clic para entrar</span>
              </div>
              <div className="flex items-end gap-5 text-right">
                <div className="flex flex-col">
                  <span className="text-[9px] uppercase tracking-[0.22em] text-[#F4F1EA]/50">
                    Punto de vista
                  </span>
                  <span className="mt-0.5 font-serif text-base italic text-[#F4F1EA] md:text-lg">
                    El patio exterior
                  </span>
                </div>
                <div className="border-l border-[#F4F1EA]/15 pl-4 text-xs tracking-[0.2em]">
                  <span className="text-[#C8A96A]">01</span>
                  <span className="mx-1 text-[#F4F1EA]/35">/</span>
                  <span>04</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Fixed Minimalist Header */}
      <Header
        activeLabel={roomLabel}
        onOpenIndex={() => setIndexOpen(true)}
        onGoHome={handleExitToPatio}
      />

      {/* Interactive 3D Interior HUD Bar */}
      {isInside && !overlayOpen && (
        <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-30">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0E0E0D]/90 via-[#0E0E0D]/45 to-transparent"
          />

          <div className="relative mx-auto flex max-w-[1600px] flex-wrap items-end justify-between gap-4 px-6 py-5 md:px-12 md:py-7">
            {/* Left: Movement controls hint + Exit to Patio */}
            <div className="pointer-events-auto flex flex-col gap-2">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA]/65">
                Arrastra para mirar · <span className="text-[#C8A96A]">WASD</span>{" "}
                o clic en el piso para caminar
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleExitToPatio}
                  className="rounded-full border border-[#F4F1EA]/20 bg-[#0E0E0D]/70 px-3.5 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA]/80 transition-colors hover:border-[#C8A96A] hover:text-[#C8A96A]"
                >
                  ← Patio exterior
                </button>
                <button
                  type="button"
                  onClick={() => setContactOpen(true)}
                  className="rounded-full border border-[#F4F1EA]/20 bg-[#0E0E0D]/70 px-3.5 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA]/80 transition-colors hover:border-[#C8A96A] hover:text-[#C8A96A]"
                >
                  Contacto
                </button>
              </div>
            </div>

            {/* Center/Right: Guided Artwork Tour Stepper */}
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-[#F4F1EA]/20 bg-[#0E0E0D]/80 px-2.5 py-1.5 backdrop-blur-sm">
              <button
                type="button"
                onClick={() => stepGuidedArtwork("prev")}
                className="flex h-8 w-8 items-center justify-center rounded-full text-xs text-[#F4F1EA]/80 transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#C8A96A]"
                aria-label="Obra anterior"
              >
                ←
              </button>

              <div className="px-2 text-center">
                <p className="text-[9px] uppercase tracking-[0.2em] text-[#C8A96A]">
                  {focusedArtwork ? `${focusedArtwork.index} / 16` : roomLabel}
                </p>
                <p className="max-w-[180px] truncate font-serif text-sm text-[#F4F1EA] sm:max-w-[240px] sm:text-base">
                  {focusedArtwork
                    ? focusedArtwork.title
                    : "Recorrido guiado"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => stepGuidedArtwork("next")}
                className="flex h-8 w-8 items-center justify-center rounded-full text-xs text-[#F4F1EA]/80 transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#C8A96A]"
                aria-label="Siguiente obra"
              >
                →
              </button>

              {focusedArtwork && (
                <button
                  type="button"
                  onClick={() => setSelectedArtwork(focusedArtwork)}
                  className="ml-1 rounded-full bg-[#F4F1EA] px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#0E0E0D] transition-colors hover:bg-[#C8A96A]"
                >
                  Inspeccionar ↗
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Artwork Lightbox Modal with Texture Zoom */}
      <ArtworkModal
        artwork={selectedArtwork}
        onClose={() => setSelectedArtwork(null)}
        onNavigate={handleModalNavigate}
      />

      {/* Catalog Index Drawer (clicking any artwork glides 3D camera directly to it) */}
      <IndexDrawer
        open={indexOpen}
        artworks={ARTWORKS}
        onClose={() => setIndexOpen(false)}
        onSelectArtwork={handleSelectFromIndex}
      />

      {/* Contact Room Overlay */}
      {contactOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sala de Contacto"
          className="fixed inset-0 z-50 overflow-y-auto bg-[#0E0E0D]/96 backdrop-blur-sm"
        >
          <div className="flex justify-end px-6 pt-6 md:px-12">
            <button
              type="button"
              onClick={() => setContactOpen(false)}
              className="rounded-full border border-[#F4F1EA]/25 px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-[#F4F1EA] transition-colors hover:border-[#C8A96A] hover:text-[#C8A96A]"
            >
              Volver a la galería ✕
            </button>
          </div>
          <ContactRoom
            onBackToTop={handleExitToPatio}
            onOpenIndex={() => {
              setContactOpen(false);
              setIndexOpen(true);
            }}
          />
        </div>
      )}
    </div>
  );
}
