import * as THREE from 'three';

/**
 * Deterministic fast hash for repeatable road aggregate & terrain detail
 */
function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Seamless periodic valley & rolling Carpathian foothill elevation.
 * Period in Z is strictly 240m so 2 terrain chunks tile invisibly.
 * Highway spans roughly x in [-16.2, +7.8]:
 *   - Our 2-lane carriageway: x in [-4.0, +4.4] (center ~+0.2)
 *   - Central Jersey barrier: x ~ -4.8
 *   - Oncoming 2-lane carriageway: x in [-13.6, -5.6]
 */
export const TERRAIN_PERIOD = 240;

export function getTerrainHeight(x, z) {
  let dist = 0;
  if (x > 7.8) dist = x - 7.8;
  else if (x < -16.2) dist = -16.2 - x;
  else return -0.22;

  const sideSign = x > 0 ? 1 : -1;
  const pz = (z / TERRAIN_PERIOD) * Math.PI * 2;

  const ramp = Math.min(1, dist / 22);
  const smoothRamp = ramp * ramp * (3 - 2 * ramp);

  const ridge1 = Math.sin(pz * 2 + dist * 0.045 + sideSign * 0.8) * 0.5 + 0.5;
  const ridge2 = Math.cos(pz * 4 - dist * 0.08 + sideSign * 1.9) * 0.5 + 0.5;
  const micro = Math.sin(pz * 7 + dist * 0.17) * 0.5;

  const baseRise = Math.pow(dist * 0.052, 1.38) * 14.5;
  const hills = (ridge1 * 9.5 + ridge2 * 4.8 + micro * 1.4) * smoothRamp;

  const ditch = -0.55 * Math.exp(-Math.pow((dist - 2.4) / 2.1, 2));

  return -0.22 + ditch + baseRise * 0.55 + hills;
}

/**
 * High-resolution 1024x1024 procedural PBR asphalt textures for a 2-lane carriageway:
 * - Albedo: stone aggregate, darker worn dual wheel tracks, faint tar seams,
 *   authentic Ukrainian ДСТУ 2587 road markings (solid shoulder lines + dashed center lane).
 * - Roughness: glossy damp/polished wheel tracks + matte stone aggregate.
 * - Bump: crisp micro-stone surface relief for grazing headlight beams.
 */
export function createAsphaltTextures(maxAnisotropy = 8, isOncoming = false) {
  const size = 1024;
  const rand = seededRand(isOncoming ? 9042 : 4173);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  actx.fillStyle = '#24272f';
  actx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#cccdcf';
  rctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Subtle dusty shoulder gradient
  const edgeGrad = actx.createLinearGradient(0, 0, size, 0);
  edgeGrad.addColorStop(0.0, 'rgba(62, 58, 52, 0.45)');
  edgeGrad.addColorStop(0.08, 'rgba(30, 32, 38, 0.0)');
  edgeGrad.addColorStop(0.92, 'rgba(30, 32, 38, 0.0)');
  edgeGrad.addColorStop(1.0, 'rgba(62, 58, 52, 0.45)');
  actx.fillStyle = edgeGrad;
  actx.fillRect(0, 0, size, size);

  // Longitudinal worn tire tracks with natural satin sheen
  const trackCenters = [0.20, 0.36, 0.64, 0.80];
  for (const tc of trackCenters) {
    const cx = tc * size;
    const w = size * 0.095;

    const ag = actx.createLinearGradient(cx - w, 0, cx + w, 0);
    ag.addColorStop(0, 'rgba(12, 14, 18, 0)');
    ag.addColorStop(0.5, 'rgba(10, 12, 17, 0.50)');
    ag.addColorStop(1, 'rgba(12, 14, 18, 0)');
    actx.fillStyle = ag;
    actx.fillRect(cx - w, 0, w * 2, size);

    const rg = rctx.createLinearGradient(cx - w, 0, cx + w, 0);
    rg.addColorStop(0, 'rgba(48, 48, 48, 0)');
    rg.addColorStop(0.5, 'rgba(38, 38, 38, 0.82)');
    rg.addColorStop(1, 'rgba(48, 48, 48, 0)');
    rctx.fillStyle = rg;
    rctx.fillRect(cx - w, 0, w * 2, size);
  }

  // Multi-scale aggregate pebble noise
  for (let i = 0; i < 28000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.7 + rand() * 1.9;
    const v = Math.floor(20 + rand() * 44);
    const alpha = 0.24 + rand() * 0.44;
    actx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 6}, ${alpha})`;
    actx.fillRect(x, y, r, r);

    const bv = Math.floor(78 + rand() * 105);
    bctx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.48)`;
    bctx.fillRect(x, y, r, r);

    if (i % 3 === 0) {
      const rv = Math.floor(138 + rand() * 98);
      rctx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.3)`;
      rctx.fillRect(x, y, r * 1.2, r * 1.2);
    }
  }

  // Longitudinal paving seam & realistic faint tar cracks
  actx.strokeStyle = 'rgba(10, 12, 16, 0.46)';
  actx.lineWidth = 3;
  actx.beginPath();
  actx.moveTo(size * 0.5, 0);
  actx.lineTo(size * 0.5, size);
  actx.stroke();

  bctx.strokeStyle = 'rgba(35, 35, 35, 0.62)';
  bctx.lineWidth = 2;
  bctx.beginPath();
  bctx.moveTo(size * 0.5, 0);
  bctx.lineTo(size * 0.5, size);
  bctx.stroke();

  // Subtle damp reflection patches across the lane surface
  for (let p = 0; p < 16; p++) {
    const px = (0.14 + rand() * 0.72) * size;
    const py = rand() * size;
    const rx = 28 + rand() * 55;
    const ry = 80 + rand() * 165;
    const pg = rctx.createRadialGradient(px, py, 4, px, py, ry);
    pg.addColorStop(0, 'rgba(34, 34, 34, 0.56)');
    pg.addColorStop(1, 'rgba(34, 34, 34, 0)');
    rctx.fillStyle = pg;
    rctx.save();
    rctx.translate(px, py);
    rctx.scale(rx / ry, 1);
    rctx.beginPath();
    rctx.arc(0, 0, ry, 0, Math.PI * 2);
    rctx.fill();
    rctx.restore();
  }

  // Authentic Ukrainian Highway Markings (ДСТУ 2587)
  const paintLine = (x, y, w, h, color = '#eceae2') => {
    actx.fillStyle = color;
    actx.fillRect(x, y, w, h);
    for (let k = 0; k < Math.floor((w * h) / 44); k++) {
      const sx = x + rand() * w;
      const sy = y + rand() * h;
      actx.fillStyle = 'rgba(32, 35, 42, 0.36)';
      actx.fillRect(sx, sy, 2, 2);
    }
    rctx.fillStyle = 'rgba(85, 85, 85, 0.68)';
    rctx.fillRect(x, y, w, h);
  };

  paintLine(size * 0.085, 0, size * 0.018, size, '#e8e6de');
  paintLine(size * 0.897, 0, size * 0.018, size, '#e8e6de');

  if (!isOncoming) {
    paintLine(size * 0.055, 0, size * 0.012, size, '#e5a93c');
  } else {
    paintLine(size * 0.933, 0, size * 0.012, size, '#e5a93c');
  }

  const dashW = size * 0.016;
  const dashX = size * 0.5 - dashW / 2;
  paintLine(dashX, size * 0.08, dashW, size * 0.30, '#f0eee7');
  paintLine(dashX, size * 0.58, dashW, size * 0.30, '#f0eee7');

  const setupTex = (canvas, isColor) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 14);
    tex.anisotropy = Math.min(maxAnisotropy, 8);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: setupTex(albedoCanvas, true),
    roughnessMap: setupTex(roughCanvas, false),
    bumpMap: setupTex(bumpCanvas, false),
  };
}

/**
 * High-detail procedural Carpathian alpine turf / mossy meadow / shale rock PBR textures
 * Eliminates smooth "Play-Doh" hill surfaces completely in Daylight and Dusk!
 */
export function createTerrainTextures(maxAnisotropy = 8) {
  const size = 512;
  const rand = seededRand(5581);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  // Neutral-light mottled base (multiplied by vertex biome colors!)
  actx.fillStyle = '#c8cec4';
  actx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Organic soil / mossy patches (tiled softly across wrap boundaries)
  for (let i = 0; i < 180; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = 14 + rand() * 44;
    const dark = rand() > 0.45;
    const shade = dark ? 'rgba(65, 72, 58, 0.24)' : 'rgba(220, 226, 206, 0.22)';
    const bShade = dark ? 'rgba(42, 42, 42, 0.28)' : 'rgba(215, 215, 215, 0.26)';

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px + r < 0 || px - r > size || py + r < 0 || py - r > size) continue;
        const g = actx.createRadialGradient(px, py, 2, px, py, r);
        g.addColorStop(0, shade);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        actx.fillStyle = g;
        actx.beginPath();
        actx.arc(px, py, r, 0, Math.PI * 2);
        actx.fill();

        const bg = bctx.createRadialGradient(px, py, 2, px, py, r);
        bg.addColorStop(0, bShade);
        bg.addColorStop(1, 'rgba(128,128,128,0)');
        bctx.fillStyle = bg;
        bctx.beginPath();
        bctx.arc(px, py, r, 0, Math.PI * 2);
        bctx.fill();
      }
    }
  }

  // Fine botanical grass blades, pine duff & shale gravel speckle
  for (let i = 0; i < 16000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 1.5 + rand() * 3.5;
    const v = Math.floor(110 + rand() * 115);
    actx.fillStyle = `rgba(${v - 6}, ${v + 4}, ${v - 10}, 0.34)`;
    actx.fillRect(x, y, 1.5, len);

    const bv = Math.floor(65 + rand() * 130);
    bctx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.42)`;
    bctx.fillRect(x, y, 1.8, len);
  }

  const setup = (canvas, isColor) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 22);
    tex.anisotropy = Math.min(maxAnisotropy, 8);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: setup(albedoCanvas, true),
    bumpMap: setup(bumpCanvas, false),
  };
}

/**
 * Photorealistic Alpha-Cutout Carpathian Spruce / Pine Tree Texture (512x1024):
 * Paints an authentic tapering bark trunk + dozens of irregular drooping evergreen boughs
 * with individual needle clusters, deep interior ambient occlusion, and natural sunlit tips.
 * Combined with 3 intersecting crossed planes per tree -> looks like real alpine conifers at 60fps!
 */
export function createSpruceTreeTexture(maxAnisotropy = 8) {
  const w = 512;
  const h = 1024;
  const rand = seededRand(8319);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;

  // 1. Realistic rough tapered dark pine bark trunk
  const trunkGrad = ctx.createLinearGradient(cx - 22, 0, cx + 22, 0);
  trunkGrad.addColorStop(0, '#1e1610');
  trunkGrad.addColorStop(0.45, '#3b2b1e');
  trunkGrad.addColorStop(1, '#18110c');
  ctx.fillStyle = trunkGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 22, h);
  ctx.lineTo(cx - 5, h * 0.12);
  ctx.lineTo(cx + 5, h * 0.12);
  ctx.lineTo(cx + 22, h);
  ctx.closePath();
  ctx.fill();

  // Helper to paint an organic drooping evergreen bough covered in crisp pine needle clusters
  const drawBranch = (startX, startY, endX, endY, droop, thickness, brightFactor) => {
    const ctrlX = (startX + endX) * 0.5;
    const ctrlY = (startY + endY) * 0.5 + droop;

    // Dark woody stem under branch
    ctx.strokeStyle = '#1b1611';
    ctx.lineWidth = Math.max(1.5, thickness * 0.35);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
    ctx.stroke();

    // Paint dense irregular needle sprays along the bough curve
    const steps = Math.max(10, Math.floor(Math.hypot(endX - startX, endY - startY) / 7));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const inv = 1 - t;
      const px = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX;
      const py = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;

      const sprayCount = 4 + Math.floor(rand() * 5);
      for (let n = 0; n < sprayCount; n++) {
        const angle = (rand() - 0.5) * Math.PI * 1.4 + (endX >= startX ? 0.35 : Math.PI - 0.35);
        const len = (8 + rand() * 19) * (0.55 + 0.55 * (1 - t * 0.45)) * (thickness / 12);
        const nx = px + Math.cos(angle) * len;
        const ny = py + Math.sin(angle) * len + rand() * 6;

        // Ambient occlusion near trunk (t small) -> fresher sunlit green near outer branch tips (t large)
        const ao = 0.45 + 0.55 * t;
        const br = brightFactor * ao * (0.82 + rand() * 0.36);
        const r = Math.min(255, Math.floor(26 * br));
        const g = Math.min(255, Math.floor(54 * br));
        const b = Math.min(255, Math.floor(33 * br));

        ctx.strokeStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.lineWidth = 2.0 + rand() * 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px + (rand() - 0.5) * 5, py + (rand() - 0.5) * 5);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      }
    }
  };

  // 2. Layered spruce whorls from bottom skirt (h*0.86) up to crisp needle spire (h*0.04)
  // Pass 1: Back darker shadow boughs for volumetric depth
  const levels = 28;
  for (let i = 0; i < levels; i++) {
    const frac = i / (levels - 1); // 0 = bottom, 1 = top spire
    const y = h * (0.85 - frac * 0.79);
    const maxSpan = w * 0.44 * Math.pow(1 - frac * 0.92, 0.76);
    const droop = (1 - frac) * 34 + 6;
    const thick = 7 + (1 - frac) * 9;

    // Left & right main boughs with natural organic asymmetry
    const spanL = maxSpan * (0.76 + rand() * 0.34);
    const spanR = maxSpan * (0.76 + rand() * 0.34);
    const yOffL = (rand() - 0.5) * 14;
    const yOffR = (rand() - 0.5) * 14;

    drawBranch(cx, y + yOffL, cx - spanL, y + droop * 0.65 + yOffL, droop, thick, 0.78 + frac * 0.35);
    drawBranch(cx, y + yOffR, cx + spanR, y + droop * 0.65 + yOffR, droop, thick, 0.88 + frac * 0.42);

    // Center-facing forward boughs so the tree has lush interior volume (no empty flat middle!)
    const frontSpan = maxSpan * (0.35 + rand() * 0.35);
    const dir = rand() > 0.5 ? 1 : -1;
    drawBranch(
      cx + dir * 4,
      y + 4,
      cx + dir * frontSpan,
      y + droop * 0.85 + 8,
      droop * 0.8,
      thick * 0.95,
      1.02 + frac * 0.4
    );
  }

  // 3. Sharp organic top leader shoot / spire needles
  for (let k = 0; k < 28; k++) {
    const fy = h * (0.025 + rand() * 0.085);
    const spread = ((fy - h * 0.025) / (h * 0.085)) * 28;
    const fx = cx + (rand() - 0.5) * spread * 2;
    ctx.strokeStyle = `rgb(${Math.floor(32 + rand() * 20)}, ${Math.floor(66 + rand() * 28)}, ${Math.floor(38 + rand() * 16)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx, fy + 8);
    ctx.lineTo(fx, fy - 5 - rand() * 6);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a 3-card intersecting radial conifer mesh (0°, 60°, 120°) with curved subtle tilt
 * so each instanced spruce tree looks fully 3D from every camera angle & parallax shift!
 */
export function buildSpruceCardGeometry() {
  const width = 4.6;
  const height = 8.4;
  const angles = [0, Math.PI / 3, (Math.PI * 2) / 3];
  const cards = [];

  for (const ang of angles) {
    const g = new THREE.PlaneGeometry(width, height, 1, 1);
    g.translate(0, height * 0.5, 0);
    g.rotateY(ang);
    const nonIdx = g.toNonIndexed();
    g.dispose();
    cards.push(nonIdx);
  }

  let totalVerts = 0;
  for (const c of cards) totalVerts += c.getAttribute('position').count;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let pOff = 0;
  let uOff = 0;
  for (const c of cards) {
    const pos = c.getAttribute('position').array;
    const uv = c.getAttribute('uv').array;
    const count = c.getAttribute('position').count;
    positions.set(pos, pOff);
    uvs.set(uv, uOff);

    // Spherical/upward-blended foliage normals so directional sun lights trees smoothly like real crowns!
    for (let i = 0; i < count; i++) {
      const vx = pos[i * 3];
      const vy = pos[i * 3 + 1];
      const vz = pos[i * 3 + 2];
      const v = new THREE.Vector3(vx, (vy - height * 0.35) * 0.8 + 2.2, vz).normalize();
      normals[pOff + i * 3] = v.x;
      normals[pOff + i * 3 + 1] = v.y;
      normals[pOff + i * 3 + 2] = v.z;
    }

    pOff += pos.length;
    uOff += uv.length;
    c.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return merged;
}

/**
 * Weathered concrete texture for the central New Jersey highway barrier
 */
export function createConcreteTexture(maxAnisotropy = 8) {
  const w = 512;
  const h = 256;
  const rand = seededRand(7721);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#7c8189';
  ctx.fillRect(0, 0, w, h);

  const grime = ctx.createLinearGradient(0, h, 0, 0);
  grime.addColorStop(0, 'rgba(26, 28, 32, 0.65)');
  grime.addColorStop(0.42, 'rgba(36, 38, 42, 0.16)');
  grime.addColorStop(1, 'rgba(255, 255, 255, 0.08)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 4200; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = Math.floor(95 + rand() * 55);
    ctx.fillStyle = `rgba(${v}, ${v}, ${v + 3}, 0.25)`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = 'rgba(25, 27, 30, 0.55)';
  ctx.fillRect(0, 0, 3, h);
  ctx.fillRect(w * 0.5, 0, 3, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 1);
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Authentic Ukrainian Expressway Overhead Gantry Signboard (ДСТУ 4100)
 */
export function createGantrySignTexture(variant = 0) {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const isMotorway = variant % 2 === 0;
  ctx.fillStyle = isMotorway ? '#0d5e3c' : '#114488';
  ctx.fillRect(0, 0, w, h);

  const sheen = ctx.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0, 'rgba(255,255,255,0.10)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#f4f6f9';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(14, 14, w - 28, h - 28, 18);
  ctx.stroke();

  const drawShield = (x, y, text, bg) => {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x, y, 128, 56, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 64, y + 30);
  };

  if (isMotorway) {
    drawShield(54, 42, 'E 40', '#16803c');
    drawShield(200, 42, 'M 06', '#1b5eb8');
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 58px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('КИЇВ', 360, 74);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 32px system-ui, -apple-system, sans-serif';
    ctx.fillText('KYIV   110 км', 362, 134);
  } else {
    drawShield(54, 42, 'M 06', '#1b5eb8');
    drawShield(200, 42, 'E 50', '#16803c');
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 58px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ЛЬВІВ', 360, 74);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 32px system-ui, -apple-system, sans-serif';
    ctx.fillText('LVIV   ·   КАРПАТИ', 362, 134);
  }

  const drawDownArrow = (cx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 8, 174, 16, 30);
    ctx.beginPath();
    ctx.moveTo(cx - 24, 198);
    ctx.lineTo(cx + 24, 198);
    ctx.lineTo(cx, 224);
    ctx.closePath();
    ctx.fill();
  };
  drawDownArrow(260);
  drawDownArrow(760);

  ctx.beginPath();
  ctx.arc(w - 110, 96, 52, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 11;
  ctx.strokeStyle = '#dc2626';
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.font = '900 42px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isMotorway ? '110' : '90', w - 110, 98);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Crisp roadside Ukrainian ПДР traffic sign texture
 */
export function createRoadSignTexture(type = 'speed110') {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, s, s);

  if (type === 'speed110') {
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, 112, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.lineWidth = 24;
    ctx.strokeStyle = '#dc2626';
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.font = '900 94px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('110', s / 2, s / 2 + 4);
  } else if (type === 'priority') {
    ctx.save();
    ctx.translate(s / 2, s / 2);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-84, -84, 168, 168, 12);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#1e293b';
    ctx.stroke();

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(-58, -58, 116, 116, 6);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = '#0f6a42';
    ctx.beginPath();
    ctx.roundRect(14, 14, s - 28, s - 28, 22);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(64, 212);
    ctx.lineTo(106, 212);
    ctx.lineTo(120, 62);
    ctx.lineTo(104, 62);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(192, 212);
    ctx.lineTo(150, 212);
    ctx.lineTo(136, 62);
    ctx.lineTo(152, 62);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f6a42';
    ctx.fillRect(54, 114, 148, 26);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(46, 118, 164, 18);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Radial volumetric glow texture (for streetlights, headlights, taillights & wet road reflections)
 */
export function createGlowTexture(innerRGBA, midRGBA, outerRGBA = 'rgba(0,0,0,0)') {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0.0, innerRGBA);
  g.addColorStop(0.28, midRGBA);
  g.addColorStop(1.0, outerRGBA);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft contact shadow texture directly beneath each vehicle
 */
export function createShadowTexture() {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, s * 0.14, s / 2, s / 2, s * 0.48);
  g.addColorStop(0.0, 'rgba(0, 0, 0, 0.84)');
  g.addColorStop(0.6, 'rgba(0, 0, 0, 0.46)');
  g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Custom GLSL Physically-Inspired Atmospheric Sky Dome:
 * - Natural Rayleigh zenith-to-horizon scattering
 * - Realistically scaled sun core + soft exponential Mie atmospheric glare (zero giant moon disc!)
 * - Rich multi-octave billowing FBM cumulus/stratocumulus clouds
 * - Crisp pinpoint round sub-pixel stars (zero blocky pixel grid!)
 */
export function createSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uZenith: { value: new THREE.Color(0x050a16) },
      uMidSky: { value: new THREE.Color(0x13223e) },
      uHorizon: { value: new THREE.Color(0x6d3a24) },
      uSunColor: { value: new THREE.Color(0xff9c48) },
      uCloudLight: { value: new THREE.Color(0xe68b4c) },
      uCloudDark: { value: new THREE.Color(0x131c30) },
      uSunDir: { value: new THREE.Vector3(-0.14, 0.055, -0.988).normalize() },
      uStarStrength: { value: 0.72 },
      uSunSize: { value: 0.99945 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uZenith;
      uniform vec3 uMidSky;
      uniform vec3 uHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uCloudLight;
      uniform vec3 uCloudDark;
      uniform vec3 uSunDir;
      uniform float uStarStrength;
      uniform float uSunSize;

      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = rot * p * 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);

        // Multi-band atmospheric scattering gradient
        vec3 col = mix(uHorizon, uMidSky, smoothstep(0.0, 0.25, h));
        col = mix(col, uZenith, smoothstep(0.18, 0.78, h));

        // Realistic compact sun disc + wide soft atmospheric Mie scatter
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float horizonGlow = pow(1.0 - h, 4.2) * pow(sunDot, 2.0);
        float broadGlow = pow(sunDot, 6.0) * 0.16;
        float mieHalo = pow(sunDot, 38.0) * 0.52;
        float sunCore = smoothstep(uSunSize, uSunSize + 0.00045, sunDot) * 1.45;
        col += uSunColor * (horizonGlow * 0.68 + broadGlow + mieHalo + sunCore);

        // Multi-layered billowing FBM clouds
        if (dir.y > 0.012) {
          vec2 cloudUV = dir.xz / (dir.y + 0.19);
          cloudUV = cloudUV * 0.62 + vec2(uTime * 0.006, -uTime * 0.009);
          float c1 = fbm(cloudUV);
          float c2 = fbm(cloudUV * 2.15 + vec2(4.1, -2.3));
          float ridge = fbm(cloudUV * 4.3 + vec2(-1.4, 2.8));
          float shape = c1 * 0.65 + c2 * 0.26 + ridge * 0.09;
          float cloudDensity = smoothstep(0.47, 0.78, shape);
          float cloudFade = smoothstep(0.012, 0.12, dir.y) * smoothstep(0.95, 0.22, dir.y);
          float sunRim = pow(sunDot, 4.0) * 0.55;
          float litFactor = clamp(smoothstep(0.32, 0.76, c2) * 0.72 + sunRim + 0.18, 0.0, 1.0);
          vec3 cloudCol = mix(uCloudDark, uCloudLight, litFactor);
          col = mix(col, cloudCol, cloudDensity * cloudFade * 0.76);
        }

        // Crisp circular pinpoint stars (zero square pixels!)
        if (uStarStrength > 0.01 && dir.y > 0.12) {
          vec2 stCoord = (dir.xz / (dir.y + 0.42)) * 125.0;
          vec2 cell = floor(stCoord);
          vec2 f = fract(stCoord) - 0.5;
          float rnd = hash21(cell);
          if (rnd > 0.992) {
            vec2 jitter = vec2(hash21(cell + 13.7), hash21(cell + 71.3)) - 0.5;
            float dist = length(f - jitter * 0.55);
            float pinpoint = smoothstep(0.11, 0.015, dist);
            float twinkle = 0.68 + 0.32 * sin(uTime * 2.4 + rnd * 900.0);
            float starMask = smoothstep(0.14, 0.46, dir.y) * uStarStrength;
            col += vec3(0.92, 0.95, 1.0) * pinpoint * twinkle * starMask * 0.9;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Generates dynamic PBR environment reflection cubemaps for Dark (Twilight) & Light (Daylight)
 */
export function createEnvironmentMaps(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const makeEnv = (topHex, midHex, horizonHex, groundHex) => {
    const envScene = new THREE.Scene();
    const sphereGeo = new THREE.SphereGeometry(20, 24, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        cTop: { value: new THREE.Color(topHex) },
        cMid: { value: new THREE.Color(midHex) },
        cHor: { value: new THREE.Color(horizonHex) },
        cGnd: { value: new THREE.Color(groundHex) },
      },
      vertexShader: `varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform vec3 cTop, cMid, cHor, cGnd;
        varying vec3 vPos;
        void main(){
          float y = vPos.y;
          vec3 col = y >= 0.0
            ? mix(mix(cHor, cMid, smoothstep(0.0, 0.32, y)), cTop, smoothstep(0.25, 0.9, y))
            : mix(cHor, cGnd, smoothstep(0.0, -0.35, y));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const mesh = new THREE.Mesh(sphereGeo, mat);
    envScene.add(mesh);

    const stripGeo = new THREE.PlaneGeometry(3, 18);
    const stripMat = new THREE.MeshBasicMaterial({ color: horizonHex, side: THREE.DoubleSide });
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.position.set(0, 8, -4);
    strip.rotation.x = Math.PI / 2;
    envScene.add(strip);

    const rt = pmrem.fromScene(envScene, 0.03);
    sphereGeo.dispose();
    mat.dispose();
    stripGeo.dispose();
    stripMat.dispose();
    return rt;
  };

  const darkRT = makeEnv(0x0b1528, 0x22385e, 0xf2994a, 0x0b0e14);
  const lightRT = makeEnv(0x2e77c9, 0x85bceb, 0xfff3de, 0x3b444e);
  pmrem.dispose();

  return { darkRT, lightRT };
}

/**
 * Builds an aerodynamic sculpted modern European fastback / sportback sedan
 * using beveled extruded automotive side profiles (sloped hood, raked windshield,
 * fastback roofline, sculpted rear deck, recessed dark glass, modern LED blade lights,
 * Ukrainian blue-strip license plate, alloy wheels & wet-asphalt reflection pools).
 */
export function buildSculptedCar({
  paintHex = 0x384354,
  isOncoming = false,
  shadowTex,
  redGlowTex,
  whiteGlowTex,
}) {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: paintHex,
    metalness: 0.68,
    roughness: 0.22,
    clearcoat: 0.96,
    clearcoatRoughness: 0.08,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x080d14,
    metalness: 0.18,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x15181e,
    roughness: 0.62,
    metalness: 0.24,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd1dae6,
    roughness: 0.22,
    metalness: 0.88,
  });

  // 1. Sculpted Aerodynamic Lower Chassis (Side Profile in Z-Y, extruded across car width X!)
  // Local coordinates: -Z = front nose (-2.22), +Z = rear tail (+2.18)
  const bodyProfile = new THREE.Shape();
  bodyProfile.moveTo(-2.16, 0.28); // Front lower chin
  bodyProfile.lineTo(-2.22, 0.56); // Front grille nose
  bodyProfile.lineTo(-2.06, 0.72); // Front hood edge
  bodyProfile.lineTo(-1.05, 0.84); // Hood base at windshield
  bodyProfile.lineTo(1.52, 0.90);  // Shoulder beltline to trunk
  bodyProfile.lineTo(2.14, 0.84);  // Trunk lip spoiler
  bodyProfile.lineTo(2.20, 0.54);  // Rear bumper
  bodyProfile.lineTo(2.08, 0.28);  // Rear diffuser underside
  bodyProfile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyProfile, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  // Extrusion runs along +Z; rotateY(-PI/2) maps shape +X -> +Z and extrusion depth -> -X!
  bodyGeo.center();
  bodyGeo.rotateY(-Math.PI / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.position.set(0, 0.58, 0);
  car.add(bodyMesh);

  // 2. Tapered Fastback Cabin Greenhouse (Raked Windshield + Sweeping Rear Glass)
  const cabinProfile = new THREE.Shape();
  cabinProfile.moveTo(-1.02, 0.0);  // Base of windshield
  cabinProfile.lineTo(-0.32, 0.49); // Top of A-pillar
  cabinProfile.lineTo(0.68, 0.48);  // Roofline crest
  cabinProfile.lineTo(1.62, 0.04);  // Sleek fastback rear glass slope
  cabinProfile.lineTo(1.62, 0.0);
  cabinProfile.closePath();

  const cabinGeo = new THREE.ExtrudeGeometry(cabinProfile, {
    depth: 1.40,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  cabinGeo.center();
  cabinGeo.rotateY(-Math.PI / 2);
  const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
  cabinMesh.position.set(0, 1.07, 0.24);
  car.add(cabinMesh);

  // Painted Roof Panel Cap (flush with fastback greenhouse roofline)
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.045, 1.04), bodyMat);
  roofCap.position.set(0, 1.325, 0.16);
  car.add(roofCap);

  // Rear black diffuser & twin chrome exhaust tips
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.20, 0.12), trimMat);
  diffuser.position.set(0, 0.34, 2.21);
  car.add(diffuser);

  const exhaustGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.12, 10);
  exhaustGeo.rotateX(Math.PI / 2);
  const exL = new THREE.Mesh(exhaustGeo, rimMat);
  exL.position.set(-0.58, 0.31, 2.24);
  car.add(exL);
  const exR = new THREE.Mesh(exhaustGeo, rimMat);
  exR.position.set(0.58, 0.31, 2.24);
  car.add(exR);

  // Aerodynamic side mirrors
  const mirrorGeo = new THREE.BoxGeometry(0.20, 0.10, 0.15);
  const mirrorL = new THREE.Mesh(mirrorGeo, bodyMat);
  mirrorL.position.set(-0.96, 0.94, -0.58);
  car.add(mirrorL);
  const mirrorR = new THREE.Mesh(mirrorGeo, bodyMat);
  mirrorR.position.set(0.96, 0.94, -0.58);
  car.add(mirrorR);

  // 4 Wheels with metallic 5-spoke-look hubs
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.25, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.27, 12);
  hubGeo.rotateZ(Math.PI / 2);
  const wheelPositions = [
    [-0.90, 0.34, -1.34],
    [0.90, 0.34, -1.34],
    [-0.90, 0.34, 1.34],
    [0.90, 0.34, 1.34],
  ];
  for (const [wx, wy, wz] of wheelPositions) {
    const tire = new THREE.Mesh(wheelGeo, trimMat);
    tire.position.set(wx, wy, wz);
    car.add(tire);
    const hub = new THREE.Mesh(hubGeo, rimMat);
    hub.position.set(wx, wy, wz);
    car.add(hub);
  }

  // Modern Audi/Porsche-style full-width LED rear taillight blade (z = +2.25)
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.055, 0.04), tailMat);
  tailBar.position.set(0, 0.77, 2.25);
  car.add(tailBar);

  const tailCornerMat = new THREE.MeshBasicMaterial({ color: 0xff5240 });
  const tailCornerGeo = new THREE.BoxGeometry(0.38, 0.11, 0.05);
  const tailL = new THREE.Mesh(tailCornerGeo, tailCornerMat);
  tailL.position.set(-0.68, 0.77, 2.26);
  car.add(tailL);
  const tailR = new THREE.Mesh(tailCornerGeo, tailCornerMat);
  tailR.position.set(0.68, 0.77, 2.26);
  car.add(tailR);

  // High-mounted 3rd brake light strip inside rear glass
  const brake3 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.03, 0.03), tailMat);
  brake3.position.set(0, 1.24, 1.18);
  car.add(brake3);

  // Ukrainian Rear License Plate (white plate + blue UA left band)
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.50, 0.11, 0.03),
    new THREE.MeshBasicMaterial({ color: 0xf1f5f9 })
  );
  plate.position.set(0, 0.56, 2.26);
  car.add(plate);
  const uaStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.11, 0.035),
    new THREE.MeshBasicMaterial({ color: 0x1d4ed8 })
  );
  uaStrip.position.set(-0.225, 0.56, 2.262);
  car.add(uaStrip);

  // Twin sleek LED front headlights (z = -2.26)
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff8e6 });
  const headGeo = new THREE.BoxGeometry(0.42, 0.095, 0.05);
  const headL = new THREE.Mesh(headGeo, headMat);
  headL.position.set(-0.64, 0.64, -2.26);
  car.add(headL);
  const headR = new THREE.Mesh(headGeo, headMat);
  headR.position.set(0.64, 0.64, -2.26);
  car.add(headR);

  // Ground contact shadow right above asphalt
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.86,
  });
  const shadowQuad = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 5.5), shadowMat);
  shadowQuad.rotation.x = -Math.PI / 2;
  shadowQuad.position.set(0, 0.025, 0);
  car.add(shadowQuad);

  // Nighttime light glows & wet-asphalt reflection pools
  const nightGlowMeshes = [];

  if (!isOncoming) {
    const haloMat = new THREE.SpriteMaterial({
      map: redGlowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.74,
    });
    const sL = new THREE.Sprite(haloMat);
    sL.position.set(-0.68, 0.77, 2.34);
    sL.scale.set(1.5, 0.9, 1);
    car.add(sL);
    const sR = new THREE.Sprite(haloMat);
    sR.position.set(0.68, 0.77, 2.34);
    sR.scale.set(1.5, 0.9, 1);
    car.add(sR);

    const poolMat = new THREE.MeshBasicMaterial({
      map: redGlowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.44,
    });
    const redPool = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 7.6), poolMat);
    redPool.rotation.x = -Math.PI / 2;
    redPool.position.set(0, 0.032, 5.1);
    car.add(redPool);

    nightGlowMeshes.push(haloMat, poolMat);
  } else {
    car.rotation.y = Math.PI;

    const headHaloMat = new THREE.SpriteMaterial({
      map: whiteGlowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.86,
    });
    const hL = new THREE.Sprite(headHaloMat);
    hL.position.set(-0.64, 0.64, -2.35);
    hL.scale.set(1.9, 1.3, 1);
    car.add(hL);
    const hR = new THREE.Sprite(headHaloMat);
    hR.position.set(0.64, 0.64, -2.35);
    hR.scale.set(1.9, 1.3, 1);
    car.add(hR);

    const beamMat = new THREE.MeshBasicMaterial({
      map: whiteGlowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.34,
    });
    const headPool = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 12.8), beamMat);
    headPool.rotation.x = -Math.PI / 2;
    headPool.position.set(0, 0.032, -7.9);
    car.add(headPool);

    nightGlowMeshes.push(headHaloMat, beamMat);
  }

  return { group: car, nightGlowMeshes };
}
