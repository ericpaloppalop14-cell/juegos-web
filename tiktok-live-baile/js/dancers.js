// Gestor del popurrí de personajes 3D (Mochi Racers + TORNADO LIMPIEZA) + todas las acciones de regalo + TORNADO
import * as THREE from 'three';
import { CHARS as RACER_CHARS } from '../reused/racers/data.js';
import { makeCharacter, animCharacter, toon, mesh } from '../reused/racers/gfx.js';
import { loadPacks, hasPack, buildChar } from '../reused/tornado/charpack.js';
import { makeTornado, Particles, Rings } from '../reused/tornado/fx.js';
import { PEGOTON_CHARS, makePegotonChar } from './pegoton-chars.js';

const ASSET_BASE = new URL('../', import.meta.url).href;

// Accesorios compartidos para temas (sin crear materiales por personaje -> estable 24h)
const feriaHatBrimGeo = new THREE.CylinderGeometry(0.62, 0.66, 0.06, 14);
const feriaHatTopGeo = new THREE.CylinderGeometry(0.32, 0.38, 0.28, 14);
const feriaStrawMat = new THREE.MeshStandardMaterial({ color: '#f3d27a', roughness: 0.78 });
const feriaRedMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.65 });
const feriaKerchiefGeo = new THREE.TorusGeometry(0.42, 0.09, 6, 14);
const stadiumBandGeo = new THREE.TorusGeometry(0.44, 0.07, 6, 14);
const STADIUM_BAND_MATS = [
  new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.7 }),
  new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.7 }),
  new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.7 }),
  new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.7 })
];
let propIdx = 0;

function attachThemeProp(model, themeId, headOffset, isPegoton) {
  if (themeId === 'feria') {
    const k = propIdx++;
    if (k % 2 === 0) {
      // Sombrero de paja de verbena con cinta roja
      const hat = new THREE.Group();
      hat.position.y = Math.max(1.25, headOffset * 0.82);
      const brim = new THREE.Mesh(feriaHatBrimGeo, feriaStrawMat);
      const top = new THREE.Mesh(feriaHatTopGeo, feriaStrawMat);
      top.position.y = 0.16;
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.39, 0.07, 14), feriaRedMat);
      rib.position.y = 0.06;
      hat.add(brim, top, rib);
      model.add(hat);
    } else {
      // Pañuelo rojo de fiestas al cuello
      const kch = new THREE.Mesh(feriaKerchiefGeo, feriaRedMat);
      kch.rotation.x = Math.PI / 2;
      kch.position.y = Math.max(0.55, headOffset * 0.38);
      model.add(kch);
    }
  } else if (themeId === 'estadio' && !isPegoton) {
    // Cinta deportiva de equipo en la cabeza
    const band = new THREE.Mesh(stadiumBandGeo, STADIUM_BAND_MATS[propIdx++ % STADIUM_BAND_MATS.length]);
    band.rotation.x = Math.PI / 2;
    band.position.y = Math.max(1.15, headOffset * 0.75);
    model.add(band);
  }
}

// Suavizado independiente del framerate
function shortestAngle(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
function dampAngle(cur, target, k, dt) {
  return cur + shortestAngle(cur, target) * (1 - Math.exp(-k * dt));
}
function smooth01(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

export const TORNADO_IDS = [
  'dona', 'gato', 'disco', 'unicornio', 'dragon', 'rockero',
  'tiburon', 'leon', 'astro', 'croqueta', 'jamon', 'pinguino'
];

const MOCHI_POOL = RACER_CHARS.slice(0, 14);
const CONFETTI_COLS = [0xff5c93, 0xffd23f, 0x3fe0b0, 0x7ff5ff, 0xc57aff, 0xff9b42, 0xffffff];
const AVATAR_COLS = ['#ff5c93', '#7ff5ff', '#ffd23f', '#c57aff', '#3fe0b0', '#ff9b42', '#6ecbff', '#ff8fe0'];

// Materiales compartidos para accesorios (evita crear/filtrar materiales en 24h)
const goldMat = new THREE.MeshStandardMaterial({
  color: '#ffd84d',
  metalness: 0.92,
  roughness: 0.16,
  emissive: '#a86b00',
  emissiveIntensity: 0.35
});
const crownGeo = new THREE.CylinderGeometry(0.42, 0.32, 0.35, 6, 1, true);
const crownGemGeo = new THREE.SphereGeometry(0.11, 8, 8);
const gemMat = toon('#ff4d8d', { emissive: '#ff4d8d', ei: 0.75 });
const veilGeo = new THREE.ConeGeometry(0.68, 1.25, 14, 1, true);
const veilMat = new THREE.MeshBasicMaterial({ color: '#fff4fb', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
const hatBrimGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.08, 14);
const hatTopGeo = new THREE.CylinderGeometry(0.36, 0.38, 0.58, 14);
const hatMat = toon('#231636', { rim: 0.4 });
const hatRibbonMat = toon('#ffd23f', { emissive: '#ffd23f', ei: 0.4 });

function makeCrown() {
  const g = new THREE.Group();
  const c = new THREE.Mesh(crownGeo, goldMat);
  g.add(c);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const gem = new THREE.Mesh(crownGemGeo, i % 2 ? gemMat : goldMat);
    gem.position.set(Math.cos(a) * 0.39, 0.18, Math.sin(a) * 0.39);
    g.add(gem);
  }
  return g;
}

function makeWeddingHat(isBride) {
  const g = new THREE.Group();
  if (isBride) {
    const veil = new THREE.Mesh(veilGeo, veilMat);
    veil.position.set(0, -0.25, -0.25);
    veil.rotation.x = 0.25;
    g.add(veil);
    const tiara = makeCrown();
    tiara.scale.setScalar(0.75);
    tiara.position.y = 0.22;
    g.add(tiara);
  } else {
    mesh(hatBrimGeo, hatMat, g, [0, 0.06, 0]);
    mesh(hatTopGeo, hatMat, g, [0, 0.35, 0]);
    mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.11, 14), hatRibbonMat, g, [0, 0.14, 0]);
  }
  return g;
}

function hashColor(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return AVATAR_COLS[Math.abs(h) % AVATAR_COLS.length];
}


export const DANCE_STYLES = ['hiphop', 'robot', 'salsa', 'twist', 'break', 'jump'];
export const TRICK_META = {
  backflip:  { label: '¡VOLTERETA!',   emoji: '🔄', dur: 1.55, cols: [0x7ff5ff, 0xff8fe0, 0xffd23f] },
  superjump: { label: '¡SUPERSALTO!',  emoji: '🚀', dur: 1.65, cols: [0xff9b42, 0xffd23f, 0xffffff] },
  spin:      { label: '¡GIRO BREAK!',  emoji: '🌀', dur: 1.50, cols: [0x3fe0b0, 0x7ff5ff, 0xc57aff] },
  worm:      { label: '¡LA OLA!',      emoji: '🌊', dur: 1.60, cols: [0x7ff5ff, 0x3fe0b0, 0xffffff] },
  moonwalk:  { label: '¡MOONWALK!',    emoji: '🕺', dur: 1.70, cols: [0xc57aff, 0xff8fe0, 0xffffff] },
  kiss:      { label: '¡BESO VIP!',    emoji: '💋', dur: 1.60, cols: [0xff5c93, 0xff8fe0, 0xffffff] },
  vippose:   { label: '¡POSE VIP!',    emoji: '⭐', dur: 1.65, cols: [0xffd23f, 0xfff3a8, 0xff8fe0] }
};
function pickDanceStyle(user) {
  let h = 0;
  for (let i = 0; i < user.length; i++) h = (h * 37 + user.charCodeAt(i)) | 0;
  return DANCE_STYLES[Math.abs(h) % DANCE_STYLES.length];
}

export class DancerManager {
  constructor({ scene, camera, arena, tagsContainer, maxDancers = 60, onCountChange, onEventBanner, theme = null, lite = false }) {
    this.scene = scene;
    this.camera = camera;
    this.arena = arena;
    this.tagsContainer = tagsContainer;
    this.maxDancers = maxDancers;
    this.onCountChange = onCountChange || (() => {});
    this.onEventBanner = onEventBanner || (() => {});
    this.theme = theme;
    this.themeId = theme ? theme.id : 'default';
    this.lite = !!lite;
    this.particleScale = lite ? 0.45 : 1.0;
    this.giftCine = null;
    this.giftCineQueue = [];
    this.miniEvent = null;
    this.miniCine = null;
    this._miniIdx = 0;
    const beamGeo = new THREE.ConeGeometry(2.3, 14, 18, 1, true);
    beamGeo.translate(0, 7, 0);
    this.spotBeam = new THREE.Mesh(
      beamGeo,
      new THREE.MeshBasicMaterial({ color: '#ffe875', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    this.spotBeam.visible = false;
    scene.add(this.spotBeam);

    this.dancers = []; // { id, user, kind, charName, root, model, ud, angle, radius, y, baseScale, targetScale, isGold, crown, wedHat, state, stateT, ... }
    this.byUser = new Map();
    this.packsReady = false;
    this._proj = new THREE.Vector3();
    this._tmpA = new THREE.Vector3();
    this._tmpB = new THREE.Vector3();

    // Partículas y ondas reutilizadas de TORNADO LIMPIEZA
    this.parts = new Particles(scene, 900);
    this.rings = new Rings(scene, 12);

    // Tornado gigante reutilizado de TORNADO LIMPIEZA (fx.js)
    this.tornado = makeTornado(scene);
    this.tornado.theme({
      f: [['#7ff5ff', '#ff8fe0'], ['#ffd23f', '#c57aff'], ['#ffffff', '#7ff5ff']],
      ring: '#ff8fe0',
      glow: '#7ff5ff',
      bits: [0x7ff5ff, 0xff8fe0, 0xffd23f, 0xc57aff, 0x3fe0b0, 0xffffff],
      spd: 1.45,
      freq: 1.15
    });
    this.tornado.group.visible = false;
    this.tornado.ring.visible = false;
    this.tornado.glow.visible = false;
    this.tornado.bits.visible = false;

    this.tornadoState = { active: false, t: 0, dur: 9.0, x: 0, z: 0, R: 0.1 };

    // Estado de eventos temporales (banda, boda, cantar)
    this.bandTimer = 0;
    this.bandMembers = [];
    this.weddingTimer = 0;
    this.weddingPair = null;
    this.singTimer = 0;
    this.singer = null;

    // Pool fijo de etiquetas DOM (sin fugas en 24h)
    this.tagPool = [];
    this.waiting = [];
    this.entranceQueue = [];
    this.cine = null;
    this.entranceEnabled = true;
    for (let i = 0; i < maxDancers + 30; i++) {
      const el = document.createElement('div');
      el.className = 'dancer-tag';
      el.style.display = 'none';
      el.innerHTML = '<div class="tag-bubble"></div><div class="tag-pill"><span class="tag-av"></span><span class="tag-name"></span></div>';
      tagsContainer.appendChild(el);
      this.tagPool.push({
        el,
        bubble: el.querySelector('.tag-bubble'),
        av: el.querySelector('.tag-av'),
        name: el.querySelector('.tag-name'),
        inUse: false
      });
    }
  }

  async preloadTornadoChars() {
    try {
      await loadPacks(TORNADO_IDS, ASSET_BASE, '1');
      this.packsReady = true;
    } catch (e) {
      console.warn('[Dancers] No se pudieron cargar algunos modelos .bin de Tornado Limpieza:', e);
    }
    this._initBandMembers();
  }

  _initBandMembers() {
    // 3 músicos fijos en el escenario para la acción "La Banda" (mezcla Mochi + Tornado)
    const slots = [
      { x: 0, z: -11.4, label: 'Batería' },
      { x: -2.4, z: -10.4, label: 'Teclado' },
      { x: 2.4, z: -10.4, label: 'Guitarra' }
    ];
    const prefIds = ['rockero', 'disco', 'gato'];
    for (let i = 0; i < slots.length; i++) {
      let model, kind;
      if (this.packsReady && hasPack(prefIds[i])) {
        model = buildChar(prefIds[i]);
        kind = 'tornado';
      } else {
        model = makeCharacter(MOCHI_POOL[(i * 3 + 2) % MOCHI_POOL.length]);
        kind = 'mochi';
      }
      const g = new THREE.Group();
      g.position.set(slots[i].x, 1.35, slots[i].z);
      g.scale.setScalar(kind === 'tornado' ? 1.05 : 0.72);
      g.add(model);
      g.visible = false;
      this.scene.add(g);
      this.bandMembers.push({ g, model, kind, baseY: 1.35, phase: i * 1.9 });
    }
  }

  _allocTag(user) {
    const slot = this.tagPool.find(t => !t.inUse);
    if (!slot) return null;
    slot.inUse = true;
    slot.av.textContent = (user[0] || '?').toUpperCase();
    slot.av.style.background = hashColor(user);
    slot.name.textContent = user;
    slot.bubble.textContent = '';
    slot.bubble.classList.remove('show');
    slot.el.style.display = 'flex';
    return slot;
  }

  _freeTag(slot) {
    if (!slot) return;
    slot.inUse = false;
    slot.el.style.display = 'none';
    slot.bubble.classList.remove('show');
  }

  setQualityLevel(lvl) {
    this.particleScale = lvl >= 2 ? 0.45 : (lvl === 1 ? 0.72 : 1.0);
  }

  _burst(x, y, z, count, opts) {
    const n = Math.max(4, Math.round(count * this.particleScale));
    this.parts.burst(x, y, z, n, opts);
  }

  _createRandomModel() {
    if (this.themeId === 'estadio' && Math.random() < 0.52) {
      const pch = PEGOTON_CHARS[Math.floor(Math.random() * PEGOTON_CHARS.length)];
      const m = makePegotonChar(pch);
      return { model: m, kind: 'pegoton', charName: pch.n, baseScale: 1.02, headOffset: 1.9 };
    }
    const useTornado = this.packsReady && Math.random() < 0.5;
    if (useTornado) {
      const id = TORNADO_IDS[Math.floor(Math.random() * TORNADO_IDS.length)];
      if (hasPack(id)) {
        const m = buildChar(id);
        const hOff = (m.userData.h || 1.5) * 1.18;
        attachThemeProp(m, this.themeId, hOff, false);
        return { model: m, kind: 'tornado', charName: id, baseScale: 1.05, headOffset: hOff };
      }
    }
    const ch = MOCHI_POOL[Math.floor(Math.random() * MOCHI_POOL.length)];
    const m = makeCharacter(ch);
    attachThemeProp(m, this.themeId, 2.05, false);
    return { model: m, kind: 'mochi', charName: ch.name, baseScale: 0.72, headOffset: 2.05 };
  }

  spawnOrGet(user) {
    const key = user.toLowerCase();
    if (this.byUser.has(key)) {
      const existing = this.byUser.get(key);
      // Pequeña celebración al volver a enviar Rosa
      existing.hopBoost = 1.0;
      this._burst(existing.root.position.x, 1.8, existing.root.position.z, 14, { color: CONFETTI_COLS, speed: 5, size: 0.34, life: 1.0, shape: 1, up: 3.5 });
      return { dancer: existing, isNew: false };
    }

    // Límite de 60 personajes: recicla el más antiguo normal si está lleno
    if (this.dancers.length >= this.maxDancers) {
      const victim = this.dancers.find(d => d.state === 'dance' && !d.isGold && !d.isChampion && d.targetScale < 1.5) || this.dancers[0];
      if (victim) this._removeDancer(victim);
    }

    const built = this._createRandomModel();
    const root = new THREE.Group();
    root.add(built.model);

    // Coloca en anillos de baile concéntricos para que se vea un baile circular ordenado y lleno
    const idx = this.dancers.length;
    const ringIdx = idx % 3;
    const radius = 3.2 + ringIdx * 2.55 + (Math.random() - 0.5) * 0.9;
    const angle = (idx * 2.39996) % (Math.PI * 2); // ángulo áureo para reparto natural sin amontonarse

    root.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    root.scale.setScalar(0.01);
    this.scene.add(root);

    const dancer = {
      user,
      key,
      kind: built.kind,
      charName: built.charName,
      root,
      model: built.model,
      baseScale: built.baseScale,
      headOffset: built.headOffset,
      curScale: 0.05,
      targetScale: 1.0,
      angle,
      radius,
      orbitSpeed: (ringIdx % 2 === 0 ? 1 : -1) * (0.28 + Math.random() * 0.14),
      phase: Math.random() * 6.28,
      danceStyle: pickDanceStyle(user),
      trick: null,
      hopBoost: 1.2,
      isGold: false,
      crown: null,
      wedHat: null,
      state: 'dance', // 'dance' | 'manteo' | 'sing' | 'wedding' | 'sucked'
      stateT: 0,
      suckAngle: 0,
      suckR: 0,
      suckH: 0,
      suckSpeed: 0,
      vx: 0, vz: 0, poseYaw: 0, poseInit: false, trickW: 0,
      tag: this._allocTag(user),
      bubbleTimer: 0
    };

    this.dancers.push(dancer);
    this.byUser.set(key, dancer);

    this._burst(root.position.x, 1.2, root.position.z, 22, { color: CONFETTI_COLS, speed: 6, size: 0.36, life: 1.1, shape: 1, up: 4 });
    this.rings.spawn(root.position.x, root.position.z, 0.4, 2.5, 0x7ff5ff, 0.65, 0.85, 0.12);
    this.onCountChange(this.dancers.length);
    return { dancer, isNew: true };
  }

  _removeDancer(d) {
    const i = this.dancers.indexOf(d);
    if (i >= 0) this.dancers.splice(i, 1);
    this.byUser.delete(d.key);
    this._freeTag(d.tag);
    this.scene.remove(d.root);
    if (this.singer === d) { this.singer = null; this.singTimer = 0; this.arena.setSing(false); }
    if (this.weddingPair && (this.weddingPair[0] === d || this.weddingPair[1] === d)) {
      this.weddingPair = null; this.weddingTimer = 0; this.arena.setWedding(false);
    }
    this.onCountChange(this.dancers.length);
  }


  // ---- COLA DE ESPERA FUERA DE LA PISTA + MULTITUD ESPERANDO FUERA DE LA VALLA ----
  initWaitingLine() {
    const slots = this.arena.detail && this.arena.detail.queueSlots;
    if (!slots) return;
    const det = this.arena.detail;
    const ed = det.entranceDir;
    const FR = det.floorR || 11.4;
    this.queueSlots = slots.slice();
    if (slots.length >= 2) {
      const a = slots[slots.length - 2], b = slots[slots.length - 1];
      const dx = b.x - a.x, dz = b.z - a.z;
      for (let k = 1; k <= 2; k++) this.queueSlots.push(new THREE.Vector3(b.x + dx * k, b.y, b.z + dz * k));
    }
    const outsideY = (this.themeId === 'feria' || this.themeId === 'estadio') ? -0.05 : -0.88;
    const nOut = this.lite ? 6 : 8;
    const angs = [0.27, 0.33, 0.385, 0.44, 0.47, 0.30, 0.36, 0.415];
    this.outsideSlots = [];
    // repartidos por fuera de la valla en el lateral derecho-frontal (visible en vertical) y alguno a la izquierda
    const pts = [[6.8, 12.2], [8.2, 11.4], [5.4, 13.0], [9.2, 10.6], [7.6, 13.2], [4.4, 13.4], [9.8, 9.4], [8.9, 12.6]];
    for (let k = 0; k < nOut; k++) {
      const [x, z] = pts[k % pts.length];
      this.outsideSlots.push(new THREE.Vector3(x, outsideY, z));
    }
    for (let i = 0; i < this.queueSlots.length; i++) this._spawnWaiting(i, false, 'queue');
    for (let i = 0; i < this.outsideSlots.length; i++) this._spawnWaiting(i, false, 'outside');
  }

  _inventName() {
    const A = ['Pipo', 'Lulú', 'Trufa', 'Nube', 'Coco', 'Mimi', 'Bongo', 'Kira', 'Tofu', 'Lila', 'Ñam', 'Chispa', 'Pelusa', 'Mochi', 'Gofre', 'Dango', 'Kiwi', 'Pompón', 'Sushi', 'Nori'];
    const Bx = ['Feliz', 'Saltarín', 'Bailón', 'Curioso', 'Dormilón', 'Brillante', 'Veloz', 'Risueño', 'Estelar', 'Goloso'];
    let n = A[Math.floor(Math.random() * A.length)] + ' ' + Bx[Math.floor(Math.random() * Bx.length)];
    if (this.waiting.some(w => w.name === n)) n += ' ' + (2 + Math.floor(Math.random() * 8));
    return n;
  }

  _zoneList(zone) { return this.waiting.filter(w => w.zone === zone); }

  _spawnWaiting(slotIdx, fromBack = true, zone = 'queue') {
    if (!this.queueSlots) return;
    const built = this._createRandomModel();
    const root = new THREE.Group();
    root.add(built.model);
    const list = zone === 'outside' ? this.outsideSlots : this.queueSlots;
    const slot = list[Math.min(slotIdx, list.length - 1)];
    const back = list[list.length - 1];
    const dir = this.arena.detail.entranceDir;
    if (fromBack) {
      if (zone === 'outside') root.position.set(slot.x * 1.12, slot.y, slot.z * 1.12);
      else root.position.set(back.x + dir.x * 1.6, back.y, back.z + dir.z * 1.6);
    } else root.position.set(slot.x, slot.y, slot.z);
    const gp0 = this.arena.detail.gatePos;
    root.rotation.y = Math.atan2(gp0.x - root.position.x, gp0.z - root.position.z);
    root.scale.setScalar(built.baseScale * (fromBack ? 0.01 : 1));
    this.scene.add(root);
    const name = this._inventName();
    const w = {
      name, root, model: built.model, kind: built.kind, baseScale: built.baseScale, headOffset: built.headOffset,
      slot: slotIdx, zone, phase: Math.random() * 6.28, tag: this._allocTag(name), leaving: false,
      liveKey: null, act: Math.floor(Math.random() * 3), baseY: slot.y
    };
    if (w.tag) w.tag.el.classList.add('waiting');
    this.waiting.push(w);
    return w;
  }

  _refreshWaitingSlots() {
    for (const zone of ['queue', 'outside']) this._zoneList(zone).forEach((w, i) => { w.slot = i; });
  }

  _setWaitingName(w, name, live) {
    w.name = name;
    if (w.tag) {
      w.tag.name.textContent = name;
      w.tag.av.textContent = (name[0] || '?').toUpperCase();
      w.tag.av.style.background = hashColor(name);
      w.tag.el.classList.toggle('live-wait', !!live);
    }
  }

  // Espectador real que entra al LIVE sin haber donado: ocupa una plaza fuera con su nombre real
  noteJoin(user) {
    if (!user || !this.queueSlots) return null;
    const key = String(user).toLowerCase();
    if (this.byUser.has(key) || this.waiting.some(w => w.liveKey === key)) return null;
    let w = this.waiting.find(x => !x.leaving && !x.liveKey && x.zone === 'queue');
    if (!w) w = this.waiting.find(x => !x.leaving && !x.liveKey);
    if (!w) w = this.waiting.find(x => !x.leaving);
    if (!w) return null;
    w.liveKey = key;
    this._setWaitingName(w, String(user), true);
    w.hopJoin = 1;
    return w;
  }

  // Rosa: si el donante estaba esperando fuera, entra ese mismo personaje; si no, el primero de la cola
  requestJoin(user) {
    const key = user.toLowerCase();
    if (this.byUser.has(key)) {
      const existing = this.byUser.get(key);
      existing.hopBoost = 1.0;
      this._burst(existing.root.position.x, 1.8, existing.root.position.z, 14, { color: CONFETTI_COLS, speed: 5, size: 0.34, life: 1.0, shape: 1, up: 3.5 });
      return { dancer: existing, isNew: false };
    }
    if (!this.entranceEnabled || !this.queueSlots || this.tornadoState.active) return this.spawnOrGet(user);

    if (this.dancers.length >= this.maxDancers) {
      const victim = this.dancers.find(d => d.state === 'dance' && !d.isGold && !d.isChampion && d.targetScale < 1.5) || this.dancers[0];
      if (victim) this._removeDancer(victim);
    }

    let w = this.waiting.find(x => !x.leaving && x.liveKey === key);
    if (!w) w = this.waiting.find(x => !x.leaving && x.zone === 'queue');
    if (!w) w = this.waiting.find(x => !x.leaving);
    if (!w) return this.spawnOrGet(user);
    const zone = w.zone;
    w.leaving = true;
    this.waiting.splice(this.waiting.indexOf(w), 1);
    this._refreshWaitingSlots();

    w.user = user; w.key = key;
    if (w.tag) {
      w.tag.name.textContent = user;
      w.tag.av.textContent = (user[0] || '?').toUpperCase();
      w.tag.av.style.background = hashColor(user);
      w.tag.el.classList.remove('waiting', 'live-wait');
      w.tag.el.classList.add('donor');
    }

    const idx = this.dancers.length;
    const ringIdx = idx % 3;
    const radius = 3.2 + ringIdx * 2.55 + (Math.random() - 0.5) * 0.9;
    const angle = (idx * 2.39996) % (Math.PI * 2);
    const gp = this.arena.detail.gatePos, ed = this.arena.detail.entranceDir;
    const start = w.root.position.clone();
    start.y = 0;
    const path = [start];
    if (zone === 'outside') {
      const a0 = Math.atan2(start.z, start.x);
      const aG = Math.atan2(ed.z, ed.x);
      const da = Math.atan2(Math.sin(aG - a0), Math.cos(aG - a0));
      const rr = Math.hypot(start.x, start.z);
      const steps = Math.max(1, Math.ceil(Math.abs(da) / 0.45));
      for (let k = 1; k <= steps; k++) {
        const a = a0 + da * (k / steps);
        path.push(new THREE.Vector3(Math.cos(a) * rr, 0, Math.sin(a) * rr));
      }
    }
    path.push(
      new THREE.Vector3(gp.x + ed.x * 0.9, 0, gp.z + ed.z * 0.9),
      new THREE.Vector3(gp.x - ed.x * 1.8, 0, gp.z - ed.z * 1.8),
      new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
    );

    const dancer = {
      user, key, kind: w.kind, charName: w.name, root: w.root, model: w.model,
      baseScale: w.baseScale, headOffset: w.headOffset,
      curScale: 1.0, targetScale: 1.0,
      angle, radius,
      orbitSpeed: (ringIdx % 2 === 0 ? 1 : -1) * (0.28 + Math.random() * 0.14),
      phase: w.phase, danceStyle: pickDanceStyle(user), trick: null, hopBoost: 0,
      isGold: false, crown: null, wedHat: null,
      state: 'enter', stateT: 0,
      path, pathLen: 0,
      fromOutsideY: w.baseY || 0,
      suckAngle: 0, suckR: 0, suckH: 0, suckSpeed: 0,
      vx: 0, vz: 0, poseYaw: 0, poseInit: false, trickW: 0,
      tag: w.tag, bubbleTimer: 0
    };
    for (let i = 1; i < path.length; i++) dancer.pathLen += path[i].distanceTo(path[i - 1]);
    dancer.enterDur = Math.max(2.2, Math.min(zone === 'outside' ? 5.2 : 3.6, dancer.pathLen / 3.4));
    this.dancers.push(dancer);
    this.byUser.set(key, dancer);
    this.entranceQueue.push(dancer);
    this._burst(start.x, 1.6 + (w.baseY || 0), start.z, 16, { color: CONFETTI_COLS, speed: 5, size: 0.32, life: 1.0, shape: 1, up: 3.5 });
    this.onCountChange(this.dancers.length);

    const list = zone === 'outside' ? this.outsideSlots : this.queueSlots;
    this._spawnWaiting(Math.min(this._zoneList(zone).length, list.length - 1), true, zone);
    this._refreshWaitingSlots();
    return { dancer, isNew: true };
  }

  _pathPoint(path, u, out) {
    let total = 0; const seg = [];
    for (let i = 1; i < path.length; i++) { const l = path[i].distanceTo(path[i - 1]); seg.push(l); total += l; }
    let d = u * total;
    for (let i = 0; i < seg.length; i++) {
      if (d <= seg[i] || i === seg.length - 1) {
        const k = seg[i] > 0 ? Math.min(1, d / seg[i]) : 1;
        return out.lerpVectors(path[i], path[i + 1], k);
      }
      d -= seg[i];
    }
    return out.copy(path[path.length - 1]);
  }

  // Cámara cinematográfica con prioridad: entrada con portero > zoom de regalo > foco de mini-evento
  getCine() {
    if (this.cine && this.cine.blend > 0.001) return this.cine;
    if (this.giftCine && this.giftCine.blend > 0.001) return this.giftCine;
    if (this.miniCine && this.miniCine.blend > 0.001) return this.miniCine;
    return null;
  }

  triggerTrick(userOrDancer, move = 'backflip', opts = {}) {
    const d = typeof userOrDancer === 'string'
      ? this.byUser.get(userOrDancer.toLowerCase())
      : userOrDancer;
    if (!d || d.state === 'sucked') return null;
    const meta = TRICK_META[move] || TRICK_META.backflip;
    d.trick = {
      move,
      t: 0,
      dur: opts.dur || meta.dur,
      ringDone: false,
      startX: d.root.position.x,
      startZ: d.root.position.z
    };
    const p = d.root.position;
    this._burst(p.x, 1.8, p.z, opts.big ? 34 : 20, { color: meta.cols, speed: opts.big ? 7.5 : 5.5, size: 0.36, life: 1.15, shape: 1, up: 4.5 });
    this.rings.spawn(p.x, p.z, 0.4, opts.big ? 3.8 : 2.6, meta.cols[0], 0.75, 0.9, 0.14);

    if (opts.zoom && !this.tornadoState.active) {
      const item = { dancer: d, label: opts.label || `${meta.emoji} ${d.user} ${meta.label}`, accent: opts.accent || '#ffd23f' };
      if (!this.giftCine && !this.cine) {
        this._startGiftCine(item);
      } else if (this.giftCineQueue.length < 2) {
        this.giftCineQueue.push(item);
      }
    }
    return d;
  }

  // Pantalla LED: muestra al donante y su acción
  showLedGift(user, action, accent) {
    const det = this.arena.detail;
    if (det && det.showLedGift) det.showLedGift(user, action, accent);
  }

  _ledWorldPos() {
    const det = this.arena.detail;
    if (!det || !det.ledScreen) return null;
    if (!this._ledWP) { this._ledWP = new THREE.Vector3(); det.ledScreen.getWorldPosition(this._ledWP); }
    return this._ledWP;
  }

  _startGiftCine(item) {
    this.giftCine = {
      dancer: item.dancer,
      t: 0,
      dur: 6.6,
      screenPhase: !!this._ledWorldPos(),
      blend: 0,
      pos: new THREE.Vector3(),
      look: new THREE.Vector3(),
      ending: false
    };
    this.onEventBanner(item.label, item.accent, 2.3);
  }

  _updateGiftCine(dt) {
    if (!this.giftCine && !this.cine && !this.tornadoState.active && this.giftCineQueue.length) {
      const next = this.giftCineQueue.shift();
      if (next && this.dancers.includes(next.dancer) && next.dancer.state !== 'sucked') {
        this._startGiftCine(next);
      }
    }
    const g = this.giftCine;
    if (!g) return;
    g.t += dt;
    if (!this.dancers.includes(g.dancer) || g.dancer.state === 'sucked' || this.tornadoState.active || this.cine || g.t >= g.dur) {
      g.ending = true;
    }
    const target = g.ending ? 0 : 1;
    g.blend += (target - g.blend) * Math.min(1, dt * (g.ending ? 1.6 : 2.0));
    if (g.ending && g.blend < 0.02) { this.giftCine = null; return; }
    const p = g.dancer.root.position;
    const sc = Math.max(1, g.dancer.curScale || 1);
    if (g.screenPhase) {
      // 1) pequeño zoom suave a la pantalla LED detrás de la banda (~1,7 s), 2) desliza al plano frontal del personaje
      const lp = this._ledWorldPos();
      const k = smooth01((g.t - 1.75) / 1.35);
      const drift = Math.sin(g.t * 0.35) * 0.18;
      const sx = 0.9 + drift, sy = lp.y + 1.9, sz = lp.z + 15.2;
      if (k <= 0) {
        g.pos.set(sx, sy, sz);
        g.look.set(lp.x, lp.y - 0.55, lp.z);
        return;
      }
      g._cx = p.x; // se calcula abajo y se mezcla
      g._k = k;
    } else g._k = 1;
    // Plano medio frontal de cuerpo entero desde delante (hacia donde mira, el público en z=14),
    // eligiendo una sola vez el ángulo sin otros bailarines ni postes delante, y siguiéndolo suave.
    if (!g.cam || g.camFor !== g.dancer || (g.t - (g.camT || 0) > 1.2 && g.cam.score > 3)) {
      g.cam = this._chooseFrontCam(g.dancer);
      g.camFor = g.dancer;
      g.camT = g.t;
    }
    const dd = g.cam.dd;
    const drift = Math.sin(g.t * 0.3) * 0.22;
    g.pos.set(
      p.x + g.cam.dx * dd + g.cam.dz * drift,
      4.15 + sc * 0.6,
      p.z + g.cam.dz * dd - g.cam.dx * drift
    );
    g.look.set(p.x, p.y + 1.5 * sc, p.z);
    if (g.screenPhase && g._k < 1) {
      const lp = this._ledWorldPos();
      const drift = Math.sin(g.t * 0.35) * 0.18;
      const k = g._k;
      const cx = g.pos.x, cy = g.pos.y, cz = g.pos.z;
      const lx = g.look.x, ly = g.look.y, lz = g.look.z;
      g.pos.set(0.9 + drift + (cx - 0.9 - drift) * k, lp.y + 1.9 + (cy - lp.y - 1.9) * k, lp.z + 15.2 + (cz - lp.z - 15.2) * k);
      g.look.set(lp.x + (lx - lp.x) * k, lp.y - 0.55 + (ly - lp.y + 0.55) * k, lp.z + (lz - lp.z) * k);
    }
  }

  _chooseFrontCam(d) {
    const p = d.root.position;
    const sc = Math.max(1, d.curScale || 1);
    let bx = -p.x, bz = 14 - p.z;
    const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl;
    const scene = this.arena.scene || (this.arena.root && this.arena.root.parent);
    let best = null;
    for (const dd0 of [8.6, 7.8, 9.4]) {
      const dd = dd0 + (sc - 1) * 2.4;
      for (const deg of [0, -14, 14, -28, 28, -42, 42]) {
        const a = deg * Math.PI / 180;
        const dx = bx * Math.cos(a) + bz * Math.sin(a);
        const dz = -bx * Math.sin(a) + bz * Math.cos(a);
        const cx = p.x + dx * dd, cz = p.z + dz * dd;
        const cy = 2.9 + sc * 0.8;
        let score = Math.abs(deg) * 0.03 + Math.abs(dd0 - 8.6) * 0.2;
        if (cz > 10.0 && cx < 1.5) score += 4;
        if (Math.hypot(cx, cz) > 17.5) score += 3;
        for (const o of this.dancers) {
          if (o === d || o.state === 'sucked') continue;
          const vx = cx - p.x, vz = cz - p.z;
          const len = Math.hypot(vx, vz) || 1;
          const ux = vx / len, uz = vz / len;
          const ox = o.root.position.x - p.x, oz = o.root.position.z - p.z;
          const along = ox * ux + oz * uz;
          const lat = Math.abs(ox * uz - oz * ux);
          const osc = Math.max(1, o.curScale || 1);
          if (Math.hypot(o.root.position.x - cx, o.root.position.z - cz) < 2.6 * osc) score += 8;
          if (along > 0.4 && along < len + 1.2 && lat < 1.35 * osc) score += 5;
          else if (along > 0.4 && along < len + 0.6 && lat < 2.1 * osc) score += 1.5;
        }
        if (scene) {
          const rc = DancerManager._rc || (DancerManager._rc = new THREE.Raycaster());
          const from = new THREE.Vector3(cx, cy, cz);
          for (const hy of [p.y + 1.25 * sc, p.y + 1.95 * sc]) {
            const dir = new THREE.Vector3(p.x - cx, hy - cy, p.z - cz);
            const dist = dir.length();
            rc.set(from, dir.normalize());
            rc.near = 0.15; rc.far = dist - 0.55;
            let hits = [];
              rc.camera = this.camera;
              try { hits = rc.intersectObject(scene, true); } catch (e) { hits = []; }
            for (const h of hits) {
              if (!h.object.visible || h.point.y < 0.25) continue;
              let o = h.object, mine = false;
              while (o) { if (o === d.root) { mine = true; break; } o = o.parent; }
              if (mine) continue;
              score += 6;
              break;
            }
          }
        }
        if (!best || score < best.score) best = { score, dx, dz, dd };
      }
    }
    return best;
  }
  triggerTapTapParty() {
    if (this.tornadoState.active) return;
    const pts = [[0, 0], [-4.5, -3], [4.5, -3], [-4.5, 3.5], [4.5, 3.5]];
    for (const [x, z] of pts) {
      this._burst(x, 3.4, z, 22, { color: CONFETTI_COLS, speed: 7.5, size: 0.42, life: 1.5, shape: 1, up: 5.5 });
    }
    this.rings.spawn(0, 0, 0.8, 10.5, 0xff8fe0, 1.1, 0.95, 0.16);
    const moves = ['backflip', 'superjump', 'spin'];
    const mv = moves[Math.floor(Math.random() * moves.length)];
    for (const d of this.dancers) {
      if (d.state === 'dance') this.triggerTrick(d, mv, { zoom: false, big: false });
    }
    this.onEventBanner(this.theme?.miniEvents?.tapTapParty || '🎉 ¡FIESTA TAP TAP! ¡TODOS A SALTAR!', '#ff8fe0', 3.4);
  }

  startMiniEvent(forceType = null) {
    if (this.tornadoState.active || this.dancers.length < 2) return null;
    const types = ['danceoff', 'conga', 'spotlight', 'freeze'];
    const type = forceType && types.includes(forceType) ? forceType : types[this._miniIdx++ % types.length];
    const pool = this.dancers.filter(d => d.state === 'dance');
    if (!pool.length) return null;

    let targets = [];
    let banner = '';
    let accent = '#ffd23f';
    const meCfg = this.theme?.miniEvents;
    if (type === 'danceoff') {
      const a = pool[Math.floor(Math.random() * pool.length)];
      const b = pool.find(x => x !== a) || a;
      targets = [a, b];
      const info = meCfg ? meCfg.danceoff(a.user, b.user) : { banner: `⚔️ ¡DUELO! ${a.user} vs ${b.user}`, accent: '#ff9b42' };
      banner = info.banner; accent = info.accent;
      this.rings.spawn(0, 0, 0.5, 5.2, 0xff9b42, 1.0, 0.95, 0.16);
    } else if (type === 'conga') {
      targets = pool.slice(0, 24);
      const info = meCfg ? meCfg.conga() : { banner: '🚂 ¡TREN DE LA CONGA! ¡TODOS EN FILA!', accent: '#3fe0b0' };
      banner = info.banner; accent = info.accent;
      this.arena.setWave?.(true);
    } else if (type === 'spotlight') {
      const star = pool[Math.floor(Math.random() * pool.length)];
      targets = [star];
      const info = meCfg ? meCfg.spotlight(star.user) : { banner: `🔦 ¡FOCO EN ${star.user.toUpperCase()}!`, accent: '#ffd23f' };
      banner = info.banner; accent = info.accent;
      this.triggerTrick(star, 'vippose', { zoom: false, big: true });
    } else if (type === 'freeze') {
      targets = pool;
      const info = meCfg ? meCfg.freeze() : { banner: '🧊 ¡ESTATUAS DISCO! ¡QUIETOS EN 3, 2, 1...!', accent: '#7ff5ff' };
      banner = info.banner; accent = info.accent;
    }

    this.miniEvent = { type, t: 0, dur: 9.0, targets, freezeBurstDone: false };
    this.onEventBanner(banner, accent, 4.2);

    if ((type === 'spotlight' || type === 'danceoff') && !this.cine && !this.giftCine) {
      this.miniCine = {
        type,
        targets,
        t: 0,
        dur: 3.6,
        blend: 0,
        pos: new THREE.Vector3(),
        look: new THREE.Vector3(),
        ending: false
      };
    }
    return this.miniEvent;
  }

  _updateMiniEvent(dt, t) {
    const me = this.miniEvent;
    if (me) {
      me.t += dt;
      if (this.tornadoState.active || me.t >= me.dur) {
        if (me.type === 'conga') this.arena.setWave?.(false);
        this.miniEvent = null;
        this.spotBeam.visible = false;
      } else if (me.type === 'spotlight') {
        const star = me.targets[0];
        if (star && this.dancers.includes(star) && star.state !== 'sucked') {
          this.spotBeam.visible = true;
          this.spotBeam.position.set(star.root.position.x, 0.05, star.root.position.z);
          this.spotBeam.rotation.y = t * 0.8;
          if (Math.random() < dt * 7) {
            this.parts.emit({ x: star.root.position.x + (Math.random() - 0.5) * 1.4, y: 2.5 + Math.random() * 2, z: star.root.position.z + (Math.random() - 0.5) * 1.4, vy: -0.8, life: 0.75, size: 0.28, color: 0xffd23f, shape: 1, g: 0.4 });
          }
        } else {
          this.spotBeam.visible = false;
        }
      } else if (me.type === 'freeze') {
        if (me.t >= 6.0 && !me.freezeBurstDone) {
          me.freezeBurstDone = true;
          this.onEventBanner(this.theme?.miniEvents?.freezeEnd || '💥 ¡A BAILAR OTRA VEZ!', '#7ff5ff', 2.2);
          this._burst(0, 3.2, 0, 42, { color: CONFETTI_COLS, speed: 8.5, size: 0.42, life: 1.3, shape: 1, up: 5.5 });
          this.rings.spawn(0, 0, 0.6, 9.5, 0x7ff5ff, 0.9, 0.95, 0.16);
          for (const d of this.dancers) if (d.state === 'dance') d.hopBoost = 1.6;
        }
      } else if (me.type === 'danceoff') {
        if (Math.random() < dt * 5) {
          this._burst(0, 2.2, 0, 3, { color: [0xff9b42, 0xffd23f, 0xff5c93], speed: 4.5, size: 0.3, life: 0.9, shape: 1, up: 3.5 });
        }
      }
    } else {
      this.spotBeam.visible = false;
    }

    const mc = this.miniCine;
    if (!mc) return;
    mc.t += dt;
    if (this.tornadoState.active || this.cine || this.giftCine || mc.t >= mc.dur) mc.ending = true;
    const tgt = mc.ending ? 0 : 1;
    mc.blend += (tgt - mc.blend) * Math.min(1, dt * (mc.ending ? 1.5 : 1.8));
    if (mc.ending && mc.blend < 0.02) { this.miniCine = null; return; }
    if (mc.type === 'spotlight' && mc.targets[0] && this.dancers.includes(mc.targets[0])) {
      const p = mc.targets[0].root.position;
      mc.pos.set(p.x - p.x * 0.12 + Math.sin(mc.t * 0.3) * 0.3, 3.6, p.z + 7.8);
      mc.look.set(p.x, 1.4, p.z);
    } else {
      mc.pos.set(Math.sin(mc.t * 0.25) * 1.2, 6.2, 19.5);
      mc.look.set(0, 1.4, -1.0);
    }
  }

  _updateCine(dt) {
    // arrancar siguiente plano si hay entradas pendientes
    if (!this.cine && this.entranceQueue.length) {
      const group = [];
      while (this.entranceQueue.length && group.length < 3) {
        const d = this.entranceQueue.shift();
        if (this.dancers.includes(d)) group.push(d);
      }
      if (group.length) this.cine = { targets: group, t: 0, blend: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), hold: 0, screenPhase: !!this._ledWorldPos() };
    }
    const c = this.cine;
    if (!c) return;
    c.t += dt;
    c.targets = c.targets.filter(d => this.dancers.includes(d) && d.state !== 'sucked');
    if (!c.targets.length || this.tornadoState.active) { c.ending = true; }
    const stillEntering = c.targets.some(d => d.state === 'enter');
    if (!stillEntering) c.hold += dt;
    if (c.hold > 0.7) c.ending = true;
    const target = c.ending ? 0 : 1;
    c.blend += (target - c.blend) * Math.min(1, dt * (c.ending ? 1.5 : 1.8));
    if (c.ending && c.blend < 0.02) { this.cine = null; return; }

    // encuadre: centro de los protagonistas, cámara delante (lado de la cámara) y algo elevada
    const look = c.look.set(0, 0, 0);
    for (const d of c.targets) look.add(d.root.position);
    look.multiplyScalar(1 / Math.max(1, c.targets.length));
    look.y += 1.1;
    const spread = c.targets.length > 1 ? 1.8 : 0;
    // dirección desde el centro de la pista hacia el protagonista; cámara al otro lado (dentro de la pista)
    const ed = this.arena.detail.entranceDir;
    const tx = -ed.z, tz = ed.x;
    // cámara dentro de la pista, desplazada a un lado para no quedar detrás de un poste de la puerta
    // cámara fuera, de lado, para ver la cola y la puerta sin un poste delante
    // plano limpio: elevado, desde dentro de la pista, mirando puerta + portero + quien entra
    // plano desde fuera, de frente al portero, para ver cara, gafas, valla y a quien entra
    const gp = this.arena.detail.gatePos;
    look.copy(gp);
    if (this.arena.detail.bouncer) look.lerp(this.arena.detail.bouncer.group.position, 0.45);
    look.y = 1.7;
    c.pos.set(-11.6, 5.3, 20.6);
    look.set(-6.0, 1.75, 11.6);
    if (c.screenPhase) {
      const lp = this._ledWorldPos();
      const k = smooth01((c.t - 1.7) / 1.35);
      if (k < 1) {
        const drift = Math.sin(c.t * 0.35) * 0.18;
        const cx = c.pos.x, cy = c.pos.y, cz = c.pos.z, lx = look.x, ly = look.y, lz = look.z;
        c.pos.set(0.9 + drift + (cx - 0.9 - drift) * k, lp.y + 1.9 + (cy - lp.y - 1.9) * k, lp.z + 15.2 + (cz - lp.z - 15.2) * k);
        look.set(lp.x + (lx - lp.x) * k, lp.y - 0.55 + (ly - lp.y + 0.55) * k, lp.z + (lz - lp.z) * k);
      }
    }
  }

  // ---- ACCIONES DE REGALOS ----

  applyGold(user) {
    const { dancer } = this.spawnOrGet(user);
    if (!dancer.isGold) {
      dancer.isGold = true;
      dancer.model.traverse((o) => {
        if (o.isMesh && o.material && !o.material.transparent) {
          o.material = goldMat;
        }
      });
      const crown = makeCrown();
      crown.position.y = dancer.kind === 'tornado' ? (dancer.model.userData.h || 1.45) + 0.18 : 1.95;
      dancer.model.add(crown);
      dancer.crown = crown;
    }
    dancer.hopBoost = 1.4;
    if (dancer.tag) dancer.tag.el.classList.add('gold');
    const p = dancer.root.position;
    this._burst(p.x, 1.8, p.z, 36, { color: [0xffd23f, 0xfff3a8, 0xffffff], speed: 7, size: 0.42, life: 1.3, shape: 1, up: 4.5 });
    this.rings.spawn(p.x, p.z, 0.5, 3.4, 0xffd23f, 0.85, 0.95, 0.15);
    return dancer;
  }

  applyGiant(user) {
    const { dancer } = this.spawnOrGet(user);
    dancer.giftScale = 2.15;
    dancer.targetScale = Math.max(dancer.targetScale || 1, 2.15);
    dancer.hopBoost = 1.6;
    const p = dancer.root.position;
    this._burst(p.x, 2.2, p.z, 40, { color: [0xff9b42, 0xffd23f, 0xff5c93], speed: 8.5, size: 0.48, life: 1.4, shape: 1, up: 5 });
    this.rings.spawn(p.x, p.z, 0.8, 5.2, 0xff9b42, 0.9, 0.95, 0.16);
    return dancer;
  }

  applyManteo(user) {
    const { dancer } = this.spawnOrGet(user);
    if (this.tornadoState.active) return dancer;
    dancer.state = 'manteo';
    dancer.stateT = 0;
    const p = dancer.root.position;
    this._burst(p.x, 2.0, p.z, 32, { color: CONFETTI_COLS, speed: 7.5, size: 0.4, life: 1.3, shape: 1, up: 6 });
    this.rings.spawn(p.x, p.z, 0.5, 3.6, 0x3fe0b0, 0.75, 0.9, 0.15);
    return dancer;
  }

  applySing(user) {
    const { dancer } = this.spawnOrGet(user);
    if (this.tornadoState.active) return dancer;
    if (this.singer && this.singer !== dancer) {
      this.singer.state = 'dance';
    }
    this.singer = dancer;
    this.singTimer = 14;
    dancer.state = 'sing';
    dancer.stateT = 0;
    this.arena.setSing(true);
    this._burst(0, 3.2, -9.2, 35, { color: [0x7ff5ff, 0xff8fe0, 0xffd23f], speed: 6.5, size: 0.42, life: 1.4, shape: 1, up: 4.5 });
    return dancer;
  }

  applyBand(user) {
    this.spawnOrGet(user);
    this.bandTimer = 20;
    this.arena.setBand(true);
    for (const bm of this.bandMembers) bm.g.visible = true;
    this._burst(0, 4.0, -10.4, 55, { color: CONFETTI_COLS, speed: 9.5, size: 0.48, life: 1.6, shape: 1, up: 5.5 });
    this.rings.spawn(0, -10.4, 1.0, 7.5, 0xc57aff, 1.0, 0.95, 1.5);
  }

  applyWedding(user) {
    const { dancer } = this.spawnOrGet(user);
    if (this.tornadoState.active) return dancer;
    // Busca pareja en la pista (o crea un acompañante)
    let partner = this.dancers.find(d => d !== dancer && d.state === 'dance');
    if (!partner) {
      partner = this.spawnOrGet('Amor_' + (10 + Math.floor(Math.random() * 89))).dancer;
    }
    if (this.weddingPair) {
      for (const old of this.weddingPair) {
        old.state = 'dance';
        if (old.wedHat) { old.model.remove(old.wedHat); old.wedHat = null; }
      }
    }
    this.weddingPair = [dancer, partner];
    this.weddingTimer = 16;
    dancer.state = 'wedding'; dancer.stateT = 0;
    partner.state = 'wedding'; partner.stateT = 0;

    [dancer, partner].forEach((d, idx) => {
      if (d.wedHat) d.model.remove(d.wedHat);
      const hat = makeWeddingHat(idx === 0);
      hat.position.y = d.kind === 'tornado' ? (d.model.userData.h || 1.45) + 0.14 : 1.88;
      d.model.add(hat);
      d.wedHat = hat;
    });

    this.arena.setWedding(true);
    this._burst(0, 3.0, 0, 65, { color: [0xff5c93, 0xff8fe0, 0xffffff, 0xffd23f], speed: 9, size: 0.5, life: 1.7, shape: 1, up: 6 });
    this.rings.spawn(0, 0, 0.6, 7.0, 0xff8fe0, 1.1, 0.95, 0.18);
    return dancer;
  }

  showComment(user, text) {
    const key = user.toLowerCase();
    const d = this.byUser.get(key) || (this.dancers.length ? this.dancers[Math.floor(Math.random() * this.dancers.length)] : null);
    if (!d || !d.tag) return;
    d.tag.bubble.textContent = text;
    d.tag.bubble.classList.add('show');
    d.bubbleTimer = 4.2;
  }

  burstLikes(count = 5) {
    const n = Math.min(25, 4 + count);
    this._burst((Math.random() - 0.5) * 10, 1.5, (Math.random() - 0.5) * 10, n, {
      color: [0xff5c93, 0xff8fe0, 0xffd23f], speed: 5, size: 0.38, life: 1.2, shape: 1, up: 5.5, g: 3
    });
  }

  // ---- EL TORNADO GIGANTE DE TORNADO LIMPIEZA ----

  ensureDancer(user) {
    const key = String(user).toLowerCase();
    if (this.byUser.has(key)) return this.byUser.get(key);
    const res = this.spawnOrGet(user);
    return res && res.dancer ? res.dancer : this.byUser.get(key);
  }

  crownChampion(user, rounds) {
    const d = this.ensureDancer(user);
    if (!d) return null;
    if (d.state === 'enter') { d.state = 'dance'; }
    d.isChampion = true;
    d.champRounds = rounds;
    if (!d.crown) {
      const crown = makeCrown();
      crown.position.y = d.kind === 'tornado' ? (d.model.userData.h || 1.45) + 0.22 : 2.02;
      d.model.add(crown);
      d.crown = crown;
    }
    const base = d.giftScale || 1;
    const grow = Math.min(3.8, base + rounds * 0.58);
    d.targetScale = grow;
    d.popT = 0.55;
    d.hopBoost = 1.6;
    if (d.tag) {
      d.tag.el.classList.add('champ');
      d.tag.el.classList.remove('saved-hint');
      let badge = d.tag.el.querySelector('.tag-crown');
      if (!badge) {
        badge = document.createElement('div');
        badge.className = 'tag-crown';
        d.tag.el.appendChild(badge);
      }
      badge.textContent = '👑 REY/REINA DE LA PISTA · CRECE x' + rounds;
    }
    this._burst(d.root.position.x, 1.8, d.root.position.z, 42, { color: [0xffd23f, 0xfff3a8, 0xffffff, 0xff8fe0], speed: 7, size: 0.42, life: 1.3, shape: 1, up: 4.5 });
    this.rings.spawn(d.root.position.x, d.root.position.z, 0.6, 4.2, 0xffd23f, 0.9, 0.95, 0.16);
    return d;
  }

  clearChampionMarks(exceptKey = null) {
    for (const d of this.dancers) {
      if (exceptKey && d.key === exceptKey) continue;
      if (!d.isChampion) continue;
      d.isChampion = false;
      d.champRounds = 0;
      if (d.crown && !d.isGold) { d.model.remove(d.crown); d.crown = null; }
      if (d.tag) {
        d.tag.el.classList.remove('champ');
        const badge = d.tag.el.querySelector('.tag-crown');
        if (badge) badge.remove();
      }
      d.giftScale = 1;
      if (!d.isGold) d.targetScale = 1;
      else d.targetScale = 1;
    }
  }

  setSavedHint(user) {
    const key = user ? String(user).toLowerCase() : null;
    for (const d of this.dancers) {
      if (!d.tag) continue;
      const on = key && d.key === key;
      d.tag.el.classList.toggle('saved-hint', !!on);
      let hint = d.tag.el.querySelector('.tag-save');
      if (on) {
        if (!hint) {
          hint = document.createElement('div');
          hint.className = 'tag-save';
          d.tag.el.insertBefore(hint, d.tag.el.firstChild);
        }
        hint.textContent = '⬇ ¡Este se salva!';
      } else if (hint) hint.remove();
    }
  }

  triggerTornado(survivorUser = null) {
    if (this.tornadoState.active) return false;
    this.survivorKey = survivorUser ? String(survivorUser).toLowerCase() : null;
    this.tornadoState = { active: true, t: 0, dur: 7.5, x: 0, z: -1, R: 1.8 };
    this.tornado.group.visible = true;
    this.tornado.ring.visible = true;
    this.tornado.glow.visible = true;
    this.tornado.bits.visible = true;
    this.tornado.setAlpha(1);

    // Finaliza eventos activos
    this.bandTimer = 0; this.arena.setBand(false);
    for (const bm of this.bandMembers) bm.g.visible = false;
    this.weddingTimer = 0; this.arena.setWedding(false); this.weddingPair = null;
    this.singTimer = 0; this.arena.setSing(false); this.singer = null;

    this.entranceQueue.length = 0;
    for (const d of this.dancers) {
      if (this.survivorKey && d.key === this.survivorKey) {
        d.state = 'dance';
        d.saved = true;
        continue;
      }
      d.saved = false;
      d.state = 'sucked';
      d.stateT = 0;
      d.suckAngle = Math.atan2(d.root.position.z, d.root.position.x);
      d.suckR = Math.hypot(d.root.position.x, d.root.position.z);
      d.suckH = d.root.position.y;
      d.suckSpeed = 3.8 + Math.random() * 3.2;
      d.suckDelay = Math.random() * 1.1;
    }
    return true;
  }

  _animTornadoChar(model, t, phase, excited = false) {
    const ud = model.userData;
    if (!ud) return;
    const spd = excited ? 11 : 6.8;
    const s = Math.sin(t * spd + phase);
    const c = Math.cos(t * spd + phase);
    if (ud.head) {
      ud.head.rotation.z = s * 0.14;
      ud.head.rotation.x = Math.abs(c) * 0.1;
    }
    if (ud.arms) {
      const a0 = ud.arms0 || 2.3;
      if (ud.arms[0]) ud.arms[0].rotation.z = a0 * 0.35 + s * 0.55;
      if (ud.arms[1]) ud.arms[1].rotation.z = -a0 * 0.35 + s * 0.55;
    }
    if (ud.legs) {
      if (ud.legs[0]) ud.legs[0].rotation.x = s * 0.45;
      if (ud.legs[1]) ud.legs[1].rotation.x = -s * 0.45;
    }
  }

  // Movimiento con inercia: la velocidad se amortigua hacia el destino (sin tirones) + separación suave
  _steer(d, tx, tz, dt, omega = 3.2) {
    if (d.vx == null) { d.vx = 0; d.vz = 0; }
    let rx = 0, rz = 0;
    const sd = Math.max(1, d.curScale || 1);
    for (const o of this.dancers) {
      if (o === d || o.state === 'sucked' || o.state === 'enter') continue;
      const dx = d.root.position.x - o.root.position.x;
      const dz = d.root.position.z - o.root.position.z;
      const dist = Math.hypot(dx, dz);
      const md = 0.78 * (sd + Math.max(1, o.curScale || 1));
      if (dist < md && dist > 1e-3) {
        const f = (md - dist) / md;
        rx += (dx / dist) * f * 1.6;
        rz += (dz / dist) * f * 1.6;
      }
    }
    let wantVx = (tx - d.root.position.x) * omega + rx;
    let wantVz = (tz - d.root.position.z) * omega + rz;
    const sp = Math.hypot(wantVx, wantVz);
    if (sp > 5.5) { wantVx *= 5.5 / sp; wantVz *= 5.5 / sp; }
    const k = 1 - Math.exp(-5.0 * dt);
    d.vx += (wantVx - d.vx) * k;
    d.vz += (wantVz - d.vz) * k;
    d.root.position.x += d.vx * dt;
    d.root.position.z += d.vz * dt;
  }

  _updateWaiting(dt, t) {
    if (!this.queueSlots) return;
    const rectW = this.tagsContainer.clientWidth || 1080;
    const rectH = this.tagsContainer.clientHeight || 1920;
    for (const w of this.waiting) {
      const list = w.zone === 'outside' ? this.outsideSlots : this.queueSlots;
      const slot = list[Math.min(w.slot, list.length - 1)];
      const ddx = slot.x - w.root.position.x, ddz = slot.z - w.root.position.z;
      const kw = 1 - Math.exp(-2.6 * dt);
      w.root.position.x += ddx * kw;
      w.root.position.z += ddz * kw;
      const moving = Math.hypot(ddx, ddz) > 0.08;
      const baseY = slot.y || 0;
      // fuera de la valla: saltitos, saludos e intentos de asomarse, por turnos
      let hop = 0, tilt = 0, lean = 0;
      if (w.zone === 'outside') {
        const cyc = (t * 0.23 + w.phase) % 3;
        if (cyc < 1) hop = Math.abs(Math.sin(t * 6.5 + w.phase)) * 0.42;
        else if (cyc < 2) { hop = Math.abs(Math.sin(t * 3.2 + w.phase)) * 0.12; tilt = Math.sin(t * 7 + w.phase) * 0.12; }
        else { lean = 0.16 + Math.sin(t * 2.4 + w.phase) * 0.06; hop = Math.abs(Math.sin(t * 2.4 + w.phase)) * 0.06; }
      } else {
        hop = moving ? Math.abs(Math.sin(t * 8 + w.phase)) * 0.14 : Math.abs(Math.sin(t * 2.2 + w.phase)) * 0.05;
      }
      if (w.hopJoin > 0) { w.hopJoin = Math.max(0, w.hopJoin - dt * 0.9); hop += Math.sin((1 - w.hopJoin) * Math.PI) * 0.5; }
      w.root.position.y = baseY + (moving && w.zone === 'outside' ? Math.abs(Math.sin(t * 8 + w.phase)) * 0.14 : hop);
      let wantYaw;
      if (w.zone === 'outside') wantYaw = Math.atan2(-w.root.position.x, -w.root.position.z) + Math.sin(t * 0.8 + w.phase) * 0.18;
      else {
        const gpw = this.arena.detail.gatePos;
        wantYaw = Math.atan2(gpw.x - w.root.position.x, gpw.z - w.root.position.z) + Math.sin(t * 0.9 + w.phase) * 0.25;
      }
      w.root.rotation.y = dampAngle(w.root.rotation.y, wantYaw, 4.5, dt);
      w.root.rotation.z = tilt || Math.sin(t * 2.2 + w.phase) * 0.05;
      w.root.rotation.x = lean;
      const cineOnHide = this.cine && this.cine.blend > 0.22;
      w.root.visible = w.zone === 'outside' ? true : !cineOnHide;
      const sc = w.baseScale * Math.min(1, w.root.scale.x / w.baseScale + dt * 2);
      w.root.scale.setScalar(sc);
      if (w.kind === 'tornado') this._animTornadoChar(w.model, t * 0.6, w.phase, false);
      else animCharacter(w.model, t * 0.8 + w.phase, 0.6, '', 0.2);
      if (w.tag) {
        this._proj.set(w.root.position.x, w.root.position.y + w.headOffset * w.baseScale / Math.max(0.01, w.baseScale) + 0.3, w.root.position.z);
        this._proj.project(this.camera);
        if (this._proj.z > 1) w.tag.el.style.opacity = '0';
        else {
          const sx = (this._proj.x * 0.5 + 0.5) * rectW;
          const sy = (-this._proj.y * 0.5 + 0.5) * rectH;
          const cineOn = this.cine && this.cine.blend > 0.25;
          w.tag.el.style.opacity = cineOn ? '0' : '0.92';
          w.tag.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      }
    }
  }

  update(dt, t) {
    dt = Math.min(0.05, Math.max(0.0005, dt || 0.016));
    this.parts.update(dt);
    this.rings.update(dt);
    this._updateCine(dt);
    this._updateGiftCine(dt);
    this._updateMiniEvent(dt, t);
    const bncLook = this.arena.detail && this.arena.detail.bouncer;
    if (bncLook) {
      const entering = this.dancers.find(x => x.state === 'enter');
      bncLook.lookTarget = entering ? entering.root.position : null;
      if (bncLook.consumeBurst && bncLook.consumeBurst()) {
        const bp = bncLook.group.position;
        this._burst(bp.x, 2.4, bp.z, 22, { color: [0xffd23f, 0xfff3a8, 0xff4fa3, 0xffffff], speed: 6, size: 0.32, life: 0.9, shape: 1, up: 3.2 });
      }
    }
    this._updateWaiting(dt, t);

    // Temporizadores de Banda, Boda y Cantante
    if (this.bandTimer > 0) {
      this.bandTimer -= dt;
      for (const bm of this.bandMembers) {
        bm.g.position.y = bm.baseY + Math.abs(Math.sin(t * 7.5 + bm.phase)) * 0.38;
        bm.g.rotation.y = Math.sin(t * 2.4 + bm.phase) * 0.32;
        if (bm.kind === 'tornado') this._animTornadoChar(bm.model, t, bm.phase, true);
        else animCharacter(bm.model, t * 1.4 + bm.phase, 1, 'happy', 1);
      }
      if (this.bandTimer <= 0) {
        this.arena.setBand(false);
        for (const bm of this.bandMembers) bm.g.visible = false;
      }
    }

    if (this.singTimer > 0) {
      this.singTimer -= dt;
      if (Math.random() < dt * 5) {
        this._burst(0, 3.4, -9.2, 2, { color: [0x7ff5ff, 0xffd23f, 0xff8fe0], speed: 3.2, size: 0.32, life: 1.0, shape: 1, up: 3.5, g: 1 });
      }
      if (this.singTimer <= 0 && this.singer) {
        this.singer.state = 'dance';
        this.singer = null;
        this.arena.setSing(false);
      }
    }

    if (this.weddingTimer > 0) {
      this.weddingTimer -= dt;
      if (Math.random() < dt * 6) {
        this._burst((Math.random() - 0.5) * 3, 2.5, (Math.random() - 0.5) * 2, 3, { color: [0xff5c93, 0xff8fe0, 0xffffff], speed: 3.5, size: 0.34, life: 1.1, shape: 1, up: 4, g: 2 });
      }
      if (this.weddingTimer <= 0 && this.weddingPair) {
        for (const d of this.weddingPair) {
          d.state = 'dance';
          if (d.wedHat) { d.model.remove(d.wedHat); d.wedHat = null; }
        }
        this.weddingPair = null;
        this.arena.setWedding(false);
      }
    }

    // Actualización del Tornado gigante
    const ts = this.tornadoState;
    if (ts.active) {
      ts.t += dt;
      const u = ts.t / ts.dur;
      // Trayectoria espiral barriendo toda la pista y saliendo
      if (u < 0.14) {
        const k = u / 0.14;
        ts.x = -4 * (1 - k);
        ts.z = -1 * (1 - k);
        ts.R = 1.6 + k * 4.2;
      } else if (u < 0.84) {
        const k = (u - 0.14) / 0.70;
        const ang = k * Math.PI * 3.5;
        const rad = 4.0 * Math.sin(k * Math.PI);
        ts.x = Math.cos(ang) * rad;
        ts.z = Math.sin(ang) * rad;
        ts.R = 5.8 + Math.sin(k * Math.PI * 4) * 0.65;
      } else {
        const k = Math.min(1, (u - 0.82) / 0.18);
        ts.x = k * 18;
        ts.z = -k * 6;
        ts.R = 5.2 * (1 - k * 0.92);
      }
      this.tornado.update(t * 2.2, ts.R, ts.x, 0, ts.z, { x: Math.sin(t * 2.2) * 0.08, z: Math.cos(t * 1.9) * 0.08 }, 1 + Math.sin(t * 6) * 0.05);
      if (Math.random() < dt * 28) {
        this._burst(ts.x, 1.5 + Math.random() * 5, ts.z, 3, { color: CONFETTI_COLS, speed: 7, size: 0.35, life: 0.9, shape: 1, up: 6, g: 2 });
      }
      if (u >= 1) {
        ts.active = false;
        this.tornado.group.visible = false;
        this.tornado.ring.visible = false;
        this.tornado.glow.visible = false;
        this.tornado.bits.visible = false;
        // Vacía a todos menos al que se salva
        for (let i = this.dancers.length - 1; i >= 0; i--) {
          const dd = this.dancers[i];
          if (this.survivorKey && dd.key === this.survivorKey) continue;
          this._removeDancer(dd);
        }
        const saved = this.survivorKey ? this.byUser.get(this.survivorKey) : null;
        if (saved) {
          saved.state = 'dance';
          saved.saved = true;
          saved.root.position.y = 0;
          saved.radius = 1.6;
          saved.angle = Math.PI * 0.5;
          saved.root.position.x = 0;
          saved.root.position.z = 1.6;
        }
      }
    }

    // Actualización de cada bailarín + proyección de etiqueta 2D
    const toRemove = [];
    const rectW = this.tagsContainer.clientWidth || 1080;
    const rectH = this.tagsContainer.clientHeight || 1920;

    for (const d of this.dancers) {
      d.curScale += (d.targetScale - d.curScale) * Math.min(1, dt * 4.2);
      let pop = 1;
      if (d.popT > 0) {
        d.popT = Math.max(0, d.popT - dt);
        pop = 1 + Math.sin((1 - d.popT / 0.55) * Math.PI) * 0.18;
      }
      const sc = d.baseScale * d.curScale * pop;
      d.root.scale.setScalar(sc);
      d.hopBoost = Math.max(0, d.hopBoost - dt * 1.8);

      if (d.state === 'enter') {
        d.stateT += dt;
        let u = Math.min(1, d.stateT / d.enterDur);
        const bnc = this.arena.detail && this.arena.detail.bouncer;
        if (bnc && d.path && d.path.length >= 4) {
          if (d.gateU == null) {
            let a = 0;
            const gpG = this.arena.detail.gatePos;
            let gi = 1, bd = Infinity;
            for (let k = 1; k < d.path.length - 1; k++) { const dd = Math.hypot(d.path[k].x - gpG.x, d.path[k].z - gpG.z); if (dd < bd) { bd = dd; gi = k; } }
            for (let k = 1; k <= gi; k++) a += d.path[k].distanceTo(d.path[k - 1]);
            d.gateU = d.pathLen > 0 ? a / d.pathLen : 0.35;
          }
          const eNow = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          if (!d.gateCleared && eNow >= d.gateU - 0.01) {
            if (this.gateBusy !== d && !this.gateBusy) {
              this.gateBusy = d;
              bnc.requestAdmit();
            }
            if (this.gateBusy === d && bnc.isOpen()) d.gateCleared = true;
            else {
              d.stateT = Math.max(0, d.stateT - dt);
              u = Math.min(1, d.stateT / d.enterDur);
              d.root.rotation.y += 0; 
            }
          }
          if (d.gateCleared && !d.gatePassed && eNow > Math.min(0.92, d.gateU + 0.2)) {
            d.gatePassed = true;
            bnc.closeGate();
            if (this.gateBusy === d) this.gateBusy = null;
          }
        }
        const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        const prev = this._tmpA.copy(d.root.position);
        this._pathPoint(d.path, e, this._tmpB);
        const dx = this._tmpB.x - prev.x, dz = this._tmpB.z - prev.z;
        const gy = (d.fromOutsideY || 0) * (1 - smooth01(e / 0.45));
        d.root.position.set(this._tmpB.x, gy + Math.abs(Math.sin(d.stateT * 9 + d.phase)) * 0.16, this._tmpB.z);
        if (dx * dx + dz * dz > 1e-6) {
          const want = Math.atan2(dx, dz);
          let diff = want - d.root.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          d.root.rotation.y += diff * Math.min(1, dt * 8);
        }
        d.root.rotation.z = Math.sin(d.stateT * 9 + d.phase) * 0.06;
        if (u >= 1) {
          d.state = 'dance';
          d.hopBoost = 1.2;
          if (d.tag) d.tag.el.classList.remove('donor');
          this._burst(d.root.position.x, 1.4, d.root.position.z, 20, { color: CONFETTI_COLS, speed: 6, size: 0.34, life: 1.0, shape: 1, up: 4 });
        }
      } else if (d.state === 'sucked') {
        d.stateT += dt;
        const activeT = Math.max(0, d.stateT - d.suckDelay);
        if (activeT <= 0) {
          // Temblando de susto antes de ser absorbido
          d.root.position.y = Math.abs(Math.sin(t * 18 + d.phase)) * 0.35;
          d.root.rotation.y += dt * 4;
        } else {
          // Espiral ascendente hacia el embudo del tornado
          d.suckAngle += dt * (d.suckSpeed + activeT * 2.4);
          const pull = Math.min(1, activeT * 0.65);
          const targetR = 1.4 + (d.suckH * 0.32);
          d.suckR += (targetR - d.suckR) * Math.min(1, dt * 3.5);
          d.suckH += dt * (3.6 + activeT * 4.5);
          d.root.position.set(
            ts.x + Math.cos(d.suckAngle) * d.suckR * (1 - pull * 0.25),
            d.suckH,
            ts.z + Math.sin(d.suckAngle) * d.suckR * (1 - pull * 0.25)
          );
          d.root.rotation.y += dt * 12;
          d.root.rotation.z = Math.sin(t * 14 + d.phase) * 0.65;
          if (d.suckH > 23) toRemove.push(d);
        }
      } else if (d.state === 'manteo') {
        d.stateT += dt;
        // 3 lanzamientos altos con voltereta
        const tossPhase = (d.stateT / 3.9) * 3;
        const frac = tossPhase % 1;
        const y = Math.sin(frac * Math.PI) * 5.8;
        d.root.position.y = y;
        d.root.rotation.x = frac * Math.PI * 2;
        d.root.rotation.y += dt * 5;
        if (d.stateT >= 3.9) {
          d.state = 'dance';
          d.root.rotation.x = 0;
          d.root.position.y = 0;
        }
      } else if (d.state === 'sing') {
        d.root.position.lerp(new THREE.Vector3(0, 1.35, -9.8), Math.min(1, dt * 6));
        d.yawWant = Math.sin(t * 2.2) * 0.35; d.yawSet = true;
        d.root.position.y = 1.35 + Math.abs(Math.sin(t * 7.2 + d.phase)) * 0.32;
      } else if (d.state === 'wedding' && this.weddingPair) {
        const idx = this.weddingPair[0] === d ? -1 : 1;
        const tx = idx * 1.15;
        const tz = 0.2;
        d.root.position.lerp(new THREE.Vector3(tx, 0, tz), Math.min(1, dt * 5));
        d.root.position.y = Math.abs(Math.sin(t * 5.6 + idx)) * 0.35;
        d.yawWant = -idx * 0.85 + Math.sin(t * 2.5) * 0.25; d.yawSet = true;
      } else {
        const me = this.miniEvent;
        const isFrozen = me && me.type === 'freeze' && me.t >= 2.8 && me.t < 6.0;
        const inDuel = me && me.type === 'danceoff' && me.targets.includes(d);
        const isSpot = me && me.type === 'spotlight' && me.targets[0] === d;
        const inConga = me && me.type === 'conga';

        if (!isFrozen) {
          if (inDuel) {
            const side = me.targets[0] === d ? -1 : 1;
            const tx = side * 1.55;
            const tz = 0.35;
            this._steer(d, tx, tz, dt, 3.4);
            const cycD = me.t / 1.8;
            const half = Math.floor(cycD) % 2 === (side < 0 ? 0 : 1);
            const frD = cycD - Math.floor(cycD);
            const turnW = half ? smooth01(frD / 0.18) * (1 - smooth01((frD - 0.82) / 0.18)) : 0;
            d.duelSpin = (d.duelSpin || 0) + dt * 7 * turnW;
            d.root.position.y = Math.abs(Math.sin(t * 9.5 + d.phase)) * (0.25 + 0.7 * turnW);
            d.yawWant = (side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5) + d.duelSpin; d.yawSet = true;
            d.root.rotation.z = Math.sin(t * 10 + d.phase) * (0.08 + 0.14 * turnW);
            d.root.rotation.x = 0;
          } else if (isSpot) {
            this._steer(d, 0, 1.2, dt, 3.0);
            d.root.position.y = Math.abs(Math.sin(t * 8.4 + d.phase)) * 0.72;
            d.yawWant = t * 2.2; d.yawSet = true;
            d.root.rotation.z = Math.sin(t * 8.4) * 0.16;
            d.root.rotation.x = 0;
          } else if (inConga) {
            const idx = this.dancers.indexOf(d);
            const ang = t * 0.85 - idx * 0.36;
            const rad = 6.2;
            const tx = Math.cos(ang) * rad;
            const tz = Math.sin(ang) * rad;
            this._steer(d, tx, tz, dt, 3.2);
            d.root.position.y = Math.abs(Math.sin(t * 7.8 - idx * 0.45)) * 0.42;
            d.yawWant = Math.atan2(-Math.sin(ang), Math.cos(ang)); d.yawSet = true;
            d.root.rotation.z = Math.sin(t * 7.8 - idx * 0.45) * 0.16;
            d.root.rotation.x = 0;
          } else {
            // Baile variado por personaje (6 estilos)
            const st = d.danceStyle || 'hiphop';
            d.angle += d.orbitSpeed * (st === 'salsa' ? 1.35 : st === 'robot' ? 0.6 : 1.0) * dt;
            let tx = Math.cos(d.angle) * d.radius;
            let tz = Math.sin(d.angle) * d.radius;
            if (st === 'salsa') {
              tx += Math.sin(t * 5.2 + d.phase) * 0.45;
              tz += Math.cos(t * 5.2 + d.phase) * 0.25;
            }
            this._steer(d, tx, tz, dt, 3.2);
            const baseYaw = Math.atan2(-d.root.position.x, 14 - d.root.position.z);
            d.root.rotation.x = 0;

            if (st === 'robot') {
              const sf = t * 4.2 + d.phase;
              const step = Math.floor(sf);
              const fr = smooth01((sf - step - 0.55) / 0.45);
              const yA = (step % 2), yB = ((step + 1) % 2);
              d.root.position.y = (yA + (yB - yA) * fr) * 0.16 + d.hopBoost * 0.35;
              const aA = ((step % 3) - 1) * 0.55, aB = (((step + 1) % 3) - 1) * 0.55;
              d.yawWant = baseYaw + aA + shortestAngle(aA, aB) * fr; d.yawSet = true;
              const zA = (step % 2) ? 0.14 : -0.14;
              d.root.rotation.z = zA * (1 - 2 * fr);
            } else if (st === 'salsa') {
              d.root.position.y = Math.abs(Math.sin(t * 8.2 + d.phase)) * (0.28 + d.hopBoost * 0.45);
              d.yawWant = baseYaw + Math.sin(t * 4.1 + d.phase) * 0.85; d.yawSet = true;
              d.root.rotation.z = Math.sin(t * 8.2 + d.phase) * 0.16;
            } else if (st === 'twist') {
              d.root.position.y = Math.abs(Math.sin(t * 6.4 + d.phase)) * (0.22 + d.hopBoost * 0.4);
              d.yawWant = baseYaw + Math.sin(t * 9.6 + d.phase) * 0.95; d.yawSet = true;
              d.root.rotation.z = Math.cos(t * 9.6 + d.phase) * 0.12;
            } else if (st === 'break') {
              const cyc = (t * 0.6 + d.phase) % 3.2;
              if (cyc < 0.9) {
                const ub = cyc / 0.9;
                const eb = ub * ub * (3 - 2 * ub);
                d.root.position.y = Math.sin(ub * Math.PI) * 0.85;
                d.yawWant = baseYaw + eb * Math.PI * 4; d.yawSet = true;
                d.root.rotation.z = 0.22 * Math.sin(ub * Math.PI);
              } else {
                d.root.position.y = Math.abs(Math.sin(t * 6.8 + d.phase)) * (0.34 + d.hopBoost * 0.5);
                d.yawWant = baseYaw + Math.sin(t * 3.4 + d.phase) * 0.35; d.yawSet = true;
                d.root.rotation.z = Math.sin(t * 6.8 + d.phase) * 0.11;
              }
            } else if (st === 'jump') {
              const j = Math.pow(Math.abs(Math.sin(t * 5.2 + d.phase)), 1.4);
              d.root.position.y = j * (0.78 + d.hopBoost * 0.55);
              d.yawWant = baseYaw + Math.sin(t * 2.6 + d.phase) * 0.3; d.yawSet = true;
              d.root.rotation.z = Math.sin(t * 5.2 + d.phase) * 0.08;
              d.root.scale.set(sc * (1.06 - j * 0.1), sc * (0.92 + j * 0.16), sc * (1.06 - j * 0.1));
            } else {
              // hiphop: doble rebote rítmico con balanceo
              const beat2 = Math.abs(Math.sin(t * 6.6 + d.phase)) + Math.abs(Math.sin(t * 13.2 + d.phase)) * 0.25;
              d.root.position.y = beat2 * (0.28 + d.hopBoost * 0.45);
              d.yawWant = baseYaw + Math.sin(t * 3.3 + d.phase) * 0.42; d.yawSet = true;
              d.root.rotation.z = Math.sin(t * 3.3 + d.phase) * 0.15;
              d.root.rotation.x = Math.sin(t * 6.6 + d.phase) * 0.08;
            }
          }
        }

        // Acrobacia / movimiento especial activo (regalo o comando por chat), mezclada suavemente con el baile
        if (d.trick) {
          d.trick.t += dt;
          const u = Math.min(1, d.trick.t / d.trick.dur);
          const mv = d.trick.move;
          const tw = smooth01(u / 0.14) * smooth01((1 - u) / 0.14);
          const baseY = d.root.position.y, baseRX = d.root.rotation.x, baseRZ = d.root.rotation.z;
          const mix = (a, b) => a + (b - a) * tw;
          if (mv === 'backflip') {
            d.root.position.y = mix(baseY, Math.sin(u * Math.PI) * 3.1);
            d.root.rotation.x = mix(baseRX, -smooth01(u) * Math.PI * 2);
            d.root.rotation.z = mix(baseRZ, 0);
          } else if (mv === 'superjump') {
            const h = Math.sin(u * Math.PI);
            d.root.position.y = mix(baseY, h * 4.4);
            d.root.scale.set(sc * (1 + (0.14 - h * 0.2) * tw), sc * (1 + (-0.16 + h * 0.34) * tw), sc * (1 + (0.14 - h * 0.2) * tw));
            if (u > 0.9 && !d.trick.ringDone) {
              d.trick.ringDone = true;
              this.rings.spawn(d.root.position.x, d.root.position.z, 0.5, 4.2, 0xffd23f, 0.65, 0.95, 0.14);
            }
          } else if (mv === 'spin') {
            d.root.position.y = mix(baseY, Math.sin(u * Math.PI) * 1.4);
            // giro con aceleración y frenada suaves (integral de una curva suave)
            const spinAng = Math.PI * 2 * 2.2 * (u - Math.sin(u * Math.PI * 2) / (Math.PI * 2));
            if (d.trick.spinPrev == null) { d.trick.spinPrev = 0; d.trick.yaw0 = d.root.rotation.y; }
            d.root.rotation.y += spinAng - d.trick.spinPrev;
            d.trick.spinPrev = spinAng;
            d.root.rotation.z = mix(baseRZ, Math.sin(u * Math.PI) * 0.25);
          } else if (mv === 'worm') {
            d.root.position.y = mix(baseY, Math.abs(Math.sin(u * Math.PI * 4)) * 0.95);
            d.root.rotation.x = mix(baseRX, Math.sin(u * Math.PI * 4) * 0.72);
          } else if (mv === 'moonwalk') {
            const slide = Math.sin(u * Math.PI) * 2.2;
            d.root.position.x = mix(d.root.position.x, d.trick.startX + Math.sin(d.phase) * slide);
            d.root.position.z = mix(d.root.position.z, d.trick.startZ - Math.cos(d.phase) * slide * 0.7);
            d.root.position.y = mix(baseY, Math.abs(Math.sin(u * Math.PI * 6)) * 0.14);
            d.root.rotation.z = mix(baseRZ, Math.sin(u * Math.PI * 6) * 0.12);
          } else if (mv === 'kiss') {
            d.root.position.y = mix(baseY, Math.sin(u * Math.PI) * 0.85);
            d.yawWant = Math.atan2(-d.root.position.x, 14 - d.root.position.z); d.yawSet = true;
            d.root.rotation.x = -Math.sin(u * Math.PI) * 0.2;
            if (Math.random() < dt * 14) {
              this.parts.emit({ x: d.root.position.x + (Math.random() - 0.5) * 0.9, y: d.root.position.y + 1.8, z: d.root.position.z + 0.5, vy: 2.2, life: 0.75, size: 0.34, color: 0xff5c93, shape: 1, g: -0.4 });
            }
          } else if (mv === 'vippose') {
            d.root.position.y = mix(baseY, Math.sin(u * Math.PI) * 1.65);
            d.yawWant = Math.atan2(-d.root.position.x, 14 - d.root.position.z) + Math.sin(u * Math.PI * 2) * 0.35; d.yawSet = true;
            d.root.scale.setScalar(sc * (1 + Math.sin(u * Math.PI) * 0.24 * tw));
          }
          if (u >= 1) {
            d.trick = null;
          }
        }
      }

      // Giro suave hacia la orientación deseada (camino angular más corto, exponencial)
      if (d.yawSet) {
        if (!(d.trick && d.trick.move === 'spin')) {
          d.root.rotation.y = dampAngle(d.root.rotation.y, d.yawWant, d.trick ? 6 : 7.5, dt);
        }
        d.yawSet = false;
      }

      if (d.kind === 'tornado') {
        this._animTornadoChar(d.model, t, d.phase, d.state !== 'dance' || d.isGold);
      } else {
        animCharacter(d.model, t * 1.25 + d.phase, 1, d.state === 'sucked' ? 'strain' : 'happy', 0.8);
      }

      // Chispas doradas si tiene traje dorado
      if (d.isGold && d.state !== 'sucked' && Math.random() < dt * 4) {
        this.parts.emit({
          x: d.root.position.x + (Math.random() - 0.5) * 0.8,
          y: d.root.position.y + 1.2 + Math.random() * 0.8,
          z: d.root.position.z + (Math.random() - 0.5) * 0.8,
          vy: 1.5, life: 0.65, size: 0.24, color: 0xffd23f, shape: 1, g: -0.5
        });
      }

      // Actualiza burbuja de comentario y posición 2D de la etiqueta flotante
      if (d.tag) {
        if (d.bubbleTimer > 0) {
          d.bubbleTimer -= dt;
          if (d.bubbleTimer <= 0) d.tag.bubble.classList.remove('show');
        }
        this._proj.set(
          d.root.position.x,
          d.root.position.y + d.headOffset * d.curScale + 0.35,
          d.root.position.z
        );
        this._proj.project(this.camera);
        if (this._proj.z > 1 || d.root.position.y > 18) {
          d.tag.el.style.opacity = '0';
        } else {
          const sx = (this._proj.x * 0.5 + 0.5) * rectW;
          const sy = (-this._proj.y * 0.5 + 0.5) * rectH;
          d.tag.el.style.opacity = '1';
          const half = (d.tag.el.offsetWidth || 80) / 2;
          const cx = Math.max(half + 8, Math.min(rectW - half - 8, sx));
          d.tag.el.style.transform = `translate3d(${cx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      }
    }

    for (const d of toRemove) this._removeDancer(d);
  }
}
