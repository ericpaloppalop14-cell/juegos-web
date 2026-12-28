// Escenario de concierto detallado + equipo de sonido + exterior (Copa Galaxia) + entrada con cordón de terciopelo
// Todo estático se agrupa por material con merge estático para mantener pocos draw calls (24h / PC medio).
import * as THREE from 'three';
import { loadPacks, getPack, charMat } from '../reused/tornado/charpack.js';
import { dressBouncer } from './bouncer-details.js';
const ASSET_BASE = new URL('../', import.meta.url).href;

// ---------- utilidades ----------
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  return t;
}
function blobTexture() {
  const [c, g] = cv(128, 128);
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(0,0,0,0.75)');
  gr.addColorStop(0.55, 'rgba(0,0,0,0.35)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
function glowTexture() {
  const [c, g] = cv(128, 128);
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function smokeTexture() {
  const [c, g] = cv(128, 128);
  for (let i = 0; i < 26; i++) {
    const x = 64 + (Math.random() - 0.5) * 50, y = 64 + (Math.random() - 0.5) * 50, r = 14 + Math.random() * 22;
    const gr = g.createRadialGradient(x, y, 1, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.16)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  return new THREE.CanvasTexture(c);
}

// Texturas procedurales
function grilleTexture() { // rejilla metálica perforada de altavoz
  const [c, g] = cv(128, 128);
  g.fillStyle = '#15151b'; g.fillRect(0, 0, 128, 128);
  for (let y = 4; y < 128; y += 8) for (let x = 4 + ((y / 8) % 2) * 4; x < 128; x += 8) {
    g.fillStyle = '#050507'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill();
    g.fillStyle = 'rgba(120,120,140,0.35)'; g.beginPath(); g.arc(x - 0.8, y - 0.8, 1.1, 0, 7); g.fill();
  }
  return tex(c, 2, 3);
}
function coneTexture() { // cono de woofer con anillos concéntricos
  const [c, g] = cv(128, 128);
  const gr = g.createRadialGradient(64, 60, 4, 64, 64, 64);
  gr.addColorStop(0, '#3a3a44'); gr.addColorStop(0.3, '#1d1d24'); gr.addColorStop(0.85, '#101014'); gr.addColorStop(1, '#2a2a32');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 2;
  for (let r = 14; r < 62; r += 8) { g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); }
  return tex(c);
}
function woodTexture() { // tarima de escenario: tablas oscuras con vetas
  const [c, g] = cv(512, 512);
  g.fillStyle = '#2a1d2e'; g.fillRect(0, 0, 512, 512);
  const rows = 8, rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * 128;
    for (let x = -1; x < 3; x++) {
      const x0 = x * 256 + off;
      const l = 16 + Math.random() * 8;
      g.fillStyle = `hsl(${272 + Math.random() * 14}, 22%, ${l}%)`;
      g.fillRect(x0 + 1, r * rh + 1, 254, rh - 2);
      g.strokeStyle = 'rgba(255,220,255,0.05)'; g.lineWidth = 1;
      for (let k = 0; k < 7; k++) {
        const y = r * rh + 4 + Math.random() * (rh - 8);
        g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(x0 + 80, y + 3, x0 + 160, y - 3, x0 + 256, y + 1); g.stroke();
      }
    }
  }
  return tex(c, 3, 2);
}
function carpetTexture() { // moqueta negra de escenario con brillos
  const [c, g] = cv(256, 256);
  g.fillStyle = '#14101c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(140,110,220,0.06)';
    g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
  }
  return tex(c, 4, 2);
}
function velvetTexture() {
  const [c, g] = cv(64, 64);
  const gr = g.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, '#ff5a7a'); gr.addColorStop(0.5, '#c4123f'); gr.addColorStop(1, '#7a0a2a');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return tex(c, 6, 1);
}
function bannerTexture(text, bg, fg) {
  const [c, g] = cv(256, 512);
  g.fillStyle = bg; g.fillRect(0, 0, 256, 512);
  g.fillStyle = 'rgba(255,255,255,0.12)';
  for (let y = 0; y < 512; y += 32) g.fillRect(0, y, 256, 6);
  g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(12, 12, 232, 488);
  g.fillStyle = fg; g.font = 'bold 64px Fredoka, sans-serif'; g.textAlign = 'center';
  g.save(); g.translate(128, 256); g.rotate(-Math.PI / 2); g.fillText(text, 0, 22); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Agrupador estático: acumula geometrías por material y crea un único mesh por material
class Batch {
  constructor() { this.map = new Map(); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3(); }
  add(geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1], parent = null) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    this.e.set(rot[0], rot[1], rot[2]); this.q.setFromEuler(this.e);
    this.p.set(pos[0], pos[1], pos[2]); this.s.set(scl[0], scl[1], scl[2]);
    this.m.compose(this.p, this.q, this.s);
    if (parent) { parent.updateWorldMatrix(true, false); this.m.premultiply(parent.matrixWorld); }
    g.applyMatrix4(this.m);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!this.map.has(mat)) this.map.set(mat, []);
    this.map.get(mat).push(g);
    return this;
  }
  build(target, { cast = true, receive = true } = {}) {
    const out = [];
    for (const [mat, list] of this.map) {
      let total = 0; for (const g of list) total += g.attributes.position.count;
      const P = new Float32Array(total * 3), N = new Float32Array(total * 3), U = new Float32Array(total * 2);
      let o = 0;
      for (const g of list) {
        P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2);
        o += g.attributes.position.count; g.dispose();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = cast; m.receiveShadow = receive;
      target.add(m); out.push(m);
    }
    this.map.clear();
    return out;
  }
}

// Tubo entre dos puntos
const UP = new THREE.Vector3(0, 1, 0);
function tubeBetween(batch, geoUnit, mat, a, b, r = 1, parent = null) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = new THREE.Vector3().subVectors(B, A); const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  const mid = A.clone().add(B).multiplyScalar(0.5);
  batch.add(geoUnit, mat, [mid.x, mid.y, mid.z], [e.x, e.y, e.z], [r, len, r], parent);
}

// Truss cuadrado (celosía) a lo largo del eje X o Z
function truss(batch, geos, mat, from, to, size = 0.42) {
  const A = new THREE.Vector3(...from), B = new THREE.Vector3(...to);
  const dir = new THREE.Vector3().subVectors(B, A); const len = dir.length(); dir.normalize();
  const up = new THREE.Vector3(0, 1, 0);
  let side = new THREE.Vector3().crossVectors(dir, up); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
  const vUp = new THREE.Vector3().crossVectors(side, dir).normalize();
  const h = size / 2;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, u]) => side.clone().multiplyScalar(s * h).add(vUp.clone().multiplyScalar(u * h)));
  for (const c of corners) tubeBetween(batch, geos.tube, mat, A.clone().add(c).toArray(), B.clone().add(c).toArray(), 0.045);
  const n = Math.max(1, Math.round(len / 0.55));
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n;
    const p0 = A.clone().lerp(B, t0), p1 = A.clone().lerp(B, t1);
    for (let k = 0; k < 4; k++) {
      const c0 = corners[k], c1 = corners[(k + 1) % 4];
      const a = (i % 2 === 0) ? p0.clone().add(c0) : p0.clone().add(c1);
      const b = (i % 2 === 0) ? p1.clone().add(c1) : p1.clone().add(c0);
      tubeBetween(batch, geos.tube, mat, a.toArray(), b.toArray(), 0.022);
    }
  }
}

export function buildStageDetail(scene, root, anims, opts = {}) {
  let qualityLevel = opts.lite ? 2 : 0;
  const group = new THREE.Group();
  root.add(group);
  const B = new Batch();
  const glowTex = glowTexture();
  const blobTex = blobTexture();

  // ---------- materiales PBR ----------
  const M = {
    truss: new THREE.MeshStandardMaterial({ color: '#b9bcc8', metalness: 0.92, roughness: 0.32 }),
    blackMetal: new THREE.MeshStandardMaterial({ color: '#1b1b22', metalness: 0.7, roughness: 0.42 }),
    cabinet: new THREE.MeshStandardMaterial({ color: '#17151d', metalness: 0.25, roughness: 0.62 }),
    grille: new THREE.MeshStandardMaterial({ color: '#2a2a33', metalness: 0.6, roughness: 0.5, map: grilleTexture() }),
    chrome: new THREE.MeshStandardMaterial({ color: '#e8ecf5', metalness: 1.0, roughness: 0.18 }),
    gold: new THREE.MeshStandardMaterial({ color: '#ffd36b', metalness: 0.95, roughness: 0.22 }),
    wood: new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.38, metalness: 0.08 }),
    carpet: new THREE.MeshStandardMaterial({ map: carpetTexture(), roughness: 0.92, metalness: 0 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#0c0c10', roughness: 0.85, metalness: 0.05 }),
    velvet: new THREE.MeshStandardMaterial({ map: velvetTexture(), roughness: 0.7, metalness: 0.05 }),
    brass: new THREE.MeshStandardMaterial({ color: '#e6b85c', metalness: 0.95, roughness: 0.28 }),
    deck: new THREE.MeshStandardMaterial({ color: '#23232c', metalness: 0.55, roughness: 0.38 }),
    skirt: new THREE.MeshStandardMaterial({ color: '#120c22', roughness: 0.9 }),
    crystal: new THREE.MeshPhysicalMaterial({ color: '#b9a2ff', roughness: 0.08, metalness: 0, transmission: 0, transparent: true, opacity: 0.82, emissive: '#6a4cff', emissiveIntensity: 0.35, clearcoat: 1 }),
    plant: new THREE.MeshStandardMaterial({ color: '#3fd6a0', roughness: 0.6 }),
    pot: new THREE.MeshStandardMaterial({ color: '#5a3a8a', roughness: 0.5, metalness: 0.2 }),
    crowd: new THREE.MeshStandardMaterial({ color: '#0d0720', roughness: 0.9 }),
    ledCyan: new THREE.MeshStandardMaterial({ color: '#7ff5ff', emissive: '#7ff5ff', emissiveIntensity: 2.2, roughness: 0.4 }),
    ledPink: new THREE.MeshStandardMaterial({ color: '#ff8fe0', emissive: '#ff8fe0', emissiveIntensity: 2.2, roughness: 0.4 }),
    ledGold: new THREE.MeshStandardMaterial({ color: '#ffd86b', emissive: '#ffc83d', emissiveIntensity: 2.0, roughness: 0.4 }),
    lamp: new THREE.MeshStandardMaterial({ color: '#fff1c4', emissive: '#ffd98a', emissiveIntensity: 1.8, roughness: 0.5 }),
  };

  const G = {
    tube: new THREE.CylinderGeometry(1, 1, 1, 6),
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
    sph: new THREE.SphereGeometry(1, 14, 10),
    bolt: new THREE.CylinderGeometry(0.035, 0.035, 0.03, 6),
  };

  const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0.55, depthWrite: false });
  const blobs = [];
  function contactShadow(x, y, z, sx, sz = sx) { blobs.push([x, y, z, sx, sz]); }

  // =====================================================================
  // ESCENARIO
  // =====================================================================
  const SZ = -10.6;            // centro del escenario (igual que antes)
  const TOP = 1.35;            // altura de la tarima (los músicos y el cantante se apoyan aquí)
  const SW = 15.2, SD = 5.6;   // ancho / fondo

  // Tarima de madera + faldón + borde frontal
  const deck = new THREE.Mesh(new THREE.BoxGeometry(SW, TOP, SD), [M.wood, M.wood, M.wood, M.skirt, M.wood, M.wood]);
  deck.position.set(0, TOP / 2, SZ); deck.castShadow = true; deck.receiveShadow = true; group.add(deck);
  // Moqueta central
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(8.6, SD - 0.6), M.carpet);
  carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, TOP + 0.006, SZ + 0.1); carpet.receiveShadow = true; group.add(carpet);
  // Frontal del escenario con paneles y LED
  B.add(G.box, M.blackMetal, [0, TOP * 0.5, SZ + SD / 2 + 0.03], [0, 0, 0], [SW + 0.1, TOP, 0.06]);
  for (let i = 0; i < 10; i++) B.add(G.box, M.blackMetal, [-SW / 2 + 0.8 + i * 1.52, TOP * 0.5, SZ + SD / 2 + 0.07], [0, 0, 0], [0.05, TOP - 0.1, 0.02]);
  const frontLed = new THREE.Mesh(new THREE.BoxGeometry(SW + 0.12, 0.12, 0.08), M.ledPink.clone());
  frontLed.position.set(0, TOP - 0.08, SZ + SD / 2 + 0.08); group.add(frontLed);
  const frontLed2 = new THREE.Mesh(new THREE.BoxGeometry(SW + 0.12, 0.07, 0.08), M.ledCyan.clone());
  frontLed2.position.set(0, 0.1, SZ + SD / 2 + 0.08); group.add(frontLed2);
  // Escalones con tiras LED en el canto
  for (let i = 0; i < 3; i++) {
    const h = (TOP / 3) * (i + 1);
    const z = SZ + SD / 2 + 0.95 - i * 0.42;
    B.add(G.box, M.wood, [0, h / 2, z], [0, 0, 0], [4.0 - i * 0.1, h, 0.44]);
    B.add(G.box, M.ledCyan, [0, h - 0.02, z + 0.21], [0, 0, 0], [4.0 - i * 0.1, 0.035, 0.03]);
  }
  // Barandillas laterales de los escalones
  for (const s of [-1, 1]) {
    tubeBetween(B, G.tube, M.chrome, [s * 2.1, 0.55, SZ + SD / 2 + 1.2], [s * 2.1, TOP + 0.55, SZ + SD / 2 + 0.1], 0.035);
    for (const [yy, zz] of [[0.0, SZ + SD / 2 + 1.2], [TOP, SZ + SD / 2 + 0.1]]) B.add(G.cyl, M.chrome, [s * 2.1, yy / 2 + 0.0, zz], [0, 0, 0], [0.035, yy + 0.55, 0.035]);
  }

  // ---------- Pantalla LED de fondo con visuales animados ----------
  const [ledC, ledG] = cv(512, 256);
  const ledTex = new THREE.CanvasTexture(ledC); ledTex.colorSpace = THREE.SRGBColorSpace;
  const ledWall = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 4.4), new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false }));
  ledWall.position.set(0, TOP + 2.75, SZ - SD / 2 + 0.35); group.add(ledWall);
  // Marco de la pantalla
  B.add(G.box, M.blackMetal, [0, TOP + 5.02, SZ - SD / 2 + 0.3], [0, 0, 0], [9.6, 0.18, 0.22]);
  B.add(G.box, M.blackMetal, [0, TOP + 0.48, SZ - SD / 2 + 0.3], [0, 0, 0], [9.6, 0.18, 0.22]);
  for (const s of [-1, 1]) B.add(G.box, M.blackMetal, [s * 4.7, TOP + 2.75, SZ - SD / 2 + 0.3], [0, 0, 0], [0.18, 4.7, 0.22]);
  // Paneles laterales LED verticales
  const sidePanels = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 4.4), new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false, color: '#ffd0f4' }));
    p.position.set(s * 5.75, TOP + 2.75, SZ - SD / 2 + 0.55); p.rotation.y = -s * 0.35; group.add(p); sidePanels.push(p);
    B.add(G.box, M.blackMetal, [s * 5.75, TOP + 2.75, SZ - SD / 2 + 0.45], [0, -s * 0.35, 0], [1.7, 4.7, 0.16]);
  }
  let ledLast = -1;
  const ledGift = { user: '', action: '', accent: '#ffd23f', t0: -1, pending: false, dur: 4.6 };
  function ledText(g, txt, x, y, size, fill, stroke) {
    g.font = 'bold ' + size + 'px Fredoka, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round';
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = Math.max(4, size * 0.16); g.strokeText(txt, x, y); }
    g.fillStyle = fill; g.fillText(txt, x, y);
  }
  function fitSize(g, txt, maxW, size) {
    g.font = 'bold ' + size + 'px Fredoka, sans-serif';
    const w = g.measureText(txt).width;
    return w > maxW ? Math.max(18, Math.floor(size * maxW / w)) : size;
  }
  function drawLedGift(t, gt) {
    const g = ledG, W = 512, H = 256;
    const flash = Math.max(0, 1 - gt / 0.45);
    const hue = (t * 60) % 360;
    const bg = g.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, W * 0.6);
    bg.addColorStop(0, 'hsl(' + hue + ', 95%, 42%)');
    bg.addColorStop(1, 'hsl(' + ((hue + 60) % 360) + ', 90%, 16%)');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.rotate(t * 0.6);
    for (let i = 0; i < 14; i++) {
      g.rotate(Math.PI * 2 / 14);
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(255,230,120,0.16)';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(W, -26); g.lineTo(W, 26); g.closePath(); g.fill();
    }
    g.restore();
    const bars = 32, bw = W / bars;
    for (let i = 0; i < bars; i++) {
      const v = 0.4 + 0.3 * Math.sin(t * 7 + i * 0.6) + 0.25 * Math.sin(t * 11 + i * 1.1);
      const h = Math.max(6, v * H * 0.22);
      g.fillStyle = 'hsla(' + ((hue + i * 11) % 360) + ', 100%, 68%, 0.9)';
      g.fillRect(i * bw + 3, H - h, bw - 6, h);
    }
    const pop = 1 + Math.sin(Math.min(1, gt / 0.5) * Math.PI) * 0.18;
    const name = '@' + ledGift.user;
    ledText(g, '🎁 ¡GRACIAS!', W / 2, 40, 30, '#fff6c8', 'rgba(60,10,60,0.9)');
    ledText(g, name, W / 2, 112, fitSize(g, name, W * 0.86, Math.round(74 * pop)), '#ffffff', '#ff2f92');
    const act = ledGift.action || '';
    ledText(g, act, W / 2, 186, fitSize(g, act, W * 0.86, 46), ledGift.accent || '#ffd23f', 'rgba(30,5,50,0.95)');
    for (let i = 0; i < 16; i++) {
      const ph = (t * 1.6 + i * 0.37) % 1;
      const x = (i * 97) % W, y = (i * 53 + 256) % H;
      const r = (1 - ph) * 9 + 2;
      g.fillStyle = 'rgba(255,255,255,' + ((1 - ph) * 0.9) + ')';
      g.beginPath();
      for (let k = 0; k < 8; k++) { const rr = k % 2 ? r * 0.35 : r; const a = k / 8 * Math.PI * 2; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; k ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.closePath(); g.fill();
    }
    if (flash > 0) { g.fillStyle = 'rgba(255,255,255,' + (flash * 0.75) + ')'; g.fillRect(0, 0, W, H); }
    const left = ledGift.dur - gt;
    if (left < 0.5) { g.fillStyle = 'rgba(20,5,40,' + ((1 - left / 0.5) * 0.6) + ')'; g.fillRect(0, 0, W, H); }
  }
  function drawLed(t, band) {
    if (ledGift.pending) { ledGift.pending = false; ledGift.t0 = t; }
    if (ledGift.t0 >= 0 && t - ledGift.t0 < ledGift.dur) {
      drawLedGift(t, t - ledGift.t0);
      g_grid();
      ledTex.needsUpdate = true;
      return;
    }
    const g = ledG, W = 512, H = 256;
    const hue = (t * 18) % 360;
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, `hsl(${(hue + 260) % 360}, 85%, ${band ? 32 : 20}%)`);
    bg.addColorStop(1, `hsl(${(hue + 320) % 360}, 90%, ${band ? 26 : 14}%)`);
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // ondas de ecualizador
    const bars = 32, bw = W / bars;
    for (let i = 0; i < bars; i++) {
      const v = 0.35 + 0.3 * Math.sin(t * 5.2 + i * 0.55) + 0.25 * Math.sin(t * 8.1 + i * 1.3) + (band ? 0.15 : 0);
      const h = Math.max(8, v * H * 0.62);
      g.fillStyle = `hsla(${(hue + i * 9) % 360}, 100%, 65%, 0.85)`;
      g.fillRect(i * bw + 3, H - h, bw - 6, h);
    }
    // anillos pulsantes
    const beat = Math.pow(Math.max(0, Math.sin(t * 2.1 * Math.PI)), 3);
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 5;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(W / 2, H * 0.42, 30 + k * 26 + beat * 18, 0, 7); g.stroke(); }
    const msgOn = (t % 8) < 4.6;
    if (msgOn) {
      const pulse = 1 + Math.sin(t * 5) * 0.04;
      ledText(g, '🌹 ¡MANDA UNA ROSA', W / 2, H * 0.30, Math.round(50 * pulse), '#ffffff', '#ff2f92');
      ledText(g, 'PARA ENTRAR! 🕺', W / 2, H * 0.56, Math.round(50 * pulse), '#ffe875', '#7a1a6a');
    } else {
    // estrella central
    g.fillStyle = '#ffe875'; g.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 14 : 32; const a = i / 10 * Math.PI * 2 - Math.PI / 2 + t * 0.6; const x = W / 2 + Math.cos(a) * r, y = H * 0.42 + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath(); g.fill();
    }
    g_grid();
    ledTex.needsUpdate = true;
  }
  function g_grid() {
    const g = ledG, W = 512, H = 256;
    g.fillStyle = 'rgba(0,0,0,0.28)';
    for (let x = 0; x < W; x += 8) g.fillRect(x, 0, 2, H);
    for (let y = 0; y < H; y += 8) g.fillRect(0, y, W, 2);
  }

  // ---------- Estructura truss (torres + puente superior + puente trasero) ----------
  const TR_Y = 8.6;
  for (const s of [-1, 1]) {
    truss(B, G, M.truss, [s * 7.9, 0, SZ - 2.6], [s * 7.9, TR_Y + 0.3, SZ - 2.6], 0.5);
    truss(B, G, M.truss, [s * 7.9, 0, SZ + 2.6], [s * 7.9, TR_Y + 0.3, SZ + 2.6], 0.5);
    truss(B, G, M.truss, [s * 7.9, TR_Y, SZ - 2.6], [s * 7.9, TR_Y, SZ + 2.6], 0.42);
    B.add(G.box, M.blackMetal, [s * 7.9, 0.08, SZ - 2.6], [0, 0, 0], [1.2, 0.16, 1.2]);
    B.add(G.box, M.blackMetal, [s * 7.9, 0.08, SZ + 2.6], [0, 0, 0], [1.2, 0.16, 1.2]);
  }
  truss(B, G, M.truss, [-8.2, TR_Y, SZ + 2.6], [8.2, TR_Y, SZ + 2.6], 0.5);
  truss(B, G, M.truss, [-8.2, TR_Y, SZ - 2.6], [8.2, TR_Y, SZ - 2.6], 0.5);
  // Telón negro trasero detrás de la pantalla
  B.add(G.box, M.skirt, [0, (TR_Y) / 2, SZ - SD / 2 - 0.25], [0, 0, 0], [16.2, TR_Y, 0.08]);

  // ---------- Cabezas móviles (moving heads) con haces volumétricos ----------
  const heads = [];
  const beamCols = ['#7ff5ff', '#ff8fe0', '#ffd86b', '#b48cff', '#7dffb0', '#ff9b6b'];
  const beamGeo = new THREE.ConeGeometry(1, 1, 20, 1, true);
  beamGeo.translate(0, -0.5, 0);
  const beamVS = `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
    void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
  const beamFS = `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform vec3 uColor; uniform float uOpacity;
    void main(){ float facing = abs(dot(normalize(vN), normalize(vV))); float soft = pow(facing, 1.6);
      float along = smoothstep(0.0, 0.25, vUv.y) * (0.35 + 0.65 * vUv.y);
      gl_FragColor = vec4(uColor, uOpacity * soft * along); }`;
  function movingHead(x, y, z, col, hang = true, scale = 1) {
    const base = new THREE.Group(); base.position.set(x, y, z); group.add(base);
    const yoke = new THREE.Group(); base.add(yoke);
    const bm = M.blackMetal;
    const body = new THREE.Mesh(G.box, bm); body.scale.set(0.42, 0.26, 0.36); body.position.y = hang ? 0.1 : -0.1; yoke.add(body);
    const tilt = new THREE.Group(); yoke.add(tilt);
    for (const s of [-1, 1]) { const arm = new THREE.Mesh(G.box, bm); arm.scale.set(0.07, 0.5, 0.12); arm.position.set(s * 0.27, hang ? -0.2 : 0.2, 0); tilt.add(arm); }
    const headG = new THREE.Group(); headG.position.y = hang ? -0.42 : 0.42; tilt.add(headG);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.5, 16), bm); barrel.rotation.x = hang ? 0 : Math.PI; headG.add(barrel);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.17, 18), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }));
    lens.rotation.x = hang ? Math.PI / 2 : -Math.PI / 2; lens.position.y = hang ? -0.255 : 0.255; headG.add(lens);
    const beamMat = new THREE.ShaderMaterial({ vertexShader: beamVS, fragmentShader: beamFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uColor: { value: new THREE.Color(col) }, uOpacity: { value: 0.14 } } });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = hang ? -0.25 : 0.25;
    if (!hang) beam.rotation.x = Math.PI;
    headG.add(beam);
    const L = hang ? 9.5 : 7.5;
    beam.scale.set(1.35 * scale, L, 1.35 * scale);
    heads.push({ base, yoke, tilt, beam, beamMat, hang, phase: Math.random() * 6.28, col });
    return heads[heads.length - 1];
  }
  for (let i = 0; i < 6; i++) movingHead(-6.5 + i * 2.6, TR_Y - 0.32, SZ + 2.6, beamCols[i], true);
  for (let i = 0; i < 4; i++) movingHead(-4.5 + i * 3.0, TR_Y - 0.32, SZ - 2.6, beamCols[(i + 2) % 6], true);
  // focos de suelo en el borde frontal del escenario (uplights)
  for (const x of [-6.6, -3.4, 3.4, 6.6]) movingHead(x, TOP + 0.12, SZ + SD / 2 - 0.35, x < 0 ? '#7ff5ff' : '#ff8fe0', false, 0.8);

  // ---------- Equipo de sonido: line arrays colgados + stacks de subgraves (bombos) ----------
  const coneMat = new THREE.MeshStandardMaterial({ map: coneTexture(), roughness: 0.55, metalness: 0.1 });
  const dustMat = new THREE.MeshStandardMaterial({ color: '#2c2c36', roughness: 0.4, metalness: 0.3 });
  const surroundMat = new THREE.MeshStandardMaterial({ color: '#0a0a0d', roughness: 0.9 });
  const woofers = []; // { mesh, base, amp }
  const coneGeo = new THREE.CylinderGeometry(1, 0.42, 0.22, 28, 1, false);
  const dustGeo = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const ringGeo = new THREE.TorusGeometry(1, 0.09, 8, 28);

  // Cono mirando hacia +z
  function woofer(parent, x, y, z, r, amp) {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    const surround = new THREE.Mesh(ringGeo, surroundMat); surround.scale.setScalar(r * 0.98); g.add(surround);
    const mover = new THREE.Group(); g.add(mover);
    const cone = new THREE.Mesh(coneGeo, coneMat); cone.rotation.x = -Math.PI / 2; cone.scale.set(r * 0.92, 1, r * 0.92); cone.position.z = -0.08; mover.add(cone);
    const dust = new THREE.Mesh(dustGeo, dustMat); dust.rotation.x = Math.PI / 2; dust.scale.set(r * 0.36, r * 0.22, r * 0.36); dust.position.z = -0.02; mover.add(dust);
    woofers.push({ mover, amp, phase: Math.random() * 0.6 });
    return g;
  }

  // Logo del equipo de sonido (placa)
  const [logoC, logoG] = cv(256, 64);
  logoG.fillStyle = '#0e0e14'; logoG.fillRect(0, 0, 256, 64);
  logoG.fillStyle = '#dfe6ff'; logoG.font = 'bold 34px Fredoka, sans-serif'; logoG.textAlign = 'center'; logoG.fillText('MOCHI SOUND', 128, 44);
  const logoTex = new THREE.CanvasTexture(logoC); logoTex.colorSpace = THREE.SRGBColorSpace;
  const logoMat = new THREE.MeshStandardMaterial({ map: logoTex, metalness: 0.6, roughness: 0.35 });

  const dynParts = new THREE.Group(); group.add(dynParts); // piezas dinámicas (conos) fuera del batch

  // Line array colgado: 6 cajas trapezoidales curvadas
  function lineArray(x, zTop) {
    const g = new THREE.Group(); g.position.set(x, 0, zTop); group.add(g);
    // bumper / marco de suspensión
    B.add(G.box, M.blackMetal, [x, TR_Y - 0.45, zTop], [0, 0, 0], [1.3, 0.12, 0.9]);
    for (const s of [-1, 1]) tubeBetween(B, G.tube, M.chrome, [x + s * 0.5, TR_Y - 0.4, zTop], [x + s * 0.5, TR_Y - 0.05, zTop], 0.03);
    for (let i = 0; i < 6; i++) {
      const y = TR_Y - 0.75 - i * 0.62;
      const tilt = 0.04 + i * 0.035;
      const cab = new THREE.Group(); cab.position.set(0, y, 0); cab.rotation.x = tilt; g.add(cab);
      B.add(G.box, M.cabinet, [0, 0, 0], [0, 0, 0], [1.5, 0.56, 0.78], cab);
      B.add(G.box, M.grille, [0, 0, 0.4], [0, 0, 0], [1.42, 0.5, 0.03], cab);
      // motor de agudos central + guías
      B.add(G.box, M.blackMetal, [0, 0.02, 0.42], [0, 0, 0], [0.22, 0.42, 0.03], cab);
      for (const s of [-1, 1]) {
        B.add(G.cyl, coneMat, [s * 0.46, 0, 0.42], [Math.PI / 2, 0, 0], [0.2, 0.04, 0.2], cab);
        for (const yy of [-0.22, 0.22]) B.add(G.bolt, M.chrome, [s * 0.7, yy, 0.42], [Math.PI / 2, 0, 0], [1, 1, 1], cab);
      }
    }
    return g;
  }
  lineArray(-6.55, SZ + 2.2);
  lineArray(6.55, SZ + 2.2);

  // Stack de subgraves (bombos) en el suelo, a los lados del escenario, mirando a la pista
  function subStack(x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; group.add(g);
    const W = 2.3, H = 1.25, D = 1.5;
    for (let k = 0; k < 2; k++) {
      const y = 0.12 + H / 2 + k * (H + 0.04);
      B.add(G.box, M.cabinet, [0, y, 0], [0, 0, 0], [W, H, D], g);
      B.add(G.box, M.grille, [0, y, D / 2 + 0.015], [0, 0, 0], [W - 0.1, H - 0.1, 0.03], g);
      // dos bombos de 18" por caja
      for (const s of [-1, 1]) {
        woofer(dynParts, 0, 0, 0, 0.5, 0.11);
        const holder = dynParts.children[dynParts.children.length - 1];
        g.add(holder); holder.position.set(s * 0.56, y, D / 2 + 0.05);
      }
      // tornillos de esquina + asas laterales
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) B.add(G.bolt, M.chrome, [sx * (W / 2 - 0.08), y + sy * (H / 2 - 0.08), D / 2 + 0.035], [Math.PI / 2, 0, 0], [1, 1, 1], g);
      for (const sx of [-1, 1]) B.add(G.box, M.blackMetal, [sx * (W / 2 + 0.01), y, 0], [0, 0, 0], [0.04, 0.16, 0.5], g);
      // cantoneras
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) B.add(G.box, M.chrome, [sx * (W / 2 - 0.05), y + sy * (H / 2 - 0.05), D / 2 - 0.05], [0, 0, 0], [0.12, 0.12, 0.12], g);
    }
    // placa de logo arriba
    B.add(G.box, logoMat, [0, 0.12 + 2 * H + 0.04 + 0.001, D / 2 - 0.3], [-Math.PI / 2, 0, 0], [1.2, 0.3, 0.01], g);
    // base con ruedas
    B.add(G.box, M.blackMetal, [0, 0.06, 0], [0, 0, 0], [W + 0.1, 0.12, D + 0.1], g);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.add(G.cyl, M.rubber, [sx * (W / 2 - 0.2), 0.02, sz * (D / 2 - 0.2)], [0, 0, Math.PI / 2], [0.08, 0.06, 0.08], g);
    contactShadow(x, 0.02, z, 3.2, 2.4);
    return g;
  }
  subStack(-8.9, SZ + 3.6, 0.35);
  subStack(8.9, SZ + 3.6, -0.35);

  // Monitores de escenario (cuñas) en el borde frontal
  function wedge(x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, TOP, z); g.rotation.y = ry; group.add(g);
    const shape = new THREE.Shape(); shape.moveTo(-0.42, 0); shape.lineTo(0.42, 0); shape.lineTo(0.42, 0.18); shape.lineTo(-0.42, 0.55); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: false }); geo.translate(0, 0, -0.45); geo.rotateY(Math.PI / 2);
    B.add(geo, M.cabinet, [0, 0, 0], [0, 0, 0], [1, 1, 1], g);
    woofer(dynParts, 0, 0, 0, 0.22, 0.05);
    const holder = dynParts.children[dynParts.children.length - 1];
    g.add(holder); holder.position.set(0, 0.3, 0.2); holder.rotation.x = -0.62;
  }
  wedge(-3.3, SZ + SD / 2 - 0.55, Math.PI);
  wedge(3.3, SZ + SD / 2 - 0.55, Math.PI);

  // ---------- Cabina DJ + platos + mesa de mezclas ----------
  const dj = new THREE.Group(); dj.position.set(0, TOP, SZ - 1.55); group.add(dj);
  B.add(G.box, M.deck, [0, 0.5, 0], [0, 0, 0], [3.0, 1.0, 0.95], dj);
  B.add(G.box, M.ledCyan, [0, 0.86, 0.49], [0, 0, 0], [2.9, 0.05, 0.02], dj);
  B.add(G.box, logoMat, [0, 0.48, 0.485], [0, 0, 0], [1.3, 0.32, 0.01], dj);
  const platters = [];
  for (const s of [-1, 1]) {
    B.add(G.box, M.blackMetal, [s * 0.95, 1.03, 0], [0, 0, 0], [0.82, 0.06, 0.78], dj);
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.025, 28), new THREE.MeshStandardMaterial({ color: '#0a0a0e', roughness: 0.35, metalness: 0.4 }));
    pl.position.set(s * 0.95, 1.075, 0); dj.add(pl); platters.push(pl);
    const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16), s < 0 ? M.ledPink : M.ledCyan); lab.position.set(s * 0.95, 1.08, 0); dj.add(lab);
    B.add(G.cyl, M.chrome, [s * 1.25, 1.07, -0.28], [0, 0, 0], [0.025, 0.04, 0.025], dj);
  }
  B.add(G.box, M.blackMetal, [0, 1.04, 0], [0, 0, 0], [0.7, 0.08, 0.78], dj);
  for (let i = 0; i < 4; i++) B.add(G.box, i % 2 ? M.ledPink : M.ledGold, [-0.24 + i * 0.16, 1.1, 0.2], [0, 0, 0], [0.05, 0.05, 0.12], dj);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) B.add(G.cyl, M.chrome, [-0.24 + c * 0.16, 1.1, -0.28 + r * 0.12], [0, 0, 0], [0.035, 0.04, 0.035], dj);

  // ---------- Pies de micro + micros extra + cables por el suelo ----------
  function micStand(x, z, h = 1.55) {
    B.add(G.cyl, M.blackMetal, [x, TOP + 0.02, z], [0, 0, 0], [0.26, 0.04, 0.26]);
    B.add(G.cyl, M.chrome, [x, TOP + h / 2, z], [0, 0, 0], [0.022, h, 0.022]);
    tubeBetween(B, G.tube, M.chrome, [x, TOP + h, z], [x, TOP + h + 0.18, z + 0.28], 0.018);
    B.add(G.sph, M.blackMetal, [x, TOP + h + 0.22, z + 0.34], [0, 0, 0], [0.07, 0.09, 0.07]);
  }
  micStand(-1.7, SZ + 1.2);
  micStand(1.7, SZ + 1.2);
  // cables: curvas en el suelo del escenario
  const cableMat = new THREE.MeshStandardMaterial({ color: '#0a0a0c', roughness: 0.7 });
  function cable(points) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.028, 6, false), cableMat);
    m.castShadow = true; group.add(m);
  }
  cable([[-1.7, TOP + 0.03, SZ + 1.2], [-2.6, TOP + 0.03, SZ + 0.4], [-3.8, TOP + 0.03, SZ - 0.6], [-4.6, TOP + 0.03, SZ - 1.8], [-6.2, TOP + 0.03, SZ - 2.2]]);
  cable([[1.7, TOP + 0.03, SZ + 1.2], [2.8, TOP + 0.03, SZ + 0.6], [3.6, TOP + 0.03, SZ - 0.8], [5.0, TOP + 0.03, SZ - 1.6], [6.4, TOP + 0.03, SZ - 2.0]]);
  cable([[0, TOP + 0.03, SZ - 2.05], [1.2, TOP + 0.03, SZ - 2.4], [3.5, TOP + 0.03, SZ - 2.5], [6.8, TOP + 0.03, SZ - 2.3]]);
  // cajas de conexiones / racks laterales
  for (const s of [-1, 1]) {
    B.add(G.box, M.cabinet, [s * 6.9, TOP + 0.55, SZ - 1.9], [0, 0, 0], [0.9, 1.1, 0.8]);
    for (let k = 0; k < 4; k++) B.add(G.box, M.blackMetal, [s * 6.9, TOP + 0.2 + k * 0.24, SZ - 1.49], [0, 0, 0], [0.8, 0.18, 0.02]);
    for (let k = 0; k < 3; k++) B.add(G.sph, k === 0 ? M.ledCyan : M.ledGold, [s * 6.9 - 0.25 + k * 0.12, TOP + 0.92, SZ - 1.47], [0, 0, 0], [0.025, 0.025, 0.025]);
  }

  // ---------- Cañones de confeti ----------
  const cannons = [];
  for (const s of [-1, 1]) {
    const c = new THREE.Group(); c.position.set(s * 5.3, TOP, SZ + 1.9); c.rotation.x = -0.9; c.rotation.z = s * 0.25; group.add(c);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.9, 14), M.chrome); tube.position.y = 0.45; c.add(tube);
    cannons.push(c);
  }

  // ---------- Humo / neblina baja ----------
  const smokeTex = smokeTexture();
  const hazes = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.2), new THREE.MeshBasicMaterial({ map: smokeTex, transparent: true, opacity: 0.16, depthWrite: false, color: i % 2 ? '#cdbcff' : '#aeefff' }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(-10 + i * 2.5, 0.25 + (i % 3) * 0.12, SZ + 3.5 + (i % 2) * 2.2);
    m.renderOrder = 3; group.add(m);
    hazes.push({ m, ph: Math.random() * 6.28, x0: m.position.x });
  }
  // máquinas de humo
  for (const s of [-1, 1]) B.add(G.box, M.blackMetal, [s * 7.0, TOP + 0.2, SZ + 2.2], [0, 0, 0], [0.7, 0.4, 0.5]);

  // =====================================================================
  // EXTERIOR / ALREDEDORES (universo Copa Galaxia)
  // =====================================================================
  const FLOOR_R = 11.4;

  // Plataforma exterior bajo todo (suelo espacial con reflejo suave)
  const outerTex = (() => {
    const [c, g] = cv(512, 512);
    g.fillStyle = '#170c36'; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(127,245,255,0.16)'; g.lineWidth = 2;
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
    g.strokeStyle = 'rgba(255,143,224,0.10)';
    for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 64 + 32, 0); g.lineTo(i * 64 + 32, 512); g.stroke(); }
    return tex(c, 6, 6);
  })();
  const outerFloor = new THREE.Mesh(new THREE.RingGeometry(FLOOR_R + 0.4, 34, 80), new THREE.MeshStandardMaterial({ map: outerTex, roughness: 0.32, metalness: 0.55, color: '#b9a8ff' }));
  outerFloor.rotation.x = -Math.PI / 2; outerFloor.position.y = -0.88; outerFloor.receiveShadow = true; group.add(outerFloor);

  // Barandilla circular alrededor de la pista (deja hueco en la entrada frontal)
  const RAIL_R = FLOOR_R + 1.25;
  const gateHalf = 0.22; // radianes a cada lado de la entrada
  const railPosts = [];
  const N = 44;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    let d = Math.abs(((a - Math.PI * 0.62 + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (d < gateHalf + 0.06) continue;
    const x = Math.cos(a) * RAIL_R, z = Math.sin(a) * RAIL_R;
    B.add(G.cyl, M.chrome, [x, -0.1, z], [0, 0, 0], [0.07, 1.55, 0.07]);
    B.add(G.sph, M.gold, [x, 0.72, z], [0, 0, 0], [0.12, 0.12, 0.12]);
    railPosts.push(a);
  }
  // pasamanos (tubos entre postes consecutivos)
  for (let i = 0; i < railPosts.length; i++) {
    const a0 = railPosts[i], a1 = railPosts[(i + 1) % railPosts.length];
    let diff = (a1 - a0 + Math.PI * 2) % (Math.PI * 2);
    if (diff > 0.3) continue;
    for (const y of [0.62, 0.1]) {
      tubeBetween(B, G.tube, y > 0.5 ? M.chrome : M.brass, [Math.cos(a0) * RAIL_R, y, Math.sin(a0) * RAIL_R], [Math.cos(a1) * RAIL_R, y, Math.sin(a1) * RAIL_R], y > 0.5 ? 0.045 : 0.03);
    }
  }

  // Público alrededor (siluetas con palos luminosos) en gradas exteriores
  const crowd = [];
  const stickCols = ['#7ff5ff', '#ff8fe0', '#ffd86b', '#7dffb0', '#ff9b6b'];
  const stickGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.55, 6);
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + 0.05;
    let d = Math.abs(((a - Math.PI * 0.62 + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (d < 0.42) continue; // deja libre la entrada
    const rr = RAIL_R + 1.6 + (i % 3) * 0.9;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (z < SZ + 1.5 && Math.abs(x) < 10.5) continue; // detrás del escenario no
    const c = new THREE.Group(); c.position.set(x, -0.88, z); c.rotation.y = -a - Math.PI / 2 + Math.PI; group.add(c);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.75, 4, 8), M.crowd); body.position.y = 0.75; c.add(body);
    const head = new THREE.Mesh(G.sph, M.crowd); head.position.y = 1.55; head.scale.setScalar(0.27); c.add(head);
    const stick = new THREE.Mesh(stickGeo, new THREE.MeshBasicMaterial({ color: stickCols[i % stickCols.length], toneMapped: false }));
    stick.position.set(0.38, 1.75, 0.1); c.add(stick);
    crowd.push({ c, stick, ph: Math.random() * 6.28, y0: -0.88 });
  }

  // Zona VIP lateral con sofás y cordón
  for (const s of [-1, 1]) {
    const vx = s * (RAIL_R + 3.6), vz = 4.2;
    B.add(G.box, M.deck, [vx, -0.72, vz], [0, s * 0.5, 0], [3.6, 0.32, 2.6]);
    const sofa = new THREE.Group(); sofa.position.set(vx, -0.56, vz); sofa.rotation.y = -s * 1.1; group.add(sofa);
    B.add(G.box, M.velvet, [0, 0.3, 0], [0, 0, 0], [2.6, 0.5, 1.0], sofa);
    B.add(G.box, M.velvet, [0, 0.8, -0.42], [0, 0, 0], [2.6, 0.7, 0.22], sofa);
    for (const q of [-1, 1]) B.add(G.box, M.velvet, [q * 1.25, 0.62, 0], [0, 0, 0], [0.22, 0.4, 1.0], sofa);
    B.add(G.cyl, M.gold, [0, 0.35, 1.1], [0, 0, 0], [0.45, 0.7, 0.45], sofa);
    contactShadow(vx, -0.86, vz, 4.2, 3.2);
  }

  // Banderas / pancartas verticales
  const flags = [];
  const flagDefs = [['¡BAILA!', '#3b1a78', '#7ff5ff'], ['MOCHI LIVE', '#7a1248', '#ffd86b'], ['SATURNINO', '#143a6e', '#ff8fe0'], ['24H', '#1d5a4a', '#ffffff']];
  flagDefs.forEach(([txt, bg, fg], i) => {
    const a = Math.PI * (0.12 + i * 0.25);
    const rr = RAIL_R + 5.2;
    const x = Math.cos(a) * rr * (i < 2 ? -1 : 1) * (i % 2 ? 1 : 1), z = Math.sin(a) * rr - 2;
    const fx = (i % 2 ? 1 : -1) * (13.5 + (i > 1 ? 1.5 : 0));
    const fz = -4 - (i > 1 ? 6 : 0);
    B.add(G.cyl, M.chrome, [fx, 3.2, fz], [0, 0, 0], [0.07, 8.2, 0.07]);
    B.add(G.sph, M.gold, [fx, 7.4, fz], [0, 0, 0], [0.16, 0.16, 0.16]);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3.6, 8, 8), new THREE.MeshStandardMaterial({ map: bannerTexture(txt, bg, fg), side: THREE.DoubleSide, roughness: 0.8 }));
    f.position.set(fx + (fx < 0 ? 0.8 : -0.8), 5.2, fz); group.add(f);
    flags.push({ f, base: f.geometry.attributes.position.array.slice(), ph: i * 1.3 });
  });

  // Farolillos colgantes entre postes altos
  const lanterns = [];
  const lanternMat = ['#ffb36b', '#ff8fe0', '#7ff5ff', '#ffe08a'].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.4, roughness: 0.5 }));
  for (let k = 0; k < 3; k++) {
    const z = 2 + k * 4.5;
    for (const s of [-1, 1]) {
      const px = s * (RAIL_R + 4.4);
      if (k === 0) { B.add(G.cyl, M.blackMetal, [px, 2.6, z], [0, 0, 0], [0.08, 7, 0.08]); }
    }
  }
  for (let k = 0; k < 2; k++) {
    const s = k === 0 ? -1 : 1;
    for (let i = 0; i < 7; i++) {
      const z = 1.5 + i * 1.9;
      const sag = Math.sin((i / 6) * Math.PI) * 0.9;
      const l = new THREE.Mesh(G.sph, lanternMat[i % lanternMat.length]);
      l.scale.set(0.32, 0.4, 0.32);
      l.position.set(s * (RAIL_R + 4.4), 5.6 - sag, z);
      group.add(l); lanterns.push({ l, y0: l.position.y, ph: i + k });
    }
  }

  // Cristales y plantas alienígenas
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2;
    let d = Math.abs(((a - Math.PI * 0.62 + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (d < 0.5) continue;
    const rr = RAIL_R + 6.4 + (i % 2) * 1.2;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (z < SZ - 1 && Math.abs(x) < 11) continue;
    if (i % 2 === 0) {
      for (let k = 0; k < 3; k++) {
        const h = 1.2 + Math.random() * 1.6;
        B.add(new THREE.OctahedronGeometry(0.42, 0), M.crystal, [x + (k - 1) * 0.45, -0.88 + h / 2, z + (k % 2) * 0.3], [0.1 * k, k, 0.12 * (k - 1)], [0.8, h, 0.8]);
      }
    } else {
      B.add(G.cyl, M.pot, [x, -0.55, z], [0, 0, 0], [0.5, 0.66, 0.5]);
      for (let k = 0; k < 5; k++) {
        const aa = k / 5 * Math.PI * 2;
        B.add(G.sph, M.plant, [x + Math.cos(aa) * 0.3, 0.25, z + Math.sin(aa) * 0.3], [Math.sin(aa) * 0.6, 0, -Math.cos(aa) * 0.6], [0.16, 0.9, 0.1]);
      }
    }
  }

  // =====================================================================
  // ENTRADA: puerta + cordón de terciopelo + cola exterior
  // =====================================================================
  // Plataforma exterior de la entrada (lado izquierdo-frontal) + pasarela hacia la pista
  const entA = Math.PI * 0.62; // dirección de la entrada (izquierda-frontal, visible en el plano general)
  const ex = Math.cos(entA), ez = Math.sin(entA);
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.4, 0.88, 36), new THREE.MeshStandardMaterial({ color: '#3a2070', roughness: 0.35, metalness: 0.4, emissive: '#2a1258', emissiveIntensity: 0.35 }));
  plat.position.set(ex * (FLOOR_R + 4.2), -0.44, ez * (FLOOR_R + 4.2)); plat.receiveShadow = true; group.add(plat);
  const platLed = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.06, 8, 48), M.ledGold);
  platLed.rotation.x = Math.PI / 2; platLed.position.set(ex * (FLOOR_R + 4.2), 0.02, ez * (FLOOR_R + 4.2)); group.add(platLed);
  // pasarela desde la puerta hasta la pista
  const walk = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.86, 4.2), new THREE.MeshStandardMaterial({ color: '#3a2070', roughness: 0.35, metalness: 0.4 }));
  walk.position.set(ex * (FLOOR_R + 0.6), -0.45, ez * (FLOOR_R + 0.6)); walk.rotation.y = -entA + Math.PI / 2; walk.receiveShadow = true; group.add(walk);

  // Puerta de entrada: postes dorados + arco + letrero, orientada hacia fuera
  const gate = new THREE.Group();
  gate.position.set(ex * (FLOOR_R + 1.0), 0, ez * (FLOOR_R + 1.0));
  gate.rotation.y = -entA + Math.PI / 2 + Math.PI / 2;
  group.add(gate);
  for (const s of [-1, 1]) {
    B.add(G.cyl, M.brass, [s * 1.9, 1.75, 0], [0, 0, 0], [0.13, 3.5, 0.13], gate);
    B.add(G.sph, M.gold, [s * 1.9, 3.6, 0], [0, 0, 0], [0.22, 0.22, 0.22], gate);
    B.add(G.cyl, M.brass, [s * 1.9, 0.06, 0], [0, 0, 0], [0.32, 0.12, 0.32], gate);
  }
  const gateArch = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.13, 10, 32, Math.PI), M.brass);
  gateArch.position.set(0, 3.5, 0); gate.add(gateArch);
  const [signC, signG] = cv(512, 128);
  signG.fillStyle = '#1a0a3a'; signG.fillRect(0, 0, 512, 128);
  signG.strokeStyle = '#ffd86b'; signG.lineWidth = 8; signG.strokeRect(8, 8, 496, 112);
  signG.fillStyle = '#ffe9a8'; signG.font = 'bold 62px Fredoka, sans-serif'; signG.textAlign = 'center'; signG.fillText('ENTRADA · PISTA', 256, 84);
  const signTex = new THREE.CanvasTexture(signC); signTex.colorSpace = THREE.SRGBColorSpace;
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, emissive: '#ffffff', emissiveMap: signTex, emissiveIntensity: 0.55, side: THREE.FrontSide });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), signMat);
  sign.position.set(0, 4.35, 0.02); gate.add(sign);
  const signBackTex = signTex.clone(); signBackTex.wrapS = THREE.RepeatWrapping; signBackTex.repeat.x = -1; signBackTex.offset.x = 1; signBackTex.needsUpdate = true;
  const signBackMat = signMat.clone(); signBackMat.map = signBackTex; signBackMat.emissiveMap = signBackTex;
  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), signBackMat);
  signBack.position.set(0, 4.35, -0.02); signBack.rotation.y = Math.PI; gate.add(signBack);
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    B.add(G.sph, i % 2 ? M.ledPink : M.ledCyan, [Math.cos(a) * 1.9, 3.5 + Math.sin(a) * 1.9, 0.16], [0, 0, 0], [0.08, 0.08, 0.08], gate);
  }

  // Cola exterior: serpentea desde la puerta hacia fuera-izquierda, entre cordones de terciopelo
  const queueSlots = [];
  const QN = 5;
  const tx = -ez, tz = ex; // tangente
  for (let i = 0; i < QN; i++) {
    const r = FLOOR_R + 2.5;
    const side = -0.15 - i * 1.12; // la cola corre hacia el frente, visible y por encima del chat
    queueSlots.push(new THREE.Vector3(ex * r + tx * side, 0, ez * r + tz * side));
  }
  for (const s of [-1, 1]) {
    const posts = [];
    for (let i = 0; i < 5; i++) {
      const r = FLOOR_R + 2.5 + s * 1.35;
      const side = 0.7 - i * 1.25;
      const px = ex * r + tx * side, pz = ez * r + tz * side;
      posts.push([px, pz]);
      B.add(G.cyl, M.brass, [px, 0.55, pz], [0, 0, 0], [0.07, 1.1, 0.07]);
      B.add(G.sph, M.gold, [px, 1.15, pz], [0, 0, 0], [0.12, 0.12, 0.12]);
      B.add(G.cyl, M.brass, [px, 0.03, pz], [0, 0, 0], [0.24, 0.06, 0.24]);
    }
    for (let i = 0; i < posts.length - 1; i++) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(posts[i][0], 1.05, posts[i][1]),
        new THREE.Vector3((posts[i][0] + posts[i + 1][0]) / 2, 0.62, (posts[i][1] + posts[i + 1][1]) / 2),
        new THREE.Vector3(posts[i + 1][0], 1.05, posts[i + 1][1])
      );
      const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.06, 8, false), M.velvet);
      rope.castShadow = true; group.add(rope);
    }
  }


  // ---------- Instrumentos de "La Banda" (visibles solo con el regalo Gorra) ----------
  const bandProps = new THREE.Group();
  bandProps.visible = false;
  group.add(bandProps);
  const BB = new Batch();
  const drumShell = new THREE.MeshStandardMaterial({ color: '#d81b60', metalness: 0.55, roughness: 0.25 });
  const drumHead = new THREE.MeshStandardMaterial({ color: '#f4efe6', roughness: 0.6 });
  const cymbal = new THREE.MeshStandardMaterial({ color: '#e8c25a', metalness: 1, roughness: 0.25 });
  const drumZ = SZ - 1.0;
  BB.add(G.cyl, drumShell, [0, TOP + 0.55, drumZ - 0.2], [Math.PI / 2, 0, 0], [0.62, 0.6, 0.62]);
  BB.add(G.cyl, drumHead, [0, TOP + 0.55, drumZ + 0.11], [Math.PI / 2, 0, 0], [0.6, 0.02, 0.6]);
  BB.add(G.cyl, drumShell, [-0.55, TOP + 1.05, drumZ + 0.05], [0, 0, 0], [0.32, 0.36, 0.32]);
  BB.add(G.cyl, drumHead, [-0.55, TOP + 1.24, drumZ + 0.05], [0, 0, 0], [0.33, 0.02, 0.33]);
  BB.add(G.cyl, drumShell, [0.55, TOP + 1.05, drumZ + 0.05], [0, 0, 0], [0.32, 0.36, 0.32]);
  BB.add(G.cyl, drumHead, [0.55, TOP + 1.24, drumZ + 0.05], [0, 0, 0], [0.33, 0.02, 0.33]);
  for (const s of [-1, 1]) {
    BB.add(G.cyl, M.chrome, [s * 1.15, TOP + 0.75, drumZ + 0.2], [0, 0, 0], [0.02, 1.5, 0.02]);
    BB.add(new THREE.CylinderGeometry(0.5, 0.5, 0.025, 24), cymbal, [s * 1.15, TOP + 1.52, drumZ + 0.2], [0.12, 0, s * 0.12]);
  }
  BB.add(G.box, M.blackMetal, [-2.4, TOP + 0.95, SZ + 0.2], [0, 0.25, 0], [1.7, 0.14, 0.55]);
  BB.add(G.box, drumHead, [-2.4, TOP + 1.03, SZ + 0.3], [0, 0.25, 0], [1.5, 0.03, 0.26]);
  for (const sx of [-0.6, 0.6]) { BB.add(G.tube, M.chrome, [-2.4 + sx, TOP + 0.45, SZ + 0.05], [0.35, 0, 0], [0.025, 0.95, 0.025]); BB.add(G.tube, M.chrome, [-2.4 + sx, TOP + 0.45, SZ + 0.4], [-0.35, 0, 0], [0.025, 0.95, 0.025]); }
  BB.add(G.box, M.cabinet, [3.6, TOP + 0.6, SZ - 1.6], [0, -0.25, 0], [1.1, 1.2, 0.6]);
  BB.add(G.box, M.grille, [3.6, TOP + 0.6, SZ - 1.28], [0, -0.25, 0], [1.0, 1.05, 0.03]);
  BB.add(G.cyl, M.chrome, [2.5, TOP + 0.45, SZ + 0.9], [0, 0, 0], [0.025, 0.9, 0.025]);
  BB.add(G.sph, drumShell, [2.5, TOP + 0.55, SZ + 0.9], [0, 0, 0], [0.26, 0.34, 0.08]);
  BB.add(G.box, M.wood, [2.5, TOP + 1.15, SZ + 0.88], [0, 0, 0], [0.07, 0.9, 0.04]);
  BB.build(bandProps);

  const lasers = [];
  const laserCols = ['#7ff5ff', '#ff8fe0', '#ffd86b', '#7dffb0', '#b48cff', '#ff9b6b'];
  for (let i = 0; i < 6; i++) {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.12, 24, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: laserCols[i], transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    beam.position.set(-5 + i * 2.0, TR_Y - 0.4 - 6, SZ + 1.2);
    bandProps.add(beam);
    lasers.push(beam);
  }

  const micStandG = new THREE.Group();
  group.add(micStandG);
  const MB = new Batch();
  MB.add(G.cyl, M.blackMetal, [0, TOP + 0.02, SZ + 1.35], [0, 0, 0], [0.3, 0.04, 0.3]);
  MB.add(G.cyl, M.chrome, [0, TOP + 0.82, SZ + 1.35], [0, 0, 0], [0.025, 1.6, 0.025]);
  MB.build(micStandG);
  const micHead = new THREE.Mesh(G.sph, new THREE.MeshStandardMaterial({ color: '#9aa3b8', metalness: 0.9, roughness: 0.35 }));
  micHead.scale.set(0.09, 0.12, 0.09); micHead.position.set(0, TOP + 1.7, SZ + 1.4); group.add(micHead);
  const singBeam = new THREE.Mesh(
    new THREE.ConeGeometry(2.2, 9, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: '#fff1c4', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  );
  singBeam.position.set(0, TOP + 4.5, SZ + 0.9);
  singBeam.visible = false;
  group.add(singBeam);
  let singOn = false;

  // ---------- sombras de contacto (AO falsa) en un solo mesh instanciado ----------
  const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const blobMesh = new THREE.InstancedMesh(blobGeo, blobMat, Math.max(1, blobs.length));
  const bm4 = new THREE.Matrix4();
  blobs.forEach((b, i) => { bm4.makeScale(b[3], 1, b[4]); bm4.setPosition(b[0], b[1], b[2]); blobMesh.setMatrixAt(i, bm4); });
  blobMesh.renderOrder = 2; group.add(blobMesh);

  // ---------- construir batch estático ----------
  B.build(group);

  // =====================================================================

  // =====================================================================
  // PORTERO: traje negro, gafas, extravagante, abre la valla de terciopelo
  // =====================================================================
  const bouncer = new THREE.Group();
  const bSide = 1; // lado de la tangente positivo, separado de la cola
  bouncer.position.set(
    ex * (FLOOR_R + 1.35) + tx * 1.45 * bSide,
    0,
    ez * (FLOOR_R + 1.35) + tz * 1.45 * bSide
  );
  group.add(bouncer);
  const bLight = new THREE.PointLight('#ffe6b0', 6, 8, 1.8);
  bLight.position.set(0, 3.2, 1.4);
  bouncer.add(bLight);


  // ---- materiales PBR ----
  const suit = new THREE.MeshPhysicalMaterial({ color: '#22222c', roughness: 0.78, metalness: 0.04, sheen: 0.55, sheenRoughness: 0.65, sheenColor: new THREE.Color('#6a6a80'), clearcoat: 0.08, clearcoatRoughness: 0.6 });
  const suitHi = new THREE.MeshPhysicalMaterial({ color: '#2c2c38', roughness: 0.72, metalness: 0.04, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color('#787890') });
  const lapelM = new THREE.MeshPhysicalMaterial({ color: '#101016', roughness: 0.32, metalness: 0.08, clearcoat: 0.45, clearcoatRoughness: 0.35 });
  const shirt = new THREE.MeshStandardMaterial({ color: '#f7f4ee', roughness: 0.80 });
  const tieM = new THREE.MeshPhysicalMaterial({ color: '#121216', roughness: 0.38, metalness: 0.05, sheen: 0.8, sheenColor: new THREE.Color('#555566') });
  const skin = new THREE.MeshPhysicalMaterial({ color: '#d99562', roughness: 0.48, metalness: 0.0, sheen: 0.18, sheenColor: new THREE.Color('#ffb08a'), clearcoat: 0.04, clearcoatRoughness: 0.7 });
  const stubbleM = new THREE.MeshStandardMaterial({ color: '#8a5a3c', roughness: 0.85 });
  const browM = new THREE.MeshStandardMaterial({ color: '#2a160e', roughness: 0.7 });
  const lipM = new THREE.MeshStandardMaterial({ color: '#9a4a3c', roughness: 0.45 });
  const hairM = new THREE.MeshStandardMaterial({ color: '#ff2bd6', roughness: 0.42, emissive: '#7a1068', emissiveIntensity: 0.28 });
  const hair2 = new THREE.MeshStandardMaterial({ color: '#ffe14a', roughness: 0.38, emissive: '#8a6a00', emissiveIntensity: 0.2 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#07070c', roughness: 0.04, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.03, reflectivity: 1, envMapIntensity: 1.8 });
  const frameM = new THREE.MeshStandardMaterial({ color: '#0a0a0e', roughness: 0.28, metalness: 0.55 });
  const goldM = new THREE.MeshPhysicalMaterial({ color: '#ffd24a', roughness: 0.24, metalness: 1, clearcoat: 0.4, clearcoatRoughness: 0.15, envMapIntensity: 1.6 });
  const shoe = new THREE.MeshPhysicalMaterial({ color: '#0a0a0d', roughness: 0.42, metalness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.5 });
  const soleM = new THREE.MeshStandardMaterial({ color: '#1a120e', roughness: 0.7 });
  const btnM = new THREE.MeshStandardMaterial({ color: '#2a2a32', roughness: 0.35, metalness: 0.4 });
  const pocketM = new THREE.MeshStandardMaterial({ color: '#ff4fa3', roughness: 0.55 });
  const cableM = new THREE.MeshStandardMaterial({ color: '#1a1a1e', roughness: 0.45, metalness: 0.2 });


  function makeNormal(kind) {
    const n = 128;
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d');
    const img = g.createImageData(n, n);
    const h = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let v = 0.5;
      if (kind === 'weave') v = 0.5 + 0.16 * Math.sin(x * 0.85) * Math.sin(y * 0.85) + 0.05 * Math.sin((x + y) * 1.7);
      else if (kind === 'skin') v = 0.5 + 0.07 * Math.sin(x * 1.6 + y * 0.5) * Math.sin(y * 1.8) + (((x * 13 + y * 7) % 17) / 17) * 0.04;
      else {
        v = 0.5 + 0.08 * Math.sin(x * 0.35 + Math.sin(y * 0.18));
        if ((x + y * 3) % 29 === 0) v -= 0.22;
      }
      h[y * n + x] = v;
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const l = h[y * n + ((x - 1 + n) % n)];
      const rr = h[y * n + ((x + 1) % n)];
      const d = h[((y - 1 + n) % n) * n + x];
      const u = h[((y + 1) % n) * n + x];
      const nx = l - rr, ny = d - u, nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      const i = (y * n + x) * 4;
      img.data[i] = (nx / len * 0.5 + 0.5) * 255;
      img.data[i + 1] = (ny / len * 0.5 + 0.5) * 255;
      img.data[i + 2] = (nz / len * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  }
  const nWeave = makeNormal('weave');
  const nSkin = makeNormal('skin');
  const nMetal = makeNormal('metal');
  suit.normalMap = nWeave; suit.normalScale = new THREE.Vector2(0.38, 0.38);
  suitHi.normalMap = nWeave; suitHi.normalScale = new THREE.Vector2(0.32, 0.32);
  shirt.normalMap = nWeave; shirt.normalScale = new THREE.Vector2(0.22, 0.22);
  skin.normalMap = nSkin; skin.normalScale = new THREE.Vector2(0.18, 0.18);
  goldM.normalMap = nMetal; goldM.normalScale = new THREE.Vector2(0.16, 0.16);
  shoe.normalMap = nMetal; shoe.normalScale = new THREE.Vector2(0.12, 0.12);

  function mesh(geo, mat, parent, pos, rot, scl) {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scl) m.scale.set(...scl);
    m.castShadow = true;
    parent.add(m);
    return m;
  }
  function lathe(pts, seg = 28) {
    return new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
  }

  // piernas con forma de pantalón
  const legL = new THREE.Group(); legL.position.set(-0.26, 0.78, 0); bouncer.add(legL);
  const legR = new THREE.Group(); legR.position.set(0.26, 0.78, 0); bouncer.add(legR);
  const legGeo = lathe([
    [0.02, -0.62], [0.16, -0.60], [0.175, -0.42], [0.20, -0.18], [0.23, 0.02], [0.22, 0.12], [0.02, 0.14]
  ], 22);
  mesh(legGeo, suit, legL);
  mesh(legGeo, suit, legR);
  // raya del pantalón
  mesh(new THREE.BoxGeometry(0.018, 0.62, 0.012), suitHi, legL, [0, -0.28, 0.20]);
  mesh(new THREE.BoxGeometry(0.018, 0.62, 0.012), suitHi, legR, [0, -0.28, 0.20]);
  // zapatos de piel con brillo
  for (const leg of [legL, legR]) {
    mesh(new THREE.SphereGeometry(0.17, 18, 12), shoe, leg, [0, -0.68, 0.10], null, [1.05, 0.55, 1.55]);
    mesh(new THREE.SphereGeometry(0.13, 14, 10), shoe, leg, [0, -0.66, 0.28], null, [1.05, 0.48, 0.9]);
    mesh(new THREE.SphereGeometry(0.16, 16, 10), soleM, leg, [0, -0.755, 0.12], null, [1.02, 0.22, 1.7]);
    mesh(new THREE.BoxGeometry(0.16, 0.03, 0.05), frameM, leg, [0, -0.60, 0.16]);
  }

  const torso = new THREE.Group(); torso.position.y = 0.82; bouncer.add(torso);
  // torso musculoso: pecho ancho, cintura algo más estrecha
  const bodyGeo = lathe([
    [0.02, 0.02], [0.42, 0.04], [0.50, 0.16], [0.56, 0.38], [0.62, 0.62], [0.66, 0.86], [0.58, 1.08], [0.40, 1.22], [0.22, 1.30], [0.02, 1.32]
  ], 32);
  mesh(bodyGeo, suit, torso, [0, 0, 0], null, [1.12, 1, 0.82]);
  // pectorales marcados bajo la chaqueta
  mesh(new THREE.SphereGeometry(0.30, 20, 14), suitHi, torso, [-0.26, 0.86, 0.34], null, [1.15, 0.85, 0.62]);
  mesh(new THREE.SphereGeometry(0.30, 20, 14), suitHi, torso, [0.26, 0.86, 0.34], null, [1.15, 0.85, 0.62]);
  // hombros
  mesh(new THREE.CapsuleGeometry(0.16, 0.28, 8, 16), suit, torso, [-0.52, 1.02, 0.0], [0, 0, 1.15], [1, 1, 0.85]);
  mesh(new THREE.CapsuleGeometry(0.16, 0.28, 8, 16), suit, torso, [0.52, 1.02, 0.0], [0, 0, -1.15], [1, 1, 0.85]);
  // cuello
  mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.28, 18), skin, torso, [0, 1.38, 0.02]);
  mesh(new THREE.SphereGeometry(0.18, 14, 10), skin, torso, [0, 1.28, 0.04], null, [1.15, 0.55, 0.9]);

  // camisa, cuello y corbata
  mesh(new THREE.SphereGeometry(0.22, 16, 12), shirt, torso, [0, 0.78, 0.46], null, [0.72, 1.35, 0.28]);
  mesh(new THREE.BoxGeometry(0.16, 0.10, 0.04), shirt, torso, [-0.10, 1.22, 0.30], [0.2, 0.4, 0.5]);
  mesh(new THREE.BoxGeometry(0.16, 0.10, 0.04), shirt, torso, [0.10, 1.22, 0.30], [0.2, -0.4, -0.5]);
  mesh(new THREE.BoxGeometry(0.09, 0.10, 0.05), tieM, torso, [0, 1.16, 0.40]);
  const tieBlade = mesh(new THREE.CylinderGeometry(0.045, 0.075, 0.62, 8), tieM, torso, [0, 0.78, 0.50]);
  tieBlade.scale.z = 0.45;
  mesh(new THREE.ConeGeometry(0.075, 0.12, 8), tieM, torso, [0, 0.42, 0.50], [Math.PI, 0, 0], [1, 1, 0.45]);

  // solapas satinadas
  mesh(new THREE.BoxGeometry(0.16, 0.62, 0.035), lapelM, torso, [-0.18, 0.86, 0.50], [0.05, 0.15, 0.42]);
  mesh(new THREE.BoxGeometry(0.16, 0.62, 0.035), lapelM, torso, [0.18, 0.86, 0.50], [0.05, -0.15, -0.42]);
  // botones
  mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 12), btnM, torso, [0.16, 0.52, 0.52], [Math.PI / 2, 0, 0]);
  mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 12), btnM, torso, [0.17, 0.34, 0.50], [Math.PI / 2, 0, 0]);
  // bolsillo y pañuelo rosa
  mesh(new THREE.BoxGeometry(0.20, 0.035, 0.02), lapelM, torso, [-0.34, 0.78, 0.50]);
  mesh(new THREE.ConeGeometry(0.07, 0.14, 4), pocketM, torso, [-0.34, 0.86, 0.52], [0, Math.PI / 4, 0]);
  // pliegues de tela
  mesh(new THREE.TorusGeometry(0.22, 0.018, 6, 16, Math.PI * 0.9), suitHi, torso, [-0.28, 0.42, 0.40], [1.2, 0.4, 0.3]);
  mesh(new THREE.TorusGeometry(0.22, 0.018, 6, 16, Math.PI * 0.9), suitHi, torso, [0.30, 0.40, 0.38], [1.2, -0.4, -0.2]);
  mesh(new THREE.CapsuleGeometry(0.018, 0.28, 3, 6), suitHi, torso, [-0.42, 0.55, 0.28], [0.2, 0, 0.5]);
  mesh(new THREE.CapsuleGeometry(0.018, 0.28, 3, 6), suitHi, torso, [0.44, 0.52, 0.26], [0.15, 0, -0.45]);

  // cadenas de oro con eslabones
  function chain(radius, y, z, tilt, n, linkR) {
    const g = new THREE.Group();
    g.position.set(0, y, z);
    g.rotation.x = tilt;
    torso.add(g);
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 0.12 + (i / (n - 1)) * Math.PI * 0.76;
      const x = Math.cos(a) * radius;
      const yy = -Math.sin(a) * radius * 0.72;
      const link = mesh(new THREE.TorusGeometry(linkR, linkR * 0.32, 6, 10), goldM, g, [x, yy, 0]);
      link.rotation.y = (i % 2) * Math.PI / 2;
      link.rotation.z = a;
    }
    return g;
  }
  const chainA = chain(0.32, 1.14, 0.40, 0.35, 16, 0.052);
  const chainB = chain(0.40, 1.02, 0.44, 0.42, 18, 0.048);
  // cadena visible en el cuello, por encima de los brazos cruzados
  const neckChain = new THREE.Group();
  neckChain.position.set(0, 1.30, 0.22);
  neckChain.rotation.x = 0.9;
  torso.add(neckChain);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const link = mesh(new THREE.TorusGeometry(0.038, 0.013, 6, 10), goldM, neckChain, [Math.cos(a) * 0.24, Math.sin(a) * 0.20, 0]);
    link.rotation.y = (i % 2) * Math.PI / 2;
    link.rotation.z = a;
  }
  mesh(new THREE.SphereGeometry(0.07, 12, 10), goldM, torso, [0, 0.62, 0.54]);
  mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 10), goldM, torso, [0, 0.70, 0.52], [0.4, 0, 0]);

  function buildArm(side) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.74, 1.08, 0);
    torso.add(arm);
    // deltoides
    mesh(new THREE.CapsuleGeometry(0.17, 0.22, 8, 16), suit, arm, [side * 0.01, -0.08, 0], null, [1.0, 1, 0.9]);
    // bíceps y tríceps
    mesh(new THREE.CapsuleGeometry(0.19, 0.38, 8, 18), suit, arm, [0, -0.38, 0.02], null, [1.08, 1, 1.0]);
    mesh(new THREE.SphereGeometry(0.16, 16, 12), suitHi, arm, [side * 0.08, -0.34, 0.07], null, [0.85, 1.25, 0.8]);
    // antebrazo
    mesh(new THREE.CapsuleGeometry(0.145, 0.32, 8, 16), suit, arm, [0, -0.80, 0.03], null, [1.0, 1, 0.95]);
    // puño de la manga
    mesh(new THREE.CylinderGeometry(0.175, 0.185, 0.10, 16), lapelM, arm, [0, -0.98, 0.03]);
    // mano con dedos
    const hand = new THREE.Group();
    hand.position.set(0, -1.12, 0.05);
    arm.add(hand);
    mesh(new THREE.SphereGeometry(0.13, 16, 12), skin, hand, [0, 0.01, 0], null, [1.15, 0.72, 0.62]);
    for (let f = 0; f < 4; f++) {
      const fx = (f - 1.5) * 0.058;
      const len = 0.13 - Math.abs(f - 1.5) * 0.012;
      mesh(new THREE.CapsuleGeometry(0.028, len, 4, 8), skin, hand, [fx, -0.13, 0.03], [0.35, 0, 0]);
      mesh(new THREE.SphereGeometry(0.03, 8, 6), skin, hand, [fx, -0.07, 0.055], null, [1, 0.8, 0.7]);
      mesh(new THREE.CapsuleGeometry(0.024, len * 0.55, 3, 8), skin, hand, [fx, -0.22, 0.07], [0.9, 0, 0]);
    }
    const th = mesh(new THREE.CapsuleGeometry(0.038, 0.10, 3, 8), skin, hand, [side * 0.13, -0.04, 0.06], [0.4, 0, side * 0.9]);
    hand.userData.thumbSide = th;
    return { arm, hand };
  }
  const left = buildArm(-1);
  const right = buildArm(1);
  const armL = left.arm;
  const armR = right.arm;
  const handL = left.hand;
  const handR = right.hand;
  // pulgar del gesto, visible solo al aprobar
  const thumb = mesh(new THREE.CapsuleGeometry(0.09, 0.30, 4, 8), skin, handR, [0.0, 0.28, 0.12]);
  thumb.rotation.z = -0.15;
  thumb.visible = false;

  // lista con clip
  const clip = new THREE.Group();
  clip.position.set(0.02, -1.08, 0.24);
  clip.scale.setScalar(0.78);
  armL.add(clip);
  mesh(new THREE.BoxGeometry(0.40, 0.52, 0.025), new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.6 }), clip, [0, 0, -0.012]);
  mesh(new THREE.BoxGeometry(0.36, 0.46, 0.02), new THREE.MeshStandardMaterial({ color: '#f7f1d8', roughness: 0.75 }), clip, [0, -0.01, 0.012]);
  mesh(new THREE.BoxGeometry(0.14, 0.05, 0.04), goldM, clip, [0, 0.24, 0.03]);
  for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.24, 0.012, 0.006), browM, clip, [0, 0.12 - i * 0.08, 0.026]);

  const head = new THREE.Group(); head.position.set(0, 1.52, 0); torso.add(head);
  // cráneo y mandíbula
  mesh(new THREE.SphereGeometry(0.40, 28, 20), skin, head, [0, 0.30, 0], null, [1.02, 1.08, 0.96]);
  mesh(new THREE.SphereGeometry(0.30, 20, 14), skin, head, [0, 0.10, 0.06], null, [1.05, 0.72, 0.95]);
  mesh(new THREE.SphereGeometry(0.16, 14, 10), skin, head, [0, 0.02, 0.22], null, [1.3, 0.7, 0.8]);
  // pómulos
  mesh(new THREE.SphereGeometry(0.12, 12, 10), skin, head, [-0.24, 0.22, 0.26], null, [1, 0.7, 0.6]);
  mesh(new THREE.SphereGeometry(0.12, 12, 10), skin, head, [0.24, 0.22, 0.26], null, [1, 0.7, 0.6]);
  // nariz
  mesh(new THREE.SphereGeometry(0.075, 12, 10), skin, head, [0, 0.24, 0.40], null, [0.85, 1.15, 1.05]);
  mesh(new THREE.SphereGeometry(0.045, 10, 8), skin, head, [-0.045, 0.20, 0.42]);
  mesh(new THREE.SphereGeometry(0.045, 10, 8), skin, head, [0.045, 0.20, 0.42]);
  // orejas
  for (const s of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.09, 12, 10), skin, head, [s * 0.40, 0.28, 0.0], null, [0.45, 1.15, 0.75]);
    mesh(new THREE.SphereGeometry(0.045, 8, 8), stubbleM, head, [s * 0.42, 0.28, 0.02], null, [0.4, 0.8, 0.5]);
  }
  // cejas por encima de las gafas
  mesh(new THREE.CapsuleGeometry(0.028, 0.16, 3, 8), browM, head, [-0.16, 0.46, 0.34], [0, 0, 1.25]);
  mesh(new THREE.CapsuleGeometry(0.028, 0.16, 3, 8), browM, head, [0.16, 0.46, 0.34], [0, 0, -1.25]);
  // barba de tres días
  mesh(new THREE.SphereGeometry(0.30, 18, 12), stubbleM, head, [0, 0.10, 0.08], null, [1.02, 0.62, 0.92]);
  // boca
  const mouth = mesh(new THREE.TorusGeometry(0.10, 0.018, 6, 12, Math.PI), lipM, head, [0, 0.10, 0.36], [0.3, 0, Math.PI]);
  mesh(new THREE.SphereGeometry(0.035, 8, 6), lipM, head, [0, 0.14, 0.37], null, [1.6, 0.45, 0.5]);

  // gafas reflectantes
  const lensL = mesh(new THREE.SphereGeometry(0.15, 18, 12), glass, head, [-0.16, 0.34, 0.36], null, [1.15, 0.72, 0.38]);
  const lensR = mesh(new THREE.SphereGeometry(0.15, 18, 12), glass, head, [0.16, 0.34, 0.36], null, [1.15, 0.72, 0.38]);
  mesh(new THREE.BoxGeometry(0.10, 0.03, 0.03), frameM, head, [0, 0.36, 0.40]);
  mesh(new THREE.TorusGeometry(0.155, 0.016, 6, 18), frameM, head, [-0.16, 0.34, 0.37], [0, 0, 0], [1.15, 0.72, 1]);
  mesh(new THREE.TorusGeometry(0.155, 0.016, 6, 18), frameM, head, [0.16, 0.34, 0.37], [0, 0, 0], [1.15, 0.72, 1]);
  mesh(new THREE.CapsuleGeometry(0.014, 0.22, 3, 6), frameM, head, [-0.34, 0.36, 0.18], [1.35, 0, 0.2]);
  mesh(new THREE.CapsuleGeometry(0.014, 0.22, 3, 6), frameM, head, [0.34, 0.36, 0.18], [1.35, 0, -0.2]);

  // pinganillo con cable en espiral
  mesh(new THREE.SphereGeometry(0.055, 12, 10), frameM, head, [0.42, 0.30, 0.02]);
  mesh(new THREE.SphereGeometry(0.03, 8, 8), goldM, head, [0.45, 0.30, 0.02]);
  const coilPts = [];
  for (let i = 0; i <= 48; i++) {
    const k = i / 48;
    const a = k * Math.PI * 8;
    coilPts.push(new THREE.Vector3(0.43 + Math.cos(a) * 0.035, 0.24 - k * 0.55, 0.0 + Math.sin(a) * 0.035 - k * 0.04));
  }
  const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 64, 0.012, 5, false), cableM);
  coil.castShadow = true;
  head.add(coil);

  // mohawk con mechones
  for (let i = 0; i < 9; i++) {
    const h = 0.48 + (i % 3) * 0.12;
    const spike = mesh(new THREE.ConeGeometry(0.075, h, 8), i % 2 ? hair2 : hairM, head, [0, 0.70 + h * 0.15, -0.30 + i * 0.075]);
    spike.rotation.x = -0.45 + i * 0.09;
    for (let s = -1; s <= 1; s += 2) {
      const strand = mesh(new THREE.ConeGeometry(0.028, h * 0.72, 5), i % 2 ? hairM : hair2, head, [s * 0.045, 0.66 + h * 0.1, -0.30 + i * 0.075]);
      strand.rotation.x = spike.rotation.x;
      strand.rotation.z = s * 0.28;
    }
  }
  mesh(new THREE.SphereGeometry(0.13, 12, 10), hairM, head, [-0.26, 0.60, 0.02], null, [0.7, 0.55, 1.1]);
  mesh(new THREE.SphereGeometry(0.13, 12, 10), hair2, head, [0.28, 0.58, 0.0], null, [0.7, 0.55, 1.1]);


  const mohawk = new THREE.Group();
  head.add(mohawk);
  for (const ch of [...head.children]) {
    if (ch !== mohawk && ch.geometry && ch.geometry.type === 'ConeGeometry') mohawk.add(ch);
  }

  // sombra de contacto
  const bShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.85, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.38, depthWrite: false })
  );
  bShadow.position.y = 0.015;
  bShadow.scale.set(1.15, 1, 0.85);
  bouncer.add(bShadow);


  const postShadowMat = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.32, depthWrite: false });
  const postShadowGeo = new THREE.CircleGeometry(0.28, 16).rotateX(-Math.PI / 2);
  group.updateWorldMatrix(true, true);
  const addPostShadow = (obj, lx, lz) => {
    const wp = new THREE.Vector3(lx, 0, lz);
    obj.localToWorld(wp);
    const sh = new THREE.Mesh(postShadowGeo, postShadowMat);
    sh.position.set(wp.x, 0.02, wp.z);
    group.add(sh);
  };
  addPostShadow(gate, -1.9, 0);
  addPostShadow(gate, 1.9, 0);
  for (const sideSign of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const rr = FLOOR_R + 2.5 + sideSign * 1.35;
      const side = 0.7 - i * 1.25;
      const sh = new THREE.Mesh(postShadowGeo, postShadowMat);
      sh.position.set(ex * rr + tx * side, 0.02, ez * rr + tz * side);
      sh.scale.setScalar(0.7);
      group.add(sh);
    }
  }

  bouncer.scale.setScalar(1.12);
  const faceGate = new THREE.Vector3(ex * (FLOOR_R + 1.0), 0, ez * (FLOOR_R + 1.0));
  bouncer.rotation.y = Math.atan2(ex, ez); // mira hacia fuera: la cola y la cámara ven su cara

  // Valla de terciopelo que se abre: pivote en el poste izquierdo de la puerta
  const barrier = new THREE.Group();
  gate.add(barrier);
  barrier.position.set(-1.75, 0, 0);
  const ropeCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 1.08, 0),
    new THREE.Vector3(1.75, 0.62, 0),
    new THREE.Vector3(3.5, 1.08, 0)
  );
  const barrierRope = new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 18, 0.075, 8, false), M.velvet);
  barrierRope.castShadow = true;
  barrier.add(barrierRope);
  const hook = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), M.gold);
  hook.position.set(3.5, 1.08, 0);
  barrier.add(hook);

  // Portero esculpido con el motor SDF + surface-nets de TORNADO LIMPIEZA (models/portero.bin).
  // Se monta sobre los mismos grupos de animación; si no carga, queda el portero procedural.
  (async () => {
    try {
      await loadPacks(['portero'], ASSET_BASE, '2');
      const pk = getPack('portero');
      if (!pk) return;
      const P = pk.parts;
      const old = [];
      bouncer.traverse((o) => { if (o.isMesh && o !== bShadow) old.push(o); });
      const put = (name, parent) => {
        const m = new THREE.Mesh(P[name].geo, charMat);
        m.castShadow = name !== 'mouth';
        m.userData.sdf = true;
        parent.add(m);
        return m;
      };
      put('body', torso);
      const tieM2 = put('tie', torso);
      put('chainA', chainA);
      put('chainB', chainB);
      put('head', head);
      put('mohawk', mohawk);
      const coilM = put('coil', head);
      put('armL', armL);
      put('armR', armR);
      const legLm = put('legL', legL);
      const legRm = put('legR', legR);
      const mouthM = put('mouth', head);
      const thumbM = put('thumb', handR);
      thumbM.visible = thumb.visible;
      for (const o of old) o.visible = false;
      // la boca y el pulgar procedurales se siguen usando como mandos: se copian su escala y visibilidad
      mouthM.userData.driver = mouth;
      thumbM.userData.driver = thumb;
      bouncer.userData.sdfSync = () => {
        mouthM.scale.copy(mouth.scale);
        thumbM.visible = thumb.visible;
        tieM2.rotation.z = tieBlade.rotation.z;
        coilM.rotation.z = coil.rotation.z;
      };
      dressBouncer({ torso, armL, armR, handL, handR, mohawk }, !!opts.lite);
      bouncer.userData.sdf = true;
      void tieM2; void coilM; void legLm; void legRm;
    } catch (e) {
      console.warn('portero sdf', e);
    }
  })();

  const bouncerState = {
    mode: 'idle', // idle | check | thumb | open | hold | close | react
    t: 0,
    idleT: 0,
    open: 0,
    queue: 0,
    reactT: 0,
    hitStop: 0,
    burst: false,
    admitted: false
  };
  let lastAnimT = 0;

  const armGoalL = new THREE.Euler();
  const armGoalR = new THREE.Euler();
  let armPrimed = false;
  function setArms(mode, k, t) {
    thumb.visible = false;
    clip.visible = true;
    if (mode === 'cross') {
      armGoalL.set(-1.15, 0.2, 0.85);
      armGoalR.set(-1.15, -0.2, -0.85);
    } else if (mode === 'list') {
      armGoalL.set(-1.35, 0.4, 0.35);
      armGoalR.set(-0.2, 0, -0.15);
      head.rotation.x = 0.35;
    } else if (mode === 'flex') {
      armGoalL.set(-0.2, 0, 1.7 + Math.sin(t * 8) * 0.08);
      armGoalR.set(-0.2, 0, -1.7 - Math.sin(t * 8) * 0.08);
    } else if (mode === 'thumb') {
      armGoalL.set(-1.0, 0.2, 0.7);
      armGoalR.set(-2.7, 0.15, -0.15);
      thumb.visible = true;
    } else if (mode === 'open') {
      armGoalL.set(-0.4, 0, 0.4);
      armGoalR.set(-1.6, -0.8, -1.1);
    } else {
      armGoalL.set(0.15, 0, 0.25);
      armGoalR.set(0.15, 0, -0.25);
    }
    void k;
  }
  function followArms(dt) {
    if (!armPrimed) {
      armL.rotation.copy(armGoalL);
      armR.rotation.copy(armGoalR);
      armPrimed = true;
      return;
    }
    const a = 1 - Math.exp(-dt * 9);
    const h = 1 - Math.exp(-dt * 5.2);
    armL.rotation.x += (armGoalL.x - armL.rotation.x) * a;
    armL.rotation.y += (armGoalL.y - armL.rotation.y) * a;
    armL.rotation.z += (armGoalL.z - armL.rotation.z) * a;
    armR.rotation.x += (armGoalR.x - armR.rotation.x) * a;
    armR.rotation.y += (armGoalR.y - armR.rotation.y) * a;
    armR.rotation.z += (armGoalR.z - armR.rotation.z) * a;
    handR.rotation.x += (((armGoalR.x - armR.rotation.x) * 0.35) - handR.rotation.x) * h;
    handR.rotation.z += (((armGoalR.z - armR.rotation.z) * 0.25) - handR.rotation.z) * h;
    handL.rotation.x += (((armGoalL.x - armL.rotation.x) * 0.3) - handL.rotation.x) * h;
  }

  const spring = { mohawk: 0, mohawkV: 0, chain: 0, chainV: 0, tie: 0, tieV: 0, coil: 0, coilV: 0 };
  function springTo(st, key, target, dt, stiff, damp) {
    const v = key + 'V';
    st[v] += (target - st[key]) * stiff * dt;
    st[v] *= Math.exp(-damp * dt);
    st[key] += st[v] * dt;
  }
  const lookLocal = new THREE.Vector3();

  function updateBouncer(t) {
    let dt = Math.min(0.05, Math.max(0, t - lastAnimT || 0.016));
    lastAnimT = t;
    if (bouncerState.hitStop > 0) {
      bouncerState.hitStop -= dt;
      dt = 0;
    }
    bouncerState.t += dt;
    bouncerState.idleT += dt;
    head.rotation.x += (0 - head.rotation.x) * Math.min(1, dt * 4);
    const breath = Math.sin(t * 2.2);
    torso.position.y = 0.82 + breath * 0.018;
    torso.rotation.z = Math.sin(t * 1.4) * 0.03;
    const squash = bouncerState.reactT > 1.9 ? 0.965 : 1;
    torso.scale.set(1 + breath * 0.012, (1 + breath * 0.02) * squash, 1 + breath * 0.01);

    if (bouncerState.reactT > 0 && bouncerState.mode === 'idle') {
      bouncerState.reactT -= dt;
      setArms('flex', 1, t);
      head.rotation.y = Math.sin(t * 6) * 0.25;
    } else if (bouncerState.mode === 'idle') {
      const cycle = bouncerState.idleT % 9;
      if (cycle < 3) setArms('cross', 1, t);
      else if (cycle < 6) setArms('list', 1, t);
      else setArms('flex', 1, t);
      head.rotation.y = Math.sin(t * 0.7) * 0.35;
    }

    if (bouncerState.mode === 'check') {
      setArms('list', 1, t);
      if (bouncerState.t > 0.85) { bouncerState.mode = 'thumb'; bouncerState.t = 0; }
    } else if (bouncerState.mode === 'thumb') {
      setArms('thumb', 1, t);
      if (bouncerState.t > 0.7) { bouncerState.mode = 'open'; bouncerState.t = 0; }
    } else if (bouncerState.mode === 'open') {
      setArms('open', 1, t);
      bouncerState.open = Math.min(1, bouncerState.open + dt * 1.8);
      if (bouncerState.open >= 1) { bouncerState.mode = 'hold'; bouncerState.t = 0; bouncerState.admitted = true; }
    } else if (bouncerState.mode === 'hold') {
      setArms('thumb', 1, t);
      bouncerState.open = 1;
    } else if (bouncerState.mode === 'close') {
      setArms('cross', 1, t);
      bouncerState.open = Math.max(0, bouncerState.open - dt * 1.6);
      if (bouncerState.open <= 0) {
        bouncerState.admitted = false;
        if (bouncerState.queue > 0) { bouncerState.queue--; bouncerState.mode = 'check'; bouncerState.t = 0; }
        else { bouncerState.mode = 'idle'; bouncerState.t = 0; }
      }
    }
    followArms(Math.max(dt, 0.0001));

    let wantYaw = Math.sin(t * 0.7) * 0.18;
    if (bouncerApi.lookTarget) {
      lookLocal.copy(bouncerApi.lookTarget);
      bouncer.worldToLocal(lookLocal);
      wantYaw = THREE.MathUtils.clamp(Math.atan2(lookLocal.x, lookLocal.z), -0.7, 0.7);
    }
    if (bouncerState.mode !== 'check') {
      head.rotation.y += (wantYaw - head.rotation.y) * Math.min(1, Math.max(dt, 0.016) * 3.2);
    }

    const smile = (bouncerState.mode === 'thumb' || bouncerState.mode === 'hold' || bouncerState.reactT > 0) ? 1.28 : 1;
    mouth.scale.x += (smile - mouth.scale.x) * Math.min(1, Math.max(dt, 0.016) * 6);
    mouth.scale.y += (smile - mouth.scale.y) * Math.min(1, Math.max(dt, 0.016) * 6);

    const drive = Math.sin(t * 2.2) * 0.05 + torso.rotation.z * 0.8 + (bouncerState.reactT > 0 ? Math.sin(t * 10) * 0.08 : 0);
    const sdt = Math.max(dt, 0.001);
    springTo(spring, 'mohawk', drive * 0.9, sdt, 38, 7);
    springTo(spring, 'chain', -drive * 0.7, sdt, 32, 6);
    springTo(spring, 'tie', drive * 0.55, sdt, 28, 6.5);
    springTo(spring, 'coil', -drive * 1.1, sdt, 26, 5.5);
    mohawk.rotation.z = spring.mohawk;
    mohawk.rotation.x = spring.mohawk * 0.35;
    chainA.rotation.z = spring.chain;
    chainB.rotation.z = spring.chain * 1.15;
    tieBlade.rotation.z = spring.tie;
    coil.rotation.z = spring.coil;

    // abre hacia fuera, girando sobre el poste
    if (bouncer.userData.sdfSync) bouncer.userData.sdfSync();
    barrier.rotation.y = bouncerState.open * 1.55; // abre hacia el lado visible de la cámara
  }

  const bouncerApi = {
    requestAdmit() {
      if (bouncerState.mode === 'idle' || bouncerState.mode === 'react') {
        bouncerState.mode = 'check';
        bouncerState.t = 0;
        bouncerState.admitted = false;
      } else if (bouncerState.mode !== 'check' && bouncerState.mode !== 'thumb' && bouncerState.mode !== 'open') {
        bouncerState.queue++;
      }
    },
    isOpen() { return bouncerState.open > 0.82; },
    closeGate() {
      if (bouncerState.mode === 'hold' || bouncerState.mode === 'open') {
        bouncerState.mode = 'close';
        bouncerState.t = 0;
      }
    },
    react() { bouncerState.reactT = 2.2; bouncerState.hitStop = 0.05; bouncerState.burst = true; },
    consumeBurst() { const b = !!bouncerState.burst; bouncerState.burst = false; return b; },
    lookTarget: null,
    state: bouncerState,
    group: bouncer
  };

  // Animación
  // =====================================================================
  let bandOn = false, confettiT = 0;
  const tmpCol = new THREE.Color();
  anims.push((t) => {
    const beat = Math.pow(Math.max(0, Math.sin(t * 2.1 * Math.PI)), 3);
    const kick = Math.pow(Math.max(0, Math.sin(t * 2.1 * Math.PI)), 6);

    // Pantalla LED (~20 fps)
    if (t - ledLast > 0.05) { drawLed(t, bandOn); ledLast = t; }

    // Bombos que golpean con el bajo
    for (const w of woofers) {
      const k = Math.pow(Math.max(0, Math.sin(t * 2.1 * Math.PI - w.phase)), 6);
      w.mover.position.z = k * w.amp;
      const s = 1 + k * 0.04; w.mover.scale.set(s, 1, s);
    }

    // Cabezas móviles: paneo + inclinación; más intensas con la banda
    for (let i = 0; i < heads.length; i++) {
      const h = heads[i];
      h.yoke.rotation.y = Math.sin(t * 0.7 + h.phase) * 0.9 + (i % 2 ? 0.3 : -0.3);
      h.tilt.rotation.x = (h.hang ? 0.25 : -0.35) + Math.sin(t * 1.1 + h.phase * 1.7) * 0.35;
      const flick = bandOn ? 0.24 : 0.13;
      h.beamMat.uniforms.uOpacity.value = flick * (0.65 + 0.35 * beat);
      if (bandOn) {
        tmpCol.set(beamCols[(i + Math.floor(t * 1.5)) % beamCols.length]);
        h.beamMat.uniforms.uColor.value.lerp(tmpCol, 0.08);
      }
    }

    frontLed.material.emissiveIntensity = 1.6 + beat * 1.6;
    frontLed2.material.emissiveIntensity = 1.4 + kick * 1.8;

    for (const p of platters) p.rotation.y = t * 3.2;

    for (const hz of hazes) {
      hz.m.visible = qualityLevel < 2;
      if (qualityLevel >= 2) continue;
      hz.m.position.x = hz.x0 + Math.sin(t * 0.25 + hz.ph) * 1.2;
      hz.m.rotation.z = t * 0.05 + hz.ph;
      hz.m.material.opacity = 0.13 + beat * 0.05;
    }

    for (const c of crowd) {
      const j = Math.abs(Math.sin(t * 4.2 + c.ph));
      c.c.position.y = c.y0 + j * 0.28;
      c.stick.rotation.z = Math.sin(t * 4.2 + c.ph) * 0.5;
    }

    if (qualityLevel < 2) for (const f of flags) {
      const pos = f.f.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = f.base[i * 3], y = f.base[i * 3 + 1];
        pos.setZ(i, Math.sin(x * 2.2 + t * 3 + f.ph) * 0.12 * (x + 0.75));
      }
      pos.needsUpdate = true;
    }
    for (const l of lanterns) l.l.position.y = l.y0 + Math.sin(t * 1.3 + l.ph) * 0.08;

    updateBouncer(t);
    bandProps.visible = bandOn;
    if (bandOn) {
      for (let i = 0; i < lasers.length; i++) {
        lasers[i].rotation.z = Math.sin(t * 2.8 + i * 1.5) * 0.55;
        lasers[i].rotation.x = 0.32 + Math.cos(t * 2.1 + i) * 0.2;
      }
    }
    singBeam.visible = singOn;
    // El micro nace con escala (0.09, 0.12, 0.09): el pulso debe multiplicar esa escala, no sustituirla (si no, se vuelve una bola gigante que tapa al cantante).
    const micPulse = singOn ? 1.15 + beat * 0.25 : 1;
    micHead.scale.set(0.09 * micPulse, 0.12 * micPulse, 0.09 * micPulse);
  });

  return {
    group,
    queueSlots,
    gateZ: FLOOR_R + 1.0,
    gatePos: new THREE.Vector3(Math.cos(Math.PI * 0.62) * (FLOOR_R + 1.0), 0, Math.sin(Math.PI * 0.62) * (FLOOR_R + 1.0)),
    entranceDir: new THREE.Vector3(Math.cos(Math.PI * 0.62), 0, Math.sin(Math.PI * 0.62)),
    floorR: FLOOR_R,
    setBand(on) { bandOn = !!on; },
    setSing(on) { singOn = !!on; },
    bouncer: bouncerApi,
    ledScreen: ledWall,
    showLedGift(user, action, accent) {
      ledGift.user = String(user || '').slice(0, 22);
      ledGift.action = action || '';
      ledGift.accent = accent || '#ffd23f';
      ledGift.pending = true;
      ledLast = -1;
    },
    gate,
    setQualityLevel(lvl) { qualityLevel = lvl; }
  };
}
