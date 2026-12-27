// Personajes reutilizados de Pegotón Arena (skins, formas gelatinosas, ojos brillantes y accesorios)
// Todas las geometrías, texturas y materiales se cachean una sola vez para estabilidad 24h sin fugas.
import * as THREE from 'three';

const SKINS = {
  fresa:    { a: '#ff7ab8', b: '#ff4f9a', t: 'dots' },
  menta:    { a: '#7ef0c8', b: '#2fc596', t: 'stripes' },
  playa:    { a: '#ffffff', b: '#ff5252', t: 'segments' },
  sandia:   { a: '#3fbf4f', b: '#1f7a2b', t: 'stripes' },
  limon:    { a: '#fff27a', b: '#ffd000', t: 'dots' },
  uva:      { a: '#b388ff', b: '#7c4dff', t: 'swirl' },
  nube:     { a: '#ffffff', b: '#bde4ff', t: 'swirl' },
  tigre:    { a: '#ffa726', b: '#3e2723', t: 'stripes' },
  disco:    { a: '#e0e0e0', b: '#9e9e9e', t: 'check', m: 1 },
  panal:    { a: '#ffca28', b: '#ff8f00', t: 'check' },
  arcoiris: { a: '#ff5252', b: '#40c4ff', t: 'rainbow' },
  galaxia:  { a: '#1a0b3d', b: '#e040fb', t: 'stars', e: 0.25 }
};

export const PEGOTON_CHARS = [
  { id: 'fresa',    n: 'Fresi',    skin: 'fresa',    shape: 'redonda' },
  { id: 'menta',    n: 'Mentol',   skin: 'menta',    shape: 'mochi' },
  { id: 'limon',    n: 'Limo',     skin: 'limon',    shape: 'gota' },
  { id: 'uva',      n: 'Uvi',      skin: 'uva',      shape: 'gato' },
  { id: 'nube',     n: 'Nubi',     skin: 'nube',     shape: 'nube' },
  { id: 'sandia',   n: 'Sandi',    skin: 'sandia',   shape: 'huevo' },
  { id: 'tigre',    n: 'Tigrón',   skin: 'tigre',    shape: 'conejo' },
  { id: 'panal',    n: 'Panalín',  skin: 'panal',    shape: 'cubo' },
  { id: 'arcoiris', n: 'Arco',     skin: 'arcoiris', shape: 'estrella' },
  { id: 'playa',    n: 'Pelotón',  skin: 'playa',    shape: 'pera' },
  { id: 'rey',      n: 'Rey Pegotón', skin: 'galaxia', shape: 'redonda', crown: true }
];

const SHAPES = {
  redonda: () => 1,
  huevo: (x, y) => 1 + 0.22 * y,
  pera: (x, y) => 1 - 0.26 * y + 0.12 * y * y,
  mochi: (x, y, z) => (1 / Math.sqrt(x * x + 1.85 * y * y + z * z)) * 0.95,
  cubo: (x, y, z) => (1 / Math.pow(x ** 6 + y ** 6 + z ** 6, 1 / 6)) * 0.84,
  gato: (x, y, z) => 1 + 0.52 * Math.exp(-((x - 0.5) ** 2 + (y - 0.78) ** 2 + z * z) * 18) + 0.52 * Math.exp(-((x + 0.5) ** 2 + (y - 0.78) ** 2 + z * z) * 18),
  estrella: (x, y, z) => 1 + 0.16 * Math.cos(Math.atan2(z, x) * 5) * (1 - y * y),
  gota: (x, y, z) => 1 + 0.65 * Math.exp(-((y - 1) ** 2 + x * x + z * z) * 3) - 0.08,
  conejo: (x, y, z) => 1 + 0.82 * Math.exp(-((x - 0.3) ** 2 * 28 + (y - 0.95) ** 2 * 6 + z * z * 28)) + 0.82 * Math.exp(-((x + 0.3) ** 2 * 28 + (y - 0.95) ** 2 * 6 + z * z * 28)),
  nube: (x, y, z) => 1 + 0.12 * Math.sin(x * 7) * Math.sin(y * 6 + 1) * Math.sin(z * 7 + 2)
};

const baseGeo = new THREE.SphereGeometry(0.72, 24, 18);
const NV = baseGeo.attributes.position.count;
const DIRS = baseGeo.attributes.position.array.slice();

const geoCache = new Map();
const radiiCache = new Map();
const matCache = new Map();

function getShapeData(shapeName) {
  if (geoCache.has(shapeName)) return { geo: geoCache.get(shapeName), radii: radiiCache.get(shapeName) };
  const fn = SHAPES[shapeName] || SHAPES.redonda;
  const radii = new Float32Array(NV);
  const g = baseGeo.clone();
  const p = g.attributes.position.array;
  for (let i = 0; i < NV; i++) {
    const dx = DIRS[i * 3] / 0.72, dy = DIRS[i * 3 + 1] / 0.72, dz = DIRS[i * 3 + 2] / 0.72;
    const r = fn(dx, dy, dz);
    radii[i] = r;
    p[i * 3] = DIRS[i * 3] * r;
    p[i * 3 + 1] = DIRS[i * 3 + 1] * r;
    p[i * 3 + 2] = DIRS[i * 3 + 2] * r;
  }
  g.attributes.position.needsUpdate = true;
  g.computeVertexNormals();
  geoCache.set(shapeName, g);
  radiiCache.set(shapeName, radii);
  return { geo: g, radii };
}

function sampleR(radii, x, y, z) {
  let best = 0, bd = -9;
  for (let i = 0; i < NV; i++) {
    const d = (DIRS[i * 3] * x + DIRS[i * 3 + 1] * y + DIRS[i * 3 + 2] * z);
    if (d > bd) { bd = d; best = i; }
  }
  return radii[best] * 0.72;
}

function getSkinMat(skinId) {
  if (matCache.has(skinId)) return matCache.get(skinId);
  const sk = SKINS[skinId] || SKINS.fresa;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const x = c.getContext('2d'), W = 256, H = 128;
  x.fillStyle = sk.a; x.fillRect(0, 0, W, H);
  x.fillStyle = sk.b;
  if (sk.t === 'dots') {
    for (let i = 0; i < 24; i++) { x.beginPath(); x.arc((i * 53) % W, (i * 37) % H, 9 + (i % 3) * 3, 0, Math.PI * 2); x.fill(); }
  } else if (sk.t === 'stripes') {
    for (let i = 0; i < 8; i++) x.fillRect(i * W / 8, 0, W / 20, H);
  } else if (sk.t === 'segments') {
    for (let i = 0; i < 6; i += 2) x.fillRect(i * W / 6, 0, W / 6, H);
  } else if (sk.t === 'check') {
    const s = W / 16;
    for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * s, j * s, s, s);
  } else if (sk.t === 'swirl') {
    x.lineWidth = 7; x.strokeStyle = sk.b;
    for (let i = 0; i < 6; i++) {
      x.beginPath();
      for (let k = 0; k <= W; k += 8) x.lineTo(k, H * (i + 0.5) / 6 + Math.sin(k / 18 + i) * 8);
      x.stroke();
    }
  } else if (sk.t === 'stars') {
    for (let i = 0; i < 70; i++) { x.globalAlpha = 0.5 + (i % 5) * 0.1; x.fillRect((i * 73) % W, (i * 41) % H, 2.5, 2.5); }
    x.globalAlpha = 1;
  } else if (sk.t === 'rainbow') {
    const cols = ['#ff5252', '#ffab40', '#ffee58', '#69f0ae', '#40c4ff', '#b388ff'];
    cols.forEach((cc, i) => { x.fillStyle = cc; x.fillRect(0, i * H / 6, W, H / 6 + 1); });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: sk.m ? 0.22 : 0.28,
    metalness: sk.m ? 0.72 : 0.08,
    emissive: sk.e ? new THREE.Color(sk.b) : new THREE.Color(sk.a),
    emissiveIntensity: sk.e || 0.08
  });
  matCache.set(skinId, mat);
  return mat;
}

// Geometrías y materiales compartidos de cara, pies y bufanda de estadio
const eyeGeo = new THREE.SphereGeometry(0.14, 12, 10);
const pupilGeo = new THREE.SphereGeometry(0.08, 10, 8);
const shineGeo = new THREE.SphereGeometry(0.032, 8, 6);
const blushGeo = new THREE.SphereGeometry(0.09, 8, 8);
const mouthGeo = new THREE.TorusGeometry(0.11, 0.025, 6, 12, Math.PI);
const footGeo = new THREE.SphereGeometry(0.17, 10, 8);
const scarfGeo = new THREE.TorusGeometry(0.56, 0.095, 8, 18);
const scarfTailGeo = new THREE.BoxGeometry(0.14, 0.36, 0.06);

const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.15 });
const eyeDarkMat = new THREE.MeshStandardMaterial({ color: '#141420', roughness: 0.1 });
const blushMat = new THREE.MeshBasicMaterial({ color: '#ff6e9c', transparent: true, opacity: 0.55 });
const mouthMat = new THREE.MeshStandardMaterial({ color: '#2b1320', roughness: 0.4 });
const footMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45 });
const TEAM_SCARF_MATS = [
  new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.8 }),
  new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.8 }),
  new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.8 }),
  new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.8 })
];

let scarfCounter = 0;

export function makePegotonChar(ch) {
  const group = new THREE.Group();
  const { geo, radii } = getShapeData(ch.shape);
  const body = new THREE.Mesh(geo, getSkinMat(ch.skin));
  body.position.y = 0.78;
  body.castShadow = true;
  group.add(body);

  // Pies botadores
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(footGeo, footMat);
    f.scale.set(1.0, 0.65, 1.35);
    f.position.set(s * 0.28, 0.11, 0.1);
    group.add(f);
  }

  // Ojos brillantes estilo Pegotón + mofletes + sonrisa
  for (const s of [-1, 1]) {
    const dx = s * 0.34, dy = 0.18, dz = Math.sqrt(Math.max(0.05, 1 - dx * dx - dy * dy));
    const rr = sampleR(radii, dx, dy, dz);
    const ew = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    ew.position.set(dx * rr, 0.78 + dy * rr, dz * rr * 0.96);
    group.add(ew);

    const ep = new THREE.Mesh(pupilGeo, eyeDarkMat);
    ep.position.set(dx * rr * 1.03, 0.78 + dy * rr, dz * rr * 1.09);
    group.add(ep);

    const sh = new THREE.Mesh(shineGeo, eyeWhiteMat);
    sh.position.set(dx * rr * 1.04 + 0.03, 0.78 + dy * rr + 0.04, dz * rr * 1.17);
    group.add(sh);

    const b = new THREE.Mesh(blushGeo, blushMat);
    b.scale.set(1.1, 0.65, 0.35);
    b.position.set(s * 0.44 * rr, 0.78 - 0.04 * rr, dz * rr * 0.95);
    group.add(b);
  }

  const mz = Math.sqrt(1 - 0.18 * 0.18);
  const mr = sampleR(radii, 0, -0.18, mz);
  const mo = new THREE.Mesh(mouthGeo, mouthMat);
  mo.position.set(0, 0.78 - 0.16 * mr, mz * mr * 0.99);
  mo.rotation.set(0.15, 0, Math.PI);
  group.add(mo);

  // Bufanda de equipo del estadio
  const sMat = TEAM_SCARF_MATS[scarfCounter++ % TEAM_SCARF_MATS.length];
  const scarf = new THREE.Mesh(scarfGeo, sMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.36;
  group.add(scarf);
  const tail = new THREE.Mesh(scarfTailGeo, sMat);
  tail.position.set(0.45, 0.24, 0.28);
  tail.rotation.z = -0.28;
  group.add(tail);

  group.userData = { h: 1.55, isPegoton: true, body };
  return group;
}
