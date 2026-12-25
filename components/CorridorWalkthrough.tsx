"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ARTWORKS, type Artwork } from "@/data/artworks";

interface CorridorItem {
  artwork: Artwork;
  side: "left" | "right";
  zPos: number; // Position along corridor in meters (8 -> 84)
}

/**
 * Distribute all 16 artworks alternating along the Left and Right walls
 * of the continuous photorealistic corridor (z = 8m to z = 83m).
 */
export const CORRIDOR_ITEMS: CorridorItem[] = ARTWORKS.map((artwork, i) => ({
  artwork,
  side: i % 2 === 0 ? "left" : "right",
  zPos: 8 + i * 5.0,
}));

const MAX_Z = 94;

interface CorridorWalkthroughProps {
  active: boolean;
  targetZ: number | null;
  onClearTargetZ: () => void;
  onSelectArtwork: (artwork: Artwork) => void;
  onExitToPatio: () => void;
  onOpenIndex: () => void;
  onZoneChange: (label: string, stepIndex: string) => void;
}

export function CorridorWalkthrough({
  active,
  targetZ,
  onClearTargetZ,
  onSelectArtwork,
  onExitToPatio,
  onOpenIndex,
  onZoneChange,
}: CorridorWalkthroughProps) {
  const [camZ, setCamZ] = useState(2);
  const [lookX, setLookX] = useState(0); // -1 (look left) to +1 (look right)
  const [lookY, setLookY] = useState(0); // -1 to +1
  const [bobY, setBobY] = useState(0);

  const camZRef = useRef(2);
  const lookXRef = useRef(0);
  const lookYRef = useRef(0);
  const keysRef = useRef(new Set<string>());
  const holdDirRef = useRef<-1 | 0 | 1>(0);
  const targetZRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const prevMouseRef = useRef({ x: 0, y: 0 });
  const walkPhaseRef = useRef(0);

  useEffect(() => {
    if (targetZ !== null) {
      targetZRef.current = Math.max(0, Math.min(MAX_Z, targetZ));
    }
  }, [targetZ]);

  // Continuous 60fps walking + head-pan animation loop
  useEffect(() => {
    if (!active) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        [
          "KeyW",
          "KeyS",
          "KeyA",
          "KeyD",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
        ].includes(e.code)
      ) {
        keysRef.current.add(e.code);
        targetZRef.current = null;
        onClearTargetZ();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onWheel = (e: WheelEvent) => {
      targetZRef.current = null;
      onClearTargetZ();
      const next = Math.max(
        0,
        Math.min(MAX_Z, camZRef.current + e.deltaY * 0.014)
      );
      camZRef.current = next;
    };

    const onPointerDown = (e: PointerEvent) => {
      // Ignore clicks on buttons/links
      const el = e.target as HTMLElement | null;
      if (el?.closest("button, a")) return;
      draggingRef.current = true;
      prevMouseRef.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - prevMouseRef.current.x;
      const dy = e.clientY - prevMouseRef.current.y;
      prevMouseRef.current = { x: e.clientX, y: e.clientY };
      lookXRef.current = Math.max(-1, Math.min(1, lookXRef.current - dx * 0.004));
      lookYRef.current = Math.max(-1, Math.min(1, lookYRef.current - dy * 0.003));
    };
    const onPointerUp = () => {
      draggingRef.current = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    let rafId = 0;
    let lastTime = performance.now();
    let lastZone = "";

    const loop = (now: number) => {
      rafId = window.requestAnimationFrame(loop);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const keys = keysRef.current;
      let moveDir = holdDirRef.current;
      if (keys.has("KeyW") || keys.has("ArrowUp")) moveDir = 1;
      else if (keys.has("KeyS") || keys.has("ArrowDown")) moveDir = -1;

      if (keys.has("KeyA") || keys.has("ArrowLeft")) {
        lookXRef.current = Math.max(-1, lookXRef.current - dt * 1.4);
      }
      if (keys.has("KeyD") || keys.has("ArrowRight")) {
        lookXRef.current = Math.min(1, lookXRef.current + dt * 1.4);
      }

      let isMoving = false;
      if (targetZRef.current !== null) {
        const diff = targetZRef.current - camZRef.current;
        if (Math.abs(diff) < 0.08) {
          camZRef.current = targetZRef.current;
          targetZRef.current = null;
          onClearTargetZ();
        } else {
          camZRef.current += diff * Math.min(1, dt * 4.5);
          isMoving = true;
        }
      } else if (moveDir !== 0) {
        const speed = 7.2; // meters per second
        camZRef.current = Math.max(
          0,
          Math.min(MAX_Z, camZRef.current + moveDir * speed * dt)
        );
        isMoving = true;
      }

      if (isMoving) {
        walkPhaseRef.current += dt * 9.5;
        setBobY(Math.sin(walkPhaseRef.current) * 3.5);
      } else {
        setBobY((prev) => prev * 0.85);
      }

      // Report current architectural zone
      const z = camZRef.current;
      const zone =
        z < 42
          ? { label: "Pasillo I — Grafito", idx: "01" }
          : z < 84
          ? { label: "Pasillo II — Lienzo y Oro", idx: "02" }
          : { label: "Salón Privado — Contacto", idx: "03" };
      if (zone.label !== lastZone) {
        lastZone = zone.label;
        onZoneChange(zone.label, zone.idx);
      }

      setCamZ(camZRef.current);
      setLookX(lookXRef.current);
      setLookY(lookYRef.current);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [active, onClearTargetZ, onZoneChange]);

  // Continuous seamless crossfade between Corridor I, Hall II, and Contact Salon
  const corridor1Opacity = camZ < 38 ? 1 : camZ > 48 ? 0 : 1 - (camZ - 38) / 10;
  const corridor2Opacity =
    camZ < 38
      ? 0
      : camZ < 48
      ? (camZ - 38) / 10
      : camZ < 80
      ? 1
      : camZ > 88
      ? 0
      : 1 - (camZ - 80) / 8;
  const contactOpacity = camZ < 80 ? 0 : camZ > 88 ? 1 : (camZ - 80) / 8;

  // Subtle repeating depth breathing as you walk down the corridor
  const localLoopScale1 = 1.06 + ((camZ % 16) / 16) * 0.14;
  const localLoopScale2 = 1.06 + (((camZ - 42) % 16 + 16) % 16) / 16 * 0.14;

  const panX = -lookX * 55;
  const panY = -lookY * 22 + bobY;

  return (
    <div className="relative h-full w-full select-none overflow-hidden bg-[#0E0E0D] cursor-grab active:cursor-grabbing">
      {/* Layer 1: Photorealistic Corridor I (corredor-grafito.jpg) */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: corridor1Opacity,
          transform: `scale(${localLoopScale1}) translate3d(${panX}px, ${panY}px, 0)`,
        }}
      >
        <Image
          src="/images/rooms/corredor-grafito.jpg"
          alt="Pasillo arquitectónico Casa del Trazo"
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
      </div>

      {/* Layer 2: Photorealistic Corridor II / Main Wing (corredor-grafito mirrored + warm gold grade) */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: corridor2Opacity,
          transform: `scale(${localLoopScale2}) translate3d(${panX}px, ${panY}px, 0)`,
        }}
      >
        <Image
          src="/images/rooms/corredor-grafito.jpg"
          alt="Pasillo II — Lienzo y Oro"
          fill
          className="-scale-x-100 object-cover brightness-[1.03] sepia-[0.08]"
          sizes="100vw"
        />
      </div>

      {/* Layer 3: Photorealistic Private Viewing Salon (sala-contacto.jpg) */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: contactOpacity,
          transform: `scale(${1.05 + contactOpacity * 0.04}) translate3d(${
            panX * 0.6
          }px, ${panY * 0.6}px, 0)`,
        }}
      >
        <Image
          src="/images/rooms/sala-contacto.jpg"
          alt="Salón Privado — Sala de Contacto"
          fill
          className="object-cover"
          sizes="100vw"
        />
      </div>

      {/* Subtle architectural vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0E0E0D]/45 via-transparent to-[#0E0E0D]/75"
      />

      {/* 3D Perspective Stage: Artworks mounted on Left & Right receding corridor walls */}
      <div
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
        style={{
          perspective: "1100px",
          perspectiveOrigin: `${50 - lookX * 14}% ${48 - lookY * 6}%`,
        }}
      >
        {CORRIDOR_ITEMS.map(({ artwork, side, zPos }) => {
          // Relative distance ahead of the camera (positive = ahead, 0 = right next to you)
          const dz = zPos - camZ;
          // Only render artworks within visible corridor range (-1m to +22m ahead)
          if (dz < -1.2 || dz > 22) return null;

          // Fade in smoothly from far distance and fade out cleanly as it passes behind you
          const farFade = dz > 16 ? Math.max(0, 1 - (dz - 16) / 6) : 1;
          const nearFade = dz < 1.2 ? Math.max(0, (dz + 1.2) / 2.4) : 1;
          const opacity = farFade * nearFade * (1 - contactOpacity);

          if (opacity <= 0.01) return null;

          // True 3D CSS corridor placement: left wall at -440px, right wall at +440px
          const wallX = side === "left" ? -420 : 420;
          const rotY = side === "left" ? 56 : -56;
          // Convert meters ahead into CSS translateZ pixels
          const translateZ = 420 - dz * 115;

          return (
            <button
              key={artwork.id}
              type="button"
              onClick={() => onSelectArtwork(artwork)}
              style={{
                opacity,
                transform: `translate3d(calc(-50% + ${
                  wallX + panX * 1.4
                }px), calc(-50% + ${panY}px), ${translateZ}px) rotateY(${rotY}deg)`,
                pointerEvents: dz > 0.5 && dz < 16 ? "auto" : "none",
              }}
              className="group absolute left-1/2 top-1/2 w-[260px] text-left focus:outline-none sm:w-[300px]"
              aria-label={`Inspeccionar ${artwork.title}`}
            >
              {/* Museum Frame + Cast Shadow */}
              <div className="relative transition-transform duration-300 group-hover:scale-[1.03]">
                <div
                  aria-hidden="true"
                  className="absolute -inset-2 translate-y-3 bg-black/60 blur-xl"
                />
                <div className="relative border-[6px] border-[#1b1713] bg-[#f1ece3] p-2.5 shadow-[inset_0_0_0_1px_rgba(200,169,106,0.5)]">
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#141311]">
                    <Image
                      src={artwork.image}
                      alt={artwork.title}
                      fill
                      className="object-cover"
                      sizes="300px"
                    />
                    {/* Warm overhead museum spotlight wash */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#fff1d6]/16 via-transparent to-black/20"
                    />
                  </div>
                </div>
              </div>

              {/* Museum Wall Placard */}
              <div className="mt-3 rounded-xs bg-[#0E0E0D]/80 px-3 py-2 backdrop-blur-xs">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-serif text-base text-[#F4F1EA] group-hover:text-[#C8A96A]">
                    {artwork.title}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.18em] text-[#C8A96A]">
                    {artwork.index}
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] text-[#F4F1EA]/65">
                  {artwork.medium} · {artwork.status}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Contact Salon Panel (fades in smoothly when you walk to the end of the corridor) */}
      {contactOpacity > 0.35 && (
        <div
          className="relative z-20 mx-auto flex h-full max-w-[1200px] items-center px-6 md:px-12"
          style={{ opacity: contactOpacity }}
        >
          <div className="max-w-xl rounded-xs border border-[#F4F1EA]/15 bg-[#0E0E0D]/80 p-8 backdrop-blur-md md:p-12">
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#C8A96A]">
              — SALÓN PRIVADO / CONTACTO
            </p>
            <h2 className="mt-4 font-serif text-4xl font-normal leading-tight text-[#F4F1EA] md:text-5xl">
              Adquisiciones y{" "}
              <span className="italic text-[#C8A96A]">visitas privadas.</span>
            </h2>
            <p className="mt-5 text-sm font-light leading-relaxed text-[#F4F1EA]/80">
              Todas las obras originales de Casa del Trazo incluyen certificado
              de autenticidad firmado por el artista y embalaje museográfico.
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

      {/* Continuous Walking Controls HUD (Hold to Walk Forward/Back + Look hint) */}
      <div className="pointer-events-none fixed bottom-20 left-0 right-0 z-30 flex items-center justify-center gap-3 px-6">
        <button
          type="button"
          onClick={onExitToPatio}
          className="pointer-events-auto rounded-full border border-[#F4F1EA]/25 bg-[#0E0E0D]/70 px-4 py-2 text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA]/85 backdrop-blur-sm transition-colors hover:border-[#C8A96A] hover:text-[#C8A96A]"
        >
          ← Patio
        </button>

        <button
          type="button"
          onPointerDown={() => {
            holdDirRef.current = -1;
          }}
          onPointerUp={() => {
            holdDirRef.current = 0;
          }}
          onPointerLeave={() => {
            holdDirRef.current = 0;
          }}
          className="pointer-events-auto rounded-full border border-[#F4F1EA]/25 bg-[#0E0E0D]/75 px-4 py-2 text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA] backdrop-blur-sm transition-colors hover:border-[#C8A96A] hover:text-[#C8A96A]"
        >
          ↓ Retroceder
        </button>

        <button
          type="button"
          onPointerDown={() => {
            holdDirRef.current = 1;
          }}
          onPointerUp={() => {
            holdDirRef.current = 0;
          }}
          onPointerLeave={() => {
            holdDirRef.current = 0;
          }}
          className="pointer-events-auto rounded-full border border-[#C8A96A]/70 bg-[#0E0E0D]/80 px-5 py-2 text-[10px] uppercase tracking-[0.18em] text-[#F4F1EA] backdrop-blur-sm transition-colors hover:bg-[#C8A96A] hover:text-[#0E0E0D]"
        >
          ↑ Mantener para caminar
        </button>
      </div>
    </div>
  );
}
