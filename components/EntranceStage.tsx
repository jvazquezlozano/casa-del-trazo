"use client";

import { useEffect, useRef } from "react";
import { TOUR_MEDIA } from "@/data/artworks";

interface EntranceStageProps {
  /** Normalized scroll progress 0.0 -> 1.0 of the entire document */
  progress: number;
  onEnterGallery: () => void;
}

/**
 * Architecture B: Sticky fullscreen (100vw x 100vh) cinematic dolly-in stage.
 * - 0.00 - 0.25: Scene 01 — El patio exterior (symmetric entrance + editorial hero)
 * - 0.25 - 0.40: Threshold transition — Hero fades out, camera pushes axially
 *   through the open glass pivot doors into El vestíbulo.
 */
export function EntranceStage({
  progress,
  onEnterGallery,
}: EntranceStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Normalized local progress for the entrance sequence (0.0 -> 0.42)
  const localT = Math.min(1, Math.max(0, progress / 0.42));

  // Hero text fades out cleanly between 16% and 28% of total scroll
  const heroOpacity =
    progress <= 0.14 ? 1 : progress >= 0.27 ? 0 : 1 - (progress - 0.14) / 0.13;

  // Vestibule whisper appears between 26% and 39%
  const vestibuleOpacity =
    progress < 0.24 || progress > 0.4
      ? 0
      : progress < 0.31
      ? (progress - 0.24) / 0.07
      : 1 - (progress - 0.31) / 0.09;

  // Fade the entire sticky entrance stage into obsidian right as Sala 01 begins
  const stageOpacity =
    progress <= 0.34 ? 1 : progress >= 0.43 ? 0 : 1 - (progress - 0.34) / 0.09;

  useEffect(() => {
    const img = new Image();
    img.src = TOUR_MEDIA.entranceImage;
    img.onload = () => {
      imgRef.current = img;
    };
  }, []);

  // Draw the entrance keyframe onto a crisp fullscreen canvas with axial dolly-in
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      const img = imgRef.current;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#0E0E0D";
      ctx.fillRect(0, 0, w, h);

      if (!img) return;

      // Smooth cubic ease for axial dolly-in toward the open glass pivot doors
      const eased = localT * localT * (3 - 2 * localT);
      const scale = 1 + eased * 1.55; // 1.0 -> 2.55x dolly-in

      // Focal point sits precisely at the center of the open glass doors (50% X, 49% Y)
      const imgRatio = img.width / img.height;
      const vpRatio = w / h;
      let baseW = w;
      let baseH = h;
      if (vpRatio > imgRatio) {
        baseW = w;
        baseH = w / imgRatio;
      } else {
        baseH = h;
        baseW = h * imgRatio;
      }

      const drawW = baseW * scale;
      const drawH = baseH * scale;
      const focalX = 0.5;
      const focalY = 0.49;
      const offsetX = w * 0.5 - drawW * focalX;
      const offsetY = h * 0.5 - drawH * focalY;

      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

      // Subtle architectural vignette + editorial left-side gradient for hero legibility
      const leftScrim = ctx.createLinearGradient(0, 0, w * 0.65, 0);
      leftScrim.addColorStop(0, `rgba(14, 14, 13, ${0.72 - eased * 0.15})`);
      leftScrim.addColorStop(0.55, `rgba(14, 14, 13, ${0.28 - eased * 0.1})`);
      leftScrim.addColorStop(1, "rgba(14, 14, 13, 0.08)");
      ctx.fillStyle = leftScrim;
      ctx.fillRect(0, 0, w, h);

      // Darken gently as we cross into the interior gallery
      if (eased > 0.55) {
        const darkness = Math.min(0.88, (eased - 0.55) * 1.9);
        ctx.fillStyle = `rgba(14, 14, 13, ${darkness})`;
        ctx.fillRect(0, 0, w, h);
      }
    };

    const raf = window.requestAnimationFrame(draw);
    window.addEventListener("resize", draw);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", draw);
    };
  }, [localT]);

  return (
    <section
      aria-label="El patio exterior y vestíbulo"
      className="relative h-[240vh] w-full"
    >
      <div
        className="sticky top-0 h-screen w-screen overflow-hidden bg-[#0E0E0D]"
        style={{
          opacity: stageOpacity,
          pointerEvents: stageOpacity < 0.05 ? "none" : "auto",
        }}
      >
        {/* Fullscreen Canvas (Architecture B) */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full object-cover will-change-transform"
        />

        {/* Scene 01 — Editorial Hero Block (0% - 25%) */}
        <div
          className="relative z-10 mx-auto flex h-full max-w-[1600px] items-center px-6 md:px-12"
          style={{
            opacity: heroOpacity,
            transform: `translate3d(0, ${-localT * 36}px, 0)`,
            pointerEvents: heroOpacity < 0.1 ? "none" : "auto",
          }}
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
              Del carboncillo al acrílico. Un recorrido por los dibujos y
              lienzos del artista.
            </p>

            <div className="mt-9 flex items-center gap-5">
              <button
                type="button"
                onClick={onEnterGallery}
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

        {/* Scene 02 — El Vestíbulo threshold whisper (25% - 40%) */}
        <div
          aria-hidden={vestibuleOpacity < 0.05}
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center"
          style={{
            opacity: vestibuleOpacity,
            transform: `translate3d(0, ${(1 - vestibuleOpacity) * 18}px, 0)`,
          }}
        >
          <span className="text-[10px] uppercase tracking-[0.26em] text-[#C8A96A]">
            02 / 04 — EL VESTÍBULO
          </span>
          <p className="mt-4 max-w-lg font-serif text-3xl font-light italic leading-snug text-[#F4F1EA] md:text-5xl">
            Silencio, materia y luz contenida.
          </p>
        </div>
      </div>
    </section>
  );
}
