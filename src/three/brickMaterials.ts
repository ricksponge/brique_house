import * as THREE from 'three';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export interface BrickPalette {
  blackBase: THREE.MeshPhysicalMaterial;
  creamWall: THREE.MeshPhysicalMaterial;
  warmOchrePlaster: THREE.MeshPhysicalMaterial;
  tanTile: THREE.MeshPhysicalMaterial;
  terracottaTile: THREE.MeshPhysicalMaterial;
  creamTile: THREE.MeshPhysicalMaterial;
  whitePlastic: THREE.MeshPhysicalMaterial;
  snowWhite: THREE.MeshPhysicalMaterial;
  lightGrey: THREE.MeshPhysicalMaterial;
  darkGrey: THREE.MeshPhysicalMaterial;
  slateRoof: THREE.MeshPhysicalMaterial;
  charcoal: THREE.MeshPhysicalMaterial;
  glass: THREE.MeshPhysicalMaterial;
  lawn: THREE.MeshPhysicalMaterial;
  hedgeDark: THREE.MeshPhysicalMaterial;
  hedgeBright: THREE.MeshPhysicalMaterial;
  cypress: THREE.MeshPhysicalMaterial;
  wood: THREE.MeshPhysicalMaterial;
  darkWood: THREE.MeshPhysicalMaterial;
  timberBeam: THREE.MeshPhysicalMaterial;
  alsaceGreenShutter: THREE.MeshPhysicalMaterial;
  bretonBlueShutter: THREE.MeshPhysicalMaterial;
  provenceLavenderShutter: THREE.MeshPhysicalMaterial;
  bluePot: THREE.MeshPhysicalMaterial;
  terracottaPot: THREE.MeshPhysicalMaterial;
  pinkFlower: THREE.MeshPhysicalMaterial;
  redFlower: THREE.MeshPhysicalMaterial;
  yellowFlower: THREE.MeshPhysicalMaterial;
  lavenderFlower: THREE.MeshPhysicalMaterial;
  hydrangeaBlue: THREE.MeshPhysicalMaterial;
  hydrangeaViolet: THREE.MeshPhysicalMaterial;
  oliveLeaf: THREE.MeshPhysicalMaterial;
  gravel: THREE.MeshStandardMaterial;
  cobble: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  studGeo: THREE.CylinderGeometry;
  track: <T extends { dispose: () => void }>(item: T) => T;
  makeMasonryMat: (
    tones: string[],
    mortarHex: string,
    repX: number,
    repY: number,
    rows?: number,
    cols?: number,
    seedInit?: number,
  ) => THREE.MeshPhysicalMaterial;
  makeLogMat: (repX: number, repY: number) => THREE.MeshPhysicalMaterial;
  createPlaqueMat: (text: string) => THREE.MeshPhysicalMaterial;
  createContactShadowTex: () => THREE.CanvasTexture;
  disposeAll: () => void;
}

export function createBrickPalette(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): BrickPalette {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Glossy injection-molded ABS brick plastic factory
  const abs = (
    hex: number,
    roughness = 0.28,
    clearcoat = 0.42,
    metalness = 0.03,
  ) =>
    track(
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness,
        metalness,
        clearcoat: isSoftwareGl ? 0.15 : clearcoat,
        clearcoatRoughness: 0.22,
      }),
    );

  const makeMasonryMat = (
    tones: string[],
    mortarHex: string,
    repX: number,
    repY: number,
    rows = 16,
    cols = 8,
    seedInit = 1997,
  ) => {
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

    ctx.fillStyle = mortarHex;
    ctx.fillRect(0, 0, w, h);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, 0, w, h);

    const rowH = h / rows;
    const colW = w / cols;
    let seed = seedInit;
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

        ctx.fillStyle = tone;
        ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

        // ABS plastic top bevel catchlight
        ctx.fillStyle = 'rgba(255,250,240,0.16)';
        ctx.fillRect(x + 2, y + 2, colW - 4, 3);

        // Bottom edge groove shadow
        ctx.fillStyle = 'rgba(20,12,6,0.18)';
        ctx.fillRect(x + 2, y + rowH - 5, colW - 4, 3);

        bCtx.fillStyle = '#efefef';
        bCtx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      }
    }

    const map = track(new THREE.CanvasTexture(canvas));
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repX, repY);
    map.anisotropy = maxAnisotropy;

    const bumpMap = track(new THREE.CanvasTexture(bumpCanvas));
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(repX, repY);
    bumpMap.anisotropy = maxAnisotropy;

    return track(
      new THREE.MeshPhysicalMaterial({
        map,
        bumpMap,
        bumpScale: 0.055,
        roughness: 0.3,
        metalness: 0.03,
        clearcoat: isSoftwareGl ? 0.12 : 0.36,
        clearcoatRoughness: 0.25,
      }),
    );
  };

  const makeLogMat = (repX: number, repY: number) => {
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

    const rows = 10;
    const rowH = h / rows;
    const logTones = ['#9d6234', '#8e542a', '#a96c3c', '#854d24'];

    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const grad = ctx.createLinearGradient(0, y, 0, y + rowH);
      const base = logTones[r % logTones.length];
      grad.addColorStop(0, '#5a3216');
      grad.addColorStop(0.22, base);
      grad.addColorStop(0.45, '#bb7d4b');
      grad.addColorStop(0.85, base);
      grad.addColorStop(1, '#4c2911');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, w, rowH);

      const bGrad = bCtx.createLinearGradient(0, y, 0, y + rowH);
      bGrad.addColorStop(0, '#181818');
      bGrad.addColorStop(0.5, '#f5f5f5');
      bGrad.addColorStop(1, '#181818');
      bCtx.fillStyle = bGrad;
      bCtx.fillRect(0, y, w, rowH);
    }

    const map = track(new THREE.CanvasTexture(canvas));
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repX, repY);
    map.anisotropy = maxAnisotropy;

    const bumpMap = track(new THREE.CanvasTexture(bumpCanvas));
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(repX, repY);
    bumpMap.anisotropy = maxAnisotropy;

    return track(
      new THREE.MeshPhysicalMaterial({
        map,
        bumpMap,
        bumpScale: 0.08,
        roughness: 0.34,
        metalness: 0.02,
        clearcoat: isSoftwareGl ? 0.1 : 0.3,
        clearcoatRoughness: 0.28,
      }),
    );
  };

  // Gravel texture
  const gravelCanvas = document.createElement('canvas');
  gravelCanvas.width = 256;
  gravelCanvas.height = 256;
  const gCtx = gravelCanvas.getContext('2d')!;
  gCtx.fillStyle = '#cbb992';
  gCtx.fillRect(0, 0, 256, 256);
  let gSeed = 4201;
  const gRand = () => {
    gSeed = (gSeed * 16807) % 2147483647;
    return (gSeed - 1) / 2147483646;
  };
  const pebbles = ['#dfd1b2', '#b9a379', '#e8dec5', '#9f8962', '#d2c19e', '#8f7b58'];
  for (let i = 0; i < 1800; i++) {
    gCtx.fillStyle = pebbles[Math.floor(gRand() * pebbles.length)];
    gCtx.beginPath();
    gCtx.arc(gRand() * 256, gRand() * 256, 1.2 + gRand() * 2.4, 0, Math.PI * 2);
    gCtx.fill();
  }
  const gravelTex = track(new THREE.CanvasTexture(gravelCanvas));
  gravelTex.colorSpace = THREE.SRGBColorSpace;
  gravelTex.wrapS = THREE.RepeatWrapping;
  gravelTex.wrapT = THREE.RepeatWrapping;
  gravelTex.repeat.set(3, 2);
  gravelTex.anisotropy = maxAnisotropy;

  // Cobblestone tile texture (for Alsace courtyard)
  const cobbleCanvas = document.createElement('canvas');
  cobbleCanvas.width = 256;
  cobbleCanvas.height = 256;
  const cCtx = cobbleCanvas.getContext('2d')!;
  cCtx.fillStyle = '#5c5952';
  cCtx.fillRect(0, 0, 256, 256);
  const cTones = ['#9ea3a8', '#c8bfa6', '#84898f', '#b8af98', '#aeb3b8'];
  let cSeed = 1804;
  const cRand = () => {
    cSeed = (cSeed * 16807) % 2147483647;
    return (cSeed - 1) / 2147483646;
  };
  for (let r = 0; r < 8; r++) {
    const off = (r % 2) * 16;
    for (let c = -1; c < 9; c++) {
      cCtx.fillStyle = cTones[Math.floor(cRand() * cTones.length)];
      cCtx.fillRect(c * 32 + off + 2, r * 32 + 2, 28, 28);
    }
  }
  const cobbleTex = track(new THREE.CanvasTexture(cobbleCanvas));
  cobbleTex.colorSpace = THREE.SRGBColorSpace;
  cobbleTex.wrapS = THREE.RepeatWrapping;
  cobbleTex.wrapT = THREE.RepeatWrapping;
  cobbleTex.repeat.set(3, 2);
  cobbleTex.anisotropy = maxAnisotropy;

  const createPlaqueMat = (text: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#0d0f13';
    ctx.fillRect(0, 0, 512, 96);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 504, 88);

    ctx.fillStyle = '#f2f3f5';
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 50);

    const tex = track(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;

    return track(
      new THREE.MeshPhysicalMaterial({
        map: tex,
        roughness: 0.18,
        metalness: 0.08,
        clearcoat: isSoftwareGl ? 0.15 : 0.6,
      }),
    );
  };

  const createContactShadowTex = () => {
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
    grad.addColorStop(0, 'rgba(34, 27, 20, 0.42)');
    grad.addColorStop(0.65, 'rgba(34, 27, 20, 0.15)');
    grad.addColorStop(1, 'rgba(34, 27, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = track(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    blackBase: abs(0x14161b, 0.2, 0.65, 0.08),
    creamWall: abs(0xe8dec2, 0.32, 0.35),
    warmOchrePlaster: abs(0xe4ba80, 0.32, 0.35),
    tanTile: abs(0xc78f59, 0.26, 0.45),
    terracottaTile: abs(0xb87849, 0.26, 0.45),
    creamTile: abs(0xdeb98d, 0.26, 0.45),
    whitePlastic: abs(0xf4f4f1, 0.22, 0.55),
    snowWhite: abs(0xf7f9fc, 0.2, 0.6),
    lightGrey: abs(0xbac0c7, 0.34, 0.25, 0.18),
    darkGrey: abs(0x4c5460, 0.38, 0.25, 0.1),
    slateRoof: abs(0x525c68, 0.3, 0.4, 0.06),
    charcoal: abs(0x2b2f36, 0.4, 0.2, 0.1),
    glass: track(
      new THREE.MeshPhysicalMaterial({
        color: 0x1a2632,
        roughness: 0.06,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        transparent: true,
        opacity: isSoftwareGl ? 0.52 : 0.64,
        depthWrite: false,
      }),
    ),
    lawn: abs(0x257e34, 0.34, 0.38),
    hedgeDark: abs(0x1a5825, 0.38, 0.3),
    hedgeBright: abs(0x278537, 0.35, 0.34),
    cypress: abs(0x174820, 0.38, 0.3),
    wood: abs(0x8e562e, 0.38, 0.3),
    darkWood: abs(0x5b351c, 0.4, 0.28),
    timberBeam: abs(0x4e2d18, 0.38, 0.32),
    alsaceGreenShutter: abs(0x1d5d33, 0.3, 0.42),
    bretonBlueShutter: abs(0x587da5, 0.3, 0.42),
    provenceLavenderShutter: abs(0x8d88cc, 0.3, 0.42),
    bluePot: abs(0x2249a8, 0.22, 0.55),
    terracottaPot: abs(0xb86d48, 0.4, 0.3),
    pinkFlower: abs(0xe4568d, 0.26, 0.48),
    redFlower: abs(0xd02e2e, 0.26, 0.48),
    yellowFlower: abs(0xeec130, 0.28, 0.45),
    lavenderFlower: abs(0x8c56ba, 0.3, 0.4),
    hydrangeaBlue: abs(0x5584cf, 0.3, 0.4),
    hydrangeaViolet: abs(0x886ec4, 0.3, 0.4),
    oliveLeaf: abs(0x6d8768, 0.38, 0.28),
    gravel: track(
      new THREE.MeshStandardMaterial({
        map: gravelTex,
        roughness: 0.68,
        metalness: 0.02,
      }),
    ),
    cobble: track(
      new THREE.MeshStandardMaterial({
        map: cobbleTex,
        roughness: 0.46,
        metalness: 0.04,
      }),
    ),
    concrete: track(
      new THREE.MeshStandardMaterial({
        color: 0xc2c6ca,
        roughness: 0.58,
        metalness: 0.04,
      }),
    ),
    studGeo: track(new THREE.CylinderGeometry(0.155, 0.155, 0.115, 10)),
    track,
    makeMasonryMat,
    makeLogMat,
    createPlaqueMat,
    createContactShadowTex,
    disposeAll: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export function addBox(
  parent: THREE.Object3D,
  p: BrickPalette,
  w: number,
  h: number,
  d: number,
  x: number,
  bottomY: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const geo = p.track(new THREE.BoxGeometry(w, h, d));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, bottomY + h / 2, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

export function addInstancedStuds(
  parent: THREE.Object3D,
  p: BrickPalette,
  mat: THREE.Material,
  positions: Array<[number, number, number]>,
  castShadow = false,
) {
  if (positions.length === 0) return;
  const mesh = new THREE.InstancedMesh(p.studGeo, mat, positions.length);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  positions.forEach(([x, y, z], i) => {
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    mesh.setMatrixAt(i, _dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  parent.add(mesh);
}

export function addColoredSlopedStuds(
  parent: THREE.Object3D,
  p: BrickPalette,
  transforms: Array<{
    pos: THREE.Vector3;
    quat: THREE.Quaternion;
    colorHex: number;
  }>,
  isSoftwareGl: boolean,
) {
  if (transforms.length === 0) return;
  const studMat = p.track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.03,
      clearcoat: isSoftwareGl ? 0.12 : 0.45,
      clearcoatRoughness: 0.22,
    }),
  );
  const mesh = new THREE.InstancedMesh(p.studGeo, studMat, transforms.length);
  mesh.castShadow = !isSoftwareGl;
  mesh.receiveShadow = true;
  transforms.forEach((st, idx) => {
    _dummy.position.copy(st.pos);
    _dummy.quaternion.copy(st.quat);
    _dummy.scale.set(1.15, 1.0, 1.15);
    _dummy.updateMatrix();
    mesh.setMatrixAt(idx, _dummy.matrix);
    _color.setHex(st.colorHex);
    mesh.setColorAt(idx, _color);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  parent.add(mesh);
}

export function buildCollectorPlinth(
  root: THREE.Group,
  p: BrickPalette,
  width: number,
  depth: number,
  plaqueText: string,
  baseMat: THREE.Material,
): number {
  const BASE_Y = 0.85;

  // Soft studio contact shadow beneath plinth
  const shadowTex = p.createContactShadowTex();
  const contactPlane = new THREE.Mesh(
    p.track(new THREE.PlaneGeometry(width + 11, depth + 9)),
    p.track(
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

  // Subtle shadow catcher studio floor
  const tablePlane = new THREE.Mesh(
    p.track(new THREE.PlaneGeometry(110, 110)),
    p.track(new THREE.ShadowMaterial({ opacity: 0.17 })),
  );
  tablePlane.rotation.x = -Math.PI / 2;
  tablePlane.position.y = 0.005;
  tablePlane.receiveShadow = true;
  root.add(tablePlane);

  // Sleek glossy black brick collector plinth
  addBox(root, p, width + 0.8, BASE_Y, depth + 0.8, 0, 0, 0, p.blackBase);
  // Smooth raised outer bezel rail
  addBox(root, p, width + 0.8, 0.22, 0.42, 0, BASE_Y, depth / 2 + 0.19, p.blackBase);
  addBox(root, p, width + 0.8, 0.22, 0.42, 0, BASE_Y, -depth / 2 - 0.19, p.blackBase);
  addBox(root, p, 0.42, 0.22, depth, -width / 2 - 0.19, BASE_Y, 0, p.blackBase);
  addBox(root, p, 0.42, 0.22, depth, width / 2 + 0.19, BASE_Y, 0, p.blackBase);

  // Inner ground plate
  addBox(root, p, width - 0.05, 0.18, depth - 0.05, 0, BASE_Y, 0, baseMat, false, true);

  // Front & Back printed collector tile plaques
  const plaqueMat = p.createPlaqueMat(plaqueText);
  const frontPlaque = addBox(
    root,
    p,
    6.4,
    0.6,
    0.14,
    0,
    0.12,
    depth / 2 + 0.43,
    plaqueMat,
    false,
    false,
  );
  frontPlaque.castShadow = false;
  const backPlaque = addBox(
    root,
    p,
    6.4,
    0.6,
    0.14,
    0,
    0.12,
    -depth / 2 - 0.43,
    plaqueMat,
    false,
    false,
  );
  backPlaque.rotation.y = Math.PI;

  return BASE_Y + 0.18;
}

export function addFlowerCluster(
  parent: THREE.Object3D,
  p: BrickPalette,
  x: number,
  y: number,
  z: number,
  flowerMat: THREE.Material,
  radius = 0.52,
  blooms = 6,
  altFlowerMat?: THREE.Material,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  addBox(g, p, radius * 1.4, 0.4, radius * 1.4, 0, 0, 0, p.hedgeDark);
  const bloomGeo = p.track(new THREE.CylinderGeometry(0.15, 0.12, 0.16, 8));
  for (let i = 0; i < blooms; i++) {
    const a = (i / blooms) * Math.PI * 2;
    const dist = i === 0 ? 0 : radius * 0.55;
    const mat = altFlowerMat && i % 2 === 1 ? altFlowerMat : flowerMat;
    const m = new THREE.Mesh(bloomGeo, mat);
    m.position.set(Math.cos(a) * dist, 0.45 + (i % 2) * 0.13, Math.sin(a) * dist);
    m.castShadow = true;
    g.add(m);
  }
}

export function buildCypressTree(
  parent: THREE.Object3D,
  p: BrickPalette,
  cx: number,
  baseY: number,
  cz: number,
  height: number,
) {
  const cg = new THREE.Group();
  cg.position.set(cx, baseY, cz);
  parent.add(cg);

  const tiers = 14;
  for (let t = 0; t < tiers; t++) {
    const progress = t / (tiers - 1);
    const tierH = height / tiers;
    const w = THREE.MathUtils.lerp(1.22, 0.22, Math.pow(progress, 1.35));
    const mat = t % 2 === 0 ? p.cypress : p.hedgeDark;
    addBox(cg, p, w, tierH + 0.04, w, 0, t * tierH, 0, mat);
    if (t > 1 && t < tiers - 2) {
      const s = w * 0.52;
      addBox(cg, p, 0.14, 0.24, 0.24, s, t * tierH + 0.12, 0, p.cypress, false, false);
      addBox(cg, p, 0.14, 0.24, 0.24, -s, t * tierH + 0.12, 0, p.cypress, false, false);
      addBox(cg, p, 0.24, 0.24, 0.14, 0, t * tierH + 0.12, s, p.cypress, false, false);
      addBox(cg, p, 0.24, 0.24, 0.14, 0, t * tierH + 0.12, -s, p.cypress, false, false);
    }
  }
  const tip = new THREE.Mesh(
    p.track(new THREE.ConeGeometry(0.18, 0.72, 6)),
    p.cypress,
  );
  tip.position.y = height + 0.32;
  tip.castShadow = true;
  cg.add(tip);
}

export function buildAlpineFir(
  parent: THREE.Object3D,
  p: BrickPalette,
  fx: number,
  baseY: number,
  fz: number,
  height: number,
) {
  const g = new THREE.Group();
  g.position.set(fx, baseY, fz);
  parent.add(g);

  // Trunk
  addBox(g, p, 0.52, 0.9, 0.52, 0, 0, 0, p.darkWood);
  // Stepped brick-slope fir layers
  const layers = 8;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const w = THREE.MathUtils.lerp(2.45, 0.35, t);
    const layerH = (height - 0.8) / layers;
    addBox(
      g,
      p,
      w,
      layerH + 0.06,
      w,
      0,
      0.8 + i * layerH,
      0,
      i % 2 === 0 ? p.cypress : p.hedgeDark,
    );
  }
  const tip = new THREE.Mesh(
    p.track(new THREE.ConeGeometry(0.24, 0.7, 4)),
    p.cypress,
  );
  tip.rotation.y = Math.PI / 4;
  tip.position.y = height + 0.32;
  tip.castShadow = true;
  g.add(tip);
}
