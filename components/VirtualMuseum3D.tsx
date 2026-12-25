"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ARTWORKS, TOUR_MEDIA, type Artwork } from "@/data/artworks";

interface PaintingPlacement {
  artwork: Artwork;
  pos: [number, number, number];
  rotY: number;
  viewPos: [number, number, number];
  viewYaw: number;
}

const EYE_HEIGHT = 1.66;
const HALL_HALF_W = 7.2;
const HALL_DEPTH = 34;
const HALL_H = 4.5;

function buildPlacements(): PaintingPlacement[] {
  const specs: Array<{
    pos: [number, number, number];
    rotY: number;
    normal: [number, number, number];
  }> = [
    // 01-05: West (Left) Wall
    { pos: [-7.12, 1.82, -5.2], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [-7.12, 1.82, -10.7], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [-7.12, 1.82, -16.2], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [-7.12, 1.82, -21.7], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [-7.12, 1.82, -27.2], rotY: Math.PI / 2, normal: [1, 0, 0] },
    // 06-08: Central Architectural Partition (West face)
    { pos: [-0.36, 1.82, -11.5], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [-0.36, 1.82, -17.0], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [-0.36, 1.82, -22.5], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    // 09-11: Central Architectural Partition (East face)
    { pos: [0.36, 1.82, -22.5], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [0.36, 1.82, -17.0], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [0.36, 1.82, -11.5], rotY: Math.PI / 2, normal: [1, 0, 0] },
    // 12-14: East (Right) Wall
    { pos: [7.12, 1.82, -26.2], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [7.12, 1.82, -17.0], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [7.12, 1.82, -7.8], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    // 15-16: Far North Focal Wall
    { pos: [-3.1, 1.88, -33.92], rotY: 0, normal: [0, 0, 1] },
    { pos: [3.1, 1.88, -33.92], rotY: 0, normal: [0, 0, 1] },
  ];

  return ARTWORKS.map((artwork, i) => {
    const s = specs[i];
    const dist = 2.65;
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
 * Generates realistic troweled Venetian plaster / warm travertine textures
 * matching the sunlit interior visible through the doors of 6ab12de0.jpeg.
 */
function createPlasterTexture(
  baseRgb: [number, number, number],
  variation: number,
  seams = false
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = size;
  b.height = size;
  const bCtx = b.getContext("2d")!;

  ctx.fillStyle = `rgb(${baseRgb[0]},${baseRgb[1]},${baseRgb[2]})`;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "rgb(128,128,128)";
  bCtx.fillRect(0, 0, size, size);

  // Soft cloudy mineral patches (troweled plaster / honed stone)
  for (let i = 0; i < 140; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 28 + Math.random() * 90;
    const delta = (Math.random() - 0.5) * variation;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const rr = Math.min(255, Math.max(0, Math.round(baseRgb[0] + delta)));
    const gg = Math.min(255, Math.max(0, Math.round(baseRgb[1] + delta * 0.95)));
    const bb = Math.min(255, Math.max(0, Math.round(baseRgb[2] + delta * 0.85)));
    g.addColorStop(0, `rgba(${rr},${gg},${bb},0.22)`);
    g.addColorStop(1, `rgba(${rr},${gg},${bb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    const bv = Math.min(255, Math.max(0, Math.round(128 + delta * 1.4)));
    const bg = bCtx.createRadialGradient(x, y, 2, x, y, r);
    bg.addColorStop(0, `rgba(${bv},${bv},${bv},0.25)`);
    bg.addColorStop(1, `rgba(${bv},${bv},${bv},0)`);
    bCtx.fillStyle = bg;
    bCtx.fillRect(0, 0, size, size);
  }

  // Fine mineral grain
  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 9;
    d[i] = Math.min(255, Math.max(0, d[i] + n));
    d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + n));
    d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + n));
  }
  ctx.putImageData(imgData, 0, 0);

  if (seams) {
    ctx.strokeStyle = "rgba(65, 55, 45, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.75, 0.75, size - 1.5, size - 1.5);
    bCtx.strokeStyle = "rgba(80, 80, 80, 0.4)";
    bCtx.lineWidth = 2;
    bCtx.strokeRect(1, 1, size - 2, size - 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;

  return { map, bump };
}

/**
 * Soft warm museum spotlight wall-wash decal texture.
 */
function createLightWashTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(128, 70, 12, 128, 220, 240);
  grad.addColorStop(0, "rgba(255, 236, 198, 0.52)");
  grad.addColorStop(0.35, "rgba(255, 224, 175, 0.22)");
  grad.addColorStop(0.75, "rgba(255, 212, 158, 0.06)");
  grad.addColorStop(1, "rgba(255, 212, 158, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface VirtualMuseum3DProps {
  active: boolean;
  focusArtworkId: string | null;
  onInspectArtwork: (artwork: Artwork) => void;
  onFocusedChange: (artwork: Artwork | null) => void;
  onRoomChange: (roomLabel: string) => void;
}

export function VirtualMuseum3D({
  active,
  focusArtworkId,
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

  useEffect(() => {
    if (!focusArtworkId) return;
    const placement = PLACEMENTS.find((p) => p.artwork.id === focusArtworkId);
    if (!placement) return;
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
    scene.background = new THREE.Color("#2b241d");
    scene.fog = new THREE.FogExp2("#26201a", 0.011);

    const camera = new THREE.PerspectiveCamera(
      56,
      container.clientWidth / container.clientHeight,
      0.1,
      90
    );
    camera.position.set(0, EYE_HEIGHT, -2.6);
    camera.rotation.order = "YXZ";

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Photorealistic IBL Environment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.42;

    // Warm architectural textures matching 6ab12de0.jpeg
    const wallPlaster = createPlasterTexture([198, 184, 165], 24, false);
    wallPlaster.map.repeat.set(7, 2);
    wallPlaster.bump.repeat.set(7, 2);

    const floorStone = createPlasterTexture([132, 120, 106], 20, true);
    floorStone.map.repeat.set(9, 20);
    floorStone.bump.repeat.set(9, 20);

    const ceilingPlaster = createPlasterTexture([176, 162, 144], 16, false);
    ceilingPlaster.map.repeat.set(6, 14);

    const floorMat = new THREE.MeshStandardMaterial({
      map: floorStone.map,
      bumpMap: floorStone.bump,
      bumpScale: 0.006,
      roughness: 0.24,
      metalness: 0.08,
    });

    const wallMat = new THREE.MeshStandardMaterial({
      map: wallPlaster.map,
      bumpMap: wallPlaster.bump,
      bumpScale: 0.012,
      roughness: 0.84,
      metalness: 0.02,
    });

    const ceilingMat = new THREE.MeshStandardMaterial({
      map: ceilingPlaster.map,
      roughness: 0.9,
      metalness: 0.02,
    });

    const charredWoodMat = new THREE.MeshStandardMaterial({
      color: "#221d18",
      roughness: 0.72,
      metalness: 0.08,
    });

    const bronzeMat = new THREE.MeshStandardMaterial({
      color: "#2b251e",
      roughness: 0.35,
      metalness: 0.78,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: "#c8a96a",
      roughness: 0.28,
      metalness: 0.85,
    });

    const frameMat = new THREE.MeshStandardMaterial({
      color: "#1b1815",
      roughness: 0.38,
      metalness: 0.25,
    });

    const matBoardMat = new THREE.MeshStandardMaterial({
      color: "#f2ede4",
      roughness: 0.92,
    });

    const bulbMat = new THREE.MeshBasicMaterial({ color: "#fff3db" });

    // Floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_HALF_W * 2, HALL_DEPTH),
      floorMat
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -HALL_DEPTH / 2);
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle dark architectural baseboard trim
    const baseboardGeo = new THREE.BoxGeometry(0.06, 0.11, HALL_DEPTH);
    const leftBase = new THREE.Mesh(baseboardGeo, charredWoodMat);
    leftBase.position.set(-HALL_HALF_W + 0.03, 0.055, -HALL_DEPTH / 2);
    scene.add(leftBase);
    const rightBase = leftBase.clone();
    rightBase.position.x = HALL_HALF_W - 0.03;
    scene.add(rightBase);

    // Ceiling
    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_HALF_W * 2, HALL_DEPTH),
      ceilingMat
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, HALL_H, -HALL_DEPTH / 2);
    scene.add(ceiling);

    // Recessed architectural track-lighting rails (just like inside 6ab12de0.jpeg)
    [-5.4, -1.9, 1.9, 5.4].forEach((tx) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.06, HALL_DEPTH - 2),
        bronzeMat
      );
      rail.position.set(tx, HALL_H - 0.03, -HALL_DEPTH / 2);
      scene.add(rail);

      for (let tz = -3.5; tz >= -31.5; tz -= 3.5) {
        const canister = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.065, 0.16, 12),
          bronzeMat
        );
        canister.position.set(tx, HALL_H - 0.12, tz);
        scene.add(canister);

        const bulb = new THREE.Mesh(
          new THREE.CircleGeometry(0.045, 12),
          bulbMat
        );
        bulb.rotation.x = Math.PI / 2;
        bulb.position.set(tx, HALL_H - 0.205, tz);
        scene.add(bulb);
      }
    });

    // Perimeter Warm Plaster Walls
    const leftWall = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_DEPTH, HALL_H),
      wallMat
    );
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-HALL_HALF_W, HALL_H / 2, -HALL_DEPTH / 2);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_DEPTH, HALL_H),
      wallMat
    );
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(HALL_HALF_W, HALL_H / 2, -HALL_DEPTH / 2);
    rightWall.receiveShadow = true;
    scene.add(rightWall);

    const farWall = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_HALF_W * 2, HALL_H),
      wallMat
    );
    farWall.position.set(0, HALL_H / 2, -HALL_DEPTH);
    farWall.receiveShadow = true;
    scene.add(farWall);

    // Entrance Wall (Z = 0): Board-formed concrete pillars + glass pivot doors + outdoor sunset courtyard
    const pillarL = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, HALL_H, 0.55),
      wallMat
    );
    pillarL.position.set(-2.6, HALL_H / 2, 0);
    scene.add(pillarL);

    const pillarR = pillarL.clone();
    pillarR.position.x = 2.6;
    scene.add(pillarR);

    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(HALL_HALF_W * 2, 0.9, 0.55),
      charredWoodMat
    );
    lintel.position.set(0, HALL_H - 0.45, 0);
    scene.add(lintel);

    // Open glass pivot door frames
    const doorFrameL = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 3.6, 1.4),
      bronzeMat
    );
    doorFrameL.position.set(-1.95, 1.8, -0.7);
    scene.add(doorFrameL);
    const doorFrameR = doorFrameL.clone();
    doorFrameR.position.x = 1.95;
    scene.add(doorFrameR);

    // Exterior sunset patio backdrop visible when you look back toward the entrance
    const textureLoader = new THREE.TextureLoader();
    const patioTex = textureLoader.load(TOUR_MEDIA.entranceImage);
    patioTex.colorSpace = THREE.SRGBColorSpace;
    const patioBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 9),
      new THREE.MeshBasicMaterial({ map: patioTex })
    );
    patioBackdrop.rotation.y = Math.PI;
    patioBackdrop.position.set(0, 2.5, 2.2);
    scene.add(patioBackdrop);

    // Central Architectural Partition Wall (warm plaster)
    const partition = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 3.65, 16.5),
      wallMat
    );
    partition.position.set(0, 1.825, -17.0);
    partition.castShadow = true;
    partition.receiveShadow = true;
    scene.add(partition);

    // Minimalist Gallery Benches (warm oak / charred wood)
    const createBench = (x: number, z: number) => {
      const group = new THREE.Group();
      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.1, 0.68),
        charredWoodMat
      );
      seat.position.y = 0.44;
      seat.castShadow = true;
      seat.receiveShadow = true;
      group.add(seat);
      const legL = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.42, 0.6),
        bronzeMat
      );
      legL.position.set(-0.92, 0.21, 0);
      group.add(legL);
      const legR = legL.clone();
      legR.position.x = 0.92;
      group.add(legR);
      group.position.set(x, 0, z);
      scene.add(group);
    };
    createBench(-3.7, -17.0);
    createBench(3.7, -17.0);
    createBench(0, -29.2);

    // Warm Sunlit + Museum Track Lighting
    scene.add(new THREE.AmbientLight("#f6ead8", 0.55));
    const hemi = new THREE.HemisphereLight("#ffeed4", "#4a3f34", 0.62);
    scene.add(hemi);

    // Golden sunset light streaming through the open entrance doors
    const sunLight = new THREE.DirectionalLight("#ffd9a8", 1.15);
    sunLight.position.set(1.5, 4.2, 6.0);
    sunLight.target.position.set(0, 0.5, -12);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);
    scene.add(sunLight.target);

    // Warm gallery overhead point lights
    const lightPositions: Array<[number, number, number]> = [
      [0, 3.9, -4.5],
      [-3.8, 3.9, -10.5],
      [-3.8, 3.9, -19.5],
      [-3.8, 3.9, -28.0],
      [3.8, 3.9, -10.5],
      [3.8, 3.9, -19.5],
      [3.8, 3.9, -28.0],
      [0, 3.9, -31.0],
    ];
    lightPositions.forEach(([lx, ly, lz]) => {
      const pt = new THREE.PointLight("#ffdfb3", 8.5, 16, 1.5);
      pt.position.set(lx, ly, lz);
      scene.add(pt);
    });

    // Hang all 16 Framed Paintings with realistic wall-wash spotlights
    const washTex = createLightWashTexture();
    const washMat = new THREE.MeshBasicMaterial({
      map: washTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.72,
    });

    const interactiveMeshes: THREE.Object3D[] = [];

    PLACEMENTS.forEach((p) => {
      const group = new THREE.Group();
      group.position.set(...p.pos);
      group.rotation.y = p.rotY;

      const aspect = p.artwork.width / p.artwork.height;
      const maxDim =
        p.artwork.index === "15" || p.artwork.index === "16" ? 2.2 : 1.82;
      let artW = maxDim;
      let artH = maxDim;
      if (aspect >= 1) {
        artH = maxDim / aspect;
      } else {
        artW = maxDim * aspect;
      }

      const matPad = 0.1;
      const framePad = 0.055;

      // Soft warm gallery spotlight wash projected on the plaster wall behind/above the painting
      const washPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(artW + 1.4, artH + 1.9),
        washMat
      );
      washPlane.position.set(0, 0.35, -0.015);
      group.add(washPlane);

      // Subtle contact shadow behind frame
      const shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(
          artW + (matPad + framePad) * 2 + 0.08,
          artH + (matPad + framePad) * 2 + 0.08
        ),
        new THREE.MeshBasicMaterial({
          color: "#1a140f",
          transparent: true,
          opacity: 0.26,
        })
      );
      shadowPlane.position.set(0.02, -0.03, -0.008);
      group.add(shadowPlane);

      // Outer dark bronze/walnut frame
      const frameMesh = new THREE.Mesh(
        new THREE.BoxGeometry(
          artW + (matPad + framePad) * 2,
          artH + (matPad + framePad) * 2,
          0.065
        ),
        frameMat
      );
      frameMesh.castShadow = true;
      group.add(frameMesh);

      // Brass inner fillet
      const goldTrim = new THREE.Mesh(
        new THREE.BoxGeometry(
          artW + matPad * 2 + 0.016,
          artH + matPad * 2 + 0.016,
          0.07
        ),
        brassMat
      );
      group.add(goldTrim);

      // Archival linen mat board
      const matMesh = new THREE.Mesh(
        new THREE.BoxGeometry(artW + matPad * 2, artH + matPad * 2, 0.074),
        matBoardMat
      );
      group.add(matMesh);

      // High-res artwork texture
      const tex = textureLoader.load(p.artwork.image);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

      const artMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.52,
        metalness: 0.03,
      });
      const artMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(artW, artH),
        artMat
      );
      artMesh.position.z = 0.04;
      artMesh.userData = { artworkId: p.artwork.id };
      group.add(artMesh);
      interactiveMeshes.push(artMesh);

      // Brass picture light fixture above frame
      const lampBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.032, 0.11),
        brassMat
      );
      lampBar.position.set(0, artH / 2 + matPad + framePad + 0.2, 0.12);
      group.add(lampBar);

      // Small museum wall placard
      const placard = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.12, 0.012),
        matBoardMat
      );
      placard.position.set(0, -(artH / 2 + matPad + framePad + 0.17), 0.008);
      group.add(placard);

      scene.add(group);
    });

    // Subtle golden floor cursor ring for click-to-walk
    const floorCursor = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.26, 32),
      new THREE.MeshBasicMaterial({
        color: "#C8A96A",
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
      })
    );
    floorCursor.rotation.x = -Math.PI / 2;
    floorCursor.position.y = 0.015;
    floorCursor.visible = false;
    scene.add(floorCursor);

    // Camera Look & Walk State
    let yaw = 0;
    let pitch = 0;
    const keys = new Set<string>();
    let isDragging = false;
    let dragDistance = 0;
    let prevX = 0;
    let prevY = 0;
    let walkTime = 0;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const clampPosition = (pos: THREE.Vector3) => {
      pos.x = Math.max(-HALL_HALF_W + 0.9, Math.min(HALL_HALF_W - 0.9, pos.x));
      pos.z = Math.max(-HALL_DEPTH + 1.1, Math.min(-1.2, pos.z));
      if (pos.z < -8.2 && pos.z > -25.8 && Math.abs(pos.x) < 0.95) {
        pos.x = pos.x < 0 ? -0.95 : 0.95;
      }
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

        glideTargetRef.current = null;
        yaw -= dx * 0.0032;
        pitch = Math.max(-0.42, Math.min(0.45, pitch - dy * 0.0026));
        return;
      }

      raycaster.setFromCamera(pointer, camera);
      const artHits = raycaster.intersectObjects(interactiveMeshes, false);
      if (artHits.length > 0 && artHits[0].distance < 16) {
        const artId = artHits[0].object.userData.artworkId as string;
        const found = ARTWORKS.find((a) => a.id === artId);
        setHoveredTitle(found ? `${found.index} · ${found.title}` : null);
        renderer.domElement.style.cursor = "pointer";
        floorCursor.visible = false;
        return;
      }

      setHoveredTitle(null);
      const floorHits = raycaster.intersectObject(floor, false);
      if (floorHits.length > 0 && floorHits[0].distance < 18) {
        const pt = floorHits[0].point;
        floorCursor.position.set(pt.x, 0.015, pt.z);
        floorCursor.visible = true;
        renderer.domElement.style.cursor = "grab";
      } else {
        floorCursor.visible = false;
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
          if (distToView < 1.35) {
            onInspectRef.current(placement.artwork);
          } else {
            glideTargetRef.current = {
              pos: new THREE.Vector3(...placement.viewPos),
              yaw: placement.viewYaw,
              pitch: 0.03,
              artwork: placement.artwork,
            };
            onFocusedRef.current(placement.artwork);
          }
          return;
        }
      }

      const floorHits = raycaster.intersectObject(floor, false);
      if (floorHits.length > 0 && floorHits[0].distance < 20) {
        const pt = floorHits[0].point.clone();
        pt.y = EYE_HEIGHT;
        clampPosition(pt);
        glideTargetRef.current = {
          pos: pt,
          yaw,
          pitch: 0,
          artwork: null,
        };
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!activeRef.current) return;
      const code = e.code;
      if (
        [
          "KeyW",
          "KeyA",
          "KeyS",
          "KeyD",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
        ].includes(code)
      ) {
        keys.add(code);
        glideTargetRef.current = null;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    const dom = renderer.domElement;
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const clock = new THREE.Clock();
    let lastRoom = "";

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (activeRef.current) {
        const target = glideTargetRef.current;
        if (target) {
          camera.position.lerp(target.pos, Math.min(1, dt * 3.8));
          let diff = ((target.yaw - yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
          if (diff < -Math.PI) diff += Math.PI * 2;
          yaw += diff * Math.min(1, dt * 4.5);
          pitch += (target.pitch - pitch) * Math.min(1, dt * 4.5);

          if (
            camera.position.distanceTo(target.pos) < 0.04 &&
            Math.abs(diff) < 0.02
          ) {
            glideTargetRef.current = null;
          }
        } else {
          const speed = 4.4;
          const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
          const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
          const move = new THREE.Vector3();

          if (keys.has("KeyW") || keys.has("ArrowUp")) move.add(forward);
          if (keys.has("KeyS") || keys.has("ArrowDown")) move.sub(forward);
          if (keys.has("KeyD") || keys.has("ArrowRight")) move.add(right);
          if (keys.has("KeyA") || keys.has("ArrowLeft")) move.sub(right);

          if (move.lengthSq() > 0) {
            move.normalize().multiplyScalar(speed * dt);
            camera.position.add(move);
            clampPosition(camera.position);
            walkTime += dt * 7.5;
            camera.position.y = EYE_HEIGHT + Math.sin(walkTime) * 0.02;
          } else {
            camera.position.y +=
              (EYE_HEIGHT - camera.position.y) * Math.min(1, dt * 6);
          }
        }

        const room =
          camera.position.z > -7.5
            ? "El vestíbulo"
            : camera.position.z < -26
            ? "Sala Final — Oro"
            : camera.position.x < 0
            ? "Sala I — Grafito"
            : "Sala II — Lienzo y Oro";
        if (room !== lastRoom) {
          lastRoom = room;
          onRoomRef.current(room);
        }
      }

      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", onResize);
      envTex.dispose();
      pmrem.dispose();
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
