import { BrickSet, RegionalSetId } from '../data/sets';

/**
 * LDraw (.ldr) Exporter for BrickLink Studio 2.0
 *
 * Coordinate conventions (LDraw standard):
 * - 1 stud = 20 LDU (X and Z)
 * - 1 plate height = 8 LDU (1 brick = 3 plates = 24 LDU)
 * - Y axis points DOWN (-Y is UP!)
 * - Brick/plate/tile origin is at center X/Z and TOP face (under studs).
 *   A part of height `h` placed on top of surface `surfaceY` gets `y = surfaceY - h`.
 *
 * Official LDraw colors used (100% native to BrickLink Studio 2.0):
 *  0   Black               15  White
 *  19  Tan                 28  Dark Tan
 *  84  Medium Nougat       484 Dark Orange
 *  70  Reddish Brown       2   Green
 *  10  Bright Green        288 Dark Green
 *  71  Light Bluish Gray   72  Dark Bluish Gray
 *  47  Trans-Clear         5   Dark Pink
 *  4   Red                 14  Yellow
 *  1   Blue                26  Black/Dark Purple -> 222 Light Purple / 85 Dark Purple
 */

const C = {
  BLACK: 0,
  BLUE: 1,
  GREEN: 2,
  RED: 4,
  DARK_PINK: 5,
  BRIGHT_GREEN: 10,
  YELLOW: 14,
  WHITE: 15,
  TAN: 19,
  DARK_TAN: 28,
  TRANS_CLEAR: 47,
  REDDISH_BROWN: 70,
  LIGHT_BLUISH_GRAY: 71,
  DARK_BLUISH_GRAY: 72,
  MEDIUM_NOUGAT: 84,
  DARK_PURPLE: 85,
  BRIGHT_PINK: 29,
  SAND_BLUE: 379,
  MEDIUM_LAVENDER: 30,
  MEDIUM_BLUE: 73,
  DARK_GREEN: 288,
  DARK_ORANGE: 484,
  ORANGE: 25,
  OLIVE_GREEN: 330,
} as const;

class LDrawBuilder {
  private lines: string[] = [];
  private partCount = 0;

  constructor(title: string, filename: string) {
    this.lines.push(`0 ${title}`);
    this.lines.push(`0 Name: ${filename}`);
    this.lines.push(`0 Author: Atelier Briques`);
    this.lines.push(`0 !LDRAW_ORG Unofficial_Model`);
    this.lines.push(`0 BFC CERTIFY CCW`);
    this.lines.push('');
  }

  comment(text: string) {
    this.lines.push(`0 // ${text}`);
  }

  step(label?: string) {
    if (label) this.lines.push(`0 // ${label}`);
    this.lines.push('0 STEP');
    this.lines.push('');
  }

  /**
   * Place any LDraw part using stud grid coordinates.
   * sx, sz: stud center coordinates (e.g. 0, 1, 2... or 0.5 for 2-wide parts)
   * plateLevel: integer plate height of the BOTTOM of the part (0 = ground, 1 = 8 LDU up, 3 = 1 brick up)
   * partPlatesHeight: height of the part in plates (1 = plate/tile, 3 = brick)
   * rotDeg: 0, 90, 180, or 270 degrees around Y axis
   */
  put(
    color: number,
    part: string,
    sx: number,
    plateLevel: number,
    sz: number,
    partPlatesHeight: number,
    rotDeg: 0 | 90 | 180 | 270 = 0,
  ) {
    const x = Math.round(sx * 20);
    const z = Math.round(sz * 20);
    // Top face of the part in LDraw (-Y is up)
    const y = -Math.round((plateLevel + partPlatesHeight) * 8);

    let m = '1 0 0 0 1 0 0 0 1';
    if (rotDeg === 90) m = '0 0 1 0 1 0 -1 0 0';
    else if (rotDeg === 180) m = '-1 0 0 0 1 0 0 0 -1';
    else if (rotDeg === 270) m = '0 0 -1 0 1 0 1 0 0';

    this.lines.push(`1 ${color} ${x} ${y} ${z} ${m} ${part}`);
    this.partCount++;
  }

  /** Fill a rectangular horizontal plate/tile span (wX studs wide x dZ studs deep) cleanly using standard LEGO plates */
  fillPlates(
    color: number,
    xStart: number,
    zStart: number,
    wX: number,
    dZ: number,
    plateLevel: number,
    isTile = false,
  ) {
    let z = zStart;
    const zEnd = zStart + dZ;
    while (z < zEnd) {
      const remZ = zEnd - z;
      let stepZ = 1;
      if (!isTile) {
        if (remZ >= 6) stepZ = 6;
        else if (remZ >= 4) stepZ = 4;
        else if (remZ >= 2) stepZ = 2;
      } else {
        if (remZ >= 2) stepZ = 2;
      }

      let x = xStart;
      const xEnd = xStart + wX;
      while (x < xEnd) {
        const remX = xEnd - x;
        let stepX = 1;
        let part = isTile ? '3070b.dat' : '3024.dat';
        let rot: 0 | 90 = 0;

        if (!isTile) {
          if (stepZ === 6 && remX >= 8) {
            stepX = 8;
            part = '3036.dat';
          } else if (stepZ === 6 && remX >= 6) {
            stepX = 6;
            part = '3958.dat';
          } else if (stepZ === 4 && remX >= 8) {
            stepX = 8;
            part = '3035.dat';
          } else if (stepZ === 4 && remX >= 6) {
            stepX = 6;
            part = '3032.dat';
          } else if (stepZ === 4 && remX >= 4) {
            stepX = 4;
            part = '3031.dat';
          } else if (stepZ === 2 && remX >= 8) {
            stepX = 8;
            part = '3034.dat';
          } else if (stepZ === 2 && remX >= 6) {
            stepX = 6;
            part = '3795.dat';
          } else if (stepZ === 2 && remX >= 4) {
            stepX = 4;
            part = '3020.dat';
          } else if (stepZ === 2 && remX >= 2) {
            stepX = 2;
            part = '3022.dat';
          } else if (stepZ === 2 && remX === 1) {
            stepX = 1;
            part = '3023.dat';
            rot = 90;
          } else {
            // Fallback: stepZ = 1 row or smaller remnant
            if (stepZ > 1) {
              this.fillPlates(color, x, z, remX, stepZ, plateLevel, false);
              x = xEnd;
              continue;
            }
            if (remX >= 8) {
              stepX = 8;
              part = '3460.dat';
            } else if (remX >= 6) {
              stepX = 6;
              part = '3666.dat';
            } else if (remX >= 4) {
              stepX = 4;
              part = '3710.dat';
            } else if (remX >= 2) {
              stepX = 2;
              part = '3023.dat';
            } else {
              stepX = 1;
              part = '3024.dat';
            }
          }
        } else {
          // Tiles
          if (stepZ === 2 && remX >= 2) {
            stepX = 2;
            part = '3068b.dat';
          } else if (stepZ === 2 && remX === 1) {
            stepX = 1;
            part = '3069b.dat';
            rot = 90;
          } else if (remX >= 8) {
            stepX = 8;
            part = '4162.dat';
          } else if (remX >= 6) {
            stepX = 6;
            part = '6636.dat';
          } else if (remX >= 4) {
            stepX = 4;
            part = '2431.dat';
          } else if (remX >= 2) {
            stepX = 2;
            part = '3069b.dat';
          } else {
            stepX = 1;
            part = '3070b.dat';
          }
        }

        const cx = x + (stepX - 1) / 2;
        const cz = z + (stepZ - 1) / 2;
        this.put(color, part, cx, plateLevel, cz, 1, rot);
        x += stepX;
      }
      z += stepZ;
    }
  }

  /** Build a 1-stud-thick horizontal wall run along X using interlocking bricks or 98283 masonry bricks */
  wallX(
    color: number,
    xStart: number,
    xEndExclusive: number,
    z: number,
    plateLevel: number,
    useMasonry = false,
    stagger = false,
  ) {
    let x = xStart;
    if (stagger && x < xEndExclusive) {
      this.put(color, '3005.dat', x, plateLevel, z, 3, 0);
      x += 1;
    }
    while (x < xEndExclusive) {
      const rem = xEndExclusive - x;
      if (useMasonry) {
        if (rem >= 2) {
          this.put(color, '98283.dat', x + 0.5, plateLevel, z, 3, 0);
          x += 2;
        } else {
          this.put(color, '3005.dat', x, plateLevel, z, 3, 0);
          x += 1;
        }
      } else {
        if (rem >= 6) {
          this.put(color, '3009.dat', x + 2.5, plateLevel, z, 3, 0);
          x += 6;
        } else if (rem >= 4) {
          this.put(color, '3010.dat', x + 1.5, plateLevel, z, 3, 0);
          x += 4;
        } else if (rem >= 2) {
          this.put(color, '3004.dat', x + 0.5, plateLevel, z, 3, 0);
          x += 2;
        } else {
          this.put(color, '3005.dat', x, plateLevel, z, 3, 0);
          x += 1;
        }
      }
    }
  }

  /** Build a 1-stud-thick wall run along Z */
  wallZ(
    color: number,
    zStart: number,
    zEndExclusive: number,
    x: number,
    plateLevel: number,
    useMasonry = false,
    stagger = false,
  ) {
    let z = zStart;
    if (stagger && z < zEndExclusive) {
      this.put(color, '3005.dat', x, plateLevel, z, 3, 0);
      z += 1;
    }
    while (z < zEndExclusive) {
      const rem = zEndExclusive - z;
      if (useMasonry) {
        if (rem >= 2) {
          this.put(color, '98283.dat', x, plateLevel, z + 0.5, 3, 90);
          z += 2;
        } else {
          this.put(color, '3005.dat', x, plateLevel, z, 3, 0);
          z += 1;
        }
      } else {
        if (rem >= 6) {
          this.put(color, '3009.dat', x, plateLevel, z + 2.5, 3, 90);
          z += 6;
        } else if (rem >= 4) {
          this.put(color, '3010.dat', x, plateLevel, z + 1.5, 3, 90);
          z += 4;
        } else if (rem >= 2) {
          this.put(color, '3004.dat', x, plateLevel, z + 0.5, 3, 90);
          z += 2;
        } else {
          this.put(color, '3005.dat', x, plateLevel, z, 3, 0);
          z += 1;
        }
      }
    }
  }

  /** Build sleek black collector plinth border (W x D studs) with smooth tiled rim */
  buildBlackPlinth(w: number, d: number, innerColor: number) {
    const x0 = -Math.floor(w / 2);
    const z0 = -Math.floor(d / 2);
    this.comment(`Socle collector noir ${w}x${d} tenons`);
    // Black foundation plates (plate 0)
    this.fillPlates(C.BLACK, x0, z0, w, d, 0, false);
    // Outer black frame bricks (plates 1..3)
    this.wallX(C.BLACK, x0, x0 + w, z0, 1, false, false);
    this.wallX(C.BLACK, x0, x0 + w, z0 + d - 1, 1, false, false);
    this.wallZ(C.BLACK, z0 + 1, z0 + d - 1, x0, 1, false, false);
    this.wallZ(C.BLACK, z0 + 1, z0 + d - 1, x0 + w - 1, 1, false, false);
    // Smooth black top border tiles (plate 4)
    this.fillPlates(C.BLACK, x0, z0, w, 1, 4, true);
    this.fillPlates(C.BLACK, x0, z0 + d - 1, w, 1, 4, true);
    this.fillPlates(C.BLACK, x0, z0 + 1, 1, d - 2, 4, true);
    this.fillPlates(C.BLACK, x0 + w - 1, z0 + 1, 1, d - 2, 4, true);
    // Inner baseplate surface at plate 3 (top at plate 4!)
    this.fillPlates(innerColor, x0 + 1, z0 + 1, w - 2, d - 2, 3, false);
    this.step('Socle collector terminé');
    return { x0: x0 + 1, z0: z0 + 1, innerW: w - 2, innerD: d - 2, groundPlate: 4 };
  }

  /** Build a brick cypress tree on stud (cx, cz) */
  addCypress(cx: number, cz: number, basePlate: number, brickLayers: number) {
    // Base 2x2 trunk/foliage
    for (let i = 0; i < Math.floor(brickLayers * 0.55); i++) {
      const col = i % 2 === 0 ? C.DARK_GREEN : C.GREEN;
      this.put(col, '3003.dat', cx + 0.5, basePlate + i * 3, cz + 0.5, 3, 0);
    }
    const midStart = basePlate + Math.floor(brickLayers * 0.55) * 3;
    for (let i = 0; i < Math.ceil(brickLayers * 0.45); i++) {
      this.put(C.DARK_GREEN, '3062b.dat', cx, midStart + i * 3, cz, 3, 0);
    }
    const topPlate = midStart + Math.ceil(brickLayers * 0.45) * 3;
    this.put(C.DARK_GREEN, '4589.dat', cx, topPlate, cz, 3, 0);
  }

  /** Build a brick flower bush (leaves + colorful round studs) */
  addRoseBush(cx: number, cz: number, basePlate: number, flowerColor: number) {
    this.put(C.DARK_GREEN, '3022.dat', cx + 0.5, basePlate, cz + 0.5, 1, 0);
    this.put(C.GREEN, '3024.dat', cx, basePlate + 1, cz, 1, 0);
    this.put(C.GREEN, '3024.dat', cx + 1, basePlate + 1, cz + 1, 1, 0);
    this.put(flowerColor, '4073.dat', cx, basePlate + 2, cz, 1, 0);
    this.put(flowerColor, '4073.dat', cx + 1, basePlate + 2, cz + 1, 1, 0);
    this.put(flowerColor, '4073.dat', cx + 1, basePlate + 1, cz, 1, 0);
    this.put(flowerColor, '4073.dat', cx, basePlate + 1, cz + 1, 1, 0);
  }

  /** Build a stepped studded Lego pitched gable roof (zero collisions in Studio 2.0!) */
  buildSteppedStudRoof(opts: {
    xStart: number;
    xEndExclusive: number;
    zFront: number; // +Z side
    zBack: number; // -Z side
    eavePlate: number;
    stripeColors: number[];
    ridgeColor: number;
  }) {
    const depth = opts.zFront - opts.zBack + 1;
    const steps = Math.floor(depth / 2);
    for (let s = 0; s < steps; s++) {
      const pLevel = opts.eavePlate + s * 2;
      const zF = opts.zFront - s;
      const zB = opts.zBack + s;
      for (let x = opts.xStart; x < opts.xEndExclusive; x += 2) {
        const col = opts.stripeColors[Math.abs(Math.floor(x / 2)) % opts.stripeColors.length];
        const w = Math.min(2, opts.xEndExclusive - x);
        const part = w === 2 ? '3023.dat' : '3024.dat';
        const cx = w === 2 ? x + 0.5 : x;
        // Front slope step (2 plates thick for authentic solid overlap)
        this.put(col, part, cx, pLevel, zF, 1, 0);
        this.put(col, part, cx, pLevel + 1, zF, 1, 0);
        // Back slope step
        if (zB !== zF) {
          this.put(col, part, cx, pLevel, zB, 1, 0);
          this.put(col, part, cx, pLevel + 1, zB, 1, 0);
        }
      }
    }
    // Smooth tiled ridge beam on top
    const ridgePlate = opts.eavePlate + steps * 2;
    const zMid = Math.round((opts.zFront + opts.zBack) / 2);
    this.fillPlates(opts.ridgeColor, opts.xStart, zMid, opts.xEndExclusive - opts.xStart, 1, ridgePlate, true);
    return { ridgePlate, zMid };
  }

  toString(): string {
    this.lines.push(`0 // Total pieces: ${this.partCount}`);
    return this.lines.join('\n');
  }
}

// ============================================================================
// 1. NORD-PAS-DE-CALAIS (48 x 32 tenons — Ultra-détaillé fidèle aux photos)
// ============================================================================
function buildNordLdr(): string {
  const b = new LDrawBuilder(
    'NPC-1997 Maison en Briques Rouges du Nord (Collection Architecture 18+)',
    'NPC-1997_Maison_du_Nord.ldr',
  );

  // STEP 1: Black Collector Base 48x32 studs (X: -24..23, Z: -16..15)
  const { groundPlate } = b.buildBlackPlinth(48, 32, C.GREEN);

  // STEP 2: Front Gravel Driveway & Back Checkerboard Terrace
  b.comment('Allee gravier avant & terrasse damier arriere');
  // Front-left gravel driveway (X: -22..-2, Z: 5..14)
  b.fillPlates(C.TAN, -22, 5, 20, 10, groundPlate, false);
  // Textured gravel pebbles (round 1x1 dark tan & tan plates)
  for (let x = -21; x <= -3; x += 3) {
    for (let z = 6; z <= 13; z += 3) {
      b.put((x + z) % 2 === 0 ? C.DARK_TAN : C.TAN, '4073.dat', x, groundPlate + 1, z, 1, 0);
    }
  }

  // Back elevated 2-step terrace (X: -16..14, Z: -11..-4)
  b.fillPlates(C.MEDIUM_NOUGAT, -16, -11, 30, 8, groundPlate, false);
  b.fillPlates(C.MEDIUM_NOUGAT, -16, -10, 30, 7, groundPlate + 1, false);
  // Checkerboard smooth 2x2 tiles on terrace (Tan & Medium Nougat!)
  for (let x = -16; x < 14; x += 2) {
    for (let z = -10; z < -4; z += 2) {
      const col = (Math.floor(x / 2) + Math.floor(z / 2)) % 2 === 0 ? C.TAN : C.MEDIUM_NOUGAT;
      b.put(col, '3068b.dat', x + 0.5, groundPlate + 2, z + 0.5, 1, 0);
    }
  }

  // Back-left basement stairwell concrete ramp (X: 15..20, Z: -12..-5)
  b.fillPlates(C.LIGHT_BLUISH_GRAY, 15, -12, 6, 8, groundPlate, true);
  b.wallZ(C.TAN, -12, -4, 15, groundPlate, false, false);
  b.wallZ(C.TAN, -12, -4, 21, groundPlate, false, false);
  b.fillPlates(C.MEDIUM_NOUGAT, 15, -12, 1, 8, groundPlate + 3, true);
  b.fillPlates(C.MEDIUM_NOUGAT, 21, -12, 1, 8, groundPlate + 3, true);
  b.step('Terrasse damier, gravier et descente sous-sol');

  // STEP 3: Basement Foundation, White Sectional Garage Door & 6-Step Front Porch
  const HOUSE_X0 = -18;
  const HOUSE_X1 = 18; // 36 studs wide
  const Z_BACK = -4;
  const Z_FRONT = 5; // 10 studs deep

  b.comment('Sous-sol semi-enterre, porte de garage blanche & perron');
  // Basement brick courses (2 brick layers = 6 plates, from groundPlate to groundPlate+6)
  for (let layer = 0; layer < 2; layer++) {
    const pl = groundPlate + layer * 3;
    const stag = layer % 2 === 1;
    // Front wall with white garage opening at X: -16..-9
    b.wallX(C.MEDIUM_NOUGAT, HOUSE_X0, -16, Z_FRONT, pl, true, stag);
    b.wallX(C.WHITE, -16, -9, Z_FRONT, pl, false, false); // White garage door!
    b.wallX(C.MEDIUM_NOUGAT, -9, HOUSE_X1, Z_FRONT, pl, true, stag);
    // Back & side basement walls
    b.wallX(C.MEDIUM_NOUGAT, HOUSE_X0, HOUSE_X1, Z_BACK, pl, true, stag);
    b.wallZ(C.MEDIUM_NOUGAT, Z_BACK + 1, Z_FRONT, HOUSE_X0, pl, true, stag);
    b.wallZ(C.MEDIUM_NOUGAT, Z_BACK + 1, Z_FRONT, HOUSE_X1 - 1, pl, true, stag);
  }

  // Interior floor slab at groundPlate + 6
  const FLOOR_P = groundPlate + 6;
  b.fillPlates(C.TAN, HOUSE_X0 + 1, Z_BACK + 1, 34, 8, FLOOR_P, true);

  // Front entrance porch landing + 5 stepped brick stairs (X: -7..-1, Z: 6..11)
  b.fillPlates(C.TAN, -7, 6, 7, 2, groundPlate, false);
  for (let st = 0; st < 5; st++) {
    const sPlate = groundPlate + (4 - st);
    const sz = 7 + st;
    b.fillPlates(C.REDDISH_BROWN, -7, sz, 6, 1, sPlate, false);
    b.fillPlates(C.TAN, -7, sz, 6, 1, sPlate + 1, false);
  }
  // Cream stepped parapet wall left of stairs (X = -8)
  b.wallZ(C.TAN, 6, 10, -8, groundPlate, false, false);
  b.wallZ(C.TAN, 6, 9, -8, groundPlate + 3, false, false);
  b.fillPlates(C.MEDIUM_NOUGAT, -8, 6, 1, 3, groundPlate + 6, true);
  b.step('Sous-sol, garage et escalier du perron');

  // STEP 4: Main Living Floor Walls (Masonry 98283.dat), Windows, Front Door & Sliding Patio Door
  b.comment('Murs principaux en briques 98283, fenetres, porte dentree et baie vitree');
  for (let layer = 0; layer < 4; layer++) {
    const pl = FLOOR_P + layer * 3;
    const stag = layer % 2 === 1;
    const isWindowRow = layer === 1 || layer === 2;

    // FRONT FACADE (+Z = 5)
    if (!isWindowRow) {
      // Door opening on layer 0..2 at X: -6..-4
      if (layer === 0) {
        b.wallX(C.MEDIUM_NOUGAT, HOUSE_X0, -6, Z_FRONT, pl, true, stag);
        b.wallX(C.WHITE, -6, -3, Z_FRONT, pl, false, false); // White door lower
        b.wallX(C.MEDIUM_NOUGAT, -3, HOUSE_X1, Z_FRONT, pl, true, stag);
      } else {
        b.wallX(C.MEDIUM_NOUGAT, HOUSE_X0, HOUSE_X1, Z_FRONT, pl, true, stag);
      }
    } else {
      // Left window (-15..-11), Door (-6..-4), Center-right window (4..8), Far-right window (11..15)
      b.wallX(C.MEDIUM_NOUGAT, HOUSE_X0, -15, Z_FRONT, pl, true, stag);
      b.wallX(layer === 2 ? C.WHITE : C.TRANS_CLEAR, -15, -11, Z_FRONT, pl, false, false); // Half-down roller shutter!
      b.wallX(C.MEDIUM_NOUGAT, -11, -6, Z_FRONT, pl, true, stag);
      b.wallX(C.WHITE, -6, -3, Z_FRONT, pl, false, false); // Front white door
      b.wallX(C.MEDIUM_NOUGAT, -3, 4, Z_FRONT, pl, true, stag);
      b.wallX(layer === 2 ? C.WHITE : C.TRANS_CLEAR, 4, 8, Z_FRONT, pl, false, false); // Shuttered window
      b.wallX(C.MEDIUM_NOUGAT, 8, 11, Z_FRONT, pl, true, stag);
      b.wallX(C.TRANS_CLEAR, 11, 15, Z_FRONT, pl, false, false); // Double casement window
      b.wallX(C.MEDIUM_NOUGAT, 15, HOUSE_X1, Z_FRONT, pl, true, stag);
    }

    // BACK FACADE (-Z = -4) with wide sliding glass patio door at X: -14..-7
    if (layer <= 2) {
      b.wallX(C.MEDIUM_NOUGAT, HOUSE_X0, -14, Z_BACK, pl, true, stag);
      b.wallX(C.TRANS_CLEAR, -14, -7, Z_BACK, pl, false, false); // Wide sliding patio door!
      if (!isWindowRow) {
        b.wallX(C.MEDIUM_NOUGAT, -7, HOUSE_X1, Z_BACK, pl, true, stag);
      } else {
        b.wallX(C.MEDIUM_NOUGAT, -7, 2, Z_BACK, pl, true, stag);
        b.wallX(layer === 2 ? C.WHITE : C.TRANS_CLEAR, 2, 6, Z_BACK, pl, false, false); // Shuttered window
        b.wallX(C.MEDIUM_NOUGAT, 6, 11, Z_BACK, pl, true, stag);
        b.wallX(C.TRANS_CLEAR, 11, 15, Z_BACK, pl, false, false); // Left double window
        b.wallX(C.MEDIUM_NOUGAT, 15, HOUSE_X1, Z_BACK, pl, true, stag);
      }
    } else {
      b.wallX(C.MEDIUM_NOUGAT, HOUSE_X0, HOUSE_X1, Z_BACK, pl, true, stag);
    }

    // Side brick walls
    b.wallZ(C.MEDIUM_NOUGAT, Z_BACK + 1, Z_FRONT, HOUSE_X0, pl, true, stag);
    b.wallZ(C.MEDIUM_NOUGAT, Z_BACK + 1, Z_FRONT, HOUSE_X1 - 1, pl, true, stag);
  }

  const EAVE_P = FLOOR_P + 12;
  // White retractable awning above patio door & gutters
  b.fillPlates(C.WHITE, -15, Z_BACK - 1, 22, 1, EAVE_P - 1, true);
  b.fillPlates(C.LIGHT_BLUISH_GRAY, HOUSE_X0 - 1, Z_FRONT + 1, 38, 1, EAVE_P - 1, true);
  b.fillPlates(C.LIGHT_BLUISH_GRAY, HOUSE_X0 - 1, Z_BACK - 1, 38, 1, EAVE_P - 1, true);
  b.step('Murs principaux, fenetres, porte et baie vitree');

  // STEP 5: Striped Studded Terracotta Roof + Brick Chimney + TV Antenna
  b.comment('Toiture bicolore en briques/plaques terre cuite, cheminee & antenne TV');
  const { ridgePlate } = b.buildSteppedStudRoof({
    xStart: HOUSE_X0 - 1,
    xEndExclusive: HOUSE_X1 + 1,
    zFront: Z_FRONT + 1,
    zBack: Z_BACK - 1,
    eavePlate: EAVE_P,
    stripeColors: [C.DARK_ORANGE, C.MEDIUM_NOUGAT, C.ORANGE, C.DARK_ORANGE, C.MEDIUM_NOUGAT],
    ridgeColor: C.DARK_ORANGE,
  });
  // Brick chimney stack on rear-left (+X side)
  b.put(C.MEDIUM_NOUGAT, '3003.dat', 14.5, ridgePlate - 2, Z_BACK + 3, 3, 0);
  b.put(C.MEDIUM_NOUGAT, '3003.dat', 14.5, ridgePlate + 1, Z_BACK + 3, 3, 0);
  b.put(C.DARK_ORANGE, '3068b.dat', 14.5, ridgePlate + 4, Z_BACK + 3, 1, 0);
  // Grey TV Antenna on left gable (-X)
  b.put(C.LIGHT_BLUISH_GRAY, '3957.dat', HOUSE_X0 - 1, ridgePlate - 1, 0, 12, 0);
  b.step('Toiture terre cuite, cheminee et antenne');

  // STEP 6: Twin Cypress Trees, White Arched Fence, Hedges, Terrace Furniture & Gardens
  b.comment('Double cypres, cloture blanche, haies, mobilier de jardin et fleurs');
  // Two iconic towering dark-green cypress trees in front
  b.addCypress(0, 8, groundPlate, 9);
  b.addCypress(3, 9, groundPlate, 8);

  // Front-left cream wall + pink rose hedge
  b.wallZ(C.TAN, 6, 15, -22, groundPlate, false, false);
  b.wallZ(C.GREEN, 6, 15, -21, groundPlate + 2, false, false);
  for (let z = 7; z <= 13; z += 2) {
    b.put(C.DARK_PINK, '4073.dat', -21, groundPlate + 5, z, 1, 0);
  }

  // Front-right white fence + green hedge behind
  b.wallX(C.BRIGHT_GREEN, 3, 22, 13, groundPlate, false, false);
  b.wallX(C.WHITE, 3, 22, 14, groundPlate, false, false);
  for (let x = 3; x <= 21; x += 6) {
    b.put(C.WHITE, '3005.dat', x, groundPlate + 3, 14, 3, 0);
    b.put(C.LIGHT_BLUISH_GRAY, '3070b.dat', x, groundPlate + 6, 14, 1, 0);
  }

  // Backyard tall left & right hedges
  for (let layer = 0; layer < 2; layer++) {
    b.wallZ(C.DARK_GREEN, -14, -5, -22, groundPlate + layer * 3, false, false);
    b.wallZ(C.DARK_GREEN, -14, -5, 22, groundPlate + layer * 3, false, false);
  }
  b.fillPlates(C.BRIGHT_GREEN, -22, -14, 1, 9, groundPlate + 6, false);
  b.fillPlates(C.BRIGHT_GREEN, 22, -14, 1, 9, groundPlate + 6, false);

  // Terrace dark-grey dining table + chairs (X: 1..6, Z: -9..-7)
  const TY = groundPlate + 3;
  b.put(C.DARK_BLUISH_GRAY, '3024.dat', 1, TY, -9, 1, 0);
  b.put(C.DARK_BLUISH_GRAY, '3024.dat', 6, TY, -9, 1, 0);
  b.put(C.DARK_BLUISH_GRAY, '3024.dat', 1, TY, -7, 1, 0);
  b.put(C.DARK_BLUISH_GRAY, '3024.dat', 6, TY, -7, 1, 0);
  b.fillPlates(C.DARK_BLUISH_GRAY, 1, -9, 6, 3, TY + 1, true);
  // Wicker armchair & coffee table near sliding patio door
  b.put(C.LIGHT_BLUISH_GRAY, '3003.dat', -11.5, TY, -8.5, 3, 0);
  b.put(C.LIGHT_BLUISH_GRAY, '3022.dat', -8.5, TY, -8.5, 1, 0);
  b.put(C.BLACK, '3068b.dat', -8.5, TY + 1, -8.5, 1, 0);

  // Flower pots, pink & red roses, wooden birdhouse, grey trash bin & weeping willow
  b.addRoseBush(6, -13, groundPlate, C.DARK_PINK);
  b.addRoseBush(10, -13, groundPlate, C.DARK_PINK);
  b.addRoseBush(-11, -13, groundPlate, C.RED);
  b.addRoseBush(-1, 10, groundPlate, C.DARK_PINK);
  b.addRoseBush(1, 11, groundPlate, C.RED);

  // Colorful flower pots along terrace edge
  [
    [12, C.BLUE, C.YELLOW],
    [10, C.BLUE, C.YELLOW],
    [8, C.REDDISH_BROWN, C.DARK_PINK],
    [6, C.MEDIUM_NOUGAT, C.DARK_PINK],
    [4, C.BLUE, C.YELLOW],
  ].forEach(([px, potC, flC]) => {
    b.put(potC, '3062b.dat', px, TY, -10, 3, 0);
    b.put(flC, '4073.dat', px, TY + 3, -10, 1, 0);
  });

  // Birdhouse on post + grey cylindrical trash bin + weeping willow
  b.put(C.REDDISH_BROWN, '3062b.dat', -8, groundPlate, -12, 3, 0);
  b.put(C.MEDIUM_NOUGAT, '3005.dat', -8, groundPlate + 3, -12, 3, 0);
  b.put(C.REDDISH_BROWN, '4589.dat', -8, groundPlate + 6, -12, 3, 0);
  b.put(C.DARK_BLUISH_GRAY, '3941.dat', -15.5, groundPlate, -13.5, 3, 0);
  b.addCypress(-20, -13, groundPlate, 4); // Weeping shrub cluster
  b.step('Amenagements exterieurs et vegetations termines');

  return b.toString();
}

// ============================================================================
// 2–5. AUTRES RÉGIONS (Alsace, Bretagne, Provence, Savoie — Socle 44/48 x 32)
// ============================================================================
function buildRegionalGenericLdr(set: BrickSet): string {
  const configs: Record<
    Exclude<RegionalSetId, 'nord'>,
    {
      w: number;
      ground: number;
      wallLower: number;
      wallUpper: number;
      roofStripes: number[];
      ridge: number;
      shutter: number;
      flowerA: number;
      flowerB: number;
      masonry: boolean;
      snow: boolean;
    }
  > = {
    alsace: {
      w: 44,
      ground: C.LIGHT_BLUISH_GRAY,
      wallLower: C.TAN,
      wallUpper: C.REDDISH_BROWN,
      roofStripes: [C.DARK_ORANGE, C.REDDISH_BROWN, C.MEDIUM_NOUGAT],
      ridge: C.DARK_ORANGE,
      shutter: C.DARK_GREEN,
      flowerA: C.RED,
      flowerB: C.DARK_PINK,
      masonry: false,
      snow: false,
    },
    bretagne: {
      w: 44,
      ground: C.GREEN,
      wallLower: C.LIGHT_BLUISH_GRAY,
      wallUpper: C.LIGHT_BLUISH_GRAY,
      roofStripes: [C.TAN, C.DARK_TAN, C.TAN],
      ridge: C.TAN,
      shutter: C.SAND_BLUE,
      flowerA: C.MEDIUM_BLUE,
      flowerB: C.DARK_PURPLE,
      masonry: true,
      snow: false,
    },
    provence: {
      w: 48,
      ground: C.TAN,
      wallLower: C.TAN,
      wallUpper: C.TAN,
      roofStripes: [C.DARK_ORANGE, C.MEDIUM_NOUGAT, C.ORANGE],
      ridge: C.DARK_ORANGE,
      shutter: C.MEDIUM_LAVENDER,
      flowerA: C.DARK_PURPLE,
      flowerB: C.MEDIUM_LAVENDER,
      masonry: true,
      snow: false,
    },
    savoie: {
      w: 44,
      ground: C.GREEN,
      wallLower: C.LIGHT_BLUISH_GRAY,
      wallUpper: C.REDDISH_BROWN,
      roofStripes: [C.DARK_BLUISH_GRAY, C.DARK_BLUISH_GRAY],
      ridge: C.DARK_BLUISH_GRAY,
      shutter: C.REDDISH_BROWN,
      flowerA: C.RED,
      flowerB: C.WHITE,
      masonry: true,
      snow: true,
    },
  };

  const cfg = configs[set.id as Exclude<RegionalSetId, 'nord'>];
  const b = new LDrawBuilder(
    `${set.ref} ${set.title} (Collection Architecture 18+)`,
    `${set.id}_atelier_briques.ldr`,
  );

  const { groundPlate } = b.buildBlackPlinth(cfg.w, 32, cfg.ground);

  const X0 = -14;
  const X1 = 14;
  const ZB = -9;
  const ZF = 3;

  // Ground floor walls
  for (let layer = 0; layer < 3; layer++) {
    const pl = groundPlate + layer * 3;
    const stag = layer % 2 === 1;
    b.wallX(cfg.wallLower, X0, X1, ZB, pl, cfg.masonry, stag);
    b.wallZ(cfg.wallLower, ZB + 1, ZF, X0, pl, cfg.masonry, stag);
    b.wallZ(cfg.wallLower, ZB + 1, ZF, X1 - 1, pl, cfg.masonry, stag);
    if (layer === 1) {
      b.wallX(cfg.wallLower, X0, -9, ZF, pl, cfg.masonry, stag);
      b.wallX(cfg.shutter, -9, -8, ZF, pl, false, false);
      b.wallX(C.TRANS_CLEAR, -8, -5, ZF, pl, false, false);
      b.wallX(cfg.shutter, -5, -4, ZF, pl, false, false);
      b.wallX(cfg.wallLower, -4, -1, ZF, pl, cfg.masonry, stag);
      b.wallX(cfg.shutter, -1, 2, ZF, pl, false, false);
      b.wallX(cfg.wallLower, 2, 5, ZF, pl, cfg.masonry, stag);
      b.wallX(cfg.shutter, 5, 6, ZF, pl, false, false);
      b.wallX(C.TRANS_CLEAR, 6, 9, ZF, pl, false, false);
      b.wallX(cfg.shutter, 9, 10, ZF, pl, false, false);
      b.wallX(cfg.wallLower, 10, X1, ZF, pl, cfg.masonry, stag);
    } else {
      b.wallX(cfg.wallLower, X0, X1, ZF, pl, cfg.masonry, stag);
    }
  }
  b.step('Rez-de-chaussee termine');

  // Upper floor
  const UF_P = groundPlate + 9;
  for (let layer = 0; layer < 3; layer++) {
    const pl = UF_P + layer * 3;
    const stag = layer % 2 === 1;
    b.wallX(cfg.wallUpper, X0, X1, ZB, pl, cfg.masonry, stag);
    b.wallX(cfg.wallUpper, X0, X1, ZF, pl, cfg.masonry, stag);
    b.wallZ(cfg.wallUpper, ZB + 1, ZF, X0, pl, cfg.masonry, stag);
    b.wallZ(cfg.wallUpper, ZB + 1, ZF, X1 - 1, pl, cfg.masonry, stag);
  }
  b.step('Etage superieur termine');

  // Roof
  const EAVE_P = UF_P + 9;
  b.buildSteppedStudRoof({
    xStart: X0 - 1,
    xEndExclusive: X1 + 1,
    zFront: ZF + 1,
    zBack: ZB - 1,
    eavePlate: EAVE_P,
    stripeColors: cfg.roofStripes,
    ridgeColor: cfg.ridge,
  });

  if (cfg.snow) {
    b.fillPlates(C.WHITE, X0 - 1, ZF, 6, 2, EAVE_P + 2, false);
    b.fillPlates(C.WHITE, X1 - 6, ZF, 6, 2, EAVE_P + 2, false);
  }
  b.step('Toiture terminee');

  // Front landscaping
  b.addRoseBush(-16, 8, groundPlate, cfg.flowerA);
  b.addRoseBush(-12, 10, groundPlate, cfg.flowerB);
  b.addRoseBush(10, 9, groundPlate, cfg.flowerA);
  b.addRoseBush(14, 8, groundPlate, cfg.flowerB);
  if (set.id === 'provence' || set.id === 'savoie') {
    b.addCypress(17, 7, groundPlate, 7);
  }
  if (set.id === 'savoie') {
    b.addCypress(-18, 7, groundPlate, 6);
  }
  b.step('Paysage et finitions');

  return b.toString();
}

export function generateLDrawFileContent(set: BrickSet): string {
  if (set.id === 'nord') {
    return buildNordLdr();
  }
  return buildRegionalGenericLdr(set);
}

export function downloadStudioLdr(set: BrickSet) {
  const content = generateLDrawFileContent(set);
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeSlug = set.id === 'nord' ? 'NPC-1997_Maison_du_Nord' : `${set.id}_Atelier_Briques`;
  a.href = url;
  a.download = `${safeSlug}_Studio2.ldr`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
