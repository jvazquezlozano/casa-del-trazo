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
const HALL_H = 4.6;

function buildPlacements(): PaintingPlacement[] {
  const specs: Array<{
    pos: [number, number, number];
    rotY: number;
    normal: [number, number, number];
  }> = [
    // 01-05: West (Left) Wall
    { pos: [-7.12, 1.85, -5.2], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [-7.12, 1.85, -10.7], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [-7.12, 1.85, -16.2], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [-7.12, 1.85, -21.7], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [-7.12, 1.85, -27.2], rotY: Math.PI / 2, normal: [1, 0, 0] },
    // 06-08: Central Architectural Partition (West face)
    { pos: [-0.38, 1.85, -11.5], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [-0.38, 1.85, -17.0], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [-0.38, 1.85, -22.5], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    // 09-11: Central Architectural Partition (East face)
    { pos: [0.38, 1.85, -22.5], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [0.38, 1.85, -17.0], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [0.38, 1.85, -11.5], rotY: Math.PI / 2, normal: [1, 0, 0] },
    // 12-14: East (Right) Wall
    { pos: [7.12, 1.85, -26.2], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [7.12, 1.85, -17.0], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [7.12, 1.85, -7.8], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    // 15-16: Far North Focal Wall
    { pos: [-3.1, 1.9, -33.92], rotY: 0, normal: [0, 0, 1] },
    { pos: [3.1, 1.9, -33.92], rotY: 0, normal: [0, 0, 1] },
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
 * High-res troweled Venetian plaster texture with baked vertical Ambient Occlusion
 * at floor and ceiling seams so walls look lightmap-baked like ArchViz renders.
 */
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

  // Troweled mineral clouds
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 24 + Math.random() * 88;
    const delta = (Math.random() - 0.5) * 26;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const rr = Math.min(255, Math.max(0, Math.round(200 + delta)));
    const gg = Math.min(255, Math.max(0, Math.round(186 + delta * 0.94)));
    const bb = Math.min(255, Math.max(0, Math.round(166 + delta * 0.85)));
    g.addColorStop(0, `rgba(${rr},${gg},${bb},0.22)`);
    g.addColorStop(1, `rgba(${rr},${gg},${bb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const bv = Math.min(255, Math.max(0, Math.round(128 + delta * 1.5)));
    const bg = bCtx.createRadialGradient(x, y, 2, x, y, r);
    bg.addColorStop(0, `rgba(${bv},${bv},${bv},0.26)`);
    bg.addColorStop(1, `rgba(${bv},${bv},${bv},0)`);
    bCtx.fillStyle = bg;
    bCtx.fillRect(0, 0, w, h);
  }

  // Baked Ambient Occlusion at ceiling (top) and floor (bottom)
  const aoGrad = ctx.createLinearGradient(0, 0, 0, h);
  aoGrad.addColorStop(0, "rgba(38, 30, 22, 0.36)");
  aoGrad.addColorStop(0.14, "rgba(38, 30, 22, 0.0)");
  aoGrad.addColorStop(0.84, "rgba(38, 30, 22, 0.0)");
  aoGrad.addColorStop(1, "rgba(32, 24, 18, 0.42)");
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
    const delta = (Math.random() - 0.5) * 20;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const rr = Math.round(141 + delta);
    const gg = Math.round(127 + delta * 0.95);
    const bb = Math.round(111 + delta * 0.9);
    g.addColorStop(0, `rgba(${rr},${gg},${bb},0.22)`);
    g.addColorStop(1, `rgba(${rr},${gg},${bb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  // Subtle architectural stone tile joints
  ctx.strokeStyle = "rgba(42, 34, 26, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0.75, 0.75, size - 1.5, size - 1.5);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 20);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLightWashTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(128, 65, 10, 128, 220, 245);
  grad.addColorStop(0, "rgba(255, 238, 202, 0.56)");
  grad.addColorStop(0.35, "rgba(255, 225, 176, 0.24)");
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
    scene.background = new THREE.Color("#231d17");
    scene.fog = new THREE.FogExp2("#231d17", 0.01);

    const camera = new THREE.PerspectiveCamera(
      55,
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
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Post-processing: subtle photographic Bloom for spotlights & brass reflections
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.24, // subtle photographic halation
      0.65,
      0.86
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    // Photorealistic IBL Environment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.45;

    // Materials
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
      color: "#221c17",
      roughness: 0.7,
      metalness: 0.08,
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

    // REAL-TIME PLANAR REFLECTIVE FLOOR (Reflector + semi-transparent honed stone glaze)
    const reflector = new Reflector(
      new THREE.PlaneGeometry(HALL_HALF_W * 2, HALL_DEPTH),
      {
        clipBias: 0.003,
        textureWidth: Math.min(1024, Math.floor(container.clientWidth)),
        textureHeight: Math.min(1024, Math.floor(container.clientHeight)),
        color: 0x8a7d6d,
      }
    );
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.set(0, 0, -HALL_DEPTH / 2);
    scene.add(reflector);

    const floorOverlay = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_HALF_W * 2, HALL_DEPTH),
      new THREE.MeshStandardMaterial({
        map: createHonedStoneFloorTexture(),
        roughness: 0.26,
        metalness: 0.08,
        transparent: true,
        opacity: 0.76,
      })
    );
    floorOverlay.rotation.x = -Math.PI / 2;
    floorOverlay.position.set(0, 0.004, -HALL_DEPTH / 2);
    floorOverlay.receiveShadow = true;
    scene.add(floorOverlay);

    // Group all procedural architecture so it can be cleanly swapped when a baked .glb is loaded
    const proceduralGroup = new THREE.Group();
    scene.add(proceduralGroup);

    // Baseboards
    const baseboardGeo = new THREE.BoxGeometry(0.06, 0.11, HALL_DEPTH);
    const leftBase = new THREE.Mesh(baseboardGeo, charredWoodMat);
    leftBase.position.set(-HALL_HALF_W + 0.03, 0.055, -HALL_DEPTH / 2);
    proceduralGroup.add(leftBase);
    const rightBase = leftBase.clone();
    rightBase.position.x = HALL_HALF_W - 0.03;
    proceduralGroup.add(rightBase);

    // Ceiling & Architectural Arch Ribs
    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_HALF_W * 2, HALL_DEPTH),
      ceilingMat
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, HALL_H, -HALL_DEPTH / 2);
    proceduralGroup.add(ceiling);

    // Architectural concrete ceiling beams framing the hall rhythm (clean flush minimalism)
    for (let bz = -7.8; bz >= -28; bz -= 10.0) {
      const soffit = new THREE.Mesh(
        new THREE.BoxGeometry(HALL_HALF_W * 2, 0.32, 0.36),
        wallMat
      );
      soffit.position.set(0, HALL_H - 0.16, bz);
      proceduralGroup.add(soffit);
    }

    // Perimeter Walls
    const leftWall = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_DEPTH, HALL_H),
      wallMat
    );
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-HALL_HALF_W, HALL_H / 2, -HALL_DEPTH / 2);
    leftWall.receiveShadow = true;
    proceduralGroup.add(leftWall);

    const rightWall = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_DEPTH, HALL_H),
      wallMat
    );
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(HALL_HALF_W, HALL_H / 2, -HALL_DEPTH / 2);
    rightWall.receiveShadow = true;
    proceduralGroup.add(rightWall);

    const farWall = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_HALF_W * 2, HALL_H),
      wallMat
    );
    farWall.position.set(0, HALL_H / 2, -HALL_DEPTH);
    farWall.receiveShadow = true;
    proceduralGroup.add(farWall);

    // Entrance Wall (Z = 0) with Board-formed Concrete Pillars & Sunset Courtyard Backdrop
    const pillarL = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, HALL_H, 0.55),
      wallMat
    );
    pillarL.position.set(-2.6, HALL_H / 2, 0);
    proceduralGroup.add(pillarL);
    const pillarR = pillarL.clone();
    pillarR.position.x = 2.6;
    proceduralGroup.add(pillarR);

    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(HALL_HALF_W * 2, 0.95, 0.55),
      charredWoodMat
    );
    lintel.position.set(0, HALL_H - 0.475, 0);
    proceduralGroup.add(lintel);

    const textureLoader = new THREE.TextureLoader();
    const patioTex = textureLoader.load(TOUR_MEDIA.entranceImage);
    patioTex.colorSpace = THREE.SRGBColorSpace;
    const patioBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 9),
      new THREE.MeshBasicMaterial({ map: patioTex })
    );
    patioBackdrop.rotation.y = Math.PI;
    patioBackdrop.position.set(0, 2.5, 2.2);
    proceduralGroup.add(patioBackdrop);

    // Central Architectural Partition Wall
    const partition = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 3.7, 16.5),
      wallMat
    );
    partition.position.set(0, 1.85, -17.0);
    partition.castShadow = true;
    partition.receiveShadow = true;
    proceduralGroup.add(partition);

    // Automatic Baked Lightmap .glb Architectural Scene Loader
    // Drop a Blender Cycles / Unreal baked gallery at public/models/gallery.glb
    // (or drag-and-drop a .glb file onto the browser window) to replace procedural walls automatically.
    const gltfLoader = new GLTFLoader();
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
        () => {
          // No custom /models/gallery.glb yet — keep clean procedural architecture
        }
      );
    };

    // Check if public/models/gallery.glb exists
    fetch("/models/gallery.glb", { method: "HEAD" })
      .then((res) => {
        if (res.ok) loadBakedModel("/models/gallery.glb");
      })
      .catch(() => {});

    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer?.files?.[0];
      if (file && file.name.toLowerCase().endsWith(".glb")) {
        const blobUrl = URL.createObjectURL(file);
        loadBakedModel(blobUrl);
      }
    };
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);

    // Warm Architectural Lighting
    scene.add(new THREE.AmbientLight("#f6ead8", 0.52));
    scene.add(new THREE.HemisphereLight("#ffeed4", "#4a3f34", 0.6));

    const sunLight = new THREE.DirectionalLight("#ffd9a8", 1.2);
    sunLight.position.set(1.5, 4.2, 6.0);
    sunLight.target.position.set(0, 0.5, -12);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);
    scene.add(sunLight.target);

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

    // Subtle floating golden dust motes in the sunlit gallery air
    const dustCount = 160;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 13;
      dustPos[i * 3 + 1] = 0.6 + Math.random() * 3.5;
      dustPos[i * 3 + 2] = -2 - Math.random() * 30;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        color: "#ffe7be",
        size: 0.025,
        transparent: true,
        opacity: 0.35,
      })
    );
    scene.add(dustPoints);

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
      frameMesh.castShadow = true;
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

      const artMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.5,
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

      const placard = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.12, 0.012),
        matBoardMat
      );
      placard.position.set(0, -(artH / 2 + matPad + framePad + 0.17), 0.008);
      group.add(placard);

      scene.add(group);
    });

    // Golden floor cursor ring for click-to-walk
    const floorCursor = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.26, 32),
      new THREE.MeshBasicMaterial({
        color: "#C8A96A",
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    floorCursor.rotation.x = -Math.PI / 2;
    floorCursor.position.y = 0.018;
    floorCursor.visible = false;
    scene.add(floorCursor);

    // Controls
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
      const floorHits = raycaster.intersectObject(floorOverlay, false);
      if (floorHits.length > 0 && floorHits[0].distance < 18) {
        const pt = floorHits[0].point;
        floorCursor.position.set(pt.x, 0.018, pt.z);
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

      const floorHits = raycaster.intersectObject(floorOverlay, false);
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
        glideTargetRef.current = null;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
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

      dustPoints.rotation.y += dt * 0.012;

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

      composer.render();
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
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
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
