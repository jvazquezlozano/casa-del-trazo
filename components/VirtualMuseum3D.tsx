"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { ARTWORKS, TOUR_MEDIA, type Artwork } from "@/data/artworks";

interface PaintingPlacement {
  artwork: Artwork;
  pos: [number, number, number];
  rotY: number;
  viewPos: [number, number, number];
  viewYaw: number;
}

const EYE_HEIGHT = 1.64;
const HALL_H = 4.2;

/**
 * Curated 4-Chamber Architectural Museum Floor Plan (matching 6ab12de0.jpeg front entrance):
 * - Exterior Patio: z = +11.2 -> 0 (exact 6ab12de0.jpeg facade, wet flagstones, sakura trees, 3-bay left window)
 * - El Vestíbulo: x = -2.4 -> +2.4, z = 0 -> -8.5 (cedar slatted ceiling, Hero Artwork 01 straight ahead)
 * - Sala I — Grafito: Left Glass Pavilion + Inner Graphite Chamber (x = -8.6 -> +0.75, z = 0 -> -16.2)
 *   -> All 5 remaining monochrome Graphite Drawings (02, 06 visible through front window; 08, 10, 13 inside chamber)
 * - Sala II — Claroscuro y Color: x = +1.35 -> +11.2, z = -6.5 -> -19.8 (coffered skylight louvers + freestanding baffle)
 *   -> Chromatic transition: 05 Don Quijote, 11 Búho, 04 Caballero, 03 Forbes McDuck, 12 La jarocha, 07 A ciegas
 * - North Concrete Portal (z = -19.8 -> -22.0) -> Sala III — Cubismo y Oro: x = +0.5 -> +10.5, z = -22.0 -> -32.5
 *   -> Monumental skylight sanctuary: 09 Cristo, 14 Mona Lisa, 15 Carmen, 16 Ángel de oro
 */
function buildPlacements(): PaintingPlacement[] {
  const specs: Array<{
    pos: [number, number, number];
    rotY: number;
    normal: [number, number, number];
  }> = [
    // 01: Hero Focal Wall straight ahead through open glass pivot doors (Vestibule)
    { pos: [-0.55, 1.85, -8.42], rotY: 0, normal: [0, 0, 1] },
    // 02: Sala I — Grafito (Left Glass Pavilion West Wall — visible from patio!)
    { pos: [-8.52, 1.82, -4.3], rotY: Math.PI / 2, normal: [1, 0, 0] },
    // 03: Sala II — Claroscuro y Color (Freestanding Baffle East Face)
    { pos: [6.95, 1.82, -13.2], rotY: Math.PI / 2, normal: [1, 0, 0] },
    // 04: Sala II — Claroscuro y Color (East Wall Center)
    { pos: [11.12, 1.82, -13.2], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    // 05: Sala II — Claroscuro y Color (Freestanding Baffle West Face — greets you from Graphite Portal!)
    { pos: [6.47, 1.82, -13.2], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    // 06: Sala I — Grafito (Left Glass Pavilion North Focal Wall — visible from patio!)
    { pos: [-4.45, 1.82, -8.42], rotY: 0, normal: [0, 0, 1] },
    // 07: Sala II — Claroscuro y Color (West Wall North Bay — golden bridge into Sala III!)
    { pos: [1.43, 1.82, -17.6], rotY: Math.PI / 2, normal: [1, 0, 0] },
    // 08: Sala I — Grafito (Inner Graphite Chamber West Wall)
    { pos: [-8.52, 1.82, -12.4], rotY: Math.PI / 2, normal: [1, 0, 0] },
    // 09: Sala III — Cubismo y Oro (West Sanctuary Wall)
    { pos: [0.58, 1.86, -27.2], rotY: Math.PI / 2, normal: [1, 0, 0] },
    // 10: Sala I — Grafito (Inner Graphite Chamber North Focal Wall)
    { pos: [-4.6, 1.82, -16.12], rotY: 0, normal: [0, 0, 1] },
    // 11: Sala II — Claroscuro y Color (East Wall South Bay)
    { pos: [11.12, 1.82, -9.0], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    // 12: Sala II — Claroscuro y Color (East Wall North Bay)
    { pos: [11.12, 1.82, -17.4], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    // 13: Sala I — Grafito (Back Face of Double-Sided Focal Wall facing North into Graphite Chamber)
    { pos: [-2.8, 1.82, -8.86], rotY: Math.PI, normal: [0, 0, -1] },
    // 14: Sala III — Cubismo y Oro (East Sanctuary Wall)
    { pos: [10.42, 1.86, -27.2], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    // 15: Sala III — Cubismo y Oro (Monumental North Focal Wall Left — visible from front patio!)
    { pos: [3.65, 1.92, -32.42], rotY: 0, normal: [0, 0, 1] },
    // 16: Sala III — Cubismo y Oro (Monumental North Focal Wall Right — grand finale!)
    { pos: [7.35, 1.92, -32.42], rotY: 0, normal: [0, 0, 1] },
  ];

  return ARTWORKS.map((artwork, i) => {
    const s = specs[i];
    const dist = 2.45;
    const vx = s.pos[0] + s.normal[0] * dist;
    const vz = s.pos[2] + s.normal[2] * dist;
    const lookDx = -s.normal[0];
    const lookDz = -s.normal[2];
    const viewYaw = Math.atan2(-lookDx, -lookDz);

    return {
      artwork,
      pos: s.pos,
      rotY: s.rotY,
      viewPos: [vx, EYE_HEIGHT, vz],
      viewYaw,
    };
  });
}

export const PLACEMENTS = buildPlacements();

/**
 * Continuous architectural museum circuit (scroll t = 0.0 -> 1.0):
 * Patio -> Vestibule (01) -> Sala I Grafito (02, 06, 08, 10, 13) -> West Concrete Portal ->
 * Sala II Claroscuro y Color (05, 11, 04, 03, 12, 07) -> North Concrete Portal ->
 * Sala III Cubismo y Oro (09, 14, 15 Carmen, 16 Ángel de oro)
 */
const WALK_PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.0, EYE_HEIGHT, 15.6), // 0.00: Exact 6ab12de0.jpeg Patio Hero view (both sakura trunks, islands & tiered pools!)
  new THREE.Vector3(0.0, EYE_HEIGHT, 6.6), // Approaching open glass doors along wet slate walkway
  new THREE.Vector3(-0.25, EYE_HEIGHT, -1.8), // Crossing threshold into Vestibule
  new THREE.Vector3(-0.6, EYE_HEIGHT, -4.6), // Facing Hero Painting 01
  new THREE.Vector3(-5.6, EYE_HEIGHT, -5.2), // Left Glass Pavilion (02 & 06)
  new THREE.Vector3(-7.25, EYE_HEIGHT, -8.6), // Passing around monolithic wall into Graphite Chamber
  new THREE.Vector3(-5.6, EYE_HEIGHT, -12.6), // Sala I — Cámara de Grafito (08, 10, 13)
  new THREE.Vector3(-1.2, EYE_HEIGHT, -12.9), // Approaching West Concrete Portal
  new THREE.Vector3(3.6, EYE_HEIGHT, -12.9), // Emerging into Sala II facing 05 Don Quijote
  new THREE.Vector3(4.2, EYE_HEIGHT, -8.6), // Sweeping around south end of freestanding baffle
  new THREE.Vector3(8.9, EYE_HEIGHT, -9.6), // Sala II East Bay (11 Búho)
  new THREE.Vector3(8.9, EYE_HEIGHT, -13.2), // Between 03 Forbes McDuck & 04 Caballero
  new THREE.Vector3(8.9, EYE_HEIGHT, -17.4), // Past 12 La jarocha
  new THREE.Vector3(5.1, EYE_HEIGHT, -18.2), // Past 07 A ciegas toward North Concrete Portal
  new THREE.Vector3(5.1, EYE_HEIGHT, -21.0), // Passing through Compressed Concrete Portal (3.55m)
  new THREE.Vector3(5.5, EYE_HEIGHT, -25.8), // Expanding into Sala III (09 Cristo, 14 Mona Lisa)
  new THREE.Vector3(5.5, EYE_HEIGHT, -29.0), // Finale facing 15 Carmen & 16 Ángel de oro
]);

function createExteriorPoolsGeometry(): THREE.BufferGeometry {
  // Unified plane spanning both left & right exterior obsidian reflecting pools (weir & walkway rise cleanly above!)
  const g = new THREE.PlaneGeometry(29.8, 11.25);
  return g;
}

function createWalkwayReflectorShape(): THREE.Shape {
  // Matches Patio_Walkway_Main + Bridge + Foreground Apron footprint (Shape (sx, sy) rotated -PI/2 -> Three (sx, y, -sy))
  const s = new THREE.Shape();
  s.moveTo(-2.4, 0.0);
  s.lineTo(2.4, 0.0);
  s.lineTo(2.4, -7.42);
  s.lineTo(3.42, -7.42);
  s.lineTo(3.42, -10.52);
  s.lineTo(15.2, -10.52);
  s.lineTo(15.2, -18.8);
  s.lineTo(-15.2, -18.8);
  s.lineTo(-15.2, -10.52);
  s.lineTo(-3.42, -10.52);
  s.lineTo(-3.42, -7.42);
  s.lineTo(-2.4, -7.42);
  s.closePath();
  return s;
}

function createWaterGlazeTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "rgba(10, 11, 10, 0.24)";
  ctx.fillRect(0, 0, size, size);

  // Subtle dark-water horizontal wind micro-ripples
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rw = 18 + Math.random() * 58;
    const rh = 1.2 + Math.random() * 2.2;
    const g = ctx.createRadialGradient(x, y, 0.5, x, y, rw * 0.5);
    g.addColorStop(0, "rgba(240, 224, 200, 0.07)");
    g.addColorStop(1, "rgba(240, 224, 200, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - rw * 0.5, y - rh, rw, rh * 2);
  }

  // Crisp fallen pale-pink & ivory sakura petals floating on the dark mirror pools
  for (let i = 0; i < 95; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rx = 1.8 + Math.random() * 2.4;
    const ry = 1.1 + Math.random() * 1.6;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.random() * Math.PI * 2);
    ctx.fillStyle =
      Math.random() > 0.4
        ? "rgba(248, 224, 232, 0.88)"
        : "rgba(235, 196, 208, 0.82)";
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createInteriorFloorShape(): THREE.Shape {
  // Exact 4-chamber interior footprint matching gallery.glb v4
  // Shape (sx, sy) rotated -PI/2 around X maps to Three.js world (sx, 0, -sy)
  const s = new THREE.Shape();
  s.moveTo(-8.62, 0.0);
  s.lineTo(11.22, 0.0);
  s.lineTo(11.22, 19.82);
  s.lineTo(10.52, 19.82);
  s.lineTo(10.52, 32.52);
  s.lineTo(0.48, 32.52);
  s.lineTo(0.48, 19.82);
  s.lineTo(1.32, 19.82);
  s.lineTo(1.32, 16.22);
  s.lineTo(-8.62, 16.22);
  s.closePath();
  return s;
}

function isWalkable(x: number, z: number): boolean {
  // 1. Exterior Patio Walkway, Flared Bridge & Foreground Terrace Apron
  if (x >= -2.05 && x <= 2.05 && z >= 0.0 && z <= 11.2) return true;
  if (x >= -3.05 && x <= 3.05 && z >= 7.4 && z <= 10.7) return true;
  if (x >= -13.0 && x <= 13.0 && z >= 10.5 && z <= 17.5) return true;
  // 2. Open Glass Pivot Doorway Threshold
  if (x >= -1.02 && x <= 1.02 && z >= -1.55 && z <= 0.65) return true;
  // 3. Front Hall (Left Glass Pavilion + Vestibule + Sala II South Apron)
  if (x >= -8.05 && x <= 10.65 && z >= -7.98 && z <= -0.55) {
    if (x >= -2.9 && x <= -1.8 && z >= -3.05 && z <= -0.15) return false;
    if (Math.abs(Math.abs(x) - 1.39) < 0.28 && z >= -1.48 && z <= 0.1) {
      return false;
    }
    return true;
  }
  // 4. Open Left Passage around Monolithic Focal Wall (Front Pavilion -> Graphite Chamber)
  if (x >= -8.05 && x <= -6.48 && z >= -9.4 && z <= -7.8) return true;
  // 5. Sala I — Inner Graphite Chamber
  if (x >= -8.05 && x <= 0.25 && z >= -15.65 && z <= -9.32) return true;
  // 6. West Board-Formed Concrete Portal (Graphite Chamber -> Sala II)
  if (x >= -0.1 && x <= 1.95 && z >= -14.55 && z <= -11.25) return true;
  // 7. Sala II — Claroscuro y Color (with sculptural freestanding baffle collision)
  if (x >= 1.9 && x <= 10.65 && z >= -19.25 && z <= -7.8) {
    if (x >= 6.08 && x <= 7.34 && z >= -16.45 && z <= -9.95) return false;
    return true;
  }
  // 8. North Compressed Concrete Portal (Sala II -> Sala III)
  if (x >= 3.1 && x <= 7.1 && z >= -22.45 && z <= -19.1) return true;
  // 9. Sala III — Cubismo y Oro Sanctuary
  if (x >= 1.05 && x <= 9.95 && z >= -31.9 && z <= -22.4) return true;
  return false;
}

function findNearestPathT(pos: THREE.Vector3): number {
  const samples = 96;
  let bestT = 0;
  let bestDistSq = Infinity;
  const tmp = new THREE.Vector3();
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    WALK_PATH.getPoint(t, tmp);
    const dSq = (tmp.x - pos.x) ** 2 + (tmp.z - pos.z) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestT = t;
    }
  }
  return bestT;
}

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

function createBakedWallTexture(): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = w;
  b.height = h;
  const bCtx = b.getContext("2d")!;

  ctx.fillStyle = "#c8baa6";
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, w, h);

  for (let i = 0; i < 160; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 24 + Math.random() * 88;
    const delta = (Math.random() - 0.5) * 24;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const rr = Math.min(255, Math.max(0, Math.round(200 + delta)));
    const gg = Math.min(255, Math.max(0, Math.round(186 + delta * 0.94)));
    const bb = Math.min(255, Math.max(0, Math.round(166 + delta * 0.85)));
    g.addColorStop(0, `rgba(${rr},${gg},${bb},0.22)`);
    g.addColorStop(1, `rgba(${rr},${gg},${bb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const bv = Math.min(255, Math.max(0, Math.round(128 + delta * 1.4)));
    const bg = bCtx.createRadialGradient(x, y, 2, x, y, r);
    bg.addColorStop(0, `rgba(${bv},${bv},${bv},0.24)`);
    bg.addColorStop(1, `rgba(${bv},${bv},${bv},0)`);
    bCtx.fillStyle = bg;
    bCtx.fillRect(0, 0, w, h);
  }

  // Baked Ambient Occlusion at ceiling & floor
  const aoGrad = ctx.createLinearGradient(0, 0, 0, h);
  aoGrad.addColorStop(0, "rgba(38, 30, 22, 0.34)");
  aoGrad.addColorStop(0.14, "rgba(38, 30, 22, 0.0)");
  aoGrad.addColorStop(0.84, "rgba(38, 30, 22, 0.0)");
  aoGrad.addColorStop(1, "rgba(32, 24, 18, 0.4)");
  ctx.fillStyle = aoGrad;
  ctx.fillRect(0, 0, w, h);

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.ClampToEdgeWrapping;

  return { map, bump };
}

function createHonedStoneFloorTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#8d7f6f";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 120; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 30 + Math.random() * 90;
    const delta = (Math.random() - 0.5) * 18;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const rr = Math.round(141 + delta);
    const gg = Math.round(127 + delta * 0.95);
    const bb = Math.round(111 + delta * 0.9);
    g.addColorStop(0, `rgba(${rr},${gg},${bb},0.22)`);
    g.addColorStop(1, `rgba(${rr},${gg},${bb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  ctx.strokeStyle = "rgba(42, 34, 26, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0.75, 0.75, size - 1.5, size - 1.5);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLightWashTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(128, 65, 10, 128, 220, 245);
  grad.addColorStop(0, "rgba(255, 238, 202, 0.54)");
  grad.addColorStop(0.35, "rgba(255, 225, 176, 0.22)");
  grad.addColorStop(0.75, "rgba(255, 212, 158, 0.06)");
  grad.addColorStop(1, "rgba(255, 212, 158, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.shadowColor = "rgba(16, 11, 7, 0.52)";
  ctx.shadowBlur = 28;
  ctx.fillStyle = "rgba(16, 11, 7, 0.44)";
  ctx.fillRect(36, 36, size - 72, size - 72);
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlacardTexture(
  artwork: Artwork,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 512;
  const h = 220;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  // Warm museum archival cotton cardstock
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#ede6da");
  bg.addColorStop(1, "#e1d7c6");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Fine perimeter hairline
  ctx.strokeStyle = "rgba(42, 34, 26, 0.16)";
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Warm brass index bar
  ctx.fillStyle = "#9c7c44";
  ctx.fillRect(28, 30, 34, 3);

  ctx.fillStyle = "#7a6034";
  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    `${artwork.index}  ·  ${artwork.category.toUpperCase()}`,
    74,
    38
  );

  // Artwork title (auto-fit font size)
  ctx.fillStyle = "#1c1713";
  let titleSize = 32;
  ctx.font = `600 ${titleSize}px Georgia, "Times New Roman", serif`;
  while (ctx.measureText(artwork.title).width > w - 56 && titleSize > 21) {
    titleSize -= 2;
    ctx.font = `600 ${titleSize}px Georgia, "Times New Roman", serif`;
  }
  ctx.fillText(artwork.title, 28, 98);

  // Medium
  ctx.fillStyle = "#4d4338";
  ctx.font = "400 20px system-ui, -apple-system, sans-serif";
  ctx.fillText(artwork.medium, 28, 140);

  // Dimensions & Year
  ctx.fillStyle = "#74685a";
  ctx.font = "500 17px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${artwork.dimensions}  ·  ${artwork.year}`, 28, 178);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createDustMoteTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  grad.addColorStop(0, "rgba(255, 240, 206, 0.95)");
  grad.addColorStop(0.4, "rgba(255, 224, 172, 0.35)");
  grad.addColorStop(1, "rgba(255, 210, 145, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface VirtualMuseum3DProps {
  active: boolean;
  /** External request to glide camera to a specific artwork id */
  focusArtworkId: string | null;
  /** External trigger to walk smoothly inside from the patio */
  enterTrigger: number;
  /** External trigger to return to exterior patio */
  patioTrigger: number;
  onInspectArtwork: (artwork: Artwork) => void;
  onFocusedChange: (artwork: Artwork | null) => void;
  onRoomChange: (roomLabel: string, isExterior: boolean) => void;
}

export function VirtualMuseum3D({
  active,
  focusArtworkId,
  enterTrigger,
  patioTrigger,
  onInspectArtwork,
  onFocusedChange,
  onRoomChange,
}: VirtualMuseum3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(active);
  const onInspectRef = useRef(onInspectArtwork);
  const onFocusedRef = useRef(onFocusedChange);
  const onRoomRef = useRef(onRoomChange);

  const [hoveredTitle, setHoveredTitle] = useState<string | null>(null);

  const scrollTRef = useRef(0);
  const targetScrollTRef = useRef<number | null>(0);
  const freeRoamRef = useRef(false);

  const glideTargetRef = useRef<{
    pos: THREE.Vector3;
    yaw: number;
    pitch: number;
    artwork: Artwork | null;
  } | null>(null);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    onInspectRef.current = onInspectArtwork;
    onFocusedRef.current = onFocusedChange;
    onRoomRef.current = onRoomChange;
  }, [onInspectArtwork, onFocusedChange, onRoomChange]);

  // "Cruzar el umbral →" walks smoothly from patio (t=0) into vestibule facing straight at Painting 01 (t=0.132)
  useEffect(() => {
    if (enterTrigger === 0) return;
    freeRoamRef.current = false;
    glideTargetRef.current = null;
    targetScrollTRef.current = 0.132;
    setHoveredTitle(null);
  }, [enterTrigger]);

  // Return smoothly to exterior patio (t=0)
  useEffect(() => {
    if (patioTrigger === 0) return;
    freeRoamRef.current = false;
    glideTargetRef.current = null;
    targetScrollTRef.current = 0;
    setHoveredTitle(null);
  }, [patioTrigger]);

  useEffect(() => {
    if (!focusArtworkId) return;
    const placement = PLACEMENTS.find((p) => p.artwork.id === focusArtworkId);
    if (!placement) return;
    freeRoamRef.current = true;
    targetScrollTRef.current = null;
    glideTargetRef.current = {
      pos: new THREE.Vector3(...placement.viewPos),
      yaw: placement.viewYaw,
      pitch: 0.03,
      artwork: placement.artwork,
    };
    onFocusedRef.current(placement.artwork);
  }, [focusArtworkId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#2a221c");
    scene.fog = new THREE.FogExp2("#28201a", 0.0085);

    const camera = new THREE.PerspectiveCamera(
      47,
      container.clientWidth / container.clientHeight,
      0.1,
      120
    );
    camera.position.copy(WALK_PATH.getPoint(0));
    camera.rotation.order = "YXZ";

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // WebGL2 MSAA 4x post-processing render target for razor-sharp mullions, louvers & frame edges
    const composerRT = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(container.clientWidth * dpr)),
      Math.max(1, Math.floor(container.clientHeight * dpr)),
      {
        type: THREE.HalfFloatType,
        samples: 4,
      }
    );
    const composer = new EffectComposer(renderer, composerRT);
    composer.setPixelRatio(dpr);
    composer.setSize(container.clientWidth, container.clientHeight);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.22,
      0.65,
      0.86
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.48;

    const wallBaked = createBakedWallTexture();
    wallBaked.map.repeat.set(6, 1);
    wallBaked.bump.repeat.set(6, 1);

    const wallMat = new THREE.MeshStandardMaterial({
      map: wallBaked.map,
      bumpMap: wallBaked.bump,
      bumpScale: 0.014,
      roughness: 0.85,
      metalness: 0.02,
    });

    const ceilingMat = new THREE.MeshStandardMaterial({
      color: "#b4a490",
      roughness: 0.9,
    });

    const charredWoodMat = new THREE.MeshStandardMaterial({
      color: "#1e1915",
      roughness: 0.72,
      metalness: 0.08,
    });

    const basaltMat = new THREE.MeshStandardMaterial({
      color: "#2b2a28",
      roughness: 0.42,
      metalness: 0.14,
    });

    const waterMat = new THREE.MeshStandardMaterial({
      color: "#151615",
      roughness: 0.06,
      metalness: 0.85,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: "#d4b472",
      roughness: 0.25,
      metalness: 0.88,
    });

    const frameMat = new THREE.MeshStandardMaterial({
      color: "#1a1613",
      roughness: 0.36,
      metalness: 0.28,
    });

    const matBoardMat = new THREE.MeshStandardMaterial({
      color: "#ded6c9",
      roughness: 0.96,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: "#e8dfd5",
      transparent: true,
      opacity: 0.18,
      roughness: 0.05,
      metalness: 0.1,
    });

    // Group procedural architecture so a baked .glb replaces it cleanly
    const proceduralGroup = new THREE.Group();
    scene.add(proceduralGroup);

    // Real-time planar Reflector trimmed to the EXACT interior L-footprint (FrontHall + Main Corridor)
    // Stays active underneath the semi-translucent Cycles-baked honed limestone floor for dynamic reflections!
    const interiorReflector = new Reflector(
      new THREE.ShapeGeometry(createInteriorFloorShape()),
      {
        clipBias: 0.003,
        textureWidth: Math.min(1536, Math.floor(container.clientWidth * dpr)),
        textureHeight: Math.min(1536, Math.floor(container.clientHeight * dpr)),
        color: 0x9b8c7a,
        multisample: 4,
      }
    );
    interiorReflector.rotation.x = -Math.PI / 2;
    interiorReflector.position.set(0, -0.002, 0);
    scene.add(interiorReflector);

    // Real-time Obsidian Exterior Water Mirror Reflector (reflects pink sakura trees, facade, golden sky & interior glow!)
    const exteriorWaterReflector = new Reflector(
      createExteriorPoolsGeometry(),
      {
        clipBias: 0.003,
        textureWidth: Math.min(1280, Math.floor(container.clientWidth * dpr)),
        textureHeight: Math.min(1280, Math.floor(container.clientHeight * dpr)),
        color: 0x524b42,
        multisample: 4,
      }
    );
    exteriorWaterReflector.rotation.x = -Math.PI / 2;
    exteriorWaterReflector.position.set(0, -0.056, 5.75);
    scene.add(exteriorWaterReflector);

    const waterGlazeTex = createWaterGlazeTexture();
    waterGlazeTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const waterGlazeOverlay = new THREE.Mesh(
      createExteriorPoolsGeometry(),
      new THREE.MeshBasicMaterial({
        map: waterGlazeTex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    waterGlazeOverlay.rotation.x = -Math.PI / 2;
    waterGlazeOverlay.position.set(0, -0.051, 5.75);
    scene.add(waterGlazeOverlay);

    // Live Wet-Stone Planar Reflector directly beneath Patio_Walkway_* so rain-damp flagstones reflect the glowing doorway & sky!
    const walkwayReflector = new Reflector(
      new THREE.ShapeGeometry(createWalkwayReflectorShape()),
      {
        clipBias: 0.003,
        textureWidth: Math.min(896, Math.floor(container.clientWidth)),
        textureHeight: Math.min(896, Math.floor(container.clientHeight)),
        color: 0x38322c,
        multisample: 4,
      }
    );
    walkwayReflector.rotation.x = -Math.PI / 2;
    walkwayReflector.position.set(0, -0.014, 0);
    scene.add(walkwayReflector);

    const floorOverlay = new THREE.Mesh(
      new THREE.ShapeGeometry(createInteriorFloorShape()),
      new THREE.MeshStandardMaterial({
        map: createHonedStoneFloorTexture(),
        roughness: 0.26,
        metalness: 0.08,
        transparent: true,
        opacity: 0.76,
      })
    );
    floorOverlay.rotation.x = -Math.PI / 2;
    floorOverlay.position.set(0, 0.002, 0);
    floorOverlay.receiveShadow = true;
    proceduralGroup.add(floorOverlay);

    // --- EXTERIOR PATIO (z = 0 -> +12) matching 6ab12de0.jpeg ---
    const patioWalkway = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.08, 12),
      basaltMat
    );
    patioWalkway.position.set(0, -0.02, 6);
    proceduralGroup.add(patioWalkway);

    // Flanking basalt water mirrors
    const waterL = new THREE.Mesh(new THREE.PlaneGeometry(8, 12), waterMat);
    waterL.rotation.x = -Math.PI / 2;
    waterL.position.set(-6.6, -0.05, 6);
    proceduralGroup.add(waterL);

    const waterR = waterL.clone();
    waterR.position.x = 6.6;
    proceduralGroup.add(waterR);

    // Entrance concrete pillars + overhanging charred-wood roof canopy
    const pillarL = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, HALL_H, 0.7),
      wallMat
    );
    pillarL.position.set(-2.35, HALL_H / 2, 0);
    proceduralGroup.add(pillarL);

    const pillarR = pillarL.clone();
    pillarR.position.x = 2.35;
    proceduralGroup.add(pillarR);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.65, 3.6),
      charredWoodMat
    );
    canopy.position.set(0, HALL_H + 0.1, 0.8);
    proceduralGroup.add(canopy);

    // Open glass pivot doors (angled inward)
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 3.8, 1.45), glassMat);
    doorL.position.set(-1.82, 1.9, -0.72);
    proceduralGroup.add(doorL);
    const doorR = doorL.clone();
    doorR.position.x = 1.82;
    proceduralGroup.add(doorR);

    // Left facade: FLOOR-TO-CEILING GLASS WINDOW WALL (matching 6ab12de0.jpeg!)
    // Allows seeing the Left Wing paintings directly from the exterior patio
    const leftGlassWall = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, HALL_H - 0.5),
      glassMat
    );
    leftGlassWall.position.set(-6.2, (HALL_H - 0.5) / 2, 0);
    proceduralGroup.add(leftGlassWall);

    // Black-steel vertical window mullions on the left glass facade
    [-9.6, -7.2, -4.8, -2.8].forEach((mx) => {
      const mullion = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, HALL_H - 0.4, 0.14),
        charredWoodMat
      );
      mullion.position.set(mx, (HALL_H - 0.4) / 2, 0);
      proceduralGroup.add(mullion);
    });

    // Right facade: solid Shou Sugi Ban charred-wood wall (matching 6ab12de0.jpeg)
    const facadeR = new THREE.Mesh(
      new THREE.BoxGeometry(15.0, HALL_H, 0.35),
      charredWoodMat
    );
    facadeR.position.set(10.0, HALL_H / 2, 0);
    proceduralGroup.add(facadeR);

    // --- VESTIBULE (z = 0 -> -8.5, x = -5.5 -> +5.5) ---
    const vestCeiling = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 36),
      ceilingMat
    );
    vestCeiling.rotation.x = Math.PI / 2;
    vestCeiling.position.set(5.5, HALL_H, -17.5);
    proceduralGroup.add(vestCeiling);

    // Vestibule Left Wall (x = -5.5, z = 0 -> -8.5)
    const vestLeftWall = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, HALL_H),
      wallMat
    );
    vestLeftWall.rotation.y = Math.PI / 2;
    vestLeftWall.position.set(-5.5, HALL_H / 2, -4.25);
    proceduralGroup.add(vestLeftWall);

    // Focal Vestibule Wall STRAIGHT AHEAD (z = -8.5, x = -5.5 -> +5.5) — holds Painting 01!
    const focalVestWall = new THREE.Mesh(
      new THREE.BoxGeometry(11.0, HALL_H, 0.3),
      wallMat
    );
    focalVestWall.position.set(0, HALL_H / 2, -8.6);
    proceduralGroup.add(focalVestWall);

    // --- INNER L-TURN GALLERY WING (x = +5.5 -> +16.5, z = 0 -> -34) ---
    // Inner Wing West Wall (starts at z = -8.5 -> -34 so there is an open archway from vestibule!)
    const wingWestWall = new THREE.Mesh(
      new THREE.PlaneGeometry(25.5, HALL_H),
      wallMat
    );
    wingWestWall.rotation.y = Math.PI / 2;
    wingWestWall.position.set(5.5, HALL_H / 2, -21.25);
    proceduralGroup.add(wingWestWall);

    // Inner Wing East Wall (x = +16.5, z = 0 -> -34)
    const wingEastWall = new THREE.Mesh(
      new THREE.PlaneGeometry(34, HALL_H),
      wallMat
    );
    wingEastWall.rotation.y = -Math.PI / 2;
    wingEastWall.position.set(16.5, HALL_H / 2, -17);
    proceduralGroup.add(wingEastWall);

    // Inner Wing Far North Focal Wall (z = -34, x = +5.5 -> +16.5)
    const wingFarWall = new THREE.Mesh(
      new THREE.PlaneGeometry(11.0, HALL_H),
      wallMat
    );
    wingFarWall.position.set(11.0, HALL_H / 2, -34);
    proceduralGroup.add(wingFarWall);

    // Sunset sky backdrop behind exterior patio
    const textureLoader = new THREE.TextureLoader();
    const patioTex = textureLoader.load(TOUR_MEDIA.entranceImage);
    patioTex.colorSpace = THREE.SRGBColorSpace;
    const skyBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(28, 14),
      new THREE.MeshBasicMaterial({ map: patioTex })
    );
    skyBackdrop.rotation.y = Math.PI;
    skyBackdrop.position.set(0, 4.0, 14);
    proceduralGroup.add(skyBackdrop);

    // Fake additive spotlight wash for procedural fallback (disabled once baked Cycles .glb loads)
    const washTex = createLightWashTexture();
    const washMat = new THREE.MeshBasicMaterial({
      map: washTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.72,
    });

    // Warm Architectural Lighting (kept balanced; dimmed automatically when Cycles-baked .glb loads)
    const ambientLight = new THREE.AmbientLight("#f6ead8", 0.56);
    scene.add(ambientLight);
    const hemiLight = new THREE.HemisphereLight("#ffeed4", "#4a3f34", 0.62);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight("#ffd49e", 1.25);
    sunLight.position.set(-12.0, 6.2, 16.0);
    sunLight.target.position.set(0, 0.2, 4.0);
    scene.add(sunLight);
    scene.add(sunLight.target);

    const lightPositions: Array<[number, number, number]> = [
      [-5.5, 3.6, -4.5],
      [-0.5, 3.6, -4.5],
      [-4.5, 3.6, -12.5],
      [3.8, 3.6, -13.5],
      [9.0, 3.6, -13.5],
      [5.5, 3.6, -27.5],
    ];
    const pointLights: THREE.PointLight[] = [];
    lightPositions.forEach(([lx, ly, lz]) => {
      const pt = new THREE.PointLight("#ffdfb3", 9.0, 18, 1.5);
      pt.position.set(lx, ly, lz);
      scene.add(pt);
      pointLights.push(pt);
    });

    // --- AUTOMATIC DRACO-ENABLED .GLB LOADER (public/models/gallery.glb or drag-and-drop) ---
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("/draco/");
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    // Photorealistic PBR Wet Basalt Flagstone material for live exterior walkway
    const maxAnisoInit = renderer.capabilities.getMaxAnisotropy();
    const flagAlbedo = textureLoader.load("/textures/wet_flagstone_albedo.webp");
    flagAlbedo.colorSpace = THREE.SRGBColorSpace;
    flagAlbedo.wrapS = THREE.RepeatWrapping;
    flagAlbedo.wrapT = THREE.RepeatWrapping;
    flagAlbedo.anisotropy = maxAnisoInit;

    const flagNormal = textureLoader.load("/textures/wet_flagstone_normal.webp");
    flagNormal.wrapS = THREE.RepeatWrapping;
    flagNormal.wrapT = THREE.RepeatWrapping;
    flagNormal.anisotropy = maxAnisoInit;

    const flagRough = textureLoader.load("/textures/wet_flagstone_roughness.webp");
    flagRough.wrapS = THREE.RepeatWrapping;
    flagRough.wrapT = THREE.RepeatWrapping;
    flagRough.anisotropy = maxAnisoInit;

    const sakuraTex = textureLoader.load("/textures/sakura_cluster.webp");
    sakuraTex.colorSpace = THREE.SRGBColorSpace;
    sakuraTex.anisotropy = maxAnisoInit;

    const sakuraBlossomLiveMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#fff4ee"),
      map: sakuraTex,
      alphaTest: 0.3,
      transparent: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });

    const wetFlagstoneLiveMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#212326"),
      map: flagAlbedo,
      normalMap: flagNormal,
      normalScale: new THREE.Vector2(1.85, 1.85),
      roughnessMap: flagRough,
      roughness: 0.54,
      metalness: 0.06,
      clearcoat: 0.55,
      clearcoatRoughnessMap: flagRough,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.24,
      transparent: true,
      opacity: 0.83,
      depthWrite: true,
    });

    const architecturalGlassLiveMat = new THREE.MeshPhysicalMaterial({
      color: "#dfd4c8",
      transparent: true,
      opacity: 0.16,
      roughness: 0.035,
      metalness: 0.06,
      reflectivity: 0.96,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.65,
      depthWrite: false,
    });

    let customModel: THREE.Object3D | null = null;
    const loadBakedModel = (url: string) => {
      gltfLoader.load(
        url,
        (gltf) => {
          if (customModel) scene.remove(customModel);
          customModel = gltf.scene;
          const maxAniso = renderer.capabilities.getMaxAnisotropy();
          customModel.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              mesh.receiveShadow = true;
              const lname = mesh.name.toLowerCase();

              // Hide static GLB water slabs; live exteriorWaterReflector + ripple/petal glaze renders them!
              if (lname.includes("water_upper") || lname.includes("water_lower")) {
                mesh.visible = false;
                return;
              }

              // Bind live PBR Wet Basalt Flagstones + real-time specular puddle reflections onto the walkway!
              if (lname.includes("patio_walkway")) {
                mesh.material = wetFlagstoneLiveMat;
                return;
              }

              // Bind guaranteed backlit chroma-keyed sakura blossoms material directly!
              if (lname.includes("blossoms")) {
                mesh.material = sakuraBlossomLiveMat;
                mesh.visible = true;
                return;
              }

              // Upgrade architectural curtain wall & pivot door glazing with crisp Fresnel reflection
              if (lname.includes("glass_")) {
                mesh.material = architecturalGlassLiveMat;
                return;
              }

              const mats = Array.isArray(mesh.material)
                ? mesh.material
                : [mesh.material];
              mats.forEach((mat) => {
                if (!mat) return;
                // Preserve exact Cycles AgX lightmaps without double tone-mapping
                if (mat instanceof THREE.MeshBasicMaterial) {
                  mat.toneMapped = false;
                  if (mat.map) mat.map.anisotropy = maxAniso;
                  if (lname.includes("skydome")) {
                    mat.fog = false;
                  }
                  // Hybrid honed limestone floor: 78% Cycles RTX baked GI + 22% live planar reflections!
                  if (lname.includes("interior_floor") || lname.includes("floor_fronthall")) {
                    mat.transparent = true;
                    mat.opacity = 0.78;
                    mat.depthWrite = true;
                    mat.side = THREE.FrontSide;
                    mat.needsUpdate = true;
                  }
                }
                // Crisp chroma-keyed backlit sakura cherry blossoms (warm glow, zero dark cutout mud!)
                if (mat.name.toLowerCase().includes("sakura")) {
                  mat.alphaTest = 0.34;
                  mat.transparent = false;
                  mat.side = THREE.DoubleSide;
                  if (mat instanceof THREE.MeshStandardMaterial) {
                    mat.roughness = 0.82;
                    mat.emissiveIntensity = 0.72;
                  }
                  mat.needsUpdate = true;
                }
              });
            }
          });
          scene.add(customModel);
          proceduralGroup.visible = false;
          washMat.opacity = 0;
          washMat.visible = false;
          scene.fog = new THREE.FogExp2("#382c22", 0.0016);
          bloomPass.strength = 0.04;
          bloomPass.threshold = 0.98;
          // Calibrate real-time lights: warm golden exterior sun for wet flagstones + gentle interior fill for frames
          ambientLight.intensity = 0.36;
          hemiLight.intensity = 0.34;
          sunLight.intensity = 1.05;
          scene.environmentIntensity = 0.28;
          pointLights.forEach((pt) => {
            pt.intensity = 1.6;
          });
        },
        undefined,
        () => {}
      );
    };

    fetch("/models/gallery.glb", { method: "HEAD" })
      .then((res) => {
        if (res.ok) loadBakedModel("/models/gallery.glb");
      })
      .catch(() => {});

    const onDragOver = (e: DragEvent) => e.preventDefault();
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer?.files?.[0];
      if (file && file.name.toLowerCase().endsWith(".glb")) {
        loadBakedModel(URL.createObjectURL(file));
      }
    };
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);

    // Hang all 16 Framed Paintings with true 3D recessed shadow-box frames, feathered shadows & readable placards
    const interactiveMeshes: THREE.Object3D[] = [];
    const disposableTextures: THREE.Texture[] = [];
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const softShadowTex = createSoftShadowTexture();
    disposableTextures.push(softShadowTex);
    const softShadowMat = new THREE.MeshBasicMaterial({
      map: softShadowTex,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });

    const placardEdgeMat = new THREE.MeshStandardMaterial({
      color: "#d4cbbd",
      roughness: 0.88,
    });

    const innerBevelMat = new THREE.MeshStandardMaterial({
      color: "#b9ae9e",
      roughness: 0.92,
    });

    PLACEMENTS.forEach((p) => {
      const group = new THREE.Group();
      group.position.set(...p.pos);
      group.rotation.y = p.rotY;

      const aspect = p.artwork.width / p.artwork.height;
      const maxDim =
        p.artwork.index === "01" ||
        p.artwork.index === "15" ||
        p.artwork.index === "16"
          ? 2.15
          : 1.72;
      let artW = maxDim;
      let artH = maxDim;
      if (aspect >= 1) artH = maxDim / aspect;
      else artW = maxDim * aspect;

      const matPad = 0.1;
      const frameBar = 0.052;
      const frameDepth = 0.086;
      const innerW = artW + matPad * 2;
      const innerH = artH + matPad * 2;
      const outerW = innerW + frameBar * 2;
      const outerH = innerH + frameBar * 2;

      // Wall plane is exactly at local z = -0.080; seat frame & placard flush with an 8mm cleat shadow gap
      const washPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(artW + 1.4, artH + 1.9),
        washMat
      );
      washPlane.position.set(0, 0.35, -0.076);
      group.add(washPlane);

      // Soft feathered ambient contact shadow right against the travertine plaster wall
      const shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(outerW + 0.24, outerH + 0.24),
        softShadowMat
      );
      shadowPlane.position.set(0.014, -0.028, -0.074);
      group.add(shadowPlane);

      // Recessed gallery backplane + archival linen mat board inside the shadow-box cavity
      const matMesh = new THREE.Mesh(
        new THREE.BoxGeometry(innerW + 0.012, innerH + 0.012, 0.024),
        matBoardMat
      );
      matMesh.position.z = -0.056;
      group.add(matMesh);

      // 4 sculpted perimeter frame rails creating a true 3D recessed shadow-box profile
      const frameCenterZ = -0.072 + frameDepth / 2;
      const topRail = new THREE.Mesh(
        new THREE.BoxGeometry(outerW, frameBar, frameDepth),
        frameMat
      );
      topRail.position.set(0, (innerH + frameBar) / 2, frameCenterZ);
      group.add(topRail);

      const botRail = new THREE.Mesh(
        new THREE.BoxGeometry(outerW, frameBar, frameDepth),
        frameMat
      );
      botRail.position.set(0, -(innerH + frameBar) / 2, frameCenterZ);
      group.add(botRail);

      const leftRail = new THREE.Mesh(
        new THREE.BoxGeometry(frameBar, innerH, frameDepth),
        frameMat
      );
      leftRail.position.set(-(innerW + frameBar) / 2, 0, frameCenterZ);
      group.add(leftRail);

      const rightRail = new THREE.Mesh(
        new THREE.BoxGeometry(frameBar, innerH, frameDepth),
        frameMat
      );
      rightRail.position.set((innerW + frameBar) / 2, 0, frameCenterZ);
      group.add(rightRail);

      // Recessed brushed-brass inner fillet lip catching subtle architectural highlights
      const lipThick = 0.011;
      const lipDepth = 0.058;
      const lipCenterZ = -0.062 + lipDepth / 2;
      const topLip = new THREE.Mesh(
        new THREE.BoxGeometry(innerW + lipThick * 2, lipThick, lipDepth),
        brassMat
      );
      topLip.position.set(0, innerH / 2 - lipThick / 2, lipCenterZ);
      group.add(topLip);

      const botLip = topLip.clone();
      botLip.position.y = -(innerH / 2 - lipThick / 2);
      group.add(botLip);

      const leftLip = new THREE.Mesh(
        new THREE.BoxGeometry(lipThick, innerH, lipDepth),
        brassMat
      );
      leftLip.position.set(-(innerW / 2 - lipThick / 2), 0, lipCenterZ);
      group.add(leftLip);

      const rightLip = leftLip.clone();
      rightLip.position.x = innerW / 2 - lipThick / 2;
      group.add(rightLip);

      // Subtle beveled mat window cutout recess around the artwork
      const bevelPad = 0.008;
      const artBackBevel = new THREE.Mesh(
        new THREE.PlaneGeometry(artW + bevelPad * 2, artH + bevelPad * 2),
        innerBevelMat
      );
      artBackBevel.position.z = -0.0435;
      group.add(artBackBevel);

      const tex = textureLoader.load(p.artwork.image);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      disposableTextures.push(tex);

      // Artwork seated cleanly inside the recessed shadow-box frame with museum anti-reflective glazing sheen
      const artMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(artW, artH),
        new THREE.MeshPhysicalMaterial({
          map: tex,
          roughness: 0.72,
          metalness: 0.01,
          clearcoat: 0.16,
          clearcoatRoughness: 0.28,
        })
      );
      artMesh.position.z = -0.041;
      artMesh.userData = { artworkId: p.artwork.id };
      group.add(artMesh);
      interactiveMeshes.push(artMesh);

      // High-DPI readable museum wall placard seated flush against the travertine wall
      const placardTex = createPlacardTexture(p.artwork, maxAniso);
      disposableTextures.push(placardTex);
      const placardFaceMat = new THREE.MeshStandardMaterial({
        map: placardTex,
        roughness: 0.84,
        metalness: 0.02,
      });
      const placard = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.145, 0.01),
        [
          placardEdgeMat,
          placardEdgeMat,
          placardEdgeMat,
          placardEdgeMat,
          placardFaceMat,
          placardEdgeMat,
        ]
      );
      placard.position.set(0, -(outerH / 2 + 0.175), -0.072);
      group.add(placard);

      scene.add(group);
    });

    // Subtle golden sunlit atmospheric dust motes drifting inside the vestibule & skylight chambers
    const dustCount = 160;
    const dustPositions = new Float32Array(dustCount * 3);
    const dustBase = new Float32Array(dustCount * 3);
    const dustPhases = new Float32Array(dustCount);
    const dustZones = [
      { minX: -2.0, maxX: 2.0, minY: 0.45, maxY: 3.7, minZ: -7.8, maxZ: -0.6 }, // Vestibule beam
      { minX: -8.0, maxX: -2.6, minY: 0.45, maxY: 3.6, minZ: -7.8, maxZ: -0.8 }, // Sala I glass light
      { minX: 2.0, maxX: 10.4, minY: 0.5, maxY: 4.0, minZ: -19.0, maxZ: -7.6 }, // Sala II skylight
      { minX: 1.0, maxX: 9.8, minY: 0.5, maxY: 4.0, minZ: -31.8, maxZ: -22.6 }, // Sala III skylight
    ];
    for (let i = 0; i < dustCount; i++) {
      const z = dustZones[i % dustZones.length];
      const px = z.minX + Math.random() * (z.maxX - z.minX);
      const py = z.minY + Math.random() * (z.maxY - z.minY);
      const pz = z.minZ + Math.random() * (z.maxZ - z.minZ);
      dustPositions[i * 3] = px;
      dustPositions[i * 3 + 1] = py;
      dustPositions[i * 3 + 2] = pz;
      dustBase[i * 3] = px;
      dustBase[i * 3 + 1] = py;
      dustBase[i * 3 + 2] = pz;
      dustPhases[i] = Math.random() * Math.PI * 2;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(dustPositions, 3)
    );
    const dustTex = createDustMoteTexture();
    disposableTextures.push(dustTex);
    const dustMat = new THREE.PointsMaterial({
      map: dustTex,
      size: 0.052,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: "#ffe4b5",
      sizeAttenuation: true,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // 2 warm canopy soffit downlight lenses visible under the exterior entrance canopy
    [-1.05, 1.05].forEach((cx) => {
      const canopyDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.034, 16),
        new THREE.MeshBasicMaterial({
          color: "#ffdfb0",
          toneMapped: false,
          side: THREE.DoubleSide,
        })
      );
      canopyDisc.rotation.x = Math.PI / 2;
      canopyDisc.position.set(cx, 4.336, 1.1);
      scene.add(canopyDisc);
    });

    // Camera Controls (Steadicam Smooth Scroll + Inertia-Damped WASD/Arrows + Wall Collisions + 360° Drag)
    let yaw = 0;
    let pitch = 0.032; // Matches exact gentle architectural framing of 6ab12de0.jpeg at t = 0
    let yawVel = 0;
    const velocity = new THREE.Vector3();
    const keys = new Set<string>();
    let isDragging = false;
    let dragDistance = 0;
    let prevX = 0;
    let prevY = 0;
    let walkTime = 0;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onWheel = (e: WheelEvent) => {
      if (!activeRef.current) return;
      setHoveredTitle(null);
      // Seamlessly resume scroll from nearest spline point if returning from WASD / free-roam!
      if (freeRoamRef.current || targetScrollTRef.current === null) {
        const nearestT = findNearestPathT(camera.position);
        scrollTRef.current = nearestT;
        targetScrollTRef.current = nearestT;
        freeRoamRef.current = false;
      }
      glideTargetRef.current = null;
      const clampedDelta = Math.max(-180, Math.min(180, e.deltaY));
      targetScrollTRef.current = Math.max(
        0,
        Math.min(1, targetScrollTRef.current + clampedDelta * 0.00012)
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!activeRef.current) return;
      isDragging = true;
      dragDistance = 0;
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activeRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (isDragging) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        dragDistance += Math.hypot(dx, dy);
        prevX = e.clientX;
        prevY = e.clientY;

        freeRoamRef.current = true;
        glideTargetRef.current = null;
        targetScrollTRef.current = null;
        yaw -= dx * 0.0032;
        pitch = Math.max(-0.42, Math.min(0.45, pitch - dy * 0.0026));
        return;
      }

      raycaster.setFromCamera(pointer, camera);
      const artHits = raycaster.intersectObjects(interactiveMeshes, false);
      if (artHits.length > 0 && artHits[0].distance < 18) {
        const artId = artHits[0].object.userData.artworkId as string;
        const found = ARTWORKS.find((a) => a.id === artId);
        setHoveredTitle(found ? `${found.index} · ${found.title}` : null);
        renderer.domElement.style.cursor = "pointer";
      } else {
        setHoveredTitle(null);
        renderer.domElement.style.cursor = "grab";
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!activeRef.current) return;
      const wasClick = isDragging && dragDistance < 8;
      isDragging = false;
      if (!wasClick) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const artHits = raycaster.intersectObjects(interactiveMeshes, false);
      if (artHits.length > 0) {
        const artId = artHits[0].object.userData.artworkId as string;
        const placement = PLACEMENTS.find((p) => p.artwork.id === artId);
        if (placement) {
          const distToView = camera.position.distanceTo(
            new THREE.Vector3(...placement.viewPos)
          );
          if (distToView < 1.5) {
            onInspectRef.current(placement.artwork);
          } else {
            freeRoamRef.current = true;
            targetScrollTRef.current = null;
            glideTargetRef.current = {
              pos: new THREE.Vector3(...placement.viewPos),
              yaw: placement.viewYaw,
              pitch: 0.03,
              artwork: placement.artwork,
            };
            onFocusedRef.current(placement.artwork);
          }
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!activeRef.current) return;
      const navKeys = [
        "KeyW",
        "KeyA",
        "KeyS",
        "KeyD",
        "KeyQ",
        "KeyE",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "ShiftLeft",
        "ShiftRight",
      ];
      if (navKeys.includes(e.code)) {
        if (e.code.startsWith("Arrow")) e.preventDefault();
        keys.add(e.code);
        if (!e.code.startsWith("Shift")) {
          freeRoamRef.current = true;
          glideTargetRef.current = null;
          targetScrollTRef.current = null;
          setHoveredTitle(null);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onBlur = () => {
      keys.clear();
      isDragging = false;
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };

    const dom = renderer.domElement;
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const clock = new THREE.Clock();
    let lastRoom = "";

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (activeRef.current) {
        if (!freeRoamRef.current && targetScrollTRef.current !== null) {
          // Steadicam frame-rate-independent smooth scroll along patio -> vestibule -> left room -> corridor
          const smoothT = 1 - Math.exp(-5.5 * dt);
          scrollTRef.current +=
            (targetScrollTRef.current - scrollTRef.current) * smoothT;
          const t = Math.max(0, Math.min(0.999, scrollTRef.current));
          const pos = WALK_PATH.getPoint(t);
          const lookAtPt = WALK_PATH.getPoint(Math.min(1, t + 0.045));

          camera.position.lerp(pos, 1 - Math.exp(-9.0 * dt));
          const dx = lookAtPt.x - pos.x;
          const dz = lookAtPt.z - pos.z;
          const targetYaw = Math.atan2(-dx, -dz);
          const heroPitch = t < 0.08 ? 0.032 * (1 - t / 0.08) : 0;
          yaw = lerpAngle(yaw, targetYaw, 1 - Math.exp(-6.8 * dt));
          pitch += (heroPitch - pitch) * (1 - Math.exp(-6.8 * dt));
          velocity.multiplyScalar(Math.exp(-10 * dt));
          yawVel = 0;
        } else if (glideTargetRef.current) {
          const target = glideTargetRef.current;
          camera.position.lerp(target.pos, 1 - Math.exp(-4.5 * dt));
          yaw = lerpAngle(yaw, target.yaw, 1 - Math.exp(-5.2 * dt));
          pitch += (target.pitch - pitch) * (1 - Math.exp(-5.2 * dt));
          velocity.set(0, 0, 0);
          yawVel = 0;
          let diff = ((target.yaw - yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
          if (diff < -Math.PI) diff += Math.PI * 2;
          if (
            camera.position.distanceTo(target.pos) < 0.04 &&
            Math.abs(diff) < 0.02
          ) {
            glideTargetRef.current = null;
          }
        } else {
          // Smooth inertia-damped WASD + Arrow keys movement with architectural wall-sliding collisions
          const isSprint = keys.has("ShiftLeft") || keys.has("ShiftRight");
          const maxSpeed = isSprint ? 5.8 : 3.8;
          const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
          const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
          const desired = new THREE.Vector3();

          if (keys.has("KeyW") || keys.has("ArrowUp")) desired.add(forward);
          if (keys.has("KeyS") || keys.has("ArrowDown")) desired.sub(forward);
          if (keys.has("KeyD")) desired.add(right);
          if (keys.has("KeyA")) desired.sub(right);

          if (desired.lengthSq() > 0) {
            desired.normalize().multiplyScalar(maxSpeed);
          }

          // Smooth acceleration & deceleration inertia
          const accel = desired.lengthSq() > 0 ? 10.5 : 8.5;
          velocity.lerp(desired, 1 - Math.exp(-accel * dt));

          // Smooth keyboard yaw rotation (ArrowLeft/ArrowRight or Q/E)
          let targetYawVel = 0;
          if (keys.has("ArrowLeft") || keys.has("KeyQ")) targetYawVel += 1.65;
          if (keys.has("ArrowRight") || keys.has("KeyE")) targetYawVel -= 1.65;
          yawVel += (targetYawVel - yawVel) * (1 - Math.exp(-11 * dt));
          yaw += yawVel * dt;

          const speedNow = velocity.length();
          if (speedNow > 0.01) {
            const cx = camera.position.x;
            const cz = camera.position.z;
            const nx = cx + velocity.x * dt;
            const nz = cz + velocity.z * dt;

            if (isWalkable(nx, nz)) {
              camera.position.x = nx;
              camera.position.z = nz;
            } else if (isWalkable(nx, cz)) {
              camera.position.x = nx;
              velocity.z = 0;
            } else if (isWalkable(cx, nz)) {
              camera.position.z = nz;
              velocity.x = 0;
            } else {
              velocity.multiplyScalar(0.5);
            }

            walkTime += dt * (4.5 + speedNow * 0.85);
            const bobAmp = Math.min(0.018, speedNow * 0.0042);
            camera.position.y = EYE_HEIGHT + Math.sin(walkTime) * bobAmp;
          } else {
            camera.position.y +=
              (EYE_HEIGHT - camera.position.y) * (1 - Math.exp(-7 * dt));
          }
        }

        const isExterior = camera.position.z > 1.2;
        const room = isExterior
          ? "El patio exterior"
          : camera.position.z < -20.8
          ? "Sala III — Cubismo y Oro"
          : camera.position.x < -2.3 ||
            (camera.position.x < 1.0 && camera.position.z < -8.6)
          ? "Sala I — Grafito"
          : camera.position.x < 1.6 && camera.position.z >= -8.6
          ? "El vestíbulo"
          : "Sala II — Claroscuro y Color";

        if (room !== lastRoom) {
          lastRoom = room;
          onRoomRef.current(room, isExterior);
        }
      }

      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      // Optimize exterior reflectors: active in patio & vestibule doorway, paused deep inside for peak FPS
      const showExteriorReflections = camera.position.z > -4.5;
      exteriorWaterReflector.visible = showExteriorReflections;
      walkwayReflector.visible = showExteriorReflections;
      if (customModel) {
        // Rich golden sun glints on wet stones outside; calm calibrated interior light for artwork frames inside
        const extMix = Math.max(0, Math.min(1, (camera.position.z + 2.0) / 6.0));
        sunLight.intensity = 0.24 + extMix * 0.58;
      }

      // Gentle obsidian water surface drift & sunlit dust motes
      const elapsed = clock.elapsedTime;
      waterGlazeTex.offset.x = Math.sin(elapsed * 0.06) * 0.012;
      waterGlazeTex.offset.y = elapsed * 0.0025;

      const posAttr = dustGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        const ph = dustPhases[i];
        posAttr.setXYZ(
          i,
          dustBase[i * 3] + Math.sin(elapsed * 0.22 + ph) * 0.18,
          dustBase[i * 3 + 1] + Math.cos(elapsed * 0.17 + ph * 1.3) * 0.14,
          dustBase[i * 3 + 2] + Math.sin(elapsed * 0.19 + ph * 0.7) * 0.18
        );
      }
      posAttr.needsUpdate = true;

      composer.render();
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
      disposableTextures.forEach((t) => t.dispose());
      flagAlbedo.dispose();
      flagNormal.dispose();
      flagRough.dispose();
      sakuraTex.dispose();
      sakuraBlossomLiveMat.dispose();
      waterGlazeTex.dispose();
      wetFlagstoneLiveMat.dispose();
      architecturalGlassLiveMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      interiorReflector.dispose();
      exteriorWaterReflector.dispose();
      walkwayReflector.dispose();
      composerRT.dispose();
      dracoLoader.dispose();
      envTex.dispose();
      pmrem.dispose();
      composer.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#1e1914]">
      <div ref={mountRef} className="h-full w-full" />

      {active && hoveredTitle && (
        <div className="pointer-events-none fixed left-1/2 top-24 z-30 -translate-x-1/2 rounded-full border border-[#C8A96A]/50 bg-[#0E0E0D]/85 px-4 py-1.5 text-[11px] uppercase tracking-[0.18em] text-[#F4F1EA]">
          {hoveredTitle} ·{" "}
          <span className="text-[#C8A96A]">Clic para acercarse</span>
        </div>
      )}
    </div>
  );
}
