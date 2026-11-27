import * as THREE from 'three';
import { RegionalSetId } from '../data/sets';
import {
  BrickPalette,
  addBox,
  addColoredSlopedStuds,
  addFlowerCluster,
  addInstancedStuds,
  buildAlpineFir,
  buildCollectorPlinth,
  buildCypressTree,
} from './brickMaterials';

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface BuiltRegionalHouse {
  roofGroup: THREE.Group;
  presets: CameraPreset[];
  roofLiftHeight: number;
}

// Helper for crisp brick-framed window with optional roller shutter or hinged side shutters
function addBrickWindow(
  parent: THREE.Object3D,
  p: BrickPalette,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  facingSign: 1 | -1,
  opts: {
    frameMat?: THREE.Material;
    rollerShutter?: boolean;
    sideShutterMat?: THREE.Material;
    mullion?: boolean;
    flowerBoxMat?: THREE.Material;
    flowerMat?: THREE.Material;
  } = {},
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);

  const frameMat = opts.frameMat ?? p.whitePlastic;
  const fz = facingSign * 0.12;

  addBox(g, p, w + 0.22, 0.15, 0.34, 0, h - 0.08, fz, frameMat);
  addBox(g, p, w + 0.28, 0.14, 0.4, 0, -0.1, fz, frameMat);
  addBox(g, p, 0.14, h, 0.32, -w / 2 - 0.05, 0, fz, frameMat);
  addBox(g, p, 0.14, h, 0.32, w / 2 + 0.05, 0, fz, frameMat);

  addBox(g, p, w, h, 0.08, 0, 0, fz - facingSign * 0.06, p.charcoal, false, false);
  addBox(g, p, w - 0.06, h - 0.06, 0.05, 0, 0.03, fz + facingSign * 0.02, p.glass, false, false);

  if (opts.mullion !== false) {
    addBox(g, p, 0.1, h - 0.04, 0.14, 0, 0.02, fz + facingSign * 0.06, frameMat);
  }

  if (opts.rollerShutter) {
    const shH = h * 0.56;
    addBox(g, p, w + 0.06, shH, 0.16, 0, h - shH, fz + facingSign * 0.11, p.whitePlastic);
    for (let s = 1; s < 6; s++) {
      addBox(
        g,
        p,
        w + 0.04,
        0.025,
        0.18,
        0,
        h - (shH / 6) * s,
        fz + facingSign * 0.12,
        p.lightGrey,
        false,
        false,
      );
    }
  }

  if (opts.sideShutterMat) {
    const sw = Math.max(0.55, w * 0.38);
    addBox(g, p, sw, h + 0.04, 0.14, -w / 2 - sw / 2 - 0.14, -0.02, fz + facingSign * 0.1, opts.sideShutterMat);
    addBox(g, p, sw, h + 0.04, 0.14, w / 2 + sw / 2 + 0.14, -0.02, fz + facingSign * 0.1, opts.sideShutterMat);
  }

  if (opts.flowerBoxMat && opts.flowerMat) {
    addBox(g, p, w + 0.16, 0.34, 0.36, 0, -0.4, fz + facingSign * 0.24, opts.flowerBoxMat);
    const count = 4;
    for (let i = 0; i < count; i++) {
      const fx = -w * 0.36 + (i / (count - 1)) * w * 0.72;
      addBox(g, p, 0.22, 0.18, 0.22, fx, -0.06, fz + facingSign * 0.26, p.hedgeDark, false, false);
      addBox(g, p, 0.16, 0.15, 0.16, fx, 0.08, fz + facingSign * 0.26, opts.flowerMat, false, false);
    }
  }
}

// Generic helper to add a striped pitched roof with authentic InstancedMesh Lego studs
function buildStripedGableRoof(
  roofGroup: THREE.Group,
  p: BrickPalette,
  opts: {
    centerX: number;
    centerZ: number;
    widthX: number;
    halfSpanZ: number;
    eaveY: number;
    roofH: number;
    stripeColors: number[];
    stripeCount: number;
    studRows?: number;
    ridgeColor?: number;
    gableMat?: THREE.Material;
    gableInsetX?: number;
    rotateY90?: boolean;
    isSoftwareGl: boolean;
  },
) {
  const g = new THREE.Group();
  g.position.set(opts.centerX, 0, opts.centerZ);
  if (opts.rotateY90) g.rotation.y = Math.PI / 2;
  roofGroup.add(g);

  const slopeLen = Math.hypot(opts.halfSpanZ, opts.roofH);
  const slopeAngle = Math.atan2(opts.roofH, opts.halfSpanZ);
  const stripeW = opts.widthX / opts.stripeCount;

  // Optional gable triangles
  if (opts.gableMat) {
    const span = opts.halfSpanZ - 0.36;
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-span, 0);
    gableShape.lineTo(span, 0);
    gableShape.lineTo(0, opts.roofH - 0.06);
    gableShape.closePath();

    const gableGeo = p.track(
      new THREE.ExtrudeGeometry(gableShape, { depth: 0.42, bevelEnabled: false }),
    );
    const inset = opts.gableInsetX ?? 0.44;
    const leftG = new THREE.Mesh(gableGeo, opts.gableMat);
    leftG.rotation.y = Math.PI / 2;
    leftG.position.set(-opts.widthX / 2 + inset, opts.eaveY, 0);
    leftG.castShadow = true;
    leftG.receiveShadow = true;
    g.add(leftG);

    const rightG = new THREE.Mesh(gableGeo, opts.gableMat);
    rightG.rotation.y = Math.PI / 2;
    rightG.position.set(opts.widthX / 2 - inset - 0.42, opts.eaveY, 0);
    rightG.castShadow = true;
    rightG.receiveShadow = true;
    g.add(rightG);
  }

  const studTransforms: Array<{
    pos: THREE.Vector3;
    quat: THREE.Quaternion;
    colorHex: number;
  }> = [];
  const qFront = new THREE.Quaternion().setFromEuler(new THREE.Euler(slopeAngle, 0, 0));
  const qBack = new THREE.Quaternion().setFromEuler(new THREE.Euler(-slopeAngle, 0, 0));
  const studRows = opts.studRows ?? 6;

  for (let i = 0; i < opts.stripeCount; i++) {
    const colorHex = opts.stripeColors[i % opts.stripeColors.length];
    const stripeMat = p.track(
      new THREE.MeshPhysicalMaterial({
        color: colorHex,
        roughness: 0.26,
        metalness: 0.03,
        clearcoat: opts.isSoftwareGl ? 0.14 : 0.45,
        clearcoatRoughness: 0.22,
      }),
    );

    const sx = -opts.widthX / 2 + stripeW * (i + 0.5);

    const fPlate = new THREE.Mesh(
      p.track(new THREE.BoxGeometry(stripeW - 0.025, 0.24, slopeLen)),
      stripeMat,
    );
    fPlate.position.set(sx, opts.eaveY + opts.roofH / 2, opts.halfSpanZ / 2);
    fPlate.rotation.x = slopeAngle;
    fPlate.castShadow = true;
    fPlate.receiveShadow = true;
    g.add(fPlate);

    const bPlate = new THREE.Mesh(
      p.track(new THREE.BoxGeometry(stripeW - 0.025, 0.24, slopeLen)),
      stripeMat,
    );
    bPlate.position.set(sx, opts.eaveY + opts.roofH / 2, -opts.halfSpanZ / 2);
    bPlate.rotation.x = -slopeAngle;
    bPlate.castShadow = true;
    bPlate.receiveShadow = true;
    g.add(bPlate);

    for (let r = 0; r < studRows; r++) {
      const t = (r + 0.55) / (studRows + 0.3);
      const yAlong = opts.eaveY + opts.roofH * (1 - t) + 0.16;
      const zOff = opts.halfSpanZ * t;
      studTransforms.push({
        pos: new THREE.Vector3(
          sx,
          yAlong + Math.cos(slopeAngle) * 0.02,
          zOff + Math.sin(slopeAngle) * 0.14,
        ),
        quat: qFront,
        colorHex,
      });
      studTransforms.push({
        pos: new THREE.Vector3(
          sx,
          yAlong + Math.cos(slopeAngle) * 0.02,
          -zOff - Math.sin(slopeAngle) * 0.14,
        ),
        quat: qBack,
        colorHex,
      });
    }
  }

  addColoredSlopedStuds(g, p, studTransforms, opts.isSoftwareGl);

  const ridgeMat = p.track(
    new THREE.MeshPhysicalMaterial({
      color: opts.ridgeColor ?? opts.stripeColors[0],
      roughness: 0.24,
      metalness: 0.03,
      clearcoat: opts.isSoftwareGl ? 0.12 : 0.45,
    }),
  );
  addBox(g, p, opts.widthX + 0.06, 0.34, 0.56, 0, opts.eaveY + opts.roofH - 0.12, 0, ridgeMat);
}

// ============================================================================
// 1. NORD-PAS-DE-CALAIS — Maison en Briques Rouges du Nord (NPC-1997)
// ============================================================================
function buildNordHouse(
  root: THREE.Group,
  p: BrickPalette,
  isSoftwareGl: boolean,
): BuiltRegionalHouse {
  const WALL_BASE_Y = buildCollectorPlinth(
    root,
    p,
    24,
    16,
    'NPC-1997 · Nord-Pas-de-Calais',
    p.lawn,
  );
  const BASE_Y = WALL_BASE_Y - 0.18;

  // Gravel driveway (front-left)
  addBox(root, p, 12.6, 0.22, 5.9, -5.6, BASE_Y + 0.02, 5.0, p.gravel, false, true);

  // Instanced green lawn studs (back lawn & front-right garden)
  const lawnStuds: Array<[number, number, number]> = [];
  for (let x = -11.5; x <= 11.5; x += 0.5) {
    for (let z = -7.7; z <= -5.2; z += 0.5) {
      lawnStuds.push([x, BASE_Y + 0.23, z]);
    }
  }
  for (let x = 1.2; x <= 11.5; x += 0.5) {
    for (let z = 2.6; z <= 7.0; z += 0.5) {
      lawnStuds.push([x, BASE_Y + 0.23, z]);
    }
  }
  addInstancedStuds(root, p, p.lawn, lawnStuds);

  // Main Brick House Body
  const HOUSE_W = 18.8;
  const HOUSE_D = 5.4;
  const HOUSE_Z = 0.3;
  const FRONT_Z = HOUSE_Z + HOUSE_D / 2;
  const BACK_Z = HOUSE_Z - HOUSE_D / 2;
  const WALL_H = 4.6;
  const EAVE_Y = WALL_BASE_Y + WALL_H;
  const FLOOR_Y = WALL_BASE_Y + 1.5;
  const WALL_T = 0.46;

  const nordTones = ['#b67848', '#a96c3f', '#bf8251', '#9c6238', '#c48959', '#ad7042'];
  const matFrontWall = p.makeMasonryMat(nordTones, '#6e4223', 4.8, 1.35, 16, 8, 1997);
  const matSideWall = p.makeMasonryMat(nordTones, '#6e4223', 1.6, 1.35, 16, 8, 1998);

  // Semi-buried basement foundation + hollow main floor walls
  addBox(root, p, HOUSE_W, 1.5, HOUSE_D, 0, WALL_BASE_Y, HOUSE_Z, matFrontWall);
  addBox(root, p, HOUSE_W, WALL_H - 1.5, WALL_T, 0, FLOOR_Y, FRONT_Z - WALL_T / 2, matFrontWall);
  addBox(root, p, HOUSE_W, WALL_H - 1.5, WALL_T, 0, FLOOR_Y, BACK_Z + WALL_T / 2, matFrontWall);
  addBox(root, p, WALL_T, WALL_H - 1.5, HOUSE_D - WALL_T * 2, -HOUSE_W / 2 + WALL_T / 2, FLOOR_Y, HOUSE_Z, matSideWall);
  addBox(root, p, WALL_T, WALL_H - 1.5, HOUSE_D - WALL_T * 2, HOUSE_W / 2 - WALL_T / 2, FLOOR_Y, HOUSE_Z, matSideWall);

  // Interior floorplan (revealed when roof lifts!)
  addBox(root, p, HOUSE_W - 0.96, 0.16, HOUSE_D - 0.96, 0, FLOOR_Y, HOUSE_Z, p.creamTile, false, true);
  addBox(root, p, 0.24, 2.75, 4.4, -3.8, FLOOR_Y + 0.16, HOUSE_Z, p.creamWall);
  addBox(root, p, 0.24, 2.75, 4.4, 1.4, FLOOR_Y + 0.16, HOUSE_Z, p.creamWall);
  addBox(root, p, 4.2, 0.05, 2.6, 5.2, FLOOR_Y + 0.18, 0.4, p.terracottaTile, false, true);
  addBox(root, p, 2.6, 0.55, 0.95, 5.4, FLOOR_Y + 0.22, 1.55, p.darkGrey);
  addBox(root, p, 2.6, 0.95, 0.28, 5.4, FLOOR_Y + 0.22, 1.92, p.darkGrey);
  addBox(root, p, 1.4, 0.38, 0.8, 5.2, FLOOR_Y + 0.22, 0.1, p.wood);
  addBox(root, p, 2.2, 0.65, 1.1, -1.2, FLOOR_Y + 0.16, -0.4, p.wood);
  addBox(root, p, 3.8, 0.78, 0.72, -6.5, FLOOR_Y + 0.16, -1.45, p.whitePlastic);
  addBox(root, p, 3.8, 0.1, 0.78, -6.5, FLOOR_Y + 0.94, -1.45, p.darkGrey);

  // Front Garage Door (recessed basement)
  addBox(root, p, 3.5, 1.65, 0.24, -6.7, WALL_BASE_Y + 0.04, FRONT_Z - 0.02, p.whitePlastic);
  for (let i = 1; i <= 4; i++) {
    addBox(root, p, 3.42, 0.03, 0.28, -6.7, WALL_BASE_Y + i * 0.34, FRONT_Z, p.lightGrey, false, false);
  }

  // Front Windows
  addBrickWindow(root, p, -6.7, FLOOR_Y + 0.65, FRONT_Z, 2.0, 1.55, 1, { rollerShutter: true });
  addBrickWindow(root, p, 3.1, FLOOR_Y + 0.65, FRONT_Z, 1.75, 1.55, 1, { rollerShutter: true });
  addBrickWindow(root, p, 6.7, FLOOR_Y + 0.65, FRONT_Z, 2.15, 1.55, 1);

  // Recessed Front Entrance Door (arched fanlight) + Sidelight + 6-Step Staircase
  const doorX = -2.9;
  addBox(root, p, 1.65, 2.55, 0.28, doorX, FLOOR_Y + 0.04, FRONT_Z + 0.02, p.whitePlastic);
  const fanMesh = new THREE.Mesh(
    p.track(new THREE.CylinderGeometry(0.48, 0.48, 0.1, 18, 1, false, 0, Math.PI)),
    p.charcoal,
  );
  fanMesh.rotation.z = Math.PI / 2;
  fanMesh.rotation.y = Math.PI / 2;
  fanMesh.position.set(doorX, FLOOR_Y + 2.02, FRONT_Z + 0.15);
  root.add(fanMesh);
  const knob = new THREE.Mesh(p.track(new THREE.SphereGeometry(0.08, 10, 10)), p.lightGrey);
  knob.position.set(doorX + 0.52, FLOOR_Y + 1.15, FRONT_Z + 0.2);
  root.add(knob);
  addBrickWindow(root, p, -1.4, FLOOR_Y + 1.25, FRONT_Z, 0.5, 1.15, 1, { mullion: false });
  addBox(root, p, 0.45, 0.65, 0.55, -4.1, EAVE_Y - 0.72, FRONT_Z + 0.25, p.tanTile);

  const stairX = -2.25;
  addBox(root, p, 3.6, 1.5, 1.1, stairX, WALL_BASE_Y, FRONT_Z + 0.55, p.creamWall);
  addBox(root, p, 3.6, 0.08, 1.12, stairX, FLOOR_Y, FRONT_Z + 0.55, p.tanTile);
  for (let step = 0; step < 5; step++) {
    const stepY = WALL_BASE_Y + (4 - step) * 0.28;
    const stepZ = FRONT_Z + 1.28 + step * 0.48;
    addBox(root, p, 3.2, 0.28, 0.5, stairX, stepY, stepZ, p.wood);
    addBox(root, p, 3.16, 0.05, 0.42, stairX, stepY + 0.28, stepZ - 0.02, p.gravel, false, true);
  }
  addBox(root, p, 0.38, 2.05, 1.6, -4.05, WALL_BASE_Y, FRONT_Z + 0.8, p.creamWall);
  addBox(root, p, 0.42, 0.12, 1.66, -4.05, WALL_BASE_Y + 2.05, FRONT_Z + 0.8, p.tanTile);
  addBox(root, p, 0.38, 1.45, 1.4, -4.05, WALL_BASE_Y, FRONT_Z + 2.2, p.creamWall);
  addBox(root, p, 0.42, 0.12, 1.46, -4.05, WALL_BASE_Y + 1.45, FRONT_Z + 2.2, p.tanTile);
  addBox(root, p, 0.38, 0.85, 1.1, -4.05, WALL_BASE_Y, FRONT_Z + 3.3, p.creamWall);
  addBox(root, p, 0.42, 0.12, 1.16, -4.05, WALL_BASE_Y + 0.85, FRONT_Z + 3.3, p.tanTile);

  // Back Facade (-Z): windows, sliding patio door & white retractable awning
  addBrickWindow(root, p, 6.7, FLOOR_Y + 0.55, BACK_Z, 2.05, 1.55, -1);
  addBrickWindow(root, p, 2.3, FLOOR_Y + 0.55, BACK_Z, 1.95, 1.55, -1, { rollerShutter: true });
  addBrickWindow(root, p, -1.1, FLOOR_Y + 0.65, BACK_Z, 0.72, 1.45, -1, { mullion: false });

  const patioX = -5.4;
  const patioW = 3.9;
  const patioH = 3.15;
  addBox(root, p, patioW + 0.26, 0.16, 0.34, patioX, FLOOR_Y + patioH - 0.14, BACK_Z - 0.12, p.whitePlastic);
  addBox(root, p, 0.16, patioH, 0.34, patioX - patioW / 2 - 0.06, FLOOR_Y - 0.12, BACK_Z - 0.12, p.whitePlastic);
  addBox(root, p, 0.16, patioH, 0.34, patioX + patioW / 2 + 0.06, FLOOR_Y - 0.12, BACK_Z - 0.12, p.whitePlastic);
  addBox(root, p, 0.14, patioH, 0.22, patioX, FLOOR_Y - 0.12, BACK_Z - 0.12, p.whitePlastic);
  addBox(root, p, patioW, patioH - 0.1, 0.06, patioX, FLOOR_Y - 0.05, BACK_Z - 0.08, p.glass, false, false);
  addBox(root, p, 10.6, 0.26, 0.55, -2.5, EAVE_Y - 0.52, BACK_Z - 0.26, p.whitePlastic);

  // Rain Gutters & Vertical Downspouts
  addBox(root, p, HOUSE_W + 0.6, 0.16, 0.22, 0, EAVE_Y - 0.06, FRONT_Z + 0.24, p.lightGrey);
  addBox(root, p, HOUSE_W + 0.6, 0.16, 0.22, 0, EAVE_Y - 0.06, BACK_Z - 0.24, p.lightGrey);
  addBox(root, p, 0.16, WALL_H, 0.16, -HOUSE_W / 2 + 0.25, WALL_BASE_Y, FRONT_Z + 0.22, p.lightGrey);
  addBox(root, p, 0.16, WALL_H, 0.16, -HOUSE_W / 2 + 1.5, WALL_BASE_Y, BACK_Z - 0.24, p.lightGrey);

  // Striped Terracotta Roof Group (liftable) + Chimney + Yagi Antenna
  const roofGroup = new THREE.Group();
  root.add(roofGroup);
  const ROOF_H = 3.15;
  buildStripedGableRoof(roofGroup, p, {
    centerX: 0,
    centerZ: HOUSE_Z,
    widthX: HOUSE_W + 0.9,
    halfSpanZ: HOUSE_D / 2 + 0.42,
    eaveY: EAVE_Y,
    roofH: ROOF_H,
    stripeColors: [0xb65529, 0xc97338, 0xd8934e, 0xae4f26, 0xcc7b3f],
    stripeCount: 24,
    ridgeColor: 0xb9592b,
    gableMat: matSideWall,
    isSoftwareGl,
  });

  addBox(roofGroup, p, 0.95, 1.55, 0.85, 7.6, EAVE_Y + ROOF_H - 0.65, HOUSE_Z - 0.55, p.tanTile);
  addBox(roofGroup, p, 1.1, 0.16, 1.0, 7.6, EAVE_Y + ROOF_H + 0.88, HOUSE_Z - 0.55, p.tanTile);

  // Grey Yagi TV Antenna on Left Gable (-X)
  const antGroup = new THREE.Group();
  antGroup.position.set(-HOUSE_W / 2 - 0.22, EAVE_Y + 2.25, HOUSE_Z - 0.2);
  roofGroup.add(antGroup);
  addBox(antGroup, p, 0.12, 2.7, 0.12, 0, -0.6, 0, p.lightGrey);
  addBox(antGroup, p, 1.85, 0.09, 0.09, 0.25, 1.75, 0, p.lightGrey);
  [-0.55, -0.15, 0.25, 0.65, 1.05].forEach((ox, i) => {
    addBox(antGroup, p, 0.07, 0.07, 1.05 - i * 0.12, ox, 1.76, 0, p.lightGrey);
  });

  // Front Yard: Cream wall, rose hedge, twin cypresses, shrubs, white arched fence
  addBox(root, p, 0.46, 1.75, 5.4, -11.55, WALL_BASE_Y, 5.1, p.creamWall);
  addBox(root, p, 0.52, 0.12, 5.48, -11.55, WALL_BASE_Y + 1.75, 5.1, p.creamTile);
  addBox(root, p, 0.55, 2.2, 4.9, -11.0, WALL_BASE_Y, 5.1, p.hedgeBright);
  for (let rz = 3.2; rz <= 7.0; rz += 0.85) {
    addFlowerCluster(root, p, -10.85, WALL_BASE_Y + 1.85, rz, p.pinkFlower, 0.34, 4);
  }
  addFlowerCluster(root, p, -1.55, FLOOR_Y + 0.08, FRONT_Z + 0.65, p.pinkFlower, 0.36, 5);

  buildCypressTree(root, p, 0.25, WALL_BASE_Y, 4.15, 9.75);
  buildCypressTree(root, p, 1.9, WALL_BASE_Y, 4.75, 8.75);

  addFlowerCluster(root, p, -0.35, WALL_BASE_Y + 0.15, 5.5, p.pinkFlower, 0.45, 5);
  addFlowerCluster(root, p, 0.6, WALL_BASE_Y + 0.15, 6.1, p.redFlower, 0.45, 5);
  addFlowerCluster(root, p, 3.0, WALL_BASE_Y + 0.15, 4.8, p.redFlower, 0.48, 5);

  for (const [gx, gz, gh] of [
    [4.4, 4.5, 2.0],
    [8.2, 4.4, 2.1],
    [9.4, 5.1, 1.5],
  ]) {
    for (let b = 0; b < 5; b++) {
      const a = (b / 5) * Math.PI * 2;
      addBox(
        root,
        p,
        0.18,
        gh * (0.8 + (b % 2) * 0.2),
        0.18,
        gx + Math.cos(a) * 0.28,
        WALL_BASE_Y,
        gz + Math.sin(a) * 0.28,
        p.hedgeBright,
      );
    }
  }
  addBox(root, p, 2.2, 1.25, 1.7, 6.2, WALL_BASE_Y, 4.7, p.hedgeDark);
  addBox(root, p, 1.8, 0.9, 1.4, 6.4, WALL_BASE_Y + 0.65, 4.6, p.hedgeBright);

  // Iconic White Arched Fence (3 bays) + Trimmed Hedge
  const fenceZ = 7.45;
  addBox(root, p, 10.1, 1.9, 0.72, 6.5, WALL_BASE_Y, fenceZ - 0.65, p.hedgeBright);
  const fenceStartX = 1.65;
  const bayW = 3.2;
  for (let b = 0; b <= 3; b++) {
    const px = fenceStartX + b * bayW;
    addBox(root, p, 0.34, 2.05, 0.34, px, WALL_BASE_Y, fenceZ, p.whitePlastic);
    addBox(root, p, 0.4, 0.1, 0.4, px, WALL_BASE_Y + 2.05, fenceZ, p.lightGrey);
    if (b < 3) {
      const midX = px + bayW / 2;
      addBox(root, p, bayW - 0.24, 0.95, 0.18, midX, WALL_BASE_Y + 0.08, fenceZ, p.whitePlastic);
      for (let pk = -3; pk <= 3; pk++) {
        const pxOff = midX + pk * 0.36;
        const archH = Math.cos((pk / 3.4) * (Math.PI / 2)) * 0.85;
        addBox(root, p, 0.1, 0.28 + archH, 0.12, pxOff, WALL_BASE_Y + 0.96, fenceZ, p.whitePlastic);
        addBox(root, p, 0.38, 0.14, 0.18, pxOff, WALL_BASE_Y + 1.22 + archH, fenceZ, p.whitePlastic);
      }
    }
  }

  // Backyard Hedges, Basement Ramp, Checkerboard Terrace, Furniture & Props
  const buildHedge = (hx: number) => {
    addBox(root, p, 0.92, 3.15, 5.5, hx, WALL_BASE_Y, -4.9, p.hedgeDark);
    addBox(root, p, 0.78, 0.32, 5.55, hx, WALL_BASE_Y + 3.15, -4.9, p.hedgeBright);
    for (let z = -7.2; z <= -2.6; z += 0.75) {
      for (let y = 0.5; y <= 2.6; y += 0.75) {
        const innerSign = hx > 0 ? -1 : 1;
        addBox(
          root,
          p,
          0.22,
          0.42,
          0.42,
          hx + innerSign * 0.48,
          WALL_BASE_Y + y,
          z + ((y * 10) % 2) * 0.2,
          Math.round(z + y) % 2 === 0 ? p.hedgeBright : p.hedgeDark,
          false,
          true,
        );
      }
    }
  };
  buildHedge(11.35);
  buildHedge(-11.35);

  addBox(root, p, 2.8, 0.14, 4.6, 9.1, WALL_BASE_Y, -4.6, p.concrete, false, true);
  addBox(root, p, 2.2, 1.35, 0.22, 9.1, WALL_BASE_Y + 0.12, BACK_Z - 0.05, p.charcoal, false, false);
  addBox(root, p, 0.36, 1.45, 4.4, 7.65, WALL_BASE_Y, -4.55, p.creamWall);
  addBox(root, p, 0.4, 0.1, 4.46, 7.65, WALL_BASE_Y + 1.45, -4.55, p.tanTile);
  addBox(root, p, 0.36, 1.45, 4.4, 10.55, WALL_BASE_Y, -4.55, p.creamWall);
  addBox(root, p, 0.4, 0.1, 4.46, 10.55, WALL_BASE_Y + 1.45, -4.55, p.tanTile);

  const TERRACE_Y = WALL_BASE_Y + 0.72;
  addBox(root, p, 15.6, 0.72, 3.25, -0.5, WALL_BASE_Y, -4.0, p.tanTile);
  addBox(root, p, 15.6, 0.36, 0.55, -0.5, WALL_BASE_Y, -5.85, p.tanTile);
  addBox(root, p, 15.6, 0.18, 0.45, -0.5, WALL_BASE_Y, -6.28, p.terracottaTile);
  const tileSize = 0.78;
  for (let ix = 0; ix < 20; ix++) {
    for (let iz = 0; iz < 4; iz++) {
      addBox(
        root,
        p,
        tileSize - 0.04,
        0.06,
        tileSize - 0.04,
        -8.0 + ix * tileSize,
        TERRACE_Y,
        -2.78 - iz * tileSize,
        (ix + iz) % 2 === 0 ? p.creamTile : p.terracottaTile,
        false,
        true,
      );
    }
  }

  // Dining table + 6 chairs
  const tableX = 1.75;
  const tableZ = -4.25;
  addBox(root, p, 3.1, 0.14, 1.55, tableX, TERRACE_Y + 0.84, tableZ, p.darkGrey);
  for (const [lx, lz] of [[-1.35, -0.62], [1.35, -0.62], [-1.35, 0.62], [1.35, 0.62]]) {
    addBox(root, p, 0.14, 0.84, 0.14, tableX + lx, TERRACE_Y + 0.05, tableZ + lz, p.darkGrey);
  }
  const addChair = (cx: number, cz: number, rotY: number) => {
    const ch = new THREE.Group();
    ch.position.set(cx, TERRACE_Y + 0.05, cz);
    ch.rotation.y = rotY;
    root.add(ch);
    addBox(ch, p, 0.68, 0.1, 0.66, 0, 0.46, 0, p.darkGrey);
    addBox(ch, p, 0.68, 0.72, 0.1, 0, 0.52, -0.28, p.darkGrey);
    for (const [lx, lz] of [[-0.27, -0.26], [0.27, -0.26], [-0.27, 0.26], [0.27, 0.26]]) {
      addBox(ch, p, 0.09, 0.46, 0.09, lx, 0, lz, p.darkGrey);
    }
  };
  addChair(tableX - 0.68, tableZ + 0.92, Math.PI);
  addChair(tableX + 0.68, tableZ + 0.92, Math.PI);
  addChair(tableX - 0.68, tableZ - 0.92, 0);
  addChair(tableX + 0.68, tableZ - 0.92, 0);
  addChair(tableX - 1.82, tableZ, Math.PI / 2);
  addChair(tableX + 1.82, tableZ, -Math.PI / 2);

  // Wicker armchair & coffee table
  addBox(root, p, 1.35, 0.48, 1.05, -4.25, TERRACE_Y + 0.05, -4.4, p.lightGrey);
  addBox(root, p, 1.25, 0.06, 0.95, -4.25, TERRACE_Y + 0.53, -4.4, p.charcoal);
  const wChair = new THREE.Group();
  wChair.position.set(-6.55, TERRACE_Y + 0.05, -4.0);
  wChair.rotation.y = 0.28;
  root.add(wChair);
  addBox(wChair, p, 1.25, 0.46, 1.05, 0, 0, 0, p.lightGrey);
  addBox(wChair, p, 1.25, 0.85, 0.2, 0, 0.42, -0.42, p.lightGrey);
  addBox(wChair, p, 0.18, 0.52, 0.98, -0.54, 0.35, 0, p.lightGrey);
  addBox(wChair, p, 0.18, 0.52, 0.98, 0.54, 0.35, 0, p.lightGrey);

  // Rose border, 5 flower pots, birdhouse, trash bin & weeping willow
  for (let rx = 2.6; rx <= 6.2; rx += 0.9) {
    addFlowerCluster(root, p, rx, WALL_BASE_Y + 0.15, -6.35, p.pinkFlower, 0.48, 5);
  }
  const potGeo = p.track(new THREE.CylinderGeometry(0.32, 0.22, 0.44, 12));
  [
    { x: 6.4, potMat: p.bluePot, bloomMat: p.yellowFlower },
    { x: 5.15, potMat: p.bluePot, bloomMat: p.yellowFlower },
    { x: 4.05, potMat: p.darkWood, bloomMat: p.pinkFlower },
    { x: 2.95, potMat: p.terracottaPot, bloomMat: p.pinkFlower },
    { x: 1.85, potMat: p.bluePot, bloomMat: p.yellowFlower },
  ].forEach(({ x, potMat, bloomMat }) => {
    const pot = new THREE.Mesh(potGeo, potMat);
    pot.position.set(x, TERRACE_Y + 0.28, -5.35);
    pot.castShadow = true;
    root.add(pot);
    addFlowerCluster(root, p, x, TERRACE_Y + 0.42, -5.35, bloomMat, 0.24, 4);
  });

  addBox(root, p, 0.16, 1.55, 0.16, -4.25, WALL_BASE_Y, -6.0, p.wood);
  addBox(root, p, 0.62, 0.56, 0.52, -4.25, WALL_BASE_Y + 1.48, -6.0, p.tanTile);
  const bRoof = new THREE.Mesh(p.track(new THREE.ConeGeometry(0.55, 0.45, 4)), p.wood);
  bRoof.rotation.y = Math.PI / 4;
  bRoof.position.set(-4.25, WALL_BASE_Y + 2.24, -6.0);
  bRoof.castShadow = true;
  root.add(bRoof);

  addFlowerCluster(root, p, -5.85, WALL_BASE_Y + 0.25, -6.15, p.redFlower, 0.58, 6);
  addFlowerCluster(root, p, -7.25, WALL_BASE_Y + 0.35, -5.5, p.redFlower, 0.5, 5);

  const binBody = new THREE.Mesh(p.track(new THREE.CylinderGeometry(0.46, 0.38, 1.05, 14)), p.charcoal);
  binBody.position.set(-7.95, WALL_BASE_Y + 0.64, -6.65);
  binBody.castShadow = true;
  root.add(binBody);
  const binLid = new THREE.Mesh(p.track(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 14)), p.darkGrey);
  binLid.position.set(-7.95, WALL_BASE_Y + 1.2, -6.65);
  root.add(binLid);

  const willow = new THREE.Group();
  willow.position.set(-10.15, WALL_BASE_Y + 0.1, -6.4);
  root.add(willow);
  const wTrunk = new THREE.Mesh(p.track(new THREE.CylinderGeometry(0.24, 0.34, 2.2, 8)), p.darkWood);
  wTrunk.position.y = 1.1;
  wTrunk.castShadow = true;
  willow.add(wTrunk);
  const wCrown = new THREE.Mesh(p.track(new THREE.DodecahedronGeometry(1.15, 0)), p.hedgeBright);
  wCrown.position.y = 2.55;
  wCrown.scale.set(1.15, 1.25, 1.15);
  wCrown.castShadow = true;
  willow.add(wCrown);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const drop = new THREE.Mesh(
      p.track(new THREE.BoxGeometry(0.48, 1.55 + (i % 2) * 0.4, 0.42)),
      i % 2 === 0 ? p.hedgeBright : p.hedgeDark,
    );
    drop.position.set(Math.cos(a) * 0.92, 1.65 - (i % 2) * 0.18, Math.sin(a) * 0.92);
    drop.rotation.y = -a;
    drop.rotation.z = 0.14;
    drop.castShadow = true;
    willow.add(drop);
  }

  return {
    roofGroup,
    roofLiftHeight: 4.5,
    presets: [
      { id: 'front', label: '3/4 Avant', position: [-14.5, 11.2, 23.5], target: [0, 3.2, 0.4] },
      { id: 'garden', label: 'Jardin & terrasse', position: [13.5, 12.0, -23.0], target: [0, 2.8, -0.8] },
      { id: 'entrance', label: 'Détail entrée', position: [-5.6, 5.4, 13.8], target: [-1.4, 3.0, 2.4] },
      { id: 'aerial', label: 'Vue aérienne', position: [0.5, 23.5, 17.5], target: [0, 2.2, 0] },
    ],
  };
}

// ============================================================================
// 2. ALSACE — Maison à Colombages d'Alsace (ALS-1804)
// ============================================================================
function buildAlsaceHouse(
  root: THREE.Group,
  p: BrickPalette,
  isSoftwareGl: boolean,
): BuiltRegionalHouse {
  const Y0 = buildCollectorPlinth(root, p, 22, 16, 'ALS-1804 · Alsace', p.cobble);

  // Side lawn strips + instanced studs
  addBox(root, p, 5.0, 0.08, 4.4, -7.8, Y0, 4.9, p.lawn, false, true);
  addBox(root, p, 6.2, 0.08, 4.4, 7.2, Y0, 4.8, p.lawn, false, true);

  // Main house volume (left-center) + projecting ochre wing (right)
  const GF_H = 3.2;
  const UF_H = 3.5;
  const UF_Y = Y0 + GF_H;
  const EAVE_Y = UF_Y + UF_H;

  // Ground Floor Main (x: -8.6 to +1.4, z: -5.4 to +2.4)
  addBox(root, p, 9.8, GF_H, 7.6, -3.6, Y0, -1.5, p.creamWall);
  // Brick stone corner quoins on ground floor
  for (let q = 0; q < 5; q++) {
    addBox(root, p, 0.65, 0.45, 0.65, -8.4, Y0 + q * 0.62, 2.2, p.tanTile);
    addBox(root, p, 0.65, 0.45, 0.65, 1.2, Y0 + q * 0.62, 2.2, p.tanTile);
  }
  // Ground Floor Right Wing (x: +1.4 to +8.4, z: -4.8 to +1.8)
  addBox(root, p, 7.0, GF_H, 6.6, 4.9, Y0, -1.5, p.warmOchrePlaster);

  // Overhanging Upper Story (Encorbellement) — Hollow shell so lift-off roof reveals cozy Alsatian interior!
  const addHollowFloor = (cx: number, cz: number, w: number, d: number, mat: THREE.Material) => {
    const t = 0.44;
    addBox(root, p, w, UF_H, t, cx, UF_Y, cz + d / 2 - t / 2, mat);
    addBox(root, p, w, UF_H, t, cx, UF_Y, cz - d / 2 + t / 2, mat);
    addBox(root, p, t, UF_H, d - t * 2, cx - w / 2 + t / 2, UF_Y, cz, mat);
    addBox(root, p, t, UF_H, d - t * 2, cx + w / 2 - t / 2, UF_Y, cz, mat);
    addBox(root, p, w - 0.8, 0.16, d - 0.8, cx, UF_Y, cz, p.wood, false, true);
  };
  addHollowFloor(-3.6, -1.5, 10.4, 8.2, p.creamWall);
  addHollowFloor(4.9, -1.5, 7.4, 7.0, p.warmOchrePlaster);

  // Interior timber furnishings visible when roof lifts
  addBox(root, p, 2.4, 0.72, 1.2, -4.4, UF_Y + 0.16, -1.6, p.darkWood);
  addBox(root, p, 1.8, 0.55, 1.6, 4.9, UF_Y + 0.16, -1.6, p.terracottaTile);
  addBox(root, p, 1.4, 0.9, 0.55, -1.2, UF_Y + 0.16, -4.4, p.wood);

  // Iconic Dark-Brown Half-Timbering (Colombages) on Upper Facade
  const beam = (w: number, h: number, d: number, x: number, y: number, z: number) =>
    addBox(root, p, w, h, d, x, y, z, p.timberBeam);
  // Horizontal floor sill & top wall plate beams
  beam(10.65, 0.34, 8.45, -3.6, UF_Y - 0.08, -1.5);
  beam(10.65, 0.24, 8.45, -3.6, EAVE_Y - 0.22, -1.5);
  beam(7.6, 0.3, 7.2, 4.9, UF_Y - 0.08, -1.5);
  beam(7.6, 0.22, 7.2, 4.9, EAVE_Y - 0.22, -1.5);
  // Vertical timber posts on front & sides
  [-8.7, -5.8, -3.5, -1.2, 1.5].forEach((bx) => {
    beam(0.24, UF_H, 0.18, bx, UF_Y, 2.62);
    beam(0.24, UF_H, 0.18, bx, UF_Y, -5.62);
  });
  [1.5, 4.9, 8.5].forEach((bx) => {
    beam(0.24, UF_H, 0.18, bx, UF_Y, 2.02);
  });
  // Diagonal cross-braces on wing & gables
  const addDiagonalBeam = (x: number, y: number, z: number, angleZ: number, len = 1.65) => {
    const m = new THREE.Mesh(p.track(new THREE.BoxGeometry(0.16, len, 0.14)), p.timberBeam);
    m.position.set(x, y, z);
    m.rotation.z = angleZ;
    m.castShadow = true;
    root.add(m);
  };
  addDiagonalBeam(-7.2, UF_Y + 0.9, 2.62, 0.65);
  addDiagonalBeam(-0.1, UF_Y + 0.9, 2.62, -0.65);
  addDiagonalBeam(3.2, UF_Y + 0.85, 2.02, 0.72, 1.4);
  addDiagonalBeam(3.2, UF_Y + 0.85, 2.02, -0.72, 1.4);
  addDiagonalBeam(6.7, UF_Y + 0.85, 2.02, 0.72, 1.4);
  addDiagonalBeam(6.7, UF_Y + 0.85, 2.02, -0.72, 1.4);

  // Windows with Forest-Green Shutters & Red Geranium Boxes!
  addBrickWindow(root, p, -6.8, UF_Y + 1.15, 2.58, 1.55, 1.45, 1, {
    frameMat: p.timberBeam,
    sideShutterMat: p.alsaceGreenShutter,
    flowerBoxMat: p.wood,
    flowerMat: p.redFlower,
  });
  addBrickWindow(root, p, -2.35, UF_Y + 1.15, 2.58, 1.55, 1.45, 1, {
    frameMat: p.timberBeam,
    sideShutterMat: p.alsaceGreenShutter,
    flowerBoxMat: p.wood,
    flowerMat: p.redFlower,
  });
  addBrickWindow(root, p, 3.2, UF_Y + 1.2, 1.98, 1.15, 1.45, 1, { frameMat: p.timberBeam });
  addBrickWindow(root, p, 6.7, UF_Y + 1.2, 1.98, 1.15, 1.45, 1, { frameMat: p.timberBeam });
  // Ground floor windows
  addBrickWindow(root, p, -6.2, Y0 + 1.0, 2.3, 1.45, 1.35, 1, { frameMat: p.timberBeam });
  addBrickWindow(root, p, -2.4, Y0 + 1.0, 2.3, 1.45, 1.35, 1, { frameMat: p.timberBeam });
  addBrickWindow(root, p, 6.5, Y0 + 1.0, 1.8, 1.05, 1.25, 1, { frameMat: p.timberBeam });

  // Covered Timber Entrance Porch + Door
  addBox(root, p, 3.2, 0.25, 2.4, 2.9, Y0, 3.1, p.concrete, false, true);
  addBox(root, p, 1.4, 2.4, 0.25, 2.9, Y0 + 0.25, 1.85, p.darkWood);
  addBox(root, p, 0.26, 2.65, 0.26, 1.5, Y0 + 0.25, 4.1, p.timberBeam);
  addBox(root, p, 0.26, 2.65, 0.26, 4.3, Y0 + 0.25, 4.1, p.timberBeam);
  // Sloped porch awning roof
  const porchRoof = new THREE.Mesh(
    p.track(new THREE.BoxGeometry(3.4, 0.22, 2.7)),
    p.terracottaTile,
  );
  porchRoof.position.set(2.9, Y0 + 3.2, 3.15);
  porchRoof.rotation.x = 0.34;
  porchRoof.castShadow = true;
  root.add(porchRoof);

  // Steep Pitched Alsace Striped Roofs (Main + Side Wing) + Stork Nest Chimney
  const roofGroup = new THREE.Group();
  root.add(roofGroup);
  const alsaceColors = [0xa84c27, 0x733c23, 0xc77438, 0xb8592c, 0x8e4a29];
  buildStripedGableRoof(roofGroup, p, {
    centerX: -3.6,
    centerZ: -1.5,
    widthX: 11.2,
    halfSpanZ: 4.55,
    eaveY: EAVE_Y,
    roofH: 4.75,
    stripeColors: alsaceColors,
    stripeCount: 16,
    studRows: 7,
    ridgeColor: 0x994422,
    gableMat: p.creamWall,
    isSoftwareGl,
  });
  buildStripedGableRoof(roofGroup, p, {
    centerX: 4.9,
    centerZ: -1.5,
    widthX: 8.2,
    halfSpanZ: 3.9,
    eaveY: EAVE_Y,
    roofH: 3.85,
    stripeColors: alsaceColors,
    stripeCount: 12,
    studRows: 5,
    ridgeColor: 0x994422,
    gableMat: p.warmOchrePlaster,
    isSoftwareGl,
  });

  // Brick Chimney + Stork Nest + Two White Storks!
  const chimX = 0.6;
  const chimY = EAVE_Y + 3.7;
  addBox(roofGroup, p, 1.25, 2.35, 1.25, chimX, chimY, -1.5, p.tanTile);
  // Woven brown twig nest
  const nest = new THREE.Mesh(p.track(new THREE.CylinderGeometry(0.95, 0.65, 0.55, 12)), p.darkWood);
  nest.position.set(chimX, chimY + 2.55, -1.5);
  nest.castShadow = true;
  roofGroup.add(nest);
  // Two miniature white brick storks
  for (const sx of [-0.28, 0.28]) {
    addBox(roofGroup, p, 0.24, 0.45, 0.34, chimX + sx, chimY + 2.8, -1.5, p.whitePlastic);
    addBox(roofGroup, p, 0.16, 0.4, 0.16, chimX + sx, chimY + 3.22, -1.42, p.whitePlastic);
    addBox(roofGroup, p, 0.08, 0.08, 0.24, chimX + sx, chimY + 3.45, -1.26, p.redFlower);
  }

  // Courtyard Wine Barrels & Lush Pink/Red Rose Flowerbeds
  const barrelGeo = p.track(new THREE.CylinderGeometry(0.45, 0.42, 0.95, 12));
  for (const [bx, bz] of [[-1.3, 4.3], [0.6, 3.2]]) {
    const barrel = new THREE.Mesh(barrelGeo, p.darkWood);
    barrel.position.set(bx, Y0 + 0.48, bz);
    barrel.castShadow = true;
    root.add(barrel);
  }
  addFlowerCluster(root, p, -7.8, Y0 + 0.08, 5.2, p.pinkFlower, 0.72, 7, p.redFlower);
  addFlowerCluster(root, p, -5.6, Y0 + 0.08, 5.8, p.pinkFlower, 0.65, 6);
  addFlowerCluster(root, p, 6.2, Y0 + 0.08, 5.4, p.redFlower, 0.75, 7, p.pinkFlower);
  addFlowerCluster(root, p, 8.6, Y0 + 0.08, 4.4, p.pinkFlower, 0.58, 6, p.yellowFlower);

  return {
    roofGroup,
    roofLiftHeight: 5.0,
    presets: [
      { id: 'front', label: '3/4 Avant', position: [-14.0, 12.2, 23.0], target: [0, 4.4, 0] },
      { id: 'courtyard', label: 'Cour & colombages', position: [12.5, 10.5, 20.5], target: [0.5, 3.8, 0.5] },
      { id: 'back', label: 'Façade arrière', position: [14.0, 12.0, -22.5], target: [0, 4.2, -1.0] },
      { id: 'aerial', label: 'Vue aérienne', position: [0.5, 25.0, 18.0], target: [0, 3.5, 0] },
    ],
  };
}

// ============================================================================
// 3. BRETAGNE — Chaumière & Pierre de Bretagne (BRE-1820)
// ============================================================================
function buildBretagneHouse(
  root: THREE.Group,
  p: BrickPalette,
  isSoftwareGl: boolean,
): BuiltRegionalHouse {
  const Y0 = buildCollectorPlinth(root, p, 22, 16, 'BRE-1820 · Bretagne', p.lawn);

  // Instanced green lawn studs
  const lawnStuds: Array<[number, number, number]> = [];
  for (let x = -10.5; x <= 10.5; x += 0.5) {
    for (let z = 1.6; z <= 7.4; z += 0.5) {
      if (Math.abs(x) > 1.4) lawnStuds.push([x, Y0 + 0.05, z]);
    }
  }
  addInstancedStuds(root, p, p.lawn, lawnStuds);

  // Grey Stepping-Stone Path
  for (let sz = 1.8; sz <= 7.2; sz += 0.85) {
    addBox(root, p, 1.4, 0.1, 0.65, -0.3 + (Math.round(sz) % 2) * 0.25, Y0, sz, p.lightGrey, false, true);
  }

  // Granite Masonry Brick House
  const graniteTones = ['#94999e', '#82888e', '#a4a9ae', '#70767c', '#8e9398'];
  const matGranite = p.makeMasonryMat(graniteTones, '#4d5257', 4.4, 1.25, 14, 8, 1820);
  const matGraniteSide = p.makeMasonryMat(graniteTones, '#4d5257', 2.0, 1.25, 14, 8, 1821);

  const HW = 15.6;
  const HD = 7.4;
  const HZ = -2.2;
  const FRONT_Z = HZ + HD / 2;
  const BACK_Z = HZ - HD / 2;
  const WALL_H = 3.8;
  const EAVE_Y = Y0 + WALL_H;
  const WT = 0.5;

  // Hollow granite shell + Breton interior hearth
  addBox(root, p, HW, WALL_H, WT, 0, Y0, FRONT_Z - WT / 2, matGranite);
  addBox(root, p, HW, WALL_H, WT, 0, Y0, BACK_Z + WT / 2, matGranite);
  addBox(root, p, WT, WALL_H, HD - WT * 2, -HW / 2 + WT / 2, Y0, HZ, matGraniteSide);
  addBox(root, p, WT, WALL_H, HD - WT * 2, HW / 2 - WT / 2, Y0, HZ, matGraniteSide);
  addBox(root, p, HW - 1.0, 0.16, HD - 1.0, 0, Y0, HZ, p.concrete, false, true);
  // Interior granite fireplace & wooden farmhouse table
  addBox(root, p, 1.4, 2.4, 2.2, -6.5, Y0 + 0.16, HZ, p.darkGrey);
  addBox(root, p, 3.2, 0.72, 1.3, 0.5, Y0 + 0.16, HZ, p.wood);
  addBox(root, p, 2.4, 0.65, 0.8, 4.8, Y0 + 0.16, HZ - 1.6, p.bretonBlueShutter);

  // Dark granite corner quoins & doorway surround
  for (let q = 0; q < 6; q++) {
    const qy = Y0 + q * 0.62;
    addBox(root, p, 0.68, 0.45, 0.68, -HW / 2 + 0.25, qy, FRONT_Z - 0.15, p.darkGrey);
    addBox(root, p, 0.68, 0.45, 0.68, HW / 2 - 0.25, qy, FRONT_Z - 0.15, p.darkGrey);
  }

  // Slate-Blue Breton Front Door + Stone Lintels & Windows with Blue Shutters
  addBox(root, p, 2.05, 2.95, 0.28, -0.3, Y0, FRONT_Z + 0.04, p.darkGrey);
  addBox(root, p, 1.5, 2.6, 0.22, -0.3, Y0 + 0.04, FRONT_Z + 0.1, p.bretonBlueShutter);
  addBrickWindow(root, p, -4.4, Y0 + 1.0, FRONT_Z, 1.75, 1.55, 1, {
    frameMat: p.darkGrey,
    sideShutterMat: p.bretonBlueShutter,
  });
  addBrickWindow(root, p, 4.2, Y0 + 1.0, FRONT_Z, 1.95, 1.55, 1, {
    frameMat: p.darkGrey,
    sideShutterMat: p.bretonBlueShutter,
  });
  // Back granite windows
  addBrickWindow(root, p, -3.5, Y0 + 1.0, BACK_Z, 1.7, 1.5, -1, {
    frameMat: p.darkGrey,
    sideShutterMat: p.bretonBlueShutter,
  });
  addBrickWindow(root, p, 3.5, Y0 + 1.0, BACK_Z, 1.7, 1.5, -1, {
    frameMat: p.darkGrey,
    sideShutterMat: p.bretonBlueShutter,
  });

  // Thick Golden-Tan Brick Thatched Roof (Chaume) + 2 Curved Dormers + Twin Stone Chimneys
  const roofGroup = new THREE.Group();
  root.add(roofGroup);
  const ROOF_H = 4.35;
  buildStripedGableRoof(roofGroup, p, {
    centerX: 0,
    centerZ: HZ,
    widthX: HW + 0.9,
    halfSpanZ: HD / 2 + 0.65,
    eaveY: EAVE_Y,
    roofH: ROOF_H,
    stripeColors: [0xd9ab5f, 0xe2b972, 0xce9a4b, 0xdfb266],
    stripeCount: 18,
    studRows: 7,
    ridgeColor: 0xe6c88a,
    gableMat: matGraniteSide,
    isSoftwareGl,
  });

  // Two iconic curved thatched dormer windows on front slope
  const matThatch = p.track(
    new THREE.MeshPhysicalMaterial({ color: 0xdca95a, roughness: 0.32, clearcoat: 0.35 }),
  );
  for (const dx of [-0.3, 4.1]) {
    addBox(roofGroup, p, 2.15, 1.65, 1.85, dx, EAVE_Y + 0.3, FRONT_Z - 1.15, matThatch);
    addBox(roofGroup, p, 1.35, 1.15, 0.25, dx, EAVE_Y + 0.45, FRONT_Z - 0.18, p.bretonBlueShutter);
    addBox(roofGroup, p, 0.95, 0.85, 0.28, dx, EAVE_Y + 0.6, FRONT_Z - 0.14, p.charcoal, false, false);
    const eyebrow = new THREE.Mesh(
      p.track(new THREE.CylinderGeometry(1.18, 1.18, 2.0, 12, 1, false, 0, Math.PI)),
      matThatch,
    );
    eyebrow.rotation.z = Math.PI / 2;
    eyebrow.rotation.y = Math.PI / 2;
    eyebrow.position.set(dx, EAVE_Y + 1.85, FRONT_Z - 1.05);
    eyebrow.castShadow = true;
    roofGroup.add(eyebrow);
  }

  // Twin Granite Gable Chimneys
  for (const cx of [-HW / 2 + 0.35, HW / 2 - 0.35]) {
    addBox(roofGroup, p, 1.55, 2.8, 1.55, cx, EAVE_Y + ROOF_H - 0.9, HZ, matGraniteSide);
    addBox(roofGroup, p, 1.78, 0.25, 1.78, cx, EAVE_Y + ROOF_H + 1.85, HZ, p.lightGrey);
    addBox(roofGroup, p, 0.35, 0.45, 0.35, cx, EAVE_Y + ROOF_H + 2.1, HZ - 0.3, p.darkGrey);
    addBox(roofGroup, p, 0.35, 0.45, 0.35, cx, EAVE_Y + ROOF_H + 2.1, HZ + 0.3, p.darkGrey);
  }

  // Low Dry-Stone Front Garden Wall + Abundant Blue & Violet Hydrangeas!
  addBox(root, p, 8.2, 1.35, 0.58, -6.2, Y0, 6.2, matGranite);
  addBox(root, p, 8.2, 1.35, 0.58, 5.8, Y0, 6.2, matGranite);
  addBox(root, p, 8.3, 0.14, 0.66, -6.2, Y0 + 1.35, 6.2, p.lightGrey);
  addBox(root, p, 8.3, 0.14, 0.66, 5.8, Y0 + 1.35, 6.2, p.lightGrey);

  // Hydrangea bushes (blue & violet brick clusters)
  addFlowerCluster(root, p, -8.2, Y0 + 0.1, 4.3, p.hydrangeaBlue, 0.95, 8, p.hydrangeaViolet);
  addFlowerCluster(root, p, -6.4, Y0 + 0.1, 4.8, p.hydrangeaViolet, 0.85, 7, p.hydrangeaBlue);
  addFlowerCluster(root, p, 6.5, Y0 + 0.1, 4.5, p.hydrangeaBlue, 0.95, 8, p.hydrangeaViolet);
  addFlowerCluster(root, p, 8.4, Y0 + 0.1, 4.2, p.hydrangeaViolet, 0.85, 7, p.hydrangeaBlue);
  addFlowerCluster(root, p, 2.4, Y0 + 0.1, 2.8, p.hydrangeaBlue, 0.55, 5, p.pinkFlower);
  addFlowerCluster(root, p, -3.4, Y0 + 0.1, 2.8, p.pinkFlower, 0.52, 5, p.yellowFlower);

  return {
    roofGroup,
    roofLiftHeight: 4.8,
    presets: [
      { id: 'front', label: '3/4 Avant', position: [-13.5, 11.2, 22.0], target: [0, 3.4, 0] },
      { id: 'garden', label: 'Hortensias & muret', position: [10.5, 8.5, 19.5], target: [0, 2.8, 1.8] },
      { id: 'back', label: 'Façade arrière', position: [13.0, 11.0, -21.5], target: [0, 3.4, -1.5] },
      { id: 'aerial', label: 'Vue aérienne', position: [0.5, 23.0, 16.5], target: [0, 2.8, 0] },
    ],
  };
}

// ============================================================================
// 4. PROVENCE — Mas Provençal en Pierre & Tuiles (PRV-1845)
// ============================================================================
function buildProvenceHouse(
  root: THREE.Group,
  p: BrickPalette,
  isSoftwareGl: boolean,
): BuiltRegionalHouse {
  const Y0 = buildCollectorPlinth(root, p, 24, 16, 'PRV-1845 · Provence', p.gravel);

  // Warm Honey Limestone Masonry with Terracotta Flecks
  const stoneTones = ['#dec99c', '#d5bc89', '#e5d4ae', '#c89b68', '#cbb482'];
  const matStone = p.makeMasonryMat(stoneTones, '#8c7653', 4.4, 1.65, 18, 8, 1845);
  const matStoneSide = p.makeMasonryMat(stoneTones, '#8c7653', 2.2, 1.65, 18, 8, 1846);

  const HW = 14.2;
  const HD = 7.4;
  const HX = 1.6;
  const HZ = -2.2;
  const FRONT_Z = HZ + HD / 2;
  const BACK_Z = HZ - HD / 2;
  const WALL_H = 6.2;
  const EAVE_Y = Y0 + WALL_H;
  const WT = 0.48;

  // Hollow two-story Mas shell
  addBox(root, p, HW, WALL_H, WT, HX, Y0, FRONT_Z - WT / 2, matStone);
  addBox(root, p, HW, WALL_H, WT, HX, Y0, BACK_Z + WT / 2, matStone);
  addBox(root, p, WT, WALL_H, HD - WT * 2, HX - HW / 2 + WT / 2, Y0, HZ, matStoneSide);
  addBox(root, p, WT, WALL_H, HD - WT * 2, HX + HW / 2 - WT / 2, Y0, HZ, matStoneSide);
  // Sunlit terracotta tiled interior floor (upper level)
  addBox(root, p, HW - 1.0, 0.18, HD - 1.0, HX, Y0 + 3.1, HZ, p.terracottaTile, false, true);
  addBox(root, p, 2.8, 0.6, 1.8, HX + 2.5, Y0 + 3.28, HZ, p.creamWall);
  addBox(root, p, 2.2, 0.72, 1.1, HX - 3.2, Y0 + 3.28, HZ, p.wood);

  // Signature Projecting Arched Stone Entrance Porch
  const porchX = HX + 0.5;
  addBox(root, p, 4.4, 3.4, 2.4, porchX, Y0, FRONT_Z + 1.15, matStoneSide);
  // Dark arched entryway recess + wood door inside
  addBox(root, p, 2.1, 2.4, 2.55, porchX, Y0 + 0.05, FRONT_Z + 1.15, p.charcoal, false, false);
  addBox(root, p, 1.9, 2.35, 0.25, porchX, Y0 + 0.05, FRONT_Z + 0.1, p.darkWood);
  // Curved arch crown accent
  const archTop = new THREE.Mesh(
    p.track(new THREE.CylinderGeometry(1.15, 1.15, 2.58, 16, 1, false, 0, Math.PI)),
    p.charcoal,
  );
  archTop.rotation.z = Math.PI / 2;
  archTop.rotation.y = Math.PI / 2;
  archTop.position.set(porchX, Y0 + 2.0, FRONT_Z + 1.15);
  root.add(archTop);
  // Small pitched terracotta cap over entrance porch
  buildStripedGableRoof(root, p, {
    centerX: porchX,
    centerZ: FRONT_Z + 1.25,
    widthX: 4.9,
    halfSpanZ: 1.5,
    eaveY: Y0 + 3.4,
    roofH: 1.05,
    stripeColors: [0xc46b37, 0xd8914d],
    stripeCount: 8,
    studRows: 2,
    ridgeColor: 0xc46b37,
    isSoftwareGl,
  });

  // Pastel Lavender-Blue Shutters on Front, Side & Back Windows
  addBrickWindow(root, p, HX - 3.9, Y0 + 3.9, FRONT_Z, 1.65, 1.5, 1, {
    sideShutterMat: p.provenceLavenderShutter,
  });
  addBrickWindow(root, p, HX + 4.4, Y0 + 3.9, FRONT_Z, 1.65, 1.5, 1, {
    sideShutterMat: p.provenceLavenderShutter,
  });
  addBrickWindow(root, p, HX - 3.9, Y0 + 1.15, FRONT_Z, 1.65, 1.5, 1, {
    sideShutterMat: p.provenceLavenderShutter,
  });
  addBrickWindow(root, p, HX + 4.4, Y0 + 1.15, FRONT_Z, 1.45, 1.5, 1, {
    sideShutterMat: p.provenceLavenderShutter,
  });
  // Small center attic window
  addBrickWindow(root, p, porchX, Y0 + 4.45, FRONT_Z, 0.72, 0.95, 1, { mullion: false });
  // Back windows
  addBrickWindow(root, p, HX - 3.2, Y0 + 3.9, BACK_Z, 1.65, 1.5, -1, {
    sideShutterMat: p.provenceLavenderShutter,
  });
  addBrickWindow(root, p, HX + 3.2, Y0 + 3.9, BACK_Z, 1.65, 1.5, -1, {
    sideShutterMat: p.provenceLavenderShutter,
  });

  // Left-Side Wooden Pergola with Climbing Green Brick Vines & Stone Terrace
  const pergX = -8.2;
  const pergZ = 0.2;
  addBox(root, p, 5.2, 0.55, 5.8, pergX, Y0, pergZ, p.creamTile, false, true);
  // Pergola timber posts & cross rafters
  for (const [px, pz] of [[-10.4, -2.2], [-10.4, 2.6], [-6.0, 2.6]]) {
    addBox(root, p, 0.34, 3.3, 0.34, px, Y0 + 0.55, pz, p.wood);
  }
  addBox(root, p, 0.3, 0.28, 5.6, -10.4, Y0 + 3.85, pergZ, p.wood);
  for (let rz = -2.2; rz <= 2.6; rz += 0.8) {
    addBox(root, p, 5.4, 0.22, 0.22, pergX, Y0 + 4.05, rz, p.wood);
  }
  // Lush climbing green vine plates atop pergola
  for (let vx = -10.2; vx <= -6.2; vx += 1.0) {
    for (let vz = -1.8; vz <= 2.2; vz += 1.0) {
      addBox(
        root,
        p,
        0.75,
        0.22,
        0.75,
        vx + (Math.round(vz) % 2) * 0.2,
        Y0 + 4.25,
        vz,
        (Math.round(vx + vz) % 2 === 0) ? p.hedgeBright : p.hedgeDark,
      );
    }
  }
  // Hanging vine tendrils on front pergola posts
  addBox(root, p, 0.45, 2.2, 0.45, -10.4, Y0 + 1.8, 2.6, p.hedgeBright);
  addBox(root, p, 0.42, 1.8, 0.42, -6.0, Y0 + 2.1, 2.6, p.hedgeDark);

  // Gently Pitched Terracotta & Ochre Striped Roof (liftable) + Chimney
  const roofGroup = new THREE.Group();
  root.add(roofGroup);
  const ROOF_H = 2.65;
  buildStripedGableRoof(roofGroup, p, {
    centerX: HX,
    centerZ: HZ,
    widthX: HW + 0.9,
    halfSpanZ: HD / 2 + 0.45,
    eaveY: EAVE_Y,
    roofH: ROOF_H,
    stripeColors: [0xc66b35, 0xd8934e, 0xb85b2c, 0xdfb16d],
    stripeCount: 18,
    studRows: 5,
    ridgeColor: 0xc26532,
    gableMat: matStoneSide,
    isSoftwareGl,
  });
  addBox(roofGroup, p, 1.05, 1.6, 1.05, HX + 5.2, EAVE_Y + ROOF_H - 0.5, HZ - 0.6, p.tanTile);

  // Purple Lavender Rows, Terracotta Olive Tree Pot & Tall Provençal Cypress!
  for (let lx = -5.6; lx <= -1.2; lx += 1.1) {
    addFlowerCluster(root, p, lx, Y0 + 0.05, 4.9, p.lavenderFlower, 0.48, 6);
    addFlowerCluster(root, p, lx, Y0 + 0.05, 6.2, p.lavenderFlower, 0.48, 6);
  }

  // Terracotta pot + miniature olive tree
  const olivePot = new THREE.Mesh(
    p.track(new THREE.CylinderGeometry(0.68, 0.48, 0.95, 14)),
    p.terracottaPot,
  );
  olivePot.position.set(-7.9, Y0 + 0.48, 5.4);
  olivePot.castShadow = true;
  root.add(olivePot);
  addBox(root, p, 0.24, 1.35, 0.24, -7.9, Y0 + 0.95, 5.4, p.darkWood);
  const oliveCrown = new THREE.Mesh(p.track(new THREE.DodecahedronGeometry(0.95, 0)), p.oliveLeaf);
  oliveCrown.position.set(-7.9, Y0 + 2.65, 5.4);
  oliveCrown.castShadow = true;
  root.add(oliveCrown);

  // Tall Slender Provençal Cypress on Right
  buildCypressTree(root, p, 9.8, Y0, 4.4, 9.4);

  return {
    roofGroup,
    roofLiftHeight: 4.8,
    presets: [
      { id: 'front', label: '3/4 Avant', position: [-14.0, 11.8, 23.0], target: [0, 3.8, 0] },
      { id: 'pergola', label: 'Pergola & lavande', position: [-14.5, 7.2, 14.5], target: [-4.5, 2.8, 1.8] },
      { id: 'back', label: 'Façade arrière', position: [14.0, 11.5, -22.5], target: [0.5, 3.8, -1.5] },
      { id: 'aerial', label: 'Vue aérienne', position: [0.5, 24.5, 17.5], target: [0, 3.0, 0] },
    ],
  };
}

// ============================================================================
// 5. SAVOIE — Chalet Alpin de Savoie (SAV-1860)
// ============================================================================
function buildSavoieHouse(
  root: THREE.Group,
  p: BrickPalette,
  isSoftwareGl: boolean,
): BuiltRegionalHouse {
  const Y0 = buildCollectorPlinth(root, p, 22, 16, 'SAV-1860 · Savoie', p.lawn);

  // Instanced green Alpine lawn studs
  const lawnStuds: Array<[number, number, number]> = [];
  for (let x = -10.5; x <= 10.5; x += 0.5) {
    for (let z = 1.6; z <= 7.4; z += 0.5) {
      lawnStuds.push([x, Y0 + 0.05, z]);
    }
  }
  addInstancedStuds(root, p, p.lawn, lawnStuds);

  // Stone entry path & scattered crisp white brick snow patches on lawn
  for (let sz = 2.0; sz <= 6.8; sz += 0.9) {
    addBox(root, p, 1.35, 0.09, 0.62, -2.8, Y0, sz, p.lightGrey, false, true);
  }
  for (const [sx, sz, sw, sd] of [
    [-7.8, 5.2, 1.8, 1.2],
    [-4.8, 6.2, 1.5, 1.0],
    [1.8, 5.8, 2.1, 1.3],
    [6.4, 6.1, 1.9, 1.1],
    [8.8, 3.2, 1.4, 1.2],
  ]) {
    addBox(root, p, sw, 0.14, sd, sx, Y0 + 0.04, sz, p.snowWhite, false, true);
  }

  // Ground Floor: Alpine Grey Stone Masonry
  const stoneTones = ['#a1a7ad', '#8f969d', '#b1b6bb', '#7e858c'];
  const matAlpineStone = p.makeMasonryMat(stoneTones, '#555b62', 3.4, 1.15, 12, 8, 1860);
  const matLogWall = p.makeLogMat(2.5, 1.0);

  const HW = 11.4;
  const HD = 8.4;
  const HX = -1.6;
  const HZ = -1.4;
  const FRONT_Z = HZ + HD / 2;
  const BACK_Z = HZ - HD / 2;
  const GF_H = 3.15;
  const UF_H = 3.25;
  const UF_Y = Y0 + GF_H;
  const EAVE_Y = UF_Y + UF_H;
  const WT = 0.5;

  // Ground Floor Stone Base
  addBox(root, p, HW, GF_H, HD, HX, Y0, HZ, matAlpineStone);
  // Ground floor recessed timber front door + window
  addBox(root, p, 1.65, 2.45, 0.25, HX - 1.2, Y0 + 0.05, FRONT_Z + 0.04, p.darkWood);
  addBrickWindow(root, p, HX + 2.4, Y0 + 0.9, FRONT_Z, 1.65, 1.35, 1, { frameMat: p.darkWood });

  // Upper Floor: Hollow Horizontal Log-Timber Walls + Protruding Log Corners!
  addBox(root, p, HW + 0.4, UF_H, WT, HX, UF_Y, FRONT_Z - WT / 2, matLogWall);
  addBox(root, p, HW + 0.4, UF_H, WT, HX, UF_Y, BACK_Z + WT / 2, matLogWall);
  addBox(root, p, WT, UF_H, HD + 0.4, HX - HW / 2 + WT / 2, UF_Y, HZ, matLogWall);
  addBox(root, p, WT, UF_H, HD + 0.4, HX + HW / 2 - WT / 2, UF_Y, HZ, matLogWall);

  // Cozy chalet interior floorplan (visible when roof lifts!)
  addBox(root, p, HW - 0.8, 0.16, HD - 0.8, HX, UF_Y, HZ, p.wood, false, true);
  addBox(root, p, 2.8, 0.55, 2.0, HX - 2.2, UF_Y + 0.16, HZ - 1.2, p.redFlower);
  addBox(root, p, 2.2, 0.65, 1.2, HX + 2.2, UF_Y + 0.16, HZ, p.tanTile);

  // Protruding round notched timber log ends at all 4 upper corners
  const logEndGeo = p.track(new THREE.CylinderGeometry(0.2, 0.2, 0.55, 10));
  for (let ly = 0; ly < 7; ly++) {
    const yPos = UF_Y + 0.28 + ly * 0.44;
    for (const [cx, cz] of [
      [HX - HW / 2 - 0.15, FRONT_Z + 0.15],
      [HX + HW / 2 + 0.15, FRONT_Z + 0.15],
      [HX - HW / 2 - 0.15, BACK_Z - 0.15],
      [HX + HW / 2 + 0.15, BACK_Z - 0.15],
    ]) {
      const le = new THREE.Mesh(logEndGeo, p.wood);
      le.rotation.x = Math.PI / 2;
      le.position.set(cx, yPos, cz);
      le.castShadow = true;
      root.add(le);
    }
  }

  // Carved Wooden Upper Balcony + Corbels + Red Geranium Flower Boxes
  const balcZ = FRONT_Z + 1.05;
  addBox(root, p, 8.2, 0.26, 2.1, HX, UF_Y - 0.08, balcZ, p.wood);
  // Corbel brackets under balcony
  for (const bx of [HX - 3.2, HX, HX + 3.2]) {
    addBox(root, p, 0.34, 0.9, 1.4, bx, UF_Y - 0.95, balcZ - 0.25, p.darkWood);
  }
  // Balcony railing + vertical balusters
  addBox(root, p, 8.2, 0.2, 0.22, HX, UF_Y + 1.12, balcZ + 0.92, p.tanTile);
  addBox(root, p, 0.22, 0.2, 2.0, HX - 4.0, UF_Y + 1.12, balcZ, p.tanTile);
  addBox(root, p, 0.22, 0.2, 2.0, HX + 4.0, UF_Y + 1.12, balcZ, p.tanTile);
  for (let rx = HX - 3.8; rx <= HX + 3.8; rx += 0.58) {
    addBox(root, p, 0.16, 1.05, 0.16, rx, UF_Y + 0.12, balcZ + 0.92, p.wood);
  }
  // Two Red Geranium Flower Boxes on Balcony
  for (const fx of [HX - 2.1, HX + 2.1]) {
    addBox(root, p, 2.1, 0.42, 0.46, fx, UF_Y + 0.92, balcZ + 1.14, p.darkWood);
    for (let i = -2; i <= 2; i++) {
      addBox(root, p, 0.26, 0.22, 0.26, fx + i * 0.36, UF_Y + 1.32, balcZ + 1.14, p.hedgeDark);
      addBox(root, p, 0.18, 0.16, 0.18, fx + i * 0.36, UF_Y + 1.48, balcZ + 1.14, p.redFlower);
    }
  }
  // Recessed Double Glass Balcony Door
  addBrickWindow(root, p, HX, UF_Y + 0.2, FRONT_Z, 3.8, 2.45, 1, { frameMat: p.darkWood });

  // Right-Side Timber Lean-To Woodshed (Bûcher) Packed with Stacked Firewood Logs!
  const shedX = HX + HW / 2 + 2.25;
  addBox(root, p, 0.32, 2.95, 0.32, shedX + 1.75, Y0, FRONT_Z - 0.5, p.darkWood);
  addBox(root, p, 0.32, 2.95, 0.32, shedX + 1.75, Y0, BACK_Z + 0.5, p.darkWood);
  // Neatly stacked round firewood logs
  const logGeo = p.track(new THREE.CylinderGeometry(0.22, 0.22, 3.2, 8));
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const log = new THREE.Mesh(logGeo, (row + col) % 2 === 0 ? p.wood : p.darkWood);
      log.rotation.z = Math.PI / 2;
      log.position.set(shedX - 0.1, Y0 + 0.26 + row * 0.42, HZ - 1.5 + col * 0.48 + (row % 2) * 0.15);
      log.castShadow = true;
      root.add(log);
    }
  }
  // Lean-to slate roof + snow cap
  const shedRoof = new THREE.Mesh(
    p.track(new THREE.BoxGeometry(4.8, 0.24, 6.8)),
    p.slateRoof,
  );
  shedRoof.position.set(shedX, Y0 + 3.45, HZ);
  shedRoof.rotation.z = -0.32;
  shedRoof.castShadow = true;
  root.add(shedRoof);
  const shedSnow = new THREE.Mesh(
    p.track(new THREE.BoxGeometry(1.6, 0.18, 2.8)),
    p.snowWhite,
  );
  shedSnow.position.set(shedX + 1.3, Y0 + 3.2, HZ + 1.1);
  shedSnow.rotation.z = -0.32;
  root.add(shedSnow);

  // Wide Overhanging Charcoal-Slate Roof (liftable) + Crisp White Snowdrifts!
  const roofGroup = new THREE.Group();
  root.add(roofGroup);
  const ROOF_H = 3.2;
  // Note: Savoie gable faces front (+Z)! So rotateY90 = true!
  buildStripedGableRoof(roofGroup, p, {
    centerX: HX,
    centerZ: HZ,
    widthX: HD + 2.4,
    halfSpanZ: HW / 2 + 2.1,
    eaveY: EAVE_Y,
    roofH: ROOF_H,
    stripeColors: [0x525d69, 0x4b5561, 0x596573],
    stripeCount: 14,
    studRows: 6,
    ridgeColor: 0x4a5460,
    gableMat: matLogWall,
    gableInsetX: 1.0,
    rotateY90: true,
    isSoftwareGl,
  });

  // Sculpted white brick snowdrifts along both overhanging slate eaves!
  const sAngle = Math.atan2(ROOF_H, HW / 2 + 2.1);
  const addSnowDrift = (sx: number, sy: number, sz: number, w: number, d: number, sign: 1 | -1) => {
    const m = new THREE.Mesh(p.track(new THREE.BoxGeometry(w, 0.24, d)), p.snowWhite);
    m.position.set(sx, sy, sz);
    m.rotation.z = -sign * sAngle;
    m.castShadow = true;
    roofGroup.add(m);
  };
  addSnowDrift(HX + 5.6, EAVE_Y + 0.95, FRONT_Z - 0.9, 3.1, 3.2, 1);
  addSnowDrift(HX + 5.8, EAVE_Y + 0.85, BACK_Z + 1.4, 2.6, 2.6, 1);
  addSnowDrift(HX - 5.8, EAVE_Y + 0.9, FRONT_Z - 1.5, 2.6, 3.0, -1);

  // Two Alpine Dark-Green Fir Trees flanking the chalet
  buildAlpineFir(root, p, -8.8, Y0, 4.4, 6.2);
  buildAlpineFir(root, p, 8.6, Y0, -1.6, 7.2);

  return {
    roofGroup,
    roofLiftHeight: 4.8,
    presets: [
      { id: 'front', label: '3/4 Avant', position: [-14.0, 11.8, 22.5], target: [-0.5, 3.8, 0] },
      { id: 'woodshed', label: 'Bûcher & sapins', position: [14.5, 9.8, 17.5], target: [1.0, 3.2, 0] },
      { id: 'back', label: 'Façade arrière', position: [13.5, 11.5, -22.0], target: [-0.5, 3.6, -1.0] },
      { id: 'aerial', label: 'Vue aérienne', position: [0.5, 24.5, 17.5], target: [-0.5, 3.0, 0] },
    ],
  };
}

export function buildRegionalHouse(
  setId: RegionalSetId,
  root: THREE.Group,
  palette: BrickPalette,
  isSoftwareGl: boolean,
): BuiltRegionalHouse {
  switch (setId) {
    case 'alsace':
      return buildAlsaceHouse(root, palette, isSoftwareGl);
    case 'bretagne':
      return buildBretagneHouse(root, palette, isSoftwareGl);
    case 'provence':
      return buildProvenceHouse(root, palette, isSoftwareGl);
    case 'savoie':
      return buildSavoieHouse(root, palette, isSoftwareGl);
    case 'nord':
    default:
      return buildNordHouse(root, palette, isSoftwareGl);
  }
}
