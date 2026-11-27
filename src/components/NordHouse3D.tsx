import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Eye, Layers, RotateCcw } from 'lucide-react';

type CameraPresetId = 'front' | 'garden' | 'entrance' | 'aerial';

interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'front',
    label: '3/4 Avant',
    position: [-14.5, 11.2, 23.5],
    target: [0, 3.2, 0.4],
  },
  {
    id: 'garden',
    label: 'Jardin & terrasse',
    position: [13.5, 12.0, -23.0],
    target: [0, 2.8, -0.8],
  },
  {
    id: 'entrance',
    label: 'Détail entrée',
    position: [-5.6, 5.4, 13.8],
    target: [-1.4, 3.0, 2.4],
  },
  {
    id: 'aerial',
    label: 'Vue aérienne',
    position: [0.5, 23.5, 17.5],
    target: [0, 2.2, 0],
  },
];

// Reusable math helpers outside animation loop (zero GC)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function createBrickWallTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#704425';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, w, h);

  const tones = ['#b57747', '#a86b3e', '#bc8151', '#9c6238', '#c38858', '#ad7042'];
  const rows = 16;
  const cols = 8;
  const rowH = h / rows;
  const colW = w / cols;

  // Deterministic pseudo-random for crisp consistent bricks
  let seed = 1997;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const tone = tones[Math.floor(rand() * tones.length)];

      // Brick face
      ctx.fillStyle = tone;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      // Subtle top plastic bevel highlight
      ctx.fillStyle = 'rgba(255,240,220,0.14)';
      ctx.fillRect(x + 2, y + 2, colW - 4, 3);

      // Subtle bottom edge shadow
      ctx.fillStyle = 'rgba(40,18,5,0.16)';
      ctx.fillRect(x + 2, y + rowH - 5, colW - 4, 3);

      // Bump face (raised brick, recessed mortar)
      bCtx.fillStyle = '#e8e8e8';
      bCtx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createGravelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cbb992';
  ctx.fillRect(0, 0, size, size);

  let seed = 4201;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const pebbles = ['#dfd1b2', '#b9a379', '#e8dec5', '#9f8962', '#d2c19e', '#8f7b58'];
  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.2 + rand() * 2.4;
    ctx.fillStyle = pebbles[Math.floor(rand() * pebbles.length)];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPlaqueTexture(text: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0d0f13';
  ctx.fillRect(0, 0, 512, 96);

  ctx.strokeStyle = 'rgba(212, 163, 89, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 504, 88);

  ctx.fillStyle = '#eceef2';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.14,
    size / 2,
    size / 2,
    size * 0.5,
  );
  grad.addColorStop(0, 'rgba(30, 24, 18, 0.42)');
  grad.addColorStop(0.65, 'rgba(30, 24, 18, 0.16)');
  grad.addColorStop(1, 'rgba(30, 24, 18, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildNordHouseScene(
  scene: THREE.Scene,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): {
  roofGroup: THREE.Group;
  disposeAssets: () => void;
} {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Shared PBR Brick Materials (authentic glossy/satin ABS plastic) ---
  const { map: brickMap, bumpMap: brickBump } = createBrickWallTexture(maxAnisotropy);
  track(brickMap);
  track(brickBump);

  const makeBrickWallMat = (repX: number, repY: number) => {
    const m = brickMap.clone();
    m.repeat.set(repX, repY);
    m.needsUpdate = true;
    const b = brickBump.clone();
    b.repeat.set(repX, repY);
    b.needsUpdate = true;
    track(m);
    track(b);
    return track(
      new THREE.MeshStandardMaterial({
        map: m,
        bumpMap: b,
        bumpScale: 0.05,
        roughness: 0.34,
        metalness: 0.04,
      }),
    );
  };

  const matBlackBase = track(
    new THREE.MeshStandardMaterial({
      color: 0x15171c,
      roughness: 0.25,
      metalness: 0.12,
    }),
  );
  const matCreamWall = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6dcc0,
      roughness: 0.36,
      metalness: 0.02,
    }),
  );
  const matTanTile = track(
    new THREE.MeshStandardMaterial({
      color: 0xc58d58,
      roughness: 0.28,
      metalness: 0.04,
    }),
  );
  const matTerracottaTile = track(
    new THREE.MeshStandardMaterial({
      color: 0xb7794a,
      roughness: 0.28,
      metalness: 0.04,
    }),
  );
  const matCreamTile = track(
    new THREE.MeshStandardMaterial({
      color: 0xdcb88c,
      roughness: 0.28,
      metalness: 0.04,
    }),
  );
  const matWhitePlastic = track(
    new THREE.MeshStandardMaterial({
      color: 0xf2f2ef,
      roughness: 0.24,
      metalness: 0.04,
    }),
  );
  const matLightGrey = track(
    new THREE.MeshStandardMaterial({
      color: 0xb7bdc4,
      roughness: 0.38,
      metalness: 0.18,
    }),
  );
  const matDarkGrey = track(
    new THREE.MeshStandardMaterial({
      color: 0x4b535e,
      roughness: 0.42,
      metalness: 0.1,
    }),
  );
  const matCharcoal = track(
    new THREE.MeshStandardMaterial({
      color: 0x2c3037,
      roughness: 0.46,
      metalness: 0.12,
    }),
  );
  const matGlass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1c2833,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: isSoftwareGl ? 0.52 : 0.62,
      depthWrite: false,
    }),
  );
  const matLawn = track(
    new THREE.MeshStandardMaterial({
      color: 0x257c33,
      roughness: 0.38,
      metalness: 0.02,
    }),
  );
  const matHedgeDark = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a5625,
      roughness: 0.44,
      metalness: 0.02,
    }),
  );
  const matHedgeBright = track(
    new THREE.MeshStandardMaterial({
      color: 0x268236,
      roughness: 0.4,
      metalness: 0.02,
    }),
  );
  const matCypress = track(
    new THREE.MeshStandardMaterial({
      color: 0x184821,
      roughness: 0.42,
      metalness: 0.02,
    }),
  );
  const matWood = track(
    new THREE.MeshStandardMaterial({
      color: 0x8e572f,
      roughness: 0.48,
      metalness: 0.02,
    }),
  );
  const matDarkWood = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c361d,
      roughness: 0.5,
      metalness: 0.02,
    }),
  );
  const matBluePot = track(
    new THREE.MeshStandardMaterial({
      color: 0x2249a8,
      roughness: 0.25,
      metalness: 0.05,
    }),
  );
  const matTerracottaPot = track(
    new THREE.MeshStandardMaterial({
      color: 0x996b56,
      roughness: 0.55,
      metalness: 0.02,
    }),
  );
  const matPinkFlower = track(
    new THREE.MeshStandardMaterial({
      color: 0xe3548c,
      roughness: 0.3,
      metalness: 0.02,
    }),
  );
  const matRedFlower = track(
    new THREE.MeshStandardMaterial({
      color: 0xcf2e2e,
      roughness: 0.3,
      metalness: 0.02,
    }),
  );
  const matYellowFlower = track(
    new THREE.MeshStandardMaterial({
      color: 0xeec030,
      roughness: 0.32,
      metalness: 0.02,
    }),
  );
  const matGravelTex = track(createGravelTexture(maxAnisotropy));
  const matGravel = track(
    new THREE.MeshStandardMaterial({
      map: matGravelTex,
      roughness: 0.72,
      metalness: 0.02,
    }),
  );
  const matConcrete = track(
    new THREE.MeshStandardMaterial({
      color: 0xc2c5c9,
      roughness: 0.62,
      metalness: 0.04,
    }),
  );

  const root = new THREE.Group();
  scene.add(root);

  // Helper to place a box anchored at bottom-center (y = bottomY)
  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    bottomY: number,
    z: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true,
  ) => {
    const geo = track(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, bottomY + h / 2, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  // --- Studio Ground Contact Shadow Plane ---
  const shadowTex = track(createContactShadowTexture());
  const contactPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(35, 25)),
    track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    ),
  );
  contactPlane.rotation.x = -Math.PI / 2;
  contactPlane.position.y = 0.01;
  root.add(contactPlane);

  // Subtle studio tabletop plane to catch crisp soft shadows
  const tablePlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(110, 110)),
    track(
      new THREE.ShadowMaterial({
        opacity: 0.18,
      }),
    ),
  );
  tablePlane.rotation.x = -Math.PI / 2;
  tablePlane.position.y = 0.005;
  tablePlane.receiveShadow = true;
  root.add(tablePlane);

  // =========================================================================
  // 1. COLLECTOR BLACK DISPLAY PLINTH (48 x 32 studs = 24 x 16 units)
  // =========================================================================
  const BASE_Y = 0.85;
  addBox(root, 24.8, 0.85, 16.8, 0, 0, 0, matBlackBase, true, true);
  // Smooth raised outer border rail around diorama
  addBox(root, 24.8, 0.22, 0.42, 0, BASE_Y, 8.19, matBlackBase);
  addBox(root, 24.8, 0.22, 0.42, 0, BASE_Y, -8.19, matBlackBase);
  addBox(root, 0.42, 0.22, 16.0, -12.19, BASE_Y, 0, matBlackBase);
  addBox(root, 0.42, 0.22, 16.0, 12.19, BASE_Y, 0, matBlackBase);

  // Front & Back printed collector tile plaques (no personal address!)
  const plaqueTex = track(
    createPlaqueTexture('NPC-1997 · Nord-Pas-de-Calais', maxAnisotropy),
  );
  const plaqueMat = track(
    new THREE.MeshStandardMaterial({
      map: plaqueTex,
      roughness: 0.22,
      metalness: 0.08,
    }),
  );
  const frontPlaque = addBox(root, 6.2, 0.62, 0.14, 0, 0.12, 8.43, plaqueMat, false, false);
  frontPlaque.castShadow = false;
  const backPlaque = addBox(root, 6.2, 0.62, 0.14, 0, 0.12, -8.43, plaqueMat, false, false);
  backPlaque.rotation.y = Math.PI;

  // =========================================================================
  // 2. GROUND BASEPLATES & INSTANCED GREEN LAWN STUDS
  // =========================================================================
  // Baseplate green grass under front-right garden and entire backyard foreground
  addBox(root, 23.9, 0.18, 15.9, 0, BASE_Y, 0, matLawn, false, true);

  // Gravel driveway (front-left & front-center)
  addBox(root, 12.6, 0.22, 5.9, -5.6, BASE_Y + 0.02, 5.0, matGravel, false, true);

  // Instanced round brick studs for visible green lawn areas
  const studGeo = track(new THREE.CylinderGeometry(0.15, 0.15, 0.11, 10));
  const lawnStudPositions: Array<[number, number, number]> = [];
  // Back lawn strip (z = -7.7 to -5.3)
  for (let x = -11.5; x <= 11.5; x += 0.5) {
    for (let z = -7.7; z <= -5.2; z += 0.5) {
      lawnStudPositions.push([x, BASE_Y + 0.23, z]);
    }
  }
  // Front-right garden bed studs (x = 1.2 to 11.5, z = 2.6 to 7.4)
  for (let x = 1.2; x <= 11.5; x += 0.5) {
    for (let z = 2.6; z <= 7.0; z += 0.5) {
      lawnStudPositions.push([x, BASE_Y + 0.23, z]);
    }
  }

  const lawnStuds = new THREE.InstancedMesh(
    studGeo,
    matLawn,
    lawnStudPositions.length,
  );
  lawnStuds.receiveShadow = true;
  lawnStudPositions.forEach(([x, y, z], i) => {
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    lawnStuds.setMatrixAt(i, _dummy.matrix);
  });
  lawnStuds.instanceMatrix.needsUpdate = true;
  lawnStuds.computeBoundingSphere();
  root.add(lawnStuds);

  // =========================================================================
  // 3. MAIN HOUSE SHELL (WALLS, BASEMENT, INTERIOR, WINDOWS, DOORS)
  // =========================================================================
  const houseGroup = new THREE.Group();
  root.add(houseGroup);

  const WALL_BASE_Y = BASE_Y + 0.18;
  const HOUSE_W = 18.8; // x: -9.4 to +9.4
  const HOUSE_D = 5.4; // z: -2.4 to +3.0
  const HOUSE_Z_CENTER = 0.3;
  const HOUSE_FRONT_Z = HOUSE_Z_CENTER + HOUSE_D / 2; // +3.0
  const HOUSE_BACK_Z = HOUSE_Z_CENTER - HOUSE_D / 2; // -2.4
  const WALL_H = 4.6;
  const EAVE_Y = WALL_BASE_Y + WALL_H; // ~5.63
  const FLOOR_LEVEL_Y = WALL_BASE_Y + 1.5;

  const matFrontWall = makeBrickWallMat(4.8, 1.35);
  const matSideWall = makeBrickWallMat(1.6, 1.35);

  // Semi-buried basement foundation band
  addBox(
    houseGroup,
    HOUSE_W,
    1.5,
    HOUSE_D,
    0,
    WALL_BASE_Y,
    HOUSE_Z_CENTER,
    matFrontWall,
  );

  // Four perimeter walls of main living floor (hollow interior so opening roof reveals rooms!)
  const WALL_T = 0.46;
  // Front wall (+Z)
  addBox(
    houseGroup,
    HOUSE_W,
    WALL_H - 1.5,
    WALL_T,
    0,
    FLOOR_LEVEL_Y,
    HOUSE_FRONT_Z - WALL_T / 2,
    matFrontWall,
  );
  // Back wall (-Z)
  addBox(
    houseGroup,
    HOUSE_W,
    WALL_H - 1.5,
    WALL_T,
    0,
    FLOOR_LEVEL_Y,
    HOUSE_BACK_Z + WALL_T / 2,
    matFrontWall,
  );
  // Left wall (-X)
  addBox(
    houseGroup,
    WALL_T,
    WALL_H - 1.5,
    HOUSE_D - WALL_T * 2,
    -HOUSE_W / 2 + WALL_T / 2,
    FLOOR_LEVEL_Y,
    HOUSE_Z_CENTER,
    matSideWall,
  );
  // Right wall (+X)
  addBox(
    houseGroup,
    WALL_T,
    WALL_H - 1.5,
    HOUSE_D - WALL_T * 2,
    HOUSE_W / 2 - WALL_T / 2,
    FLOOR_LEVEL_Y,
    HOUSE_Z_CENTER,
    matSideWall,
  );

  // --- Detailed Interior Floorplan (visible when roof lifts or through sliding patio door!) ---
  const interiorGroup = new THREE.Group();
  houseGroup.add(interiorGroup);
  // Interior warm oak/cream tiled floor
  addBox(
    interiorGroup,
    HOUSE_W - 0.96,
    0.16,
    HOUSE_D - 0.96,
    0,
    FLOOR_LEVEL_Y,
    HOUSE_Z_CENTER,
    matCreamTile,
    false,
    true,
  );
  // Interior room partition walls
  addBox(interiorGroup, 0.24, 2.75, 4.4, -3.8, FLOOR_LEVEL_Y + 0.16, HOUSE_Z_CENTER, matCreamWall);
  addBox(interiorGroup, 0.24, 2.75, 4.4, 1.4, FLOOR_LEVEL_Y + 0.16, HOUSE_Z_CENTER, matCreamWall);
  // Living room (right side): cozy sofa, rug, coffee table
  addBox(interiorGroup, 4.2, 0.05, 2.6, 5.2, FLOOR_LEVEL_Y + 0.18, 0.4, matTerracottaTile, false, true);
  addBox(interiorGroup, 2.6, 0.55, 0.95, 5.4, FLOOR_LEVEL_Y + 0.22, 1.55, matDarkGrey);
  addBox(interiorGroup, 2.6, 0.95, 0.28, 5.4, FLOOR_LEVEL_Y + 0.22, 1.92, matDarkGrey);
  addBox(interiorGroup, 1.4, 0.38, 0.8, 5.2, FLOOR_LEVEL_Y + 0.22, 0.1, matWood);
  // Entry hall & dining area (center): dining table + credenza
  addBox(interiorGroup, 2.2, 0.65, 1.1, -1.2, FLOOR_LEVEL_Y + 0.16, -0.4, matWood);
  addBox(interiorGroup, 1.6, 0.72, 0.48, -1.2, FLOOR_LEVEL_Y + 0.16, 1.65, matDarkWood);
  // Kitchen & study (left side): countertop & cabinets
  addBox(interiorGroup, 3.8, 0.78, 0.72, -6.5, FLOOR_LEVEL_Y + 0.16, -1.45, matWhitePlastic);
  addBox(interiorGroup, 3.8, 0.1, 0.78, -6.5, FLOOR_LEVEL_Y + 0.94, -1.45, matDarkGrey);
  addBox(interiorGroup, 2.2, 0.55, 1.4, -6.5, FLOOR_LEVEL_Y + 0.16, 1.2, matCreamWall);

  // --- Front Facade Details (+Z) ---
  // Recessed white sectional garage door on front-left basement
  const garageX = -6.7;
  addBox(houseGroup, 3.5, 1.65, 0.24, garageX, WALL_BASE_Y + 0.04, HOUSE_FRONT_Z - 0.02, matWhitePlastic);
  for (let i = 1; i <= 4; i++) {
    addBox(
      houseGroup,
      3.42,
      0.03,
      0.28,
      garageX,
      WALL_BASE_Y + i * 0.34,
      HOUSE_FRONT_Z,
      matLightGrey,
      false,
      false,
    );
  }

  // Helper to build crisp brick-frame window with optional half-lowered white rolling shutter
  const addWindow = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    facingSign: 1 | -1,
    hasShutter: boolean,
    hasMullion = true,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);

    const fz = facingSign * 0.12;
    // White outer frame
    addBox(g, w + 0.22, 0.16, 0.34, 0, h - 0.08, fz, matWhitePlastic);
    addBox(g, w + 0.28, 0.14, 0.4, 0, -0.1, fz, matWhitePlastic);
    addBox(g, 0.14, h, 0.32, -w / 2 - 0.05, 0, fz, matWhitePlastic);
    addBox(g, 0.14, h, 0.32, w / 2 + 0.05, 0, fz, matWhitePlastic);

    // Dark interior backing & reflective glass pane
    addBox(g, w, h, 0.08, 0, 0, fz - facingSign * 0.06, matCharcoal, false, false);
    addBox(g, w - 0.06, h - 0.06, 0.05, 0, 0.03, fz + facingSign * 0.02, matGlass, false, false);

    if (hasMullion) {
      addBox(g, 0.1, h - 0.04, 0.14, 0, 0.02, fz + facingSign * 0.06, matWhitePlastic);
    }

    if (hasShutter) {
      // Ribbed half-down white roller shutter (volet roulant)
      const shH = h * 0.56;
      addBox(g, w + 0.06, shH, 0.16, 0, h - shH, fz + facingSign * 0.11, matWhitePlastic);
      for (let s = 1; s < 6; s++) {
        addBox(
          g,
          w + 0.04,
          0.025,
          0.18,
          0,
          h - (shH / 6) * s,
          fz + facingSign * 0.12,
          matLightGrey,
          false,
          false,
        );
      }
    }
  };

  // Front windows (left above garage, center-right behind cypresses, far right)
  addWindow(houseGroup, -6.7, FLOOR_LEVEL_Y + 0.65, HOUSE_FRONT_Z, 2.0, 1.55, 1, true, true);
  addWindow(houseGroup, 3.1, FLOOR_LEVEL_Y + 0.65, HOUSE_FRONT_Z, 1.75, 1.55, 1, true, true);
  addWindow(houseGroup, 6.7, FLOOR_LEVEL_Y + 0.65, HOUSE_FRONT_Z, 2.15, 1.55, 1, false, true);

  // Recessed Front Entrance Porch & Iconic White Arched-Fanlight Door
  const doorX = -2.9;
  // White front door frame + molded white door
  addBox(houseGroup, 1.65, 2.55, 0.28, doorX, FLOOR_LEVEL_Y + 0.04, HOUSE_FRONT_Z + 0.02, matWhitePlastic);
  // Semicircular fanlight window detail on upper door
  const fanGeo = track(new THREE.CylinderGeometry(0.48, 0.48, 0.1, 18, 1, false, 0, Math.PI));
  const fanMesh = new THREE.Mesh(fanGeo, matCharcoal);
  fanMesh.rotation.z = Math.PI / 2;
  fanMesh.rotation.y = Math.PI / 2;
  fanMesh.position.set(doorX, FLOOR_LEVEL_Y + 2.02, HOUSE_FRONT_Z + 0.15);
  houseGroup.add(fanMesh);
  // Door knob
  const knob = new THREE.Mesh(track(new THREE.SphereGeometry(0.08, 10, 10)), matLightGrey);
  knob.position.set(doorX + 0.52, FLOOR_LEVEL_Y + 1.15, HOUSE_FRONT_Z + 0.2);
  houseGroup.add(knob);
  // Narrow sidelight window next to front door
  addWindow(houseGroup, -1.4, FLOOR_LEVEL_Y + 1.25, HOUSE_FRONT_Z, 0.5, 1.15, 1, false, false);
  // Porch brick corbel bracket on left
  addBox(houseGroup, 0.45, 0.65, 0.55, -4.1, EAVE_Y - 0.72, HOUSE_FRONT_Z + 0.25, matTanTile);

  // Front Porch Landing & 6-Step Brick/Gravel Staircase
  const stairX = -2.25;
  addBox(houseGroup, 3.6, 1.5, 1.1, stairX, WALL_BASE_Y, HOUSE_FRONT_Z + 0.55, matCreamWall);
  addBox(houseGroup, 3.6, 0.08, 1.12, stairX, FLOOR_LEVEL_Y, HOUSE_FRONT_Z + 0.55, matTanTile);

  for (let step = 0; step < 5; step++) {
    const stepY = WALL_BASE_Y + (4 - step) * 0.28;
    const stepZ = HOUSE_FRONT_Z + 1.28 + step * 0.48;
    addBox(houseGroup, 3.2, 0.28, 0.5, stairX, stepY, stepZ, matWood);
    addBox(houseGroup, 3.16, 0.05, 0.42, stairX, stepY + 0.28, stepZ - 0.02, matGravel, false, true);
  }
  // Cream stepped parapet wall on left of entrance stairs with tan tile coping
  addBox(houseGroup, 0.38, 2.05, 1.6, -4.05, WALL_BASE_Y, HOUSE_FRONT_Z + 0.8, matCreamWall);
  addBox(houseGroup, 0.42, 0.12, 1.66, -4.05, WALL_BASE_Y + 2.05, HOUSE_FRONT_Z + 0.8, matTanTile);
  addBox(houseGroup, 0.38, 1.45, 1.4, -4.05, WALL_BASE_Y, HOUSE_FRONT_Z + 2.2, matCreamWall);
  addBox(houseGroup, 0.42, 0.12, 1.46, -4.05, WALL_BASE_Y + 1.45, HOUSE_FRONT_Z + 2.2, matTanTile);
  addBox(houseGroup, 0.38, 0.85, 1.1, -4.05, WALL_BASE_Y, HOUSE_FRONT_Z + 3.3, matCreamWall);
  addBox(houseGroup, 0.42, 0.12, 1.16, -4.05, WALL_BASE_Y + 0.85, HOUSE_FRONT_Z + 3.3, matTanTile);

  // --- Back Facade Details (-Z) ---
  // Left double casement window
  addWindow(houseGroup, 6.7, FLOOR_LEVEL_Y + 0.55, HOUSE_BACK_Z, 2.05, 1.55, -1, false, true);
  // Center-left shuttered window
  addWindow(houseGroup, 2.3, FLOOR_LEVEL_Y + 0.55, HOUSE_BACK_Z, 1.95, 1.55, -1, true, true);
  // Center narrow vertical window
  addWindow(houseGroup, -1.1, FLOOR_LEVEL_Y + 0.65, HOUSE_BACK_Z, 0.72, 1.45, -1, false, false);

  // Wide White Sliding Glass Patio Door (Baie Vitrée) on back-right (x = -5.6 in world when looking from back -> wait!)
  // Let's match Image 1 orientation!
  // In Image 2 (front): garage is on LEFT (-X), cypresses center, arched fence RIGHT (+X), TV antenna on LEFT gable (-X).
  // When you walk around to the BACK (Image 1, camera at -Z looking toward +Z):
  // Viewer's LEFT is +X, Viewer's RIGHT is -X!
  // Let's verify with Image 1:
  // In Image 1: TV antenna is on viewer's RIGHT gable (-X) -> MATCHES!
  // Chimney is on viewer's LEFT rear roof (+X) -> MATCHES!
  // Basement stairwell ramp is on viewer's LEFT (+X)!
  // Sliding glass patio door & wicker armchair are on viewer's RIGHT (-X)!
  // Weeping willow & trash bin are on viewer's FAR RIGHT (-X)!
  // Let's double check that! That means front & back are 100% geometrically coherent in 3D space!
  // Let's adjust our back openings so viewer's left (+X) -> viewer's right (-X) matches Image 1 perfectly:
  // Clear! Left double window (+6.7), center-left shuttered window (+2.3), narrow window (-1.1), wide sliding patio door at x = -5.4!
  const patioX = -5.4;
  const patioW = 3.9;
  const patioH = 3.15;
  addBox(houseGroup, patioW + 0.26, 0.16, 0.34, patioX, FLOOR_LEVEL_Y + patioH - 0.14, HOUSE_BACK_Z - 0.12, matWhitePlastic);
  addBox(houseGroup, 0.16, patioH, 0.34, patioX - patioW / 2 - 0.06, FLOOR_LEVEL_Y - 0.12, HOUSE_BACK_Z - 0.12, matWhitePlastic);
  addBox(houseGroup, 0.16, patioH, 0.34, patioX + patioW / 2 + 0.06, FLOOR_LEVEL_Y - 0.12, HOUSE_BACK_Z - 0.12, matWhitePlastic);
  addBox(houseGroup, 0.14, patioH, 0.22, patioX, FLOOR_LEVEL_Y - 0.12, HOUSE_BACK_Z - 0.12, matWhitePlastic);
  addBox(houseGroup, patioW, patioH - 0.1, 0.06, patioX, FLOOR_LEVEL_Y - 0.05, HOUSE_BACK_Z - 0.08, matGlass, false, false);

  // White Retractable Awning (Store Banne) spanning from shuttered window across patio door
  addBox(houseGroup, 10.6, 0.26, 0.55, -2.5, EAVE_Y - 0.52, HOUSE_BACK_Z - 0.26, matWhitePlastic);

  // Silver-grey rain gutters & vertical downspouts
  addBox(houseGroup, HOUSE_W + 0.6, 0.16, 0.22, 0, EAVE_Y - 0.06, HOUSE_FRONT_Z + 0.24, matLightGrey);
  addBox(houseGroup, HOUSE_W + 0.6, 0.16, 0.22, 0, EAVE_Y - 0.06, HOUSE_BACK_Z - 0.24, matLightGrey);
  // Front-left vertical downspout
  addBox(houseGroup, 0.16, WALL_H, 0.16, -HOUSE_W / 2 + 0.25, WALL_BASE_Y, HOUSE_FRONT_Z + 0.22, matLightGrey);
  // Back-right vertical downspout (viewer's right = -X)
  addBox(houseGroup, 0.16, WALL_H, 0.16, -HOUSE_W / 2 + 1.5, WALL_BASE_Y, HOUSE_BACK_Z - 0.24, matLightGrey);

  // =========================================================================
  // 4. LIFT-OFF STRIPED TERRACOTTA ROOF GROUP (WITH INSTANCED STUDS & ANTENNA)
  // =========================================================================
  const roofGroup = new THREE.Group();
  root.add(roofGroup);

  const ROOF_H = 3.15;
  const ROOF_OVERHANG_X = 0.45;
  const ROOF_W = HOUSE_W + ROOF_OVERHANG_X * 2;
  const HALF_SPAN = HOUSE_D / 2 + 0.42; // 3.12
  const SLOPE_LEN = Math.hypot(HALF_SPAN, ROOF_H);
  const SLOPE_ANGLE = Math.atan2(ROOF_H, HALF_SPAN);

  // Brick gable end triangles (left -X and right +X)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-HOUSE_D / 2, 0);
  gableShape.lineTo(HOUSE_D / 2, 0);
  gableShape.lineTo(0, ROOF_H - 0.06);
  gableShape.closePath();

  const gableGeo = track(
    new THREE.ExtrudeGeometry(gableShape, {
      depth: 0.42,
      bevelEnabled: false,
    }),
  );
  const leftGable = new THREE.Mesh(gableGeo, matSideWall);
  leftGable.rotation.y = Math.PI / 2;
  leftGable.position.set(-HOUSE_W / 2, EAVE_Y, HOUSE_Z_CENTER);
  leftGable.castShadow = true;
  leftGable.receiveShadow = true;
  roofGroup.add(leftGable);

  const rightGable = new THREE.Mesh(gableGeo, matSideWall);
  rightGable.rotation.y = Math.PI / 2;
  rightGable.position.set(HOUSE_W / 2 - 0.42, EAVE_Y, HOUSE_Z_CENTER);
  rightGable.castShadow = true;
  rightGable.receiveShadow = true;
  roofGroup.add(rightGable);

  // Striped Terracotta / Orange-Brown / Ochre Roof Slopes + Instanced Studs
  const roofStripeColors = [0xb65529, 0xc97338, 0xd8934e, 0xae4f26, 0xcc7b3f];
  const stripeCount = 24;
  const stripeW = ROOF_W / stripeCount;

  const roofStudTransforms: Array<{
    pos: THREE.Vector3;
    quat: THREE.Quaternion;
    colorHex: number;
  }> = [];

  const qFront = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(SLOPE_ANGLE, 0, 0),
  );
  const qBack = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(-SLOPE_ANGLE, 0, 0),
  );

  for (let i = 0; i < stripeCount; i++) {
    const colorHex = roofStripeColors[i % roofStripeColors.length];
    const stripeMat = track(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.28,
        metalness: 0.04,
      }),
    );

    const sx = -ROOF_W / 2 + stripeW * (i + 0.5);

    // Front slope (+Z)
    const fPlate = new THREE.Mesh(
      track(new THREE.BoxGeometry(stripeW - 0.025, 0.24, SLOPE_LEN)),
      stripeMat,
    );
    fPlate.position.set(
      sx,
      EAVE_Y + ROOF_H / 2,
      HOUSE_Z_CENTER + HALF_SPAN / 2,
    );
    fPlate.rotation.x = SLOPE_ANGLE;
    fPlate.castShadow = true;
    fPlate.receiveShadow = true;
    roofGroup.add(fPlate);

    // Back slope (-Z)
    const bPlate = new THREE.Mesh(
      track(new THREE.BoxGeometry(stripeW - 0.025, 0.24, SLOPE_LEN)),
      stripeMat,
    );
    bPlate.position.set(
      sx,
      EAVE_Y + ROOF_H / 2,
      HOUSE_Z_CENTER - HALF_SPAN / 2,
    );
    bPlate.rotation.x = -SLOPE_ANGLE;
    bPlate.castShadow = true;
    bPlate.receiveShadow = true;
    roofGroup.add(bPlate);

    // Add authentic round Lego studs along each roof strip (6 rows per slope)
    for (let r = 0; r < 6; r++) {
      const t = (r + 0.55) / 6.3; // along slope from ridge to eave
      const yAlong = EAVE_Y + ROOF_H * (1 - t) + 0.16;
      const zOffset = HALF_SPAN * t;

      // Front slope stud
      roofStudTransforms.push({
        pos: new THREE.Vector3(
          sx,
          yAlong + Math.cos(SLOPE_ANGLE) * 0.02,
          HOUSE_Z_CENTER + zOffset + Math.sin(SLOPE_ANGLE) * 0.14,
        ),
        quat: qFront,
        colorHex,
      });

      // Back slope stud
      roofStudTransforms.push({
        pos: new THREE.Vector3(
          sx,
          yAlong + Math.cos(SLOPE_ANGLE) * 0.02,
          HOUSE_Z_CENTER - zOffset - Math.sin(SLOPE_ANGLE) * 0.14,
        ),
        quat: qBack,
        colorHex,
      });
    }
  }

  // Single InstancedMesh for all 288 roof studs with per-instance terracotta stripe color!
  const roofStudMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.26,
      metalness: 0.04,
    }),
  );
  const roofStudsMesh = new THREE.InstancedMesh(
    studGeo,
    roofStudMat,
    roofStudTransforms.length,
  );
  roofStudsMesh.castShadow = !isSoftwareGl;
  roofStudsMesh.receiveShadow = true;
  roofStudTransforms.forEach((st, idx) => {
    _dummy.position.copy(st.pos);
    _dummy.quaternion.copy(st.quat);
    _dummy.scale.set(1.15, 1.0, 1.15);
    _dummy.updateMatrix();
    roofStudsMesh.setMatrixAt(idx, _dummy.matrix);
    _color.setHex(st.colorHex);
    roofStudsMesh.setColorAt(idx, _color);
  });
  roofStudsMesh.instanceMatrix.needsUpdate = true;
  if (roofStudsMesh.instanceColor) roofStudsMesh.instanceColor.needsUpdate = true;
  roofStudsMesh.computeBoundingSphere();
  roofGroup.add(roofStudsMesh);

  // Smooth terracotta ridge beam cap
  const matRidge = track(
    new THREE.MeshStandardMaterial({
      color: 0xb9592b,
      roughness: 0.26,
      metalness: 0.04,
    }),
  );
  addBox(roofGroup, ROOF_W + 0.06, 0.34, 0.56, 0, EAVE_Y + ROOF_H - 0.12, HOUSE_Z_CENTER, matRidge);

  // Brick Chimney Stack on rear-left slope (+X side)
  addBox(roofGroup, 0.95, 1.55, 0.85, 7.6, EAVE_Y + ROOF_H - 0.65, HOUSE_Z_CENTER - 0.55, matTanTile);
  addBox(roofGroup, 1.1, 0.16, 1.0, 7.6, EAVE_Y + ROOF_H + 0.88, HOUSE_Z_CENTER - 0.55, matTanTile);

  // Iconic Grey Yagi TV Antenna on Left Gable (-X)
  const antGroup = new THREE.Group();
  antGroup.position.set(-HOUSE_W / 2 - 0.22, EAVE_Y + 2.25, HOUSE_Z_CENTER - 0.2);
  roofGroup.add(antGroup);
  // Mast
  addBox(antGroup, 0.12, 2.7, 0.12, 0, -0.6, 0, matLightGrey);
  // Horizontal boom
  addBox(antGroup, 1.85, 0.09, 0.09, 0.25, 1.75, 0, matLightGrey);
  // Cross elements
  [-0.55, -0.15, 0.25, 0.65, 1.05].forEach((ox, i) => {
    const len = 1.05 - i * 0.12;
    addBox(antGroup, 0.07, 0.07, len, ox, 1.76, 0, matLightGrey);
  });

  // =========================================================================
  // 5. FRONT YARD DETAILS (CYPRESSES, ARCHED WHITE FENCE, WALL, ROSES)
  // =========================================================================
  // Helper for rose flower bush cluster
  const addFlowerCluster = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    flowerMat: THREE.Material,
    radius = 0.55,
    blooms = 6,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    addBox(g, radius * 1.4, 0.42, radius * 1.4, 0, 0, 0, matHedgeDark);
    const bloomGeo = track(new THREE.CylinderGeometry(0.14, 0.11, 0.15, 8));
    for (let i = 0; i < blooms; i++) {
      const a = (i / blooms) * Math.PI * 2;
      const dist = i === 0 ? 0 : radius * 0.55;
      const m = new THREE.Mesh(bloomGeo, flowerMat);
      m.position.set(
        Math.cos(a) * dist,
        0.46 + (i % 2) * 0.12,
        Math.sin(a) * dist,
      );
      m.castShadow = true;
      g.add(m);
    }
  };

  // Front-left cream retaining wall + green hedge + pink rose line
  addBox(root, 0.46, 1.75, 5.4, -11.55, WALL_BASE_Y, 5.1, matCreamWall);
  addBox(root, 0.52, 0.12, 5.48, -11.55, WALL_BASE_Y + 1.75, 5.1, matCreamTile);
  addBox(root, 0.55, 2.2, 4.9, -11.0, WALL_BASE_Y, 5.1, matHedgeBright);
  for (let rz = 3.2; rz <= 7.0; rz += 0.85) {
    addFlowerCluster(root, -10.85, WALL_BASE_Y + 1.85, rz, matPinkFlower, 0.34, 4);
  }

  // Potted pink roses right on the front entrance porch
  addFlowerCluster(root, -1.55, FLOOR_LEVEL_Y + 0.08, HOUSE_FRONT_Z + 0.65, matPinkFlower, 0.36, 5);

  // --- TWO ICONIC TALL DARK-GREEN CYPRESS TREES ---
  const buildCypress = (cx: number, cz: number, height: number) => {
    const cg = new THREE.Group();
    cg.position.set(cx, WALL_BASE_Y, cz);
    root.add(cg);

    const tiers = 14;
    for (let t = 0; t < tiers; t++) {
      const progress = t / (tiers - 1);
      const tierH = height / tiers;
      const w = THREE.MathUtils.lerp(1.22, 0.22, Math.pow(progress, 1.35));
      const mat = t % 2 === 0 ? matCypress : matHedgeDark;
      addBox(cg, w, tierH + 0.04, w, 0, t * tierH, 0, mat);
      // Side brick studs for tactile Lego leaf silhouette
      if (t > 1 && t < tiers - 2) {
        const s = w * 0.52;
        addBox(cg, 0.14, 0.24, 0.24, s, t * tierH + 0.12, 0, matCypress, false, false);
        addBox(cg, 0.14, 0.24, 0.24, -s, t * tierH + 0.12, 0, matCypress, false, false);
        addBox(cg, 0.24, 0.24, 0.14, 0, t * tierH + 0.12, s, matCypress, false, false);
        addBox(cg, 0.24, 0.24, 0.14, 0, t * tierH + 0.12, -s, matCypress, false, false);
      }
    }
    // Pointed spire top
    const tip = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.18, 0.72, 6)),
      matCypress,
    );
    tip.position.y = height + 0.32;
    tip.castShadow = true;
    cg.add(tip);
  };

  buildCypress(0.25, 4.15, 9.75);
  buildCypress(1.9, 4.75, 8.75);

  // Front roses beside stairs & cypresses
  addFlowerCluster(root, -0.35, WALL_BASE_Y + 0.15, 5.5, matPinkFlower, 0.45, 5);
  addFlowerCluster(root, 0.6, WALL_BASE_Y + 0.15, 6.1, matRedFlower, 0.45, 5);
  addFlowerCluster(root, 3.0, WALL_BASE_Y + 0.15, 4.8, matRedFlower, 0.48, 5);

  // Front-right lush shrubs & tall ornamental grass tufts
  for (const [gx, gz, gh] of [
    [4.4, 4.5, 2.0],
    [8.2, 4.4, 2.1],
    [9.4, 5.1, 1.5],
  ]) {
    for (let b = 0; b < 5; b++) {
      const angle = (b / 5) * Math.PI * 2;
      addBox(
        root,
        0.18,
        gh * (0.8 + (b % 2) * 0.2),
        0.18,
        gx + Math.cos(angle) * 0.28,
        WALL_BASE_Y,
        gz + Math.sin(angle) * 0.28,
        matHedgeBright,
      );
    }
  }
  addBox(root, 2.2, 1.25, 1.7, 6.2, WALL_BASE_Y, 4.7, matHedgeDark);
  addBox(root, 1.8, 0.9, 1.4, 6.4, WALL_BASE_Y + 0.65, 4.6, matHedgeBright);

  // Iconic White Arched PVC Fence (3 arched bays along front-right) + Trimmed Hedge behind it
  const fenceZ = 7.45;
  addBox(root, 10.1, 1.9, 0.72, 6.5, WALL_BASE_Y, fenceZ - 0.65, matHedgeBright);

  const bayCount = 3;
  const fenceStartX = 1.65;
  const bayW = 3.2;
  for (let b = 0; b <= bayCount; b++) {
    const px = fenceStartX + b * bayW;
    // Square white fence post
    addBox(root, 0.34, 2.05, 0.34, px, WALL_BASE_Y, fenceZ, matWhitePlastic);
    addBox(root, 0.4, 0.1, 0.4, px, WALL_BASE_Y + 2.05, fenceZ, matLightGrey);

    if (b < bayCount) {
      const midX = px + bayW / 2;
      // Lower solid panel
      addBox(root, bayW - 0.24, 0.95, 0.18, midX, WALL_BASE_Y + 0.08, fenceZ, matWhitePlastic);
      // Curved upper arch rail (built cleanly from segmented curved top)
      for (let p = -3; p <= 3; p++) {
        const pxOff = midX + p * 0.36;
        const archH = Math.cos((p / 3.4) * (Math.PI / 2)) * 0.85;
        // Vertical picket
        addBox(root, 0.1, 0.28 + archH, 0.12, pxOff, WALL_BASE_Y + 0.96, fenceZ, matWhitePlastic);
        // Arch cap bead
        addBox(root, 0.38, 0.14, 0.18, pxOff, WALL_BASE_Y + 1.22 + archH, fenceZ, matWhitePlastic);
      }
    }
  }

  // =========================================================================
  // 6. BACKYARD DETAILS (TERRACE, DINING SET, WICKER LOUNGE, STAIRWELL, HEDGES, WILLOW)
  // =========================================================================
  // Tall perimeter green hedges on both left (+X) and right (-X) edges of backyard
  const buildTexturedHedge = (hx: number) => {
    addBox(root, 0.92, 3.15, 5.5, hx, WALL_BASE_Y, -4.9, matHedgeDark);
    addBox(root, 0.78, 0.32, 5.55, hx, WALL_BASE_Y + 3.15, -4.9, matHedgeBright);
    for (let z = -7.2; z <= -2.6; z += 0.75) {
      for (let y = 0.5; y <= 2.6; y += 0.75) {
        const innerSign = hx > 0 ? -1 : 1;
        addBox(
          root,
          0.22,
          0.42,
          0.42,
          hx + innerSign * 0.48,
          WALL_BASE_Y + y,
          z + ((y * 10) % 2) * 0.2,
          (Math.round(z + y) % 2 === 0) ? matHedgeBright : matHedgeDark,
          false,
          true,
        );
      }
    }
  };
  buildTexturedHedge(11.35);
  buildTexturedHedge(-11.35);

  // Backyard Left Basement Stairwell Ramp (+X side: x = 7.4 to 10.6)
  addBox(root, 2.8, 0.14, 4.6, 9.1, WALL_BASE_Y, -4.6, matConcrete, false, true);
  // Dark basement doorway recessed at bottom of ramp
  addBox(root, 2.2, 1.35, 0.22, 9.1, WALL_BASE_Y + 0.12, HOUSE_BACK_Z - 0.05, matCharcoal, false, false);
  // Twin cream retaining walls flanking the basement stairwell with tan tile coping
  addBox(root, 0.36, 1.45, 4.4, 7.65, WALL_BASE_Y, -4.55, matCreamWall);
  addBox(root, 0.4, 0.1, 4.46, 7.65, WALL_BASE_Y + 1.45, -4.55, matTanTile);
  addBox(root, 0.36, 1.45, 4.4, 10.55, WALL_BASE_Y, -4.55, matCreamWall);
  addBox(root, 0.4, 0.1, 4.46, 10.55, WALL_BASE_Y + 1.45, -4.55, matTanTile);

  // Elevated 2-Step Checkerboard Tile Terrace (x = -8.6 to +7.4, z = -5.6 to -2.4)
  const TERRACE_Y = WALL_BASE_Y + 0.72;
  addBox(root, 15.6, 0.72, 3.25, -0.5, WALL_BASE_Y, -4.0, matTanTile);
  // Two terrace steps descending to the backyard green lawn
  addBox(root, 15.6, 0.36, 0.55, -0.5, WALL_BASE_Y, -5.85, matTanTile);
  addBox(root, 15.6, 0.18, 0.45, -0.5, WALL_BASE_Y, -6.28, matTerracottaTile);

  // Checkerboard smooth tiles on top of terrace!
  const tileSize = 0.78;
  for (let ix = 0; ix < 20; ix++) {
    for (let iz = 0; iz < 4; iz++) {
      const tx = -8.0 + ix * tileSize;
      const tz = -2.78 - iz * tileSize;
      const isLight = (ix + iz) % 2 === 0;
      addBox(
        root,
        tileSize - 0.04,
        0.06,
        tileSize - 0.04,
        tx,
        TERRACE_Y,
        tz,
        isLight ? matCreamTile : matTerracottaTile,
        false,
        true,
      );
    }
  }

  // --- Outdoor Dining Table + 6 Slate-Grey Chairs (left-center of terrace) ---
  const tableX = 1.75;
  const tableZ = -4.25;
  // Tabletop + 4 legs
  addBox(root, 3.1, 0.14, 1.55, tableX, TERRACE_Y + 0.84, tableZ, matDarkGrey);
  for (const [lx, lz] of [
    [-1.35, -0.62],
    [1.35, -0.62],
    [-1.35, 0.62],
    [1.35, 0.62],
  ]) {
    addBox(root, 0.14, 0.84, 0.14, tableX + lx, TERRACE_Y + 0.05, tableZ + lz, matDarkGrey);
  }

  // Miniature brick garden chair builder
  const addGardenChair = (cx: number, cz: number, rotY: number) => {
    const ch = new THREE.Group();
    ch.position.set(cx, TERRACE_Y + 0.05, cz);
    ch.rotation.y = rotY;
    root.add(ch);
    addBox(ch, 0.68, 0.1, 0.66, 0, 0.46, 0, matDarkGrey);
    addBox(ch, 0.68, 0.72, 0.1, 0, 0.52, -0.28, matDarkGrey);
    for (const [lx, lz] of [
      [-0.27, -0.26],
      [0.27, -0.26],
      [-0.27, 0.26],
      [0.27, 0.26],
    ]) {
      addBox(ch, 0.09, 0.46, 0.09, lx, 0, lz, matDarkGrey);
    }
  };
  // 2 chairs on back side, 2 on lawn side, 1 at each end (total 6!)
  addGardenChair(tableX - 0.68, tableZ + 0.92, Math.PI);
  addGardenChair(tableX + 0.68, tableZ + 0.92, Math.PI);
  addGardenChair(tableX - 0.68, tableZ - 0.92, 0);
  addGardenChair(tableX + 0.68, tableZ - 0.92, 0);
  addGardenChair(tableX - 1.82, tableZ, Math.PI / 2);
  addGardenChair(tableX + 1.82, tableZ, -Math.PI / 2);

  // --- Light-Grey Wicker Armchair & Coffee Table (in front of sliding patio door) ---
  const loungeX = -5.6;
  const loungeZ = -4.25;
  // Wicker coffee table with dark glass top
  addBox(root, 1.35, 0.48, 1.05, loungeX + 1.35, TERRACE_Y + 0.05, loungeZ - 0.15, matLightGrey);
  addBox(root, 1.25, 0.06, 0.95, loungeX + 1.35, TERRACE_Y + 0.53, loungeZ - 0.15, matCharcoal);
  // Wicker armchair
  const chairGroup = new THREE.Group();
  chairGroup.position.set(loungeX - 0.95, TERRACE_Y + 0.05, loungeZ + 0.25);
  chairGroup.rotation.y = 0.28;
  root.add(chairGroup);
  addBox(chairGroup, 1.25, 0.46, 1.05, 0, 0, 0, matLightGrey);
  addBox(chairGroup, 1.25, 0.85, 0.2, 0, 0.42, -0.42, matLightGrey);
  addBox(chairGroup, 0.18, 0.52, 0.98, -0.54, 0.35, 0, matLightGrey);
  addBox(chairGroup, 0.18, 0.52, 0.98, 0.54, 0.35, 0, matLightGrey);

  // --- Backyard Flower Pots, Pink & Red Rose Beds, Birdhouse, Trash Bin & Weeping Willow ---
  // Pink rose border along left terrace steps
  for (let rx = 2.6; rx <= 6.2; rx += 0.9) {
    addFlowerCluster(root, rx, WALL_BASE_Y + 0.15, -6.35, matPinkFlower, 0.48, 5);
  }

  // 5 Colorful potted flowers along left-center terrace edge
  const potConfigs: Array<{
    x: number;
    z: number;
    potMat: THREE.Material;
    bloomMat: THREE.Material;
  }> = [
    { x: 6.4, z: -5.3, potMat: matBluePot, bloomMat: matYellowFlower },
    { x: 5.15, z: -5.35, potMat: matBluePot, bloomMat: matYellowFlower },
    { x: 4.05, z: -5.35, potMat: matDarkWood, bloomMat: matPinkFlower },
    { x: 2.95, z: -5.35, potMat: matTerracottaPot, bloomMat: matPinkFlower },
    { x: 1.85, z: -5.35, potMat: matBluePot, bloomMat: matYellowFlower },
  ];
  const potGeo = track(new THREE.CylinderGeometry(0.32, 0.22, 0.44, 12));
  potConfigs.forEach(({ x, z, potMat, bloomMat }) => {
    const pot = new THREE.Mesh(potGeo, potMat);
    pot.position.set(x, TERRACE_Y + 0.28, z);
    pot.castShadow = true;
    root.add(pot);
    addFlowerCluster(root, x, TERRACE_Y + 0.42, z, bloomMat, 0.24, 4);
  });

  // Wooden Birdhouse on Post (Nichoir) + blue pot at base
  const birdX = -4.25;
  const birdZ = -6.0;
  addBox(root, 0.16, 1.55, 0.16, birdX, WALL_BASE_Y, birdZ, matWood);
  addBox(root, 0.62, 0.56, 0.52, birdX, WALL_BASE_Y + 1.48, birdZ, matTanTile);
  const bRoof = new THREE.Mesh(track(new THREE.ConeGeometry(0.55, 0.45, 4)), matWood);
  bRoof.rotation.y = Math.PI / 4;
  bRoof.position.set(birdX, WALL_BASE_Y + 2.24, birdZ);
  bRoof.castShadow = true;
  root.add(bRoof);
  const hole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10)), matCharcoal);
  hole.rotation.x = Math.PI / 2;
  hole.position.set(birdX, WALL_BASE_Y + 1.78, birdZ - 0.25);
  root.add(hole);
  const bPot = new THREE.Mesh(potGeo, matBluePot);
  bPot.position.set(birdX, WALL_BASE_Y + 0.32, birdZ - 0.15);
  root.add(bPot);

  // Red rose bushes on right terrace side
  addFlowerCluster(root, -5.85, WALL_BASE_Y + 0.25, -6.15, matRedFlower, 0.58, 6);
  addFlowerCluster(root, -7.25, WALL_BASE_Y + 0.35, -5.5, matRedFlower, 0.5, 5);
  const redPot = new THREE.Mesh(potGeo, matTerracottaPot);
  redPot.position.set(-3.15, TERRACE_Y + 0.28, -5.25);
  root.add(redPot);
  addFlowerCluster(root, -3.15, TERRACE_Y + 0.42, -5.25, matRedFlower, 0.24, 4);

  // Charcoal-Grey Cylindrical Trash Bin (Poubelle) near right hedge
  const binGroup = new THREE.Group();
  binGroup.position.set(-7.95, WALL_BASE_Y + 0.12, -6.65);
  root.add(binGroup);
  const binBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.46, 0.38, 1.05, 14)),
    matCharcoal,
  );
  binBody.position.y = 0.52;
  binBody.castShadow = true;
  binGroup.add(binBody);
  const binLid = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 14)),
    matDarkGrey,
  );
  binLid.position.y = 1.08;
  binGroup.add(binLid);

  // Cascading Weeping Willow / Shrub (Saule pleureur) in back-right corner (-X, -Z)
  const willowGroup = new THREE.Group();
  willowGroup.position.set(-10.15, WALL_BASE_Y + 0.1, -6.4);
  root.add(willowGroup);
  // Trunk
  const trunk = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.24, 0.34, 2.2, 8)),
    matDarkWood,
  );
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  willowGroup.add(trunk);
  // Cascading multi-layered green brick foliage crown
  const crownGeo = track(new THREE.DodecahedronGeometry(1.15, 0));
  const crownMain = new THREE.Mesh(crownGeo, matHedgeBright);
  crownMain.position.set(0, 2.55, 0);
  crownMain.scale.set(1.15, 1.25, 1.15);
  crownMain.castShadow = true;
  willowGroup.add(crownMain);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const drop = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.48, 1.55 + (i % 2) * 0.4, 0.42)),
      i % 2 === 0 ? matHedgeBright : matHedgeDark,
    );
    drop.position.set(
      Math.cos(ang) * 0.92,
      1.65 - (i % 2) * 0.18,
      Math.sin(ang) * 0.92,
    );
    drop.rotation.y = -ang;
    drop.rotation.z = 0.14;
    drop.castShadow = true;
    willowGroup.add(drop);
  }

  return {
    roofGroup,
    disposeAssets: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export function NordHouse3D() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('front');
  const [roofOpen, setRoofOpen] = useState(false);
  const [dockExpanded, setDockExpanded] = useState(true);
  const [webglLost, setWebglLost] = useState(false);

  // Refs bridging React controls to Three.js without remounting WebGL
  const roofOpenRef = useRef(false);
  const triggerPresetRef = useRef<((preset: CameraPreset) => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    roofOpenRef.current = roofOpen;
    requestRenderRef.current?.();
  }, [roofOpen]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    // Software WebGL detection from GPU renderer string (never userAgent)
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = mount.clientWidth || 720;
    const height = mount.clientHeight || 480;
    renderer.setSize(width, height);
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Scene matching warm studio cyclorama backdrop of all 5 product photos
    const scene = new THREE.Scene();
    const studioBg = new THREE.Color('#d7d1c6');
    scene.background = studioBg;
    scene.fog = new THREE.Fog('#d7d1c6', 44, 92);

    // Mandatory studio environment map via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // Camera
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.2, 160);
    const initialPreset = CAMERA_PRESETS[0];
    camera.position.set(...initialPreset.position);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 10.5;
    controls.maxDistance = 42;
    controls.maxPolarAngle = Math.PI * 0.475;
    controls.minPolarAngle = 0.14;
    controls.enablePan = false;
    controls.update();

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xf6f8ff, 0xcabca6, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.85);
    keyLight.position.set(-16, 26, 20);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 6;
    keyLight.shadow.camera.far = 65;
    keyLight.shadow.camera.left = -18;
    keyLight.shadow.camera.right = 18;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe4eeff, 0.72);
    rimLight.position.set(18, 16, -20);
    scene.add(rimLight);

    // Build detailed Nord House Brick Model
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { roofGroup, disposeAssets } = buildNordHouseScene(
      scene,
      maxAniso,
      isSoftwareGl,
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Smooth camera preset transition + roof lift state
    let transitionActive = false;
    const goalCamPos = new THREE.Vector3(...initialPreset.position);
    const goalTarget = new THREE.Vector3(...initialPreset.target);
    let lastTime = performance.now();

    // On-demand coalesced rendering + software WebGL pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        let needsMoreFrames = false;

        // Smoothly damp roof open/close lift
        const targetRoofY = roofOpenRef.current ? 4.4 : 0;
        if (Math.abs(roofGroup.position.y - targetRoofY) > 0.012) {
          roofGroup.position.y = THREE.MathUtils.damp(
            roofGroup.position.y,
            targetRoofY,
            7.5,
            dt,
          );
          needsMoreFrames = true;
        } else {
          roofGroup.position.y = targetRoofY;
        }

        // Smooth camera preset transition (cancels on user drag!)
        if (transitionActive) {
          const alpha = 1 - Math.exp(-7.0 * dt);
          camera.position.lerp(goalCamPos, alpha);
          controls.target.lerp(goalTarget, alpha);
          if (
            camera.position.distanceTo(goalCamPos) < 0.06 &&
            controls.target.distanceTo(goalTarget) < 0.06
          ) {
            camera.position.copy(goalCamPos);
            controls.target.copy(goalTarget);
            transitionActive = false;
          } else {
            needsMoreFrames = true;
          }
        }

        if (controls.update()) {
          needsMoreFrames = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;
    triggerPresetRef.current = (preset: CameraPreset) => {
      goalCamPos.set(...preset.position);
      goalTarget.set(...preset.target);
      transitionActive = true;
      lastTime = performance.now();
      requestRender();
    };

    // Cancel camera transition immediately if user starts orbiting
    const onControlStart = () => {
      transitionActive = false;
      renderer.domElement.style.cursor = 'grabbing';
    };
    const onControlEnd = () => {
      renderer.domElement.style.cursor = 'grab';
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);
    controls.addEventListener('change', onControlChange);

    // ResizeObserver for clean responsive fit
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(mount);

    // Initial render
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposeAssets();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      requestRenderRef.current = null;
      triggerPresetRef.current = null;
    };
  }, []);

  const handleSelectPreset = (preset: CameraPreset) => {
    setActivePreset(preset.id);
    triggerPresetRef.current?.(preset);
  };

  const handleReset = () => {
    setRoofOpen(false);
    setActivePreset('front');
    triggerPresetRef.current?.(CAMERA_PRESETS[0]);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#d7d1c6] select-none">
      {/* Dedicated empty WebGL mount container */}
      <div ref={containerRef} className="h-full w-full" />

      {/* Graceful fallback if WebGL context is unavailable */}
      {webglLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#141820] p-6 text-center">
          <p className="text-sm font-medium text-white">
            Aperçu 3D temporairement indisponible sur ce navigateur.
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Utilisez les onglets photo ci-dessous pour inspecter les 3 vues
            haute définition.
          </p>
        </div>
      )}

      {/* Minimal top-left studio hint (solid rgba, zero backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg border border-black/10 bg-[#141820]/88 px-3 py-1.5 text-[11px] font-medium text-zinc-200">
        Glissez pour pivoter à 360° · Molette pour zoomer
      </div>

      {/* Collapsible Unified Bottom Control Dock (Zero Viewport Occlusion) */}
      <div className="pointer-events-none absolute right-0 bottom-3 left-0 z-10 flex flex-col items-center px-3">
        <button
          type="button"
          onClick={() => setDockExpanded((prev) => !prev)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#141820]/92 px-3 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:border-[#d4a359]/60 hover:text-[#eab96e] focus-visible:outline-2 focus-visible:outline-[#d4a359]"
        >
          {dockExpanded ? (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>Masquer les commandes</span>
            </>
          ) : (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>Commandes 3D</span>
            </>
          )}
        </button>

        {dockExpanded && (
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-[#141820]/94 p-1.5 shadow-xl">
            <div className="flex items-center gap-1">
              {CAMERA_PRESETS.map((preset) => {
                const isActive = activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#d4a359] ${
                      isActive
                        ? 'bg-[#d4a359] text-[#0c0e12]'
                        : 'text-zinc-200 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>

            <span
              className="hidden h-5 w-px bg-white/15 sm:inline-block"
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={() => setRoofOpen((prev) => !prev)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#d4a359] ${
                roofOpen
                  ? 'bg-[#eab96e]/20 text-[#eab96e] ring-1 ring-[#eab96e]/50'
                  : 'text-zinc-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{roofOpen ? 'Fermer le toit' : 'Ouvrir le toit'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              title="Réinitialiser la vue 3D"
              aria-label="Réinitialiser la vue 3D"
              className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#d4a359]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
