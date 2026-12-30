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

const EYE_HEIGHT = 1.66;
const HALL_H = 4.6;

/**
 * Exact architectural floor plan matching 6ab12de0.jpeg:
 * - Exterior Patio: z = +9 -> 0 (walk straight through open glass pivot doors)
 * - Vestibule: z = 0 -> -8.5, x = -5.5 -> +5.5
 *   -> Artwork 01 sits directly ahead on the focal vestibule wall (z = -8.42, x = -0.8)
 * - L-Turn to the Right (+X) into the Inner Gallery Wing: x = +5.5 -> +16.5, z = -1.5 -> -32
 */
function buildPlacements(): PaintingPlacement[] {
  const specs: Array<{
    pos: [number, number, number];
    rotY: number;
    normal: [number, number, number];
  }> = [
    // 01: Focal Vestibule Wall straight ahead when crossing the glass doors!
    { pos: [-0.8, 1.9, -8.42], rotY: 0, normal: [0, 0, 1] },
    // 02: Vestibule Left Wall
    { pos: [-5.42, 1.85, -4.4], rotY: Math.PI / 2, normal: [1, 0, 0] },
    // 03-08: Inner Gallery Wing — West Wall (x = +5.58, facing +X)
    { pos: [5.58, 1.85, -11.5], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [5.58, 1.85, -15.5], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [5.58, 1.85, -19.5], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [5.58, 1.85, -23.5], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [5.58, 1.85, -27.5], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [5.58, 1.85, -31.0], rotY: Math.PI / 2, normal: [1, 0, 0] },
    // 09-14: Inner Gallery Wing — East Wall (x = +16.42, facing -X)
    { pos: [16.42, 1.85, -5.5], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [16.42, 1.85, -10.5], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [16.42, 1.85, -15.5], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [16.42, 1.85, -20.5], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [16.42, 1.85, -25.5], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [16.42, 1.85, -30.5], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    // 15-16: Far North Focal Wall of Inner Wing (z = -33.92)
    { pos: [8.8, 1.92, -33.92], rotY: 0, normal: [0, 0, 1] },
    { pos: [13.2, 1.92, -33.92], rotY: 0, normal: [0, 0, 1] },
  ];

  return ARTWORKS.map((artwork, i) => {
    const s = specs[i];
    const dist = 2.75;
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
 * Continuous architectural walkthrough spline (scroll t = 0.0 -> 1.0):
 * 0.00: Exterior patio looking straight at the glass pivot doors & Painting 01
 * 0.22: Crossing the threshold through the glass doors
 * 0.38: Standing in the vestibule facing Painting 01
 * 0.55: Turning right (+X) into the inner gallery wing
 * 1.00: Walking down the inner gallery corridor toward the far focal wall (15 & 16)
 */
const WALK_PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, EYE_HEIGHT, 7.6), // Exterior Patio
  new THREE.Vector3(0, EYE_HEIGHT, 2.2), // Approaching doors
  new THREE.Vector3(0, EYE_HEIGHT, -3.2), // Inside Vestibule facing Painting 01
  new THREE.Vector3(4.5, EYE_HEIGHT, -5.2), // Turning right into L-corridor
  new THREE.Vector3(11.0, EYE_HEIGHT, -6.5), // Entering Inner Wing
  new THREE.Vector3(11.0, EYE_HEIGHT, -18.0), // Mid Inner Wing
  new THREE.Vector3(11.0, EYE_HEIGHT, -29.8), // Far Focal Wall (Carmen & Angel de Oro)
]);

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

  // "Cruzar el umbral →" walks smoothly from patio (t=0) into vestibule facing Painting 01 (t=0.36)
  useEffect(() => {
    if (enterTrigger === 0) return;
    freeRoamRef.current = false;
    glideTargetRef.current = null;
    targetScrollTRef.current = 0.36;
  }, [enterTrigger]);

  // Return smoothly to exterior patio (t=0)
  useEffect(() => {
    if (patioTrigger === 0) return;
    freeRoamRef.current = false;
    glideTargetRef.current = null;
    targetScrollTRef.current = 0;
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
      55,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.copy(WALK_PATH.getPoint(0));
    camera.rotation.order = "YXZ";

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const composer = new EffectComposer(renderer);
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
      color: "#f2ede4",
      roughness: 0.92,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: "#e8dfd5",
      transparent: true,
      opacity: 0.18,
      roughness: 0.05,
      metalness: 0.1,
    });

    // Real-time reflective interior floor spanning Vestibule + Inner Wing
    const reflector = new Reflector(new THREE.PlaneGeometry(24, 36), {
      clipBias: 0.003,
      textureWidth: Math.min(1024, Math.floor(container.clientWidth)),
      textureHeight: Math.min(1024, Math.floor(container.clientHeight)),
      color: 0x8a7d6d,
    });
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.set(5.5, 0, -17.5);
    scene.add(reflector);

    const floorOverlay = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 36),
      new THREE.MeshStandardMaterial({
        map: createHonedStoneFloorTexture(),
        roughness: 0.26,
        metalness: 0.08,
        transparent: true,
        opacity: 0.76,
      })
    );
    floorOverlay.rotation.x = -Math.PI / 2;
    floorOverlay.position.set(5.5, 0.004, -17.5);
    floorOverlay.receiveShadow = true;
    scene.add(floorOverlay);

    // Group procedural architecture so a baked .glb replaces it cleanly
    const proceduralGroup = new THREE.Group();
    scene.add(proceduralGroup);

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

    // --- AUTOMATIC DRACO-ENABLED .GLB LOADER (public/models/gallery.glb or drag-and-drop) ---
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(
      "https://www.gstatic.com/draco/versioned/decoders/1.5.7/"
    );
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    let customModel: THREE.Object3D | null = null;
    const loadBakedModel = (url: string) => {
      gltfLoader.load(
        url,
        (gltf) => {
          if (customModel) scene.remove(customModel);
          customModel = gltf.scene;
          customModel.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              child.receiveShadow = true;
            }
          });
          scene.add(customModel);
          proceduralGroup.visible = false;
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

    // Warm Architectural Lighting
    scene.add(new THREE.AmbientLight("#f6ead8", 0.56));
    scene.add(new THREE.HemisphereLight("#ffeed4", "#4a3f34", 0.62));

    const sunLight = new THREE.DirectionalLight("#ffd9a8", 1.25);
    sunLight.position.set(1.5, 4.2, 10.0);
    sunLight.target.position.set(0, 1.0, -8);
    scene.add(sunLight);
    scene.add(sunLight.target);

    const lightPositions: Array<[number, number, number]> = [
      [0, 3.9, -4.5],
      [6.0, 3.9, -4.5],
      [11.0, 3.9, -11.0],
      [11.0, 3.9, -19.0],
      [11.0, 3.9, -28.0],
    ];
    lightPositions.forEach(([lx, ly, lz]) => {
      const pt = new THREE.PointLight("#ffdfb3", 9.0, 18, 1.5);
      pt.position.set(lx, ly, lz);
      scene.add(pt);
    });

    // Hang all 16 Framed Paintings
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
        p.artwork.index === "01" ||
        p.artwork.index === "15" ||
        p.artwork.index === "16"
          ? 2.25
          : 1.8;
      let artW = maxDim;
      let artH = maxDim;
      if (aspect >= 1) artH = maxDim / aspect;
      else artW = maxDim * aspect;

      const matPad = 0.1;
      const framePad = 0.055;

      const washPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(artW + 1.4, artH + 1.9),
        washMat
      );
      washPlane.position.set(0, 0.35, -0.015);
      group.add(washPlane);

      const shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(
          artW + (matPad + framePad) * 2 + 0.09,
          artH + (matPad + framePad) * 2 + 0.09
        ),
        new THREE.MeshBasicMaterial({
          color: "#1a140f",
          transparent: true,
          opacity: 0.28,
        })
      );
      shadowPlane.position.set(0.02, -0.03, -0.008);
      group.add(shadowPlane);

      const frameMesh = new THREE.Mesh(
        new THREE.BoxGeometry(
          artW + (matPad + framePad) * 2,
          artH + (matPad + framePad) * 2,
          0.065
        ),
        frameMat
      );
      group.add(frameMesh);

      const goldTrim = new THREE.Mesh(
        new THREE.BoxGeometry(
          artW + matPad * 2 + 0.016,
          artH + matPad * 2 + 0.016,
          0.07
        ),
        brassMat
      );
      group.add(goldTrim);

      const matMesh = new THREE.Mesh(
        new THREE.BoxGeometry(artW + matPad * 2, artH + matPad * 2, 0.074),
        matBoardMat
      );
      group.add(matMesh);

      const tex = textureLoader.load(p.artwork.image);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

      const artMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(artW, artH),
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.5,
          metalness: 0.03,
        })
      );
      artMesh.position.z = 0.04;
      artMesh.userData = { artworkId: p.artwork.id };
      group.add(artMesh);
      interactiveMeshes.push(artMesh);

      const placard = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.12, 0.012),
        matBoardMat
      );
      placard.position.set(0, -(artH / 2 + matPad + framePad + 0.17), 0.008);
      group.add(placard);

      scene.add(group);
    });

    // Camera Controls (Continuous Scroll-to-Walk + Free-Roam WASD & 360° Drag)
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

    const onWheel = (e: WheelEvent) => {
      if (!activeRef.current) return;
      freeRoamRef.current = false;
      glideTargetRef.current = null;
      const base =
        targetScrollTRef.current !== null
          ? targetScrollTRef.current
          : scrollTRef.current;
      targetScrollTRef.current = Math.max(
        0,
        Math.min(1, base + e.deltaY * 0.00038)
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
        ].includes(e.code)
      ) {
        keys.add(e.code);
        freeRoamRef.current = true;
        glideTargetRef.current = null;
        targetScrollTRef.current = null;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);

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
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const clock = new THREE.Clock();
    let lastRoom = "";

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (activeRef.current) {
        if (!freeRoamRef.current && targetScrollTRef.current !== null) {
          // Smooth continuous scroll-to-walk along the patio -> vestibule -> L-turn spline
          scrollTRef.current +=
            (targetScrollTRef.current - scrollTRef.current) *
            Math.min(1, dt * 4.5);
          const t = Math.max(0, Math.min(0.999, scrollTRef.current));
          const pos = WALK_PATH.getPoint(t);
          const lookAtPt = WALK_PATH.getPoint(Math.min(1, t + 0.05));
          camera.position.copy(pos);
          const dx = lookAtPt.x - pos.x;
          const dz = lookAtPt.z - pos.z;
          yaw = Math.atan2(-dx, -dz);
          pitch = 0;
        } else if (glideTargetRef.current) {
          const target = glideTargetRef.current;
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
          const speed = 4.6;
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
            walkTime += dt * 7.5;
            camera.position.y = EYE_HEIGHT + Math.sin(walkTime) * 0.02;
          } else {
            camera.position.y +=
              (EYE_HEIGHT - camera.position.y) * Math.min(1, dt * 6);
          }
        }

        const isExterior = camera.position.z > 1.2;
        const room = isExterior
          ? "El patio exterior"
          : camera.position.x < 4.5
          ? "El vestíbulo"
          : camera.position.z > -22
          ? "Sala I — Grafito"
          : "Sala II — Lienzo y Oro";

        if (room !== lastRoom) {
          lastRoom = room;
          onRoomRef.current(room, isExterior);
        }
      }

      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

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
      window.removeEventListener("resize", onResize);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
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
