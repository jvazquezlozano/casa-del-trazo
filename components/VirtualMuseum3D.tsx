"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ARTWORKS, type Artwork } from "@/data/artworks";

interface PaintingPlacement {
  artwork: Artwork;
  pos: [number, number, number];
  rotY: number;
  viewPos: [number, number, number];
  viewYaw: number;
}

const EYE_HEIGHT = 1.68;
const HALL_HALF_W = 7.5;
const HALL_DEPTH = 34;
const HALL_H = 4.6;

/**
 * Compute architectural wall placements for all 16 artworks across
 * Left Wall, Central Partition (both faces), Far Focal Wall, and Right Wall.
 */
function buildPlacements(): PaintingPlacement[] {
  const specs: Array<{
    pos: [number, number, number];
    rotY: number;
    normal: [number, number, number];
  }> = [
    // 01-05: West (Left) Wall
    { pos: [-7.42, 1.85, -5.0], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [-7.42, 1.85, -10.5], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [-7.42, 1.85, -16.0], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [-7.42, 1.85, -21.5], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [-7.42, 1.85, -27.0], rotY: Math.PI / 2, normal: [1, 0, 0] },
    // 06-08: Central Partition (West face)
    { pos: [-0.34, 1.85, -11.5], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [-0.34, 1.85, -17.0], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [-0.34, 1.85, -22.5], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    // 09-11: Central Partition (East face)
    { pos: [0.34, 1.85, -22.5], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [0.34, 1.85, -17.0], rotY: Math.PI / 2, normal: [1, 0, 0] },
    { pos: [0.34, 1.85, -11.5], rotY: Math.PI / 2, normal: [1, 0, 0] },
    // 12-14: East (Right) Wall
    { pos: [7.42, 1.85, -26.0], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [7.42, 1.85, -17.0], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    { pos: [7.42, 1.85, -8.0], rotY: -Math.PI / 2, normal: [-1, 0, 0] },
    // 15-16: Far North Focal Wall
    { pos: [-3.2, 1.9, -33.92], rotY: 0, normal: [0, 0, 1] },
    { pos: [3.2, 1.9, -33.92], rotY: 0, normal: [0, 0, 1] },
  ];

  return ARTWORKS.map((artwork, i) => {
    const s = specs[i];
    const dist = 2.75;
    const vx = s.pos[0] + s.normal[0] * dist;
    const vz = s.pos[2] + s.normal[2] * dist;
    // Yaw so camera looks straight at painting (-normal direction)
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

interface VirtualMuseum3DProps {
  /** Whether the user is currently inside the 3D gallery (controls active) */
  active: boolean;
  /** External request to glide camera to a specific artwork id */
  focusArtworkId: string | null;
  /** Callback when user clicks a painting already in front of them or requests modal */
  onInspectArtwork: (artwork: Artwork) => void;
  /** Callback when the nearest / focused artwork changes */
  onFocusedChange: (artwork: Artwork | null) => void;
  /** Callback when camera room changes */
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

  // Camera target ref for smooth programmatic gliding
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

  // Respond to external focusArtworkId (from Index Drawer or Guided Tour buttons)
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

    // Scene & Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0e0e0d");
    scene.fog = new THREE.FogExp2("#0e0e0d", 0.018);

    const camera = new THREE.PerspectiveCamera(
      58,
      container.clientWidth / container.clientHeight,
      0.1,
      90
    );
    camera.position.set(0, EYE_HEIGHT, -2.8);
    camera.rotation.order = "YXZ";

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    // Procedural subtle concrete/stone texture
    const makeSurfaceTexture = (
      baseHex: string,
      noiseAmt: number,
      gridLines = false
    ) => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 512, 512);

      const imgData = ctx.getImageData(0, 0, 512, 512);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const n = (Math.random() - 0.5) * noiseAmt;
        d[i] = Math.min(255, Math.max(0, d[i] + n));
        d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + n));
        d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + n));
      }
      ctx.putImageData(imgData, 0, 0);

      if (gridLines) {
        ctx.strokeStyle = "rgba(0,0,0,0.22)";
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, 510, 510);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      return tex;
    };

    const floorTex = makeSurfaceTexture("#1b1a18", 16, true);
    floorTex.repeat.set(8, 18);
    const wallTex = makeSurfaceTexture("#252320", 14, false);
    wallTex.repeat.set(6, 2);

    // Materials
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.34,
      metalness: 0.12,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.88,
      metalness: 0.04,
    });
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: "#151412",
      roughness: 0.92,
    });
    const woodBeamMat = new THREE.MeshStandardMaterial({
      color: "#1c1814",
      roughness: 0.78,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: "#121110",
      roughness: 0.45,
      metalness: 0.2,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: "#C8A96A",
      roughness: 0.35,
      metalness: 0.75,
    });
    const matBoardMat = new THREE.MeshStandardMaterial({
      color: "#EAE5DC",
      roughness: 0.9,
    });

    // Floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_HALF_W * 2, HALL_DEPTH),
      floorMat
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -HALL_DEPTH / 2);
    floor.name = "gallery-floor";
    scene.add(floor);

    // Ceiling
    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_HALF_W * 2, HALL_DEPTH),
      ceilingMat
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, HALL_H, -HALL_DEPTH / 2);
    scene.add(ceiling);

    // Architectural Shou Sugi Ban ceiling beams + recessed warm light strips
    for (let z = -3; z >= -32; z -= 4.2) {
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(HALL_HALF_W * 2, 0.24, 0.22),
        woodBeamMat
      );
      beam.position.set(0, HALL_H - 0.12, z);
      scene.add(beam);
    }

    // Perimeter Walls
    const leftWall = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_DEPTH, HALL_H),
      wallMat
    );
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-HALL_HALF_W, HALL_H / 2, -HALL_DEPTH / 2);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_DEPTH, HALL_H),
      wallMat
    );
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(HALL_HALF_W, HALL_H / 2, -HALL_DEPTH / 2);
    scene.add(rightWall);

    const farWall = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_HALF_W * 2, HALL_H),
      wallMat
    );
    farWall.position.set(0, HALL_H / 2, -HALL_DEPTH);
    scene.add(farWall);

    // Entrance wall (behind player at Z = 0) with glowing glass doorway portal
    const entranceWallLeft = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, HALL_H, 0.35),
      wallMat
    );
    entranceWallLeft.position.set(-4.9, HALL_H / 2, 0);
    scene.add(entranceWallLeft);

    const entranceWallRight = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, HALL_H, 0.35),
      wallMat
    );
    entranceWallRight.position.set(4.9, HALL_H / 2, 0);
    scene.add(entranceWallRight);

    const entranceLintel = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 1.1, 0.35),
      wallMat
    );
    entranceLintel.position.set(0, HALL_H - 0.55, 0);
    scene.add(entranceLintel);

    // Sunset exterior glow visible through the entrance doorway
    const portalGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 3.6),
      new THREE.MeshBasicMaterial({ color: "#3d2f24" })
    );
    portalGlow.rotation.y = Math.PI;
    portalGlow.position.set(0, 1.8, 0.3);
    scene.add(portalGlow);

    // Central Architectural Partition Wall (divides Sala I & Sala II)
    const partition = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 3.7, 16.5),
      wallMat
    );
    partition.position.set(0, 1.85, -17.0);
    scene.add(partition);

    // Minimalist Gallery Benches
    const createBench = (x: number, z: number) => {
      const group = new THREE.Group();
      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.1, 0.72),
        woodBeamMat
      );
      seat.position.y = 0.44;
      group.add(seat);
      const legL = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.42, 0.64),
        frameMat
      );
      legL.position.set(-0.95, 0.21, 0);
      group.add(legL);
      const legR = legL.clone();
      legR.position.x = 0.95;
      group.add(legR);
      group.position.set(x, 0, z);
      scene.add(group);
    };
    createBench(-3.8, -17.0);
    createBench(3.8, -17.0);
    createBench(0, -29.2);

    // Ambient + Warm Architectural Lighting
    scene.add(new THREE.AmbientLight("#f4efe6", 0.55));
    const hemi = new THREE.HemisphereLight("#f7ecd8", "#181715", 0.45);
    scene.add(hemi);

    // Warm gallery overhead point lights along both wings
    const lightPositions: Array<[number, number, number]> = [
      [0, 3.9, -4],
      [-3.9, 3.9, -11],
      [-3.9, 3.9, -20],
      [-3.9, 3.9, -28],
      [3.9, 3.9, -11],
      [3.9, 3.9, -20],
      [3.9, 3.9, -28],
      [0, 3.9, -31],
    ];
    lightPositions.forEach(([lx, ly, lz]) => {
      const pt = new THREE.PointLight("#ffe9c8", 11, 14, 1.6);
      pt.position.set(lx, ly, lz);
      scene.add(pt);
    });

    // Load & Hang all 16 Framed Paintings
    const textureLoader = new THREE.TextureLoader();
    const interactiveMeshes: THREE.Object3D[] = [];

    PLACEMENTS.forEach((p) => {
      const group = new THREE.Group();
      group.position.set(...p.pos);
      group.rotation.y = p.rotY;

      const aspect = p.artwork.width / p.artwork.height;
      const maxDim = p.artwork.index === "15" || p.artwork.index === "16" ? 2.25 : 1.85;
      let artW = maxDim;
      let artH = maxDim;
      if (aspect >= 1) {
        artH = maxDim / aspect;
      } else {
        artW = maxDim * aspect;
      }

      const matPad = 0.11;
      const framePad = 0.06;

      // Outer obsidian frame
      const frameMesh = new THREE.Mesh(
        new THREE.BoxGeometry(
          artW + (matPad + framePad) * 2,
          artH + (matPad + framePad) * 2,
          0.07
        ),
        frameMat
      );
      group.add(frameMesh);

      // Subtle gold inner bevel trim
      const goldTrim = new THREE.Mesh(
        new THREE.BoxGeometry(
          artW + matPad * 2 + 0.015,
          artH + matPad * 2 + 0.015,
          0.074
        ),
        goldMat
      );
      group.add(goldTrim);

      // Museum mat board
      const matMesh = new THREE.Mesh(
        new THREE.BoxGeometry(artW + matPad * 2, artH + matPad * 2, 0.078),
        matBoardMat
      );
      group.add(matMesh);

      // Artwork canvas plane
      const tex = textureLoader.load(p.artwork.image);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

      const artMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.65,
        metalness: 0.04,
      });
      const artMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(artW, artH),
        artMat
      );
      artMesh.position.z = 0.042;
      artMesh.userData = { artworkId: p.artwork.id };
      group.add(artMesh);
      interactiveMeshes.push(artMesh);

      // Small museum placard below painting
      const placard = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.14, 0.015),
        frameMat
      );
      placard.position.set(0, -(artH / 2 + matPad + framePad + 0.18), 0.01);
      group.add(placard);

      // Subtle overhead picture light bar
      const lampBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.035, 0.12),
        goldMat
      );
      lampBar.position.set(0, artH / 2 + matPad + framePad + 0.22, 0.12);
      group.add(lampBar);

      scene.add(group);
    });

    // Golden floor cursor ring for click-to-walk teleport
    const floorCursor = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.28, 32),
      new THREE.MeshBasicMaterial({
        color: "#C8A96A",
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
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
      // Keep out of central partition wall (x in [-0.9, 0.9], z in [-25.8, -8.2])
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

        // Cancel auto-glide when user manually looks around
        glideTargetRef.current = null;
        yaw -= dx * 0.0032;
        pitch = Math.max(-0.42, Math.min(0.45, pitch - dy * 0.0026));
        return;
      }

      // Hover raycast for paintings & floor cursor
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

      // 1. Clicked on a painting?
      const artHits = raycaster.intersectObjects(interactiveMeshes, false);
      if (artHits.length > 0) {
        const artId = artHits[0].object.userData.artworkId as string;
        const placement = PLACEMENTS.find((p) => p.artwork.id === artId);
        if (placement) {
          const distToView = camera.position.distanceTo(
            new THREE.Vector3(...placement.viewPos)
          );
          if (distToView < 1.35) {
            // Already standing right in front of it -> open full Lightbox
            onInspectRef.current(placement.artwork);
          } else {
            // Glide smoothly right in front of the painting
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

      // 2. Clicked on the floor? Walk smoothly to that spot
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

    // Animation Loop
    let rafId = 0;
    const clock = new THREE.Clock();
    let lastRoom = "";

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (activeRef.current) {
        // 1. Auto-glide to target if active
        const target = glideTargetRef.current;
        if (target) {
          camera.position.lerp(target.pos, Math.min(1, dt * 3.8));
          // Shortest angular interpolation for yaw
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
          // 2. First-person WASD / Arrow walking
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
            camera.position.y = EYE_HEIGHT + Math.sin(walkTime) * 0.022;
          } else {
            camera.position.y += (EYE_HEIGHT - camera.position.y) * Math.min(1, dt * 6);
          }
        }

        // Report current room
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
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0E0E0D]">
      <div ref={mountRef} className="h-full w-full" />

      {/* Subtle hover reticle / painting title tooltip */}
      {active && hoveredTitle && (
        <div className="pointer-events-none fixed left-1/2 top-24 z-30 -translate-x-1/2 rounded-full border border-[#C8A96A]/50 bg-[#0E0E0D]/85 px-4 py-1.5 text-[11px] uppercase tracking-[0.18em] text-[#F4F1EA]">
          {hoveredTitle} · <span className="text-[#C8A96A]">Clic para acercarse</span>
        </div>
      )}
    </div>
  );
}
