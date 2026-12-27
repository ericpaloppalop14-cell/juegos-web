// Gestor del popurrí de personajes 3D (Mochi Racers + TORNADO LIMPIEZA) + todas las acciones de regalo + TORNADO
import * as THREE from 'three';
import { CHARS as RACER_CHARS } from '../reused/racers/data.js';
import { makeCharacter, animCharacter, toon, mesh } from '../reused/racers/gfx.js';
import { loadPacks, hasPack, buildChar } from '../reused/tornado/charpack.js';
import { makeTornado, Particles, Rings } from '../reused/tornado/fx.js';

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

export class DancerManager {
  constructor({ scene, camera, arena, tagsContainer, maxDancers = 60, onCountChange }) {
    this.scene = scene;
    this.camera = camera;
    this.arena = arena;
    this.tagsContainer = tagsContainer;
    this.maxDancers = maxDancers;
    this.onCountChange = onCountChange || (() => {});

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
    for (let i = 0; i < maxDancers + 10; i++) {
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
      await loadPacks(TORNADO_IDS, './', '1');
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

  _createRandomModel() {
    const useTornado = this.packsReady && Math.random() < 0.5;
    if (useTornado) {
      const id = TORNADO_IDS[Math.floor(Math.random() * TORNADO_IDS.length)];
      if (hasPack(id)) {
        const m = buildChar(id);
        return { model: m, kind: 'tornado', charName: id, baseScale: 1.05, headOffset: (m.userData.h || 1.5) * 1.18 };
      }
    }
    const ch = MOCHI_POOL[Math.floor(Math.random() * MOCHI_POOL.length)];
    const m = makeCharacter(ch);
    return { model: m, kind: 'mochi', charName: ch.name, baseScale: 0.72, headOffset: 2.05 };
  }

  spawnOrGet(user) {
    const key = user.toLowerCase();
    if (this.byUser.has(key)) {
      const existing = this.byUser.get(key);
      // Pequeña celebración al volver a enviar Rosa
      existing.hopBoost = 1.0;
      this.parts.burst(existing.root.position.x, 1.8, existing.root.position.z, 14, { color: CONFETTI_COLS, speed: 5, size: 0.34, life: 1.0, shape: 1, up: 3.5 });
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
      tag: this._allocTag(user),
      bubbleTimer: 0
    };

    this.dancers.push(dancer);
    this.byUser.set(key, dancer);

    this.parts.burst(root.position.x, 1.2, root.position.z, 22, { color: CONFETTI_COLS, speed: 6, size: 0.36, life: 1.1, shape: 1, up: 4 });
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


  // ---- COLA DE ESPERA FUERA DE LA PISTA (entrada con cordón de terciopelo) ----
  initWaitingLine() {
    const slots = this.arena.detail && this.arena.detail.queueSlots;
    if (!slots) return;
    this.queueSlots = slots;
    for (let i = 0; i < slots.length; i++) this._spawnWaiting(i, false);
  }

  _inventName() {
    const A = ['Pipo', 'Lulú', 'Trufa', 'Nube', 'Coco', 'Mimi', 'Bongo', 'Kira', 'Tofu', 'Lila', 'Ñam', 'Chispa', 'Pelusa', 'Mochi', 'Gofre', 'Dango', 'Kiwi', 'Pompón', 'Sushi', 'Nori'];
    const Bx = ['Feliz', 'Saltarín', 'Bailón', 'Curioso', 'Dormilón', 'Brillante', 'Veloz', 'Risueño', 'Estelar', 'Goloso'];
    let n = A[Math.floor(Math.random() * A.length)] + ' ' + Bx[Math.floor(Math.random() * Bx.length)];
    if (this.waiting.some(w => w.name === n)) n += ' ' + (2 + Math.floor(Math.random() * 8));
    return n;
  }

  _spawnWaiting(slotIdx, fromBack = true) {
    if (!this.queueSlots) return;
    const built = this._createRandomModel();
    const root = new THREE.Group();
    root.add(built.model);
    const slot = this.queueSlots[Math.min(slotIdx, this.queueSlots.length - 1)];
    const back = this.queueSlots[this.queueSlots.length - 1];
    const dir = this.arena.detail.entranceDir;
    if (fromBack) root.position.set(back.x + dir.x * 1.6, 0, back.z + dir.z * 1.6);
    else root.position.set(slot.x, 0, slot.z);
    const gp0 = this.arena.detail.gatePos;
    root.rotation.y = Math.atan2(gp0.x - root.position.x, gp0.z - root.position.z);
    root.scale.setScalar(built.baseScale);
    this.scene.add(root);
    const name = this._inventName();
    const w = {
      name, root, model: built.model, kind: built.kind, baseScale: built.baseScale, headOffset: built.headOffset,
      slot: slotIdx, phase: Math.random() * 6.28, tag: this._allocTag(name), leaving: false
    };
    if (w.tag) w.tag.el.classList.add('waiting');
    this.waiting.push(w);
    return w;
  }

  _refreshWaitingSlots() {
    this.waiting.forEach((w, i) => { w.slot = i; });
  }

  // Rosa: el primero de la cola recibe el nombre del donante y entra caminando
  requestJoin(user) {
    const key = user.toLowerCase();
    if (this.byUser.has(key)) {
      const existing = this.byUser.get(key);
      existing.hopBoost = 1.0;
      this.parts.burst(existing.root.position.x, 1.8, existing.root.position.z, 14, { color: CONFETTI_COLS, speed: 5, size: 0.34, life: 1.0, shape: 1, up: 3.5 });
      return { dancer: existing, isNew: false };
    }
    if (!this.entranceEnabled || !this.queueSlots || this.tornadoState.active) return this.spawnOrGet(user);

    if (this.dancers.length >= this.maxDancers) {
      const victim = this.dancers.find(d => d.state === 'dance' && !d.isGold && !d.isChampion && d.targetScale < 1.5) || this.dancers[0];
      if (victim) this._removeDancer(victim);
    }

    let w = this.waiting.find(x => !x.leaving);
    if (!w) return this.spawnOrGet(user);
    w.leaving = true;
    this.waiting.splice(this.waiting.indexOf(w), 1);
    this._refreshWaitingSlots();

    // renombrar con el usuario que ha donado
    w.user = user; w.key = key;
    if (w.tag) {
      w.tag.name.textContent = user;
      w.tag.av.textContent = (user[0] || '?').toUpperCase();
      w.tag.av.style.background = hashColor(user);
      w.tag.el.classList.remove('waiting');
      w.tag.el.classList.add('donor');
    }

    const idx = this.dancers.length;
    const ringIdx = idx % 3;
    const radius = 3.2 + ringIdx * 2.55 + (Math.random() - 0.5) * 0.9;
    const angle = (idx * 2.39996) % (Math.PI * 2);
    const gp = this.arena.detail.gatePos, ed = this.arena.detail.entranceDir;
    const start = w.root.position.clone();
    const path = [
      start,
      new THREE.Vector3(gp.x + ed.x * 0.9, 0, gp.z + ed.z * 0.9),
      new THREE.Vector3(gp.x - ed.x * 1.8, 0, gp.z - ed.z * 1.8),
      new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
    ];

    const dancer = {
      user, key, kind: w.kind, charName: w.name, root: w.root, model: w.model,
      baseScale: w.baseScale, headOffset: w.headOffset,
      curScale: 1.0, targetScale: 1.0,
      angle, radius,
      orbitSpeed: (ringIdx % 2 === 0 ? 1 : -1) * (0.28 + Math.random() * 0.14),
      phase: w.phase, hopBoost: 0,
      isGold: false, crown: null, wedHat: null,
      state: 'enter', stateT: 0,
      path, pathLen: 0,
      suckAngle: 0, suckR: 0, suckH: 0, suckSpeed: 0,
      tag: w.tag, bubbleTimer: 0
    };
    for (let i = 1; i < path.length; i++) dancer.pathLen += path[i].distanceTo(path[i - 1]);
    dancer.enterDur = Math.max(2.2, Math.min(3.6, dancer.pathLen / 3.4));
    this.dancers.push(dancer);
    this.byUser.set(key, dancer);
    this.entranceQueue.push(dancer);
    this.parts.burst(start.x, 1.6, start.z, 16, { color: CONFETTI_COLS, speed: 5, size: 0.32, life: 1.0, shape: 1, up: 3.5 });
    this.onCountChange(this.dancers.length);

    // rellena la cola por detrás
    this._spawnWaiting(this.waiting.length, true);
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

  // Cámara cinematográfica: devuelve null o { pos, look, blend }
  getCine() { return this.cine; }

  _updateCine(dt) {
    // arrancar siguiente plano si hay entradas pendientes
    if (!this.cine && this.entranceQueue.length) {
      const group = [];
      while (this.entranceQueue.length && group.length < 3) {
        const d = this.entranceQueue.shift();
        if (this.dancers.includes(d)) group.push(d);
      }
      if (group.length) this.cine = { targets: group, t: 0, blend: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), hold: 0 };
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
    c.blend += (target - c.blend) * Math.min(1, dt * (c.ending ? 2.2 : 3.0));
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
    c.pos.set(-14.2, 6.4, 13.6);
    look.set(-6.2, 1.5, 11.2);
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
    this.parts.burst(p.x, 1.8, p.z, 36, { color: [0xffd23f, 0xfff3a8, 0xffffff], speed: 7, size: 0.42, life: 1.3, shape: 1, up: 4.5 });
    this.rings.spawn(p.x, p.z, 0.5, 3.4, 0xffd23f, 0.85, 0.95, 0.15);
    return dancer;
  }

  applyGiant(user) {
    const { dancer } = this.spawnOrGet(user);
    dancer.giftScale = 2.15;
    dancer.targetScale = Math.max(dancer.targetScale || 1, 2.15);
    dancer.hopBoost = 1.6;
    const p = dancer.root.position;
    this.parts.burst(p.x, 2.2, p.z, 40, { color: [0xff9b42, 0xffd23f, 0xff5c93], speed: 8.5, size: 0.48, life: 1.4, shape: 1, up: 5 });
    this.rings.spawn(p.x, p.z, 0.8, 5.2, 0xff9b42, 0.9, 0.95, 0.16);
    return dancer;
  }

  applyManteo(user) {
    const { dancer } = this.spawnOrGet(user);
    if (this.tornadoState.active) return dancer;
    dancer.state = 'manteo';
    dancer.stateT = 0;
    const p = dancer.root.position;
    this.parts.burst(p.x, 2.0, p.z, 32, { color: CONFETTI_COLS, speed: 7.5, size: 0.4, life: 1.3, shape: 1, up: 6 });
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
    this.parts.burst(0, 3.2, -9.2, 35, { color: [0x7ff5ff, 0xff8fe0, 0xffd23f], speed: 6.5, size: 0.42, life: 1.4, shape: 1, up: 4.5 });
    return dancer;
  }

  applyBand(user) {
    this.spawnOrGet(user);
    this.bandTimer = 20;
    this.arena.setBand(true);
    for (const bm of this.bandMembers) bm.g.visible = true;
    this.parts.burst(0, 4.0, -10.4, 55, { color: CONFETTI_COLS, speed: 9.5, size: 0.48, life: 1.6, shape: 1, up: 5.5 });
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
    this.parts.burst(0, 3.0, 0, 65, { color: [0xff5c93, 0xff8fe0, 0xffffff, 0xffd23f], speed: 9, size: 0.5, life: 1.7, shape: 1, up: 6 });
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
    this.parts.burst((Math.random() - 0.5) * 10, 1.5, (Math.random() - 0.5) * 10, n, {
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
    this.parts.burst(d.root.position.x, 1.8, d.root.position.z, 42, { color: [0xffd23f, 0xfff3a8, 0xffffff, 0xff8fe0], speed: 7, size: 0.42, life: 1.3, shape: 1, up: 4.5 });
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

  _updateWaiting(dt, t) {
    if (!this.queueSlots) return;
    const rectW = this.tagsContainer.clientWidth || 1080;
    const rectH = this.tagsContainer.clientHeight || 1920;
    for (const w of this.waiting) {
      const slot = this.queueSlots[Math.min(w.slot, this.queueSlots.length - 1)];
      const sway = Math.sin(t * 0.6 + w.phase) * 0.12;
      const ddx = slot.x - w.root.position.x, ddz = slot.z - w.root.position.z;
      w.root.position.x += ddx * Math.min(1, dt * 2.2);
      w.root.position.z += ddz * Math.min(1, dt * 2.2);
      const moving = Math.hypot(ddx, ddz) > 0.08;
      void sway;
      w.root.position.y = moving ? Math.abs(Math.sin(t * 8 + w.phase)) * 0.14 : Math.abs(Math.sin(t * 2.2 + w.phase)) * 0.05;
      // miran hacia la puerta (hacia -z) con pequeños giros de impaciencia
      const gpw = this.arena.detail.gatePos;
      w.root.rotation.y = Math.atan2(gpw.x - w.root.position.x, gpw.z - w.root.position.z) + Math.sin(t * 0.9 + w.phase) * 0.25;
      w.root.rotation.z = Math.sin(t * 2.2 + w.phase) * 0.05;
      const cineOnHide = this.cine && this.cine.blend > 0.22;
      w.root.visible = !cineOnHide;
      const sc = w.baseScale * Math.min(1, w.root.scale.x / w.baseScale + dt * 2);
      w.root.scale.setScalar(sc);
      if (w.kind === 'tornado') this._animTornadoChar(w.model, t * 0.6, w.phase, false);
      else animCharacter(w.model, t * 0.8 + w.phase, 0.6, '', 0.2);
      if (w.tag) {
        this._proj.set(w.root.position.x, w.root.position.y + w.headOffset + 0.3, w.root.position.z);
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
    this.parts.update(dt);
    this.rings.update(dt);
    this._updateCine(dt);
    const bncLook = this.arena.detail && this.arena.detail.bouncer;
    if (bncLook) {
      const entering = this.dancers.find(x => x.state === 'enter');
      bncLook.lookTarget = entering ? entering.root.position : null;
      if (bncLook.consumeBurst && bncLook.consumeBurst()) {
        const bp = bncLook.group.position;
        this.parts.burst(bp.x, 2.4, bp.z, 22, { color: [0xffd23f, 0xfff3a8, 0xff4fa3, 0xffffff], speed: 6, size: 0.32, life: 0.9, shape: 1, up: 3.2 });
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
        this.parts.burst(0, 3.4, -9.2, 2, { color: [0x7ff5ff, 0xffd23f, 0xff8fe0], speed: 3.2, size: 0.32, life: 1.0, shape: 1, up: 3.5, g: 1 });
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
        this.parts.burst((Math.random() - 0.5) * 3, 2.5, (Math.random() - 0.5) * 2, 3, { color: [0xff5c93, 0xff8fe0, 0xffffff], speed: 3.5, size: 0.34, life: 1.1, shape: 1, up: 4, g: 2 });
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
        this.parts.burst(ts.x, 1.5 + Math.random() * 5, ts.z, 3, { color: CONFETTI_COLS, speed: 7, size: 0.35, life: 0.9, shape: 1, up: 6, g: 2 });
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
            const a = d.path[0].distanceTo(d.path[1]);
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
        d.root.position.set(this._tmpB.x, Math.abs(Math.sin(d.stateT * 9 + d.phase)) * 0.16, this._tmpB.z);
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
          this.parts.burst(d.root.position.x, 1.4, d.root.position.z, 20, { color: CONFETTI_COLS, speed: 6, size: 0.34, life: 1.0, shape: 1, up: 4 });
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
        d.root.rotation.y = Math.sin(t * 2.2) * 0.35;
        d.root.position.y = 1.35 + Math.abs(Math.sin(t * 7.2 + d.phase)) * 0.32;
      } else if (d.state === 'wedding' && this.weddingPair) {
        const idx = this.weddingPair[0] === d ? -1 : 1;
        const tx = idx * 1.15;
        const tz = 0.2;
        d.root.position.lerp(new THREE.Vector3(tx, 0, tz), Math.min(1, dt * 5));
        d.root.position.y = Math.abs(Math.sin(t * 5.6 + idx)) * 0.35;
        d.root.rotation.y = -idx * 0.85 + Math.sin(t * 2.5) * 0.25;
      } else {
        // Baile en círculo alegre al ritmo de la música
        d.angle += d.orbitSpeed * dt;
        const tx = Math.cos(d.angle) * d.radius;
        const tz = Math.sin(d.angle) * d.radius;
        d.root.position.x += (tx - d.root.position.x) * Math.min(1, dt * 5);
        d.root.position.z += (tz - d.root.position.z) * Math.min(1, dt * 5);
        const hop = Math.abs(Math.sin(t * 6.6 + d.phase)) * (0.34 + d.hopBoost * 0.55);
        d.root.position.y = hop;
        // Mira hacia el centro o cámara con meneo festivo
        d.root.rotation.y = Math.atan2(-d.root.position.x, 14 - d.root.position.z) + Math.sin(t * 3.3 + d.phase) * 0.4;
        d.root.rotation.z = Math.sin(t * 6.6 + d.phase) * 0.1;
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
