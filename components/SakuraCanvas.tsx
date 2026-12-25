"use client";

import { useEffect, useRef } from "react";

interface Petal {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rotZ: number;
  rotZSpeed: number;
  rotX: number;
  rotXSpeed: number;
  depth: number; // 0 (far) to 1 (near foreground)
  alpha: number;
}

interface SakuraCanvasProps {
  /** 0.0 to 1.0 overall scroll progress; petals fade out inside the gallery */
  progressRef: React.MutableRefObject<number>;
}

export function SakuraCanvas({ progressRef }: SakuraCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotion) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const count = width < 768 ? 22 : 38;
    const createPetal = (randomY: boolean): Petal => {
      const depth = Math.random();
      return {
        x: Math.random() * (width + 160) - 80,
        y: randomY ? Math.random() * height : -24 - Math.random() * 60,
        size: 4.5 + depth * 6.5,
        speedY: 0.42 + depth * 0.72,
        speedX: 0.18 + depth * 0.32,
        swayAmp: 14 + depth * 28,
        swayFreq: 0.008 + Math.random() * 0.01,
        phase: Math.random() * Math.PI * 2,
        rotZ: Math.random() * Math.PI * 2,
        rotZSpeed: (Math.random() - 0.5) * 0.018,
        rotX: Math.random() * Math.PI * 2,
        rotXSpeed: 0.015 + Math.random() * 0.02,
        depth,
        alpha: 0.35 + depth * 0.48,
      };
    };

    const petals: Petal[] = Array.from({ length: count }, () =>
      createPetal(true)
    );

    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick += 1;
      const p = progressRef.current;
      // Fade petals out smoothly as camera crosses threshold (0.24 -> 0.42)
      const globalFade =
        p <= 0.22 ? 1 : p >= 0.42 ? 0 : 1 - (p - 0.22) / 0.2;

      ctx.clearRect(0, 0, width, height);

      if (globalFade > 0.01) {
        for (let i = 0; i < petals.length; i++) {
          const petal = petals[i];
          petal.y += petal.speedY;
          petal.x +=
            petal.speedX +
            Math.sin(tick * petal.swayFreq + petal.phase) *
              (petal.swayAmp * 0.016);
          petal.rotZ += petal.rotZSpeed;
          petal.rotX += petal.rotXSpeed;

          if (petal.y > height + 30 || petal.x > width + 100) {
            petals[i] = createPetal(false);
            continue;
          }

          ctx.save();
          ctx.translate(petal.x, petal.y);
          ctx.rotate(petal.rotZ);
          // Simulated 3D tumble via vertical scale oscillation
          const scaleY = 0.35 + Math.abs(Math.cos(petal.rotX)) * 0.65;
          ctx.scale(1, scaleY);

          // Soft depth-of-field for near foreground petals
          if (petal.depth > 0.78) {
            ctx.filter = "blur(1.4px)";
          }

          ctx.globalAlpha = petal.alpha * globalFade;

          // Organic sakura petal silhouette
          const s = petal.size;
          const grad = ctx.createLinearGradient(-s, -s, s, s);
          grad.addColorStop(0, "#F9E7EA");
          grad.addColorStop(0.65, "#E8C5CC");
          grad.addColorStop(1, "#D6A8B2");

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.bezierCurveTo(s * 0.85, -s * 0.85, s * 0.9, s * 0.45, 0, s);
          ctx.bezierCurveTo(-s * 0.9, s * 0.45, -s * 0.85, -s * 0.85, 0, -s);
          ctx.closePath();
          ctx.fill();

          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [progressRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20"
    />
  );
}
