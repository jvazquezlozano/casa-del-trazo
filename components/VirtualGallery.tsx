"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ARTWORKS, type Artwork } from "@/data/artworks";
import { Header } from "@/components/Header";
import { SakuraCanvas } from "@/components/SakuraCanvas";
import { VirtualMuseum3D } from "@/components/VirtualMuseum3D";
import {
  PixelStreamingViewer,
  type StreamConnectionState,
} from "@/components/PixelStreamingViewer";
import { ArtworkModal } from "@/components/ArtworkModal";
import { IndexDrawer } from "@/components/IndexDrawer";
import { ContactRoom } from "@/components/ContactRoom";

export function VirtualGallery() {
  const [isExterior, setIsExterior] = useState(true);
  const [roomLabel, setRoomLabel] = useState("El patio exterior");
  const [focusedArtwork, setFocusedArtwork] = useState<Artwork | null>(null);
  const [focusArtworkId, setFocusArtworkId] = useState<string | null>(null);
  const [enterTrigger, setEnterTrigger] = useState(0);
  const [patioTrigger, setPatioTrigger] = useState(0);

  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  // Unreal Engine 5 Pixel Streaming 2 GPU server support (env NEXT_PUBLIC_PIXEL_STREAMING_URL or ?stream=ws://...)
  const envStreamDefault = process.env.NEXT_PUBLIC_PIXEL_STREAMING_URL || null;
  const [streamUrl, setStreamUrl] = useState<string | null>(envStreamDefault);
  const [usePixelStreaming, setUsePixelStreaming] = useState<boolean>(
    Boolean(envStreamDefault)
  );
  const [streamStatus, setStreamStatus] = useState<StreamConnectionState>(
    envStreamDefault ? "connecting" : "fallback"
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const queryStream = params.get("stream");
    if (queryStream) {
      setStreamUrl(queryStream);
      setUsePixelStreaming(true);
    }
  }, []);

  const sakuraProgressRef = useRef(0);
  const overlayOpen = selectedArtwork !== null || indexOpen || contactOpen;

  const handleEnterGallery = useCallback(() => {
    setEnterTrigger((n) => n + 1);
  }, []);

  const handleExitToPatio = useCallback(() => {
    setContactOpen(false);
    setSelectedArtwork(null);
    setIndexOpen(false);
    setFocusedArtwork(null);
    setFocusArtworkId(null);
    setPatioTrigger((n) => n + 1);
  }, []);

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

  const handleSelectFromIndex = useCallback((work: Artwork) => {
    setIndexOpen(false);
    setContactOpen(false);
    setFocusedArtwork(work);
    setFocusArtworkId(work.id);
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
      setFocusedArtwork(nextWork);
      setFocusArtworkId(nextWork.id);
      return nextWork;
    });
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0E0E0D] text-[#F4F1EA]">
      <div aria-hidden="true" className="film-grain" />

      {/* Unified 3D World: Unreal Engine 5 Pixel Streaming 2 (RTX GPU Server) with automatic local WebGL fallback */}
      <div className="fixed inset-0 z-10">
        {usePixelStreaming && streamUrl ? (
          <PixelStreamingViewer
            signallingUrl={streamUrl}
            active={!overlayOpen}
            focusArtworkId={focusArtworkId}
            enterTrigger={enterTrigger}
            patioTrigger={patioTrigger}
            onInspectArtwork={(work) => setSelectedArtwork(work)}
            onFocusedChange={(work) => setFocusedArtwork(work)}
            onRoomChange={(room, exterior) => {
              setRoomLabel(room);
              setIsExterior(exterior);
              sakuraProgressRef.current = exterior ? 0 : 1;
            }}
            onStatusChange={setStreamStatus}
            onFallbackToWebGL={() => setUsePixelStreaming(false)}
          />
        ) : (
          <VirtualMuseum3D
            active={!overlayOpen}
            focusArtworkId={focusArtworkId}
            enterTrigger={enterTrigger}
            patioTrigger={patioTrigger}
            onInspectArtwork={(work) => setSelectedArtwork(work)}
            onFocusedChange={(work) => setFocusedArtwork(work)}
            onRoomChange={(room, exterior) => {
              setRoomLabel(room);
              setIsExterior(exterior);
              sakuraProgressRef.current = exterior ? 0 : 1;
            }}
          />
        )}
      </div>

      {/* Live Sakura Petals Overlay (fades out automatically as you cross into the vestibule) */}
      <SakuraCanvas progressRef={sakuraProgressRef} />

      {/* Editorial Hero Overlay (fades cleanly as you scroll/walk through the glass doors) */}
      <div
        className={`pointer-events-none fixed inset-0 z-20 mx-auto flex max-w-[1600px] items-center px-6 transition-all duration-700 md:px-12 ${
          isExterior && !overlayOpen
            ? "translate-y-0 opacity-100"
            : "-translate-y-6 opacity-0"
        }`}
      >
        <div className="max-w-xl">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#F4F1EA]/85">
            — EXPOSICIÓN 01 / DIBUJO Y PINTURA
          </p>

          <h1 className="mt-5 font-serif text-6xl font-normal leading-[0.94] tracking-[-0.02em] text-[#F4F1EA] sm:text-7xl md:text-[5.75rem]">
            Grafito
            <span className="block italic text-[#C8A96A]">y oro.</span>
          </h1>

          <p className="mt-6 max-w-md text-sm font-light leading-relaxed text-[#F4F1EA]/85 md:text-base">
            Haz scroll o usa WASD para caminar desde el patio, cruzar las
            puertas de cristal y recorrer las 16 obras.
          </p>

          <div className="pointer-events-auto mt-9">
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

      <Header
        activeLabel={roomLabel}
        onOpenIndex={() => setIndexOpen(true)}
        onGoHome={handleExitToPatio}
      />

      {/* Bottom Interactive Tour HUD */}
      {!overlayOpen && (
        <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-30">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0E0E0D]/90 via-[#0E0E0D]/40 to-transparent"
          />

          <div className="relative mx-auto flex max-w-[1600px] flex-wrap items-end justify-between gap-4 px-6 py-5 md:px-12 md:py-7">
            <div className="pointer-events-auto flex flex-col gap-2">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA]/75">
                <span className="text-[#C8A96A]">Scroll</span> para caminar ·{" "}
                <span className="text-[#C8A96A]">WASD</span> + arrastra para
                explorar 360°
              </p>
              <div className="flex items-center gap-3">
                {!isExterior && (
                  <button
                    type="button"
                    onClick={handleExitToPatio}
                    className="rounded-full border border-[#F4F1EA]/20 bg-[#0E0E0D]/70 px-3.5 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA]/85 transition-colors hover:border-[#C8A96A] hover:text-[#C8A96A]"
                  >
                    ← Patio exterior
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setContactOpen(true)}
                  className="rounded-full border border-[#F4F1EA]/20 bg-[#0E0E0D]/70 px-3.5 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA]/85 transition-colors hover:border-[#C8A96A] hover:text-[#C8A96A]"
                >
                  Contacto
                </button>
                {streamUrl && (
                  <button
                    type="button"
                    onClick={() => setUsePixelStreaming((v) => !v)}
                    className="rounded-full border border-[#C8A96A]/45 bg-[#0E0E0D]/75 px-3.5 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[#C8A96A] transition-colors hover:bg-[#C8A96A]/15"
                  >
                    {usePixelStreaming && streamStatus === "connected"
                      ? "● UE5 RTX Lumen"
                      : usePixelStreaming
                      ? "Conectando UE5…"
                      : "Activar UE5 RTX ↗"}
                  </button>
                )}
              </div>
            </div>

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
                  {focusedArtwork ? focusedArtwork.title : "Recorrido guiado"}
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
