// MOCHI LIVE BAILE 24H — Prototipo interactivo vertical 9:16 diseñado 100% para TikTok LIVE
// Reutiliza: Copa Galaxia ("Anillo de Saturnino") + personajes de Mochi Racers + Tornado y personajes PBR de TORNADO LIMPIEZA.
import * as THREE from 'three';
import { initCharEnv } from '../reused/tornado/charpack.js';
import { Audio as GameAudio } from '../reused/racers/audio.js';
import { buildArena } from './arena.js';
import { buildFeriaArena } from './arena-feria.js';
import { buildEstadioArena } from './arena-estadio.js';
import { getTheme } from './themes.js';
import { DancerManager } from './dancers.js';
import { LiveAdapter } from './live-adapter.js';
import { RoomEnvironment } from '../lib/addons/environments/RoomEnvironment.js';
import { EffectComposer } from '../lib/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../lib/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../lib/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../lib/addons/postprocessing/OutputPass.js';

const params = new URLSearchParams(location.search);
const SIM_ENABLED = params.get('sim') !== '0';
const WS_URL = params.get('ws') || (!SIM_ENABLED ? 'ws://localhost:8765' : '');
// Modo ligero por defecto (720p, 30 fps, sin bloom/sombras). Modo completo solo con ?lite=0 o ?full=1
const LITE_MODE = !(params.get('lite') === '0' || params.get('full') === '1');
const THEME = getTheme(window.__THEME || params.get('theme') || 'default');
const GIFTS_URL = new URL('../gifts.json', import.meta.url).href;

document.title = THEME.title;
if (THEME.bodyClass) document.body.classList.add(THEME.bodyClass);
if (LITE_MODE) document.body.classList.add('lite-mode');
const hostNameEl = document.querySelector('.tt-host-name');
const hostAvEl = document.querySelector('.tt-host-av');
const ctaBarEl = document.getElementById('cta-bar');
if (hostNameEl) hostNameEl.textContent = THEME.hostName;
if (hostAvEl) hostAvEl.textContent = THEME.hostAvatar;
if (ctaBarEl) ctaBarEl.textContent = THEME.ctaText;

// Iconos vectoriales estilo regalos oficiales de TikTok LIVE
const GIFT_SVGS = {
  rose: '<svg viewBox="0 0 32 32"><path d="M16 18v11" stroke="#34d399" stroke-width="2.6" stroke-linecap="round"/><path d="M16 24c4-1 6-3 6-6-3 0-5 2-6 4" fill="#22c55e"/><circle cx="16" cy="12" r="7.5" fill="#fe2c55"/><path d="M11 11c2-4 8-4 10 0-2 3-8 3-10 0z" fill="#ff7aa2"/><circle cx="16" cy="11.5" r="2.6" fill="#be123c"/></svg>',
  finger_heart: '<svg viewBox="0 0 32 32"><path d="M16 4c-2-2.2-5.8-1-5.8 2 0 3 5.8 6.5 5.8 6.5s5.8-3.5 5.8-6.5c0-3-3.8-4.2-5.8-2z" fill="#fe2c55"/><rect x="10" y="14" width="12" height="12" rx="5" fill="#ffd29d"/><path d="M12 16l7-4 2 3-7 4z" fill="#ffbe76"/></svg>',
  icecream: '<svg viewBox="0 0 32 32"><path d="M11 16h10l-5 14z" fill="#f59e0b"/><circle cx="16" cy="12" r="6.5" fill="#ff9ec7"/><circle cx="13" cy="14" r="3.5" fill="#fff3c4"/><circle cx="19" cy="14" r="3.5" fill="#7ff5ff"/><circle cx="16" cy="5.5" r="2.2" fill="#fe2c55"/></svg>',
  mic: '<svg viewBox="0 0 32 32"><rect x="11" y="4" width="10" height="14" rx="5" fill="#6ecbff"/><path d="M11 11h10" stroke="#1e3a8a" stroke-width="1.6"/><path d="M8 14a8 8 0 0 0 16 0" fill="none" stroke="#e2e8f0" stroke-width="2.4" stroke-linecap="round"/><path d="M16 22v6M11 28h10" stroke="#ffd23f" stroke-width="2.6" stroke-linecap="round"/></svg>',
  donut: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#f59e0b"/><circle cx="16" cy="15" r="10.5" fill="#ff66a3"/><circle cx="16" cy="16" r="4.4" fill="#1a0c3d"/><circle cx="12" cy="10" r="1.3" fill="#ffe875"/><circle cx="21" cy="11" r="1.3" fill="#7ff5ff"/><circle cx="22" cy="19" r="1.3" fill="#ffffff"/><circle cx="11" cy="20" r="1.3" fill="#3fe0b0"/></svg>',
  cap: '<svg viewBox="0 0 32 32"><path d="M6 18c0-6.5 4.5-11 10-11s10 4.5 10 11z" fill="#c57aff"/><path d="M5 18h23c1.5 0 2 2.5 0 3.5-5 1.5-18 1.5-23 0z" fill="#7ff5ff"/><circle cx="16" cy="7" r="2" fill="#ffd23f"/></svg>',
  ring: '<svg viewBox="0 0 32 32"><circle cx="16" cy="19" r="8.5" fill="none" stroke="#ffd23f" stroke-width="3.2"/><polygon points="16,4 22,10 16,15 10,10" fill="#7ff5ff"/><polygon points="16,4 19,10 16,15 13,10" fill="#e0faff"/></svg>',
  galaxy: '<svg viewBox="0 0 32 32"><ellipse cx="16" cy="16" rx="14" ry="5.5" transform="rotate(-22 16 16)" fill="none" stroke="#25f4ee" stroke-width="2.6"/><circle cx="16" cy="16" r="7.5" fill="#a855f7"/><circle cx="13.5" cy="13.5" r="2.5" fill="#ff8fe0"/><circle cx="25" cy="8" r="2" fill="#ffe875"/><circle cx="7" cy="23" r="1.6" fill="#7ff5ff"/></svg>'
};

const AVATAR_COLS = ['#fe2c55', '#25f4ee', '#ffd23f', '#c57aff', '#3fe0b0', '#ff9b42', '#6ecbff', '#ff8fe0'];
function hashCol(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return AVATAR_COLS[Math.abs(h) % AVATAR_COLS.length];
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Elementos DOM
const canvasWrap = document.getElementById('canvas-wrap');
const tagsLayer = document.getElementById('tags-layer');
const ttTopSafe = document.getElementById('tt-top-safe');
const ttLikesNum = document.getElementById('tt-likes-num');
const ttViewersNum = document.getElementById('tt-viewers-num');
const giftGrid = document.getElementById('gift-grid');
const timerEl = document.getElementById('tornado-timer');
const countEl = document.getElementById('dancer-count');
const leaderList = document.getElementById('leader-list');
const toastEl = document.getElementById('gift-toast');

const taptapBox = document.getElementById('taptap-box');
const taptapNum = document.getElementById('taptap-num');
const taptapFill = document.getElementById('taptap-fill');
const eventBannerEl = document.getElementById('event-banner');

let eventBannerTimer = null;
function showEventBanner(text, accent = '#ffd23f', sec = 3.0) {
  if (!eventBannerEl) return;
  eventBannerEl.textContent = text;
  eventBannerEl.style.borderColor = accent;
  eventBannerEl.classList.add('show');
  clearTimeout(eventBannerTimer);
  eventBannerTimer = setTimeout(() => eventBannerEl.classList.remove('show'), sec * 1000);
}

const TAPTAP_GOAL = 200;
let taptapCount = 0;
function addTapTap(n) {
  taptapCount += Math.max(1, n || 1);
  if (taptapCount >= TAPTAP_GOAL) {
    taptapCount = taptapCount % TAPTAP_GOAL;
    if (taptapBox) {
      taptapBox.classList.add('party');
      setTimeout(() => taptapBox.classList.remove('party'), 2600);
    }
    dancers.triggerTapTapParty();
    eventShake = Math.max(eventShake, 0.14);
    if (audioUnlocked && !audioMuted) {
      try { GameAudio.sfxPlay('boost'); } catch {}
    }
  }
  if (taptapNum) taptapNum.textContent = `${taptapCount} / ${TAPTAP_GOAL}`;
  if (taptapFill) taptapFill.style.width = `${Math.min(100, (taptapCount / TAPTAP_GOAL) * 100).toFixed(1)}%`;
}

const giftBannersEl = document.getElementById('tt-gift-banners');
const chatFeedEl = document.getElementById('tt-chat-feed');
const heartsLayer = document.getElementById('tt-hearts-layer');
const audioBtn = document.getElementById('btn-audio');
const simDock = document.getElementById('sim-dock');
const simToggleBtn = document.getElementById('sim-toggle');
const simPanel = document.getElementById('sim-panel');
const simStatusEl = document.getElementById('sim-status');
const simAutoBtn = document.getElementById('sim-auto');
const simActionsWrap = document.getElementById('sim-actions');

// En ?sim=0 (captura real en OBS / TikTok LIVE Studio), ocultamos la vista previa de barra/chat/corazones de TikTok
// para dejar intactas las zonas seguras donde TikTok pinta su propia interfaz nativa.
if (!SIM_ENABLED) {
  ttTopSafe.style.visibility = 'hidden';
  chatFeedEl.style.display = 'none';
  heartsLayer.style.display = 'none';
}

// Carga gifts.json
let cfg = { roundSeconds: 150, maxDancers: 60, actions: [] };
try {
  const res = await fetch(GIFTS_URL, { cache: 'no-store' });
  cfg = await res.json();
} catch (e) {
  console.error('Error cargando gifts.json:', e);
}

const giftLookup = new Map();
for (const act of cfg.actions) {
  giftLookup.set(act.giftName.toLowerCase(), act);
  giftLookup.set(act.id.toLowerCase(), act);
  if (Array.isArray(act.aliases)) {
    for (const al of act.aliases) giftLookup.set(al.toLowerCase(), act);
  }
}

// Panel superior de regalos estilo TikTok LIVE
giftGrid.innerHTML = '';
for (const act of cfg.actions) {
  const card = document.createElement('div');
  card.className = 'gift-card';
  card.style.setProperty('--acc', act.accent || '#7ff5ff');
  card.dataset.action = act.id;
  const svg = GIFT_SVGS[act.icon] || act.emoji;
  card.innerHTML = `
    <div class="gc-top">
      <span class="gc-ico">${svg}</span>
      <span class="gc-cost"><i class="coin-dot"></i>${act.coins}</span>
    </div>
    <div class="gc-title">${esc(act.title)}</div>
    <div class="gc-gift">${esc(act.giftName)}</div>
  `;
  if (SIM_ENABLED) {
    card.style.cursor = 'pointer';
    card.addEventListener('click', () => adapter?.triggerAction(act.id));
  }
  giftGrid.appendChild(card);
}

// ---- Banners de regalo estilo TikTok LIVE (izquierda, con combo x1..x99) ----
const activeBanners = new Map(); // key: user|giftId -> { el, comboEl, count, timer }
function pushTikTokGiftBanner(user, act, count = 1) {
  const key = user.toLowerCase() + '|' + act.id;
  if (activeBanners.has(key)) {
    const b = activeBanners.get(key);
    b.count += count;
    b.comboEl.textContent = 'x' + b.count;
    b.comboEl.classList.remove('pop');
    void b.comboEl.offsetWidth;
    b.comboEl.classList.add('pop');
    clearTimeout(b.timer);
    b.timer = setTimeout(() => removeBanner(key), 3600);
    return;
  }
  // Máximo 2 banners visibles a la vez (como TikTok LIVE)
  while (giftBannersEl.children.length >= 2) {
    const oldestKey = activeBanners.keys().next().value;
    if (oldestKey) removeBanner(oldestKey);
    else giftBannersEl.firstChild?.remove();
  }
  const el = document.createElement('div');
  el.className = 'tt-gbanner' + (act.coins >= 50 ? ' big' : '');
  el.style.setProperty('--acc', act.accent || '#fe2c55');
  el.innerHTML = `
    <span class="tt-gb-av" style="background:${hashCol(user)}">${esc((user[0] || '?').toUpperCase())}</span>
    <div class="tt-gb-info">
      <div class="tt-gb-user">${esc(user)}</div>
      <div class="tt-gb-desc">envió ${esc(act.giftName)}</div>
    </div>
    <span class="tt-gb-ico">${GIFT_SVGS[act.icon] || act.emoji}</span>
    <span class="tt-gb-combo pop">x${count}</span>
  `;
  giftBannersEl.appendChild(el);
  const entry = {
    el,
    comboEl: el.querySelector('.tt-gb-combo'),
    count,
    timer: setTimeout(() => removeBanner(key), 3600)
  };
  activeBanners.set(key, entry);
}

function removeBanner(key) {
  const b = activeBanners.get(key);
  if (!b) return;
  clearTimeout(b.timer);
  b.el.remove();
  activeBanners.delete(key);
}

// ---- Feed de chat estilo TikTok LIVE abajo-izquierda ----
function pushChatLine(html) {
  if (!SIM_ENABLED) return;
  const div = document.createElement('div');
  div.className = 'tt-chat-line';
  div.innerHTML = html;
  chatFeedEl.appendChild(div);
  while (chatFeedEl.children.length > 5) {
    chatFeedEl.firstChild.remove();
  }
}

// ---- Pool de corazones flotantes de likes (sin fugas en 24h) ----
const HEART_POOL = [];
const HEART_EMOJIS = ['❤️', '💖', '💜', '💛', '🩷', '🔥'];
for (let i = 0; i < 18; i++) {
  const h = document.createElement('span');
  h.className = 'tt-heart';
  h.textContent = HEART_EMOJIS[i % HEART_EMOJIS.length];
  heartsLayer.appendChild(h);
  HEART_POOL.push(h);
}
let heartIdx = 0;
let totalLikes = 12400;
let liveViewers = 248;

function spawnLikeHearts(n = 3) {
  totalLikes += n;
  if (ttLikesNum) ttLikesNum.textContent = (totalLikes / 1000).toFixed(1).replace('.', ',') + 'K';
  if (!SIM_ENABLED) return;
  const k = Math.min(5, Math.max(1, Math.ceil(n / 2)));
  for (let i = 0; i < k; i++) {
    const el = HEART_POOL[heartIdx];
    heartIdx = (heartIdx + 1) % HEART_POOL.length;
    el.style.right = (6 + Math.random() * 34).toFixed(0) + 'px';
    el.style.setProperty('--dx', ((Math.random() - 0.5) * 28).toFixed(0) + 'px');
    el.style.setProperty('--dx2', ((Math.random() - 0.5) * 36).toFixed(0) + 'px');
    el.classList.remove('fly');
    void el.offsetWidth;
    el.classList.add('fly');
  }
}

// ---- Escena Three.js (9:16 vertical) ----
const renderer = new THREE.WebGLRenderer({ antialias: !LITE_MODE, powerPreference: 'high-performance' });
renderer.setPixelRatio(LITE_MODE ? 1 : Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
renderer.shadowMap.enabled = !LITE_MODE;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
canvasWrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#1d0d47', 0.0115);
{
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
}
initCharEnv(renderer);

const hemi = new THREE.HemisphereLight('#c4b4ff', '#2c1460', 0.95);
scene.add(hemi);
const keyLight = new THREE.DirectionalLight('#fff5e8', 1.7);
keyLight.castShadow = !LITE_MODE;
keyLight.shadow.mapSize.set(LITE_MODE ? 512 : 1536, LITE_MODE ? 512 : 1536);
keyLight.shadow.camera.left = -20; keyLight.shadow.camera.right = 20;
keyLight.shadow.camera.top = 22; keyLight.shadow.camera.bottom = -22;
keyLight.shadow.camera.near = 2; keyLight.shadow.camera.far = 70;
keyLight.shadow.bias = -0.0006; keyLight.shadow.normalBias = 0.03;
keyLight.shadow.radius = 3;
keyLight.position.set(12, 24, 16);
scene.add(keyLight);
const rimCyan = new THREE.PointLight('#7ff5ff', 28, 45, 1.4);
rimCyan.position.set(-14, 10, -8);
scene.add(rimCyan);
const rimPink = new THREE.PointLight('#ff8fe0', 28, 45, 1.4);
rimPink.position.set(14, 10, -8);
scene.add(rimPink);
const centerGlow = new THREE.PointLight('#ffd23f', LITE_MODE ? 0 : 16, 30, 1.5);
centerGlow.position.set(0, 6, 2);
centerGlow.visible = !LITE_MODE;
scene.add(centerGlow);

const camera = new THREE.PerspectiveCamera(54, 9 / 16, 0.2, 240);
let eventShake = 0;
let fovKick = 0;
let tornadoWas = false;
const widePos = new THREE.Vector3(), wideLook = new THREE.Vector3(), camLook = new THREE.Vector3();
const camGoalPos = new THREE.Vector3(), camGoalLook = new THREE.Vector3();

// ---- Ambientes de luz por ronda ----
const MOODS = THEME.moods;
let moodIdx = 0;
function setMood(idx, announce = false) {
  moodIdx = ((idx % MOODS.length) + MOODS.length) % MOODS.length;
  if (announce) showEventBanner(`🎨 Ambiente: ${MOODS[moodIdx].name}`, '#7ff5ff', 2.8);
}

// ---- Cámara directora profesional: ciclo pausado de planos con movimientos lentos tipo grúa ----
// general elevado -> personaje destacado (top donante) -> otro personaje -> portero y entrada -> contrapicado suave -> general
const DIRECTOR_SHOTS = ['general', 'destacado', 'otro', 'entrada', 'contrapicado'];
let directorShot = 0;
let directorTimer = 0;
const DIRECTOR_INTERVAL = 9.5;
let miniEventTimer = 18.0; // primer mini-evento pronto para que nunca aburra
const camPosCur = new THREE.Vector3(0, 21.5, 31.0);
const camLookCur = new THREE.Vector3(0, 1.2, -1.0);
let camPrimed = false;

// Personaje fijado por plano (se elige al entrar en el plano y se mantiene mientras dura)
const shotSubject = { destacado: null, otro: null };
let lastShotKey = '';

function onFloor(d) {
  return d && dancers.dancers.includes(d) && d.state !== 'sucked' && d.state !== 'enter' && d.root.position.z < 9.5 && Math.hypot(d.root.position.x, d.root.position.z) < 11.2;
}

function pickShotSubjects() {
  const pool = dancers.dancers.filter(d => d.state === 'dance' && onFloor(d));
  const pred = predictedSurvivor();
  let star = (pred && dancers.byUser.get(pred.user.toLowerCase())) || null;
  if (!onFloor(star) || (star && star.state === 'enter')) {
    star = pool.find(d => d.isChampion) || pool.slice().sort((a, b) => (losPenalty(a, a.root.position.x, a.root.position.z + 6.4) - losPenalty(b, b.root.position.x, b.root.position.z + 6.4)) || (Math.abs(a.root.position.z) - Math.abs(b.root.position.z)))[0] || null;
  }
  shotSubject.destacado = star;
  const others = pool.filter(d => d !== star);
  // Otro personaje: uno de la mitad delantera, distinto del destacado
  // Preferir personajes de la zona central/trasera: delante de ellos hay sitio libre de postes para la cámara
  const clearScore = (d) => { const p = d.root.position; return losPenalty(d, p.x - p.x * 0.18, p.z + 6.4); };
  const score = (d) => clearScore(d) * 2 + Math.abs(d.root.position.z - 0.5) * 0.3 + Math.abs(d.root.position.x) * 0.2;
  others.sort((a, b) => score(a) - score(b));
  shotSubject.otro = others.length ? others[0] : star;
}

// Plano medio frontal de cuerpo entero: cámara siempre delante del personaje (lado +Z, hacia donde mira),
// elevada lo justo para mirar por encima de otros bailarines, con margen arriba para saltos y su nombre.
// Plano medio frontal de cuerpo entero: cámara delante del personaje (lado +Z), algo elevada,
// eligiendo distancia y ángulo para que ningún otro bailarín quede delante tapándolo.
const _ray = new THREE.Raycaster();
const _rayFrom = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const shotCamLock = { destacado: null, otro: null };
window.__LOSLOG = [];

function isUnder(obj, root) {
  let o = obj;
  while (o) { if (o === root) return true; o = o.parent; }
  return false;
}

// Penaliza si algo sólido (otro bailarín, poste, altavoz, pared) corta la vista entre la cámara y el personaje.
function losPenalty(d, cx, cz, cy = 3.0) {
  const p = d.root.position;
  const tx = p.x, ty = p.y + 1.25 * Math.max(1, d.curScale || 1), tz = p.z;
  let pen = 0;
  // otros bailarines cerca de la línea de visión o pegados a la cámara
  const vx = cx - p.x, vz = cz - p.z;
  const len = Math.hypot(vx, vz) || 1;
  const dx = vx / len, dz = vz / len;
  for (const o of dancers.dancers) {
    if (o === d || o.state === 'sucked') continue;
    const ox = o.root.position.x - p.x, oz = o.root.position.z - p.z;
    const along = ox * dx + oz * dz;
    const lat = Math.abs(ox * dz - oz * dx);
    const osc = Math.max(1, o.curScale || 1);
    const dc = Math.hypot(o.root.position.x - cx, o.root.position.z - cz);
    if (dc < 2.6 * osc) pen += 8;
    if (along > 0.4 && along < len + 1.2 && lat < 1.35 * osc) pen += 5;
    else if (along > 0.4 && along < len + 0.6 && lat < 2.1 * osc) pen += 1.5;
  }
  // rayos hacia pecho y cabeza
  for (const hy of [ty, ty + 0.7]) {
    _rayFrom.set(cx, cy, cz);
    _rayDir.set(tx - cx, hy - cy, tz - cz);
    const dist = _rayDir.length();
    _rayDir.normalize();
    _ray.set(_rayFrom, _rayDir);
    _ray.far = dist - 0.55;
    _ray.near = 0.15;
    let hits = [];
      _ray.camera = camera;
      try { hits = _ray.intersectObject(scene, true); } catch (e) { hits = []; }
    for (const h of hits) {
      if (!h.object.visible) continue;
      if (h.object.material && h.object.material.transparent && h.object.material.opacity < 0.35) continue;
      if (isUnder(h.object, d.root)) continue;
      // ignorar suelo: impactos muy bajos
      if (h.point.y < 0.25) continue;
      pen += 6;
      break;
    }
  }
  return pen;
}

function frontDir(p) {
  // Los personajes miran hacia el público (0, 14): esa es su "delante"
  let bx = -p.x, bz = 14 - p.z;
  const bl = Math.hypot(bx, bz) || 1;
  return [bx / bl, bz / bl];
}

function chooseCharacterCam(d) {
  const p = d.root.position;
  const sc = Math.max(1, d.curScale || 1);
  const [bx, bz] = frontDir(p);
  let best = null;
  for (const dd0 of [8.6, 7.8, 9.4]) {
    const dd = dd0 + (sc - 1) * 2.4;
    for (const deg of [0, -14, 14, -28, 28, -42, 42]) {
      const a = deg * Math.PI / 180;
      const dx = bx * Math.cos(a) + bz * Math.sin(a);
      const dz = -bx * Math.sin(a) + bz * Math.cos(a);
      const cx = p.x + dx * dd, cz = p.z + dz * dd;
      const cy = 2.9 + sc * 0.7;
      let score = Math.abs(deg) * 0.03 + Math.abs(dd0 - 8.6) * 0.2;
      if (cz > 10.0 && cx < 1.5) score += 4;   // postes y arco de la entrada
      if (Math.hypot(cx, cz) > 17.5) score += 3; // fuera de la sala
      score += losPenalty(d, cx, cz, cy);
      if (window.__LOSLOG) window.__LOSLOG.push([d.user, dd0, deg, +score.toFixed(2), +cx.toFixed(1), +cz.toFixed(1)]);
      if (!best || score < best.score) best = { score, dx, dz, dd };
    }
  }
  return best;
}

// Plano medio frontal de cuerpo entero, desde delante del personaje, con margen para saltos y su nombre.
// El ángulo se elige una vez al empezar el plano y se mantiene (sin saltos de ángulo a mitad de plano).
function frameCharacterFront(d, t, outPos, outLook, dist = 7.6, key = null) {
  const p = d.root.position;
  const sc = Math.max(1, d.curScale || 1);
  let best = key ? shotCamLock[key] : null;
  if (!best || best.d !== d) {
    best = chooseCharacterCam(d);
    best.d = d;
    if (key) shotCamLock[key] = best;
  }
  const drift = Math.sin(t * 0.16) * 0.25;
  outPos.set(
    p.x + best.dx * best.dd + best.dz * drift,
    4.15 + sc * 0.55 + Math.sin(t * 0.21) * 0.06,
    p.z + best.dz * best.dd - best.dx * drift
  );
  // mirar un poco por encima para dejar al personaje centrado bajo el HUD superior y con aire para el salto
  outLook.set(p.x, p.y + 1.55 * sc, p.z);
}

function computeDirectorTarget(shotIdx, t, outPos, outLook) {
  const shot = DIRECTOR_SHOTS[shotIdx % DIRECTOR_SHOTS.length];
  if (shot !== lastShotKey) {
    lastShotKey = shot;
    if (shot === 'destacado' || shot === 'otro') { pickShotSubjects(); shotCamLock[shot] = null; }
  }
  if (shot === 'destacado' || shot === 'otro') {
    let d = shotSubject[shot];
    if (!d || !dancers.dancers.includes(d) || d.state === 'sucked') {
      pickShotSubjects();
      d = shotSubject[shot];
    }
    if (d) { frameCharacterFront(d, t, outPos, outLook, shot === 'otro' ? 8.2 : 7.6, shot); return; }
  }
  if (shot === 'entrada') {
    // Plano limpio del portero y la entrada, desde fuera y de frente, con aire sobre la cresta
    outPos.set(-13.5 + Math.sin(t * 0.14) * 0.25, 5.0 + Math.sin(t * 0.18) * 0.06, 17.0 + Math.cos(t * 0.12) * 0.2);
    outLook.set(-6.0, 1.9, 11.3);
    return;
  }
  if (shot === 'contrapicado') {
    // Contrapicado suave desde delante: pista completa y escenario al fondo
    // Desde la derecha, por encima de la valla: evita el poste negro del primer plano
    outPos.set(9.6 + Math.sin(t * 0.15) * 0.45, 5.1 + Math.sin(t * 0.18) * 0.06, 21.0 + Math.cos(t * 0.12) * 0.25);
    outLook.set(-0.5, 3.0, -8.0);
    return;
  }
  // general elevado frontal: pista entera, escenario con altavoces, portero y bailarines
  outPos.set(
    Math.sin(t * 0.11) * 0.9,
    21.5 + Math.sin(t * 0.17) * 0.3,
    31.0 + Math.cos(t * 0.09) * 0.4
  );
  outLook.set(0, 1.2, -1.0);
}

camera.position.set(0, 16.5, 22.8);
camera.lookAt(0, 2.2, -3.5);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(270, 480), 0.28, 0.42, 0.92);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());
let useBloom = !LITE_MODE && params.get('bloom') !== '0';
let qualityLevel = LITE_MODE ? 2 : 0;
let fpsCap = LITE_MODE ? 30 : 60;

function resize() {
  const cw = canvasWrap.clientWidth || 540;
  const ch = canvasWrap.clientHeight || 960;
  let w = cw, h = ch;
  if (LITE_MODE || qualityLevel >= 2) {
    const scale = Math.min(1, 720 / cw, 1280 / ch);
    w = Math.max(360, Math.round(cw * scale));
    h = Math.max(640, Math.round(ch * scale));
  }
  camera.aspect = cw / ch;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  if (useBloom) composer.setSize(w, h);
}
window.addEventListener('resize', resize);
resize();

const arenaOpts = { lite: LITE_MODE };
const arena = THEME.id === 'feria'
  ? buildFeriaArena(scene, arenaOpts)
  : (THEME.id === 'estadio' ? buildEstadioArena(scene, arenaOpts) : buildArena(scene, arenaOpts));
const dancers = new DancerManager({
  scene,
  camera,
  arena,
  tagsContainer: tagsLayer,
  maxDancers: cfg.maxDancers || 60,
  onCountChange(n) { countEl.textContent = `🕺 ${n} / ${cfg.maxDancers || 60}`; },
  onEventBanner: showEventBanner,
  theme: THEME,
  lite: LITE_MODE
});

function applyQualityLevel(lvl) {
  if (lvl <= qualityLevel) return;
  qualityLevel = lvl;
  if (lvl >= 1) {
    useBloom = false;
    renderer.setPixelRatio(1);
  }
  if (lvl >= 2) {
    fpsCap = 30;
    renderer.shadowMap.enabled = false;
    keyLight.castShadow = false;
    centerGlow.visible = false;
  }
  dancers.setQualityLevel(lvl);
  arena.setQualityLevel?.(lvl);
  resize();
  console.info('[Perf] Calidad automática nivel', lvl, 'fpsCap:', fpsCap);
}
countEl.textContent = `🕺 0 / ${cfg.maxDancers || 60}`;

// ---- Música WebAudio reutilizada de Mochi Racers (Copa Galaxia) ----
let audioUnlocked = false;
let audioMuted = false;

function startAudio() {
  try {
    GameAudio.init();
    if (!audioUnlocked) {
      audioUnlocked = true;
      GameAudio.playSong({ bpm: THEME.music.bpm, root: THEME.music.root, scale: THEME.music.scale }, THEME.music.seed);
      GameAudio.setIntensity(0.85);
    }
    GameAudio.on = !audioMuted;
    GameAudio.musicOn = !audioMuted;
    GameAudio.apply();
    audioBtn.textContent = audioMuted ? '🔇' : '🔊';
  } catch {}
}

audioBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!audioUnlocked) { audioMuted = false; startAudio(); }
  else { audioMuted = !audioMuted; startAudio(); }
});
window.addEventListener('pointerdown', () => {
  if (!audioUnlocked && !audioMuted) startAudio();
}, { once: true });

// ---- Ranking Top Regalos de la ronda ----
const scores = new Map();
function addScore(user, coins) {
  scores.set(user, (scores.get(user) || 0) + coins);
  renderLeaderboard();
}

let champion = null;

function roundLeader() {
  const top = [...scores.entries()].sort((a, b) => b[1] - a[1]);
  return top[0] || null;
}

function predictedSurvivor() {
  const leader = roundLeader();
  if (champion) {
    const champCoins = scores.get(champion.user) || 0;
    if (leader && leader[0] !== champion.user && leader[1] > champCoins) return { user: leader[0], coins: leader[1], replacing: true };
    return { user: champion.user, coins: champCoins, replacing: false };
  }
  if (leader) return { user: leader[0], coins: leader[1], replacing: false };
  return null;
}

function renderLeaderboard() {
  const top = [...scores.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const win = document.getElementById('winning-line');
  const pred = predictedSurvivor();
  if (win) {
    if (!pred && champion) win.innerHTML = '@' + esc(champion.user) + ' — campeón<br><span class="lb-save">REY/REINA DE LA PISTA x' + champion.rounds + '</span>';
    else if (!pred) win.textContent = 'Nadie todavía';
    else if (champion && pred.user === champion.user && pred.coins === 0) win.innerHTML = '@' + esc(pred.user) + '<br><span class="lb-save">REY/REINA DE LA PISTA x' + champion.rounds + '</span>';
    else win.innerHTML = '@' + esc(pred.user) + ' — ' + pred.coins + ' monedas<br><span class="lb-save">Este se salva</span>';
  }
  if (top.length === 0) {
    leaderList.innerHTML = '<div class="lb-empty">Sé el primero 🌹</div>';
    return;
  }
  const medals = ['🥇', '🥈', '🥉'];
  leaderList.innerHTML = top.map(([u, pts], i) =>
    '<div class="lb-row"><span class="lb-m">' + medals[i] + '</span><span class="lb-u">' + esc(u) + '</span><span class="lb-p">🪙 ' + pts + '</span></div>'
  ).join('');
  arena.updateScoreboard?.(top, pred ? pred.user : null, formatTime(roundLeft));
}

renderLeaderboard();

let toastTimer = null;
function showToast(emoji, user, title, accent) {
  toastEl.innerHTML = `<span class="t-ico">${emoji}</span><span class="t-txt"><b>${esc(user)}</b> · ${esc(title)}</span>`;
  toastEl.style.borderColor = accent || '#7ff5ff';
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function flashGiftCard(actionId) {
  const card = giftGrid.querySelector(`[data-action="${actionId}"]`);
  if (!card) return;
  card.classList.remove('pulse');
  void card.offsetWidth;
  card.classList.add('pulse');
}

// ---- Temporizador del Tornado automático ----
const ROUND_SEC = Number(cfg.roundSeconds || 150);
let roundLeft = ROUND_SEC;
let tornadoCooldown = 0;

function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function launchTornado(byUser = null) {
  const pred = predictedSurvivor();
  const survivor = pred ? pred.user : null;
  if (!dancers.triggerTornado(survivor)) return;
  roundLeft = ROUND_SEC;
  tornadoCooldown = 7.8;
  scores.clear();
  renderLeaderboard();
  if (survivor) {
    const same = champion && champion.user === survivor;
    const rounds = same ? champion.rounds + 1 : 1;
    if (champion && champion.user !== survivor) dancers.clearChampionMarks(survivor.toLowerCase());
    champion = { user: survivor, rounds, coins: pred.coins };
    renderLeaderboard();
    dancers.ensureDancer(survivor);
    showToast('👑', survivor, same ? ('¡SE SALVA Y CRECE! x' + rounds) : '¡REY/REINA DE LA PISTA!', '#ffd23f');
    pushChatLine('<span class="tt-chat-gift">👑 ' + esc(survivor) + ' se salva del tornado y se queda bailando</span>');
    setTimeout(() => { dancers.crownChampion(survivor, rounds); }, 4200);
  } else {
    showToast('🌪️', byUser || 'FIN DE RONDA', '¡TORNADO VACÍA LA PISTA!', '#5cf2ff');
    pushChatLine('<span class="tt-chat-gift">🌪️ ¡LLEGÓ EL TORNADO! Todos fuera de la pista</span>');
  }
  flashGiftCard('tornado');
  if (audioUnlocked && !audioMuted) {
    try { GameAudio.sfxPlay('hit'); } catch {}
  }
  setTimeout(() => { renderLeaderboard(); dancers.setSavedHint(null); }, 7600);
}

// ---- Procesador unificado de eventos TikTok LIVE ----
function handleLiveEvent(ev) {
  if (ev.type === 'gift') {
    const key = (ev.giftName || '').toLowerCase();
    const act = giftLookup.get(key) || cfg.actions[0];
    if (!act) return;
    const cnt = ev.count || 1;
    const totalCoins = act.coins * cnt;
    addScore(ev.user, totalCoins);
    flashGiftCard(act.id);
    pushTikTokGiftBanner(ev.user, act, cnt);
    pushChatLine(`<span class="tt-chat-gift">${act.emoji} ${esc(ev.user)} envió ${esc(act.giftName)} x${cnt}</span>`);

    if (dancers.tornadoState.active && act.id !== 'tornado') return;

    const LED_TXT = { unirse: '🌹 ¡ENTRA A BAILAR!', dorado: '✨ ¡TRAJE DORADO!', gigante: '🚀 ¡GIGANTE!', manteo: '🙌 ¡AL MANTEO!', cantar: '🎤 ¡A CANTAR!', banda: '🥁 ¡LA BANDA!', boda: '💍 ¡BODA VIP!', tornado: '🌪️ ¡TORNADO!' };
    dancers.showLedGift(ev.user, LED_TXT[act.id] || act.giftName, act.accent);

    switch (act.id) {
      case 'unirse': {
        const res = dancers.requestJoin(ev.user);
        if (res && !res.isNew) {
          dancers.triggerTrick(res.dancer, cnt >= 3 ? 'backflip' : 'spin', { zoom: true, big: cnt >= 3, accent: act.accent });
        }
        break;
      }
      case 'dorado': {
        const d = dancers.applyGold(ev.user);
        dancers.triggerTrick(d, 'vippose', { zoom: true, big: true, accent: act.accent, label: `✨ ${ev.user} ¡TRAJE DORADO!` });
        break;
      }
      case 'gigante': {
        const d = dancers.applyGiant(ev.user);
        dancers.triggerTrick(d, 'superjump', { zoom: true, big: true, accent: act.accent, label: `🚀 ${ev.user} ¡GIGANTE!` });
        if (dancers.arena.detail.bouncer) dancers.arena.detail.bouncer.react();
        eventShake = 0.16;
        break;
      }
      case 'manteo': {
        const d = dancers.applyManteo(ev.user);
        dancers.triggerTrick(d, 'backflip', { zoom: true, big: true, accent: act.accent, label: `🙌 ${ev.user} ¡AL MANTEO!` });
        break;
      }
      case 'cantar': {
        const d = dancers.applySing(ev.user);
        dancers.triggerTrick(d, 'vippose', { zoom: true, big: true, accent: act.accent, label: `🎤 ${ev.user} ¡A CANTAR!` });
        break;
      }
      case 'banda': {
        dancers.applyBand(ev.user);
        const d = dancers.byUser.get(ev.user.toLowerCase());
        if (d) dancers.triggerTrick(d, 'spin', { zoom: false, big: true, accent: act.accent });
        if (dancers.arena.detail.bouncer) dancers.arena.detail.bouncer.react();
        eventShake = 0.16;
        showToast(act.emoji, ev.user, '¡TRAJO A LA BANDA!', act.accent);
        break;
      }
      case 'boda': {
        const d = dancers.applyWedding(ev.user);
        dancers.triggerTrick(d, 'kiss', { zoom: true, big: true, accent: act.accent, label: `💍 ${ev.user} ¡BODA VIP!` });
        showToast(act.emoji, ev.user, '¡BODA EN EL CENTRO!', act.accent);
        break;
      }
      case 'tornado':
        launchTornado(ev.user);
        break;
    }

    if (audioUnlocked && !audioMuted) {
      try { GameAudio.sfxPlay(act.coins >= 30 ? 'boost' : 'item'); } catch {}
    }
  } else if (ev.type === 'comment') {
    dancers.showComment(ev.user, ev.text);
    const txt = (ev.text || '').toLowerCase();
    let cmdMove = null;
    if (/voltereta|flip/.test(txt)) cmdMove = 'backflip';
    else if (/salto|salta/.test(txt)) cmdMove = 'superjump';
    else if (/giro/.test(txt)) cmdMove = 'spin';
    else if (/\bola\b/.test(txt)) cmdMove = 'worm';
    else if (/moonwalk/.test(txt)) cmdMove = 'moonwalk';
    else if (/baila|baile|fuego|^1$|^2$/.test(txt)) cmdMove = 'spin';
    if (cmdMove && !dancers.tornadoState.active) {
      const target = dancers.byUser.get(ev.user.toLowerCase());
      if (target) dancers.triggerTrick(target, cmdMove, { zoom: false, big: false });
      else spawnLikeHearts(3);
    }
    const lvl = 3 + (ev.user.length * 3) % 24;
    pushChatLine(`<span class="tt-lvl">💎${lvl}</span><span class="tt-chat-u">${esc(ev.user)}</span>${esc(ev.text)}`);
  } else if (ev.type === 'like') {
    const cnt = ev.count || 5;
    dancers.burstLikes(cnt);
    spawnLikeHearts(cnt);
    addTapTap(cnt);
  } else if (ev.type === 'join') {
    liveViewers += 1;
    if (ttViewersNum) ttViewersNum.textContent = String(liveViewers);
    pushChatLine(`<span class="tt-chat-join">👋 <b>${esc(ev.user)}</b> se ha unido</span>`);
    dancers.noteJoin(ev.user);
  } else if (ev.type === 'follow') {
    pushChatLine(`<span class="tt-chat-gift">💜 ${esc(ev.user)} empezó a seguirte</span>`);
    spawnLikeHearts(6);
  }
}

// ---- Adaptador TikTok LIVE + Simulación ----
const adapter = new LiveAdapter({
  wsUrl: WS_URL,
  simEnabled: SIM_ENABLED,
  actions: cfg.actions,
  onEvent: handleLiveEvent,
  onStatus(st) {
    if (simStatusEl) {
      simStatusEl.textContent = st.label;
      simStatusEl.className = 'sim-status ' + (st.connected ? 'ok' : (st.simAuto ? 'sim' : 'off'));
    }
    if (simAutoBtn) simAutoBtn.textContent = st.simAuto ? '⏸ Pausar auto' : '▶ Activar auto';
  }
});

if (!SIM_ENABLED) {
  simDock.style.display = 'none';
} else {
  // Simulador: oculto por defecto; cajón compacto abajo que se cierra solo tras cada acción
  const setSimOpen = (open) => {
    simPanel.classList.toggle('open', open);
    simDock.classList.toggle('open', open);
    simToggleBtn.style.display = open ? 'none' : '';
  };
  setSimOpen(false);
  simToggleBtn.addEventListener('click', () => setSimOpen(!simPanel.classList.contains('open')));
  const simCloseBtn = document.getElementById('sim-close');
  if (simCloseBtn) simCloseBtn.addEventListener('click', () => setSimOpen(false));
  simAutoBtn.addEventListener('click', () => adapter.setSimAuto(!adapter.simAuto));
  for (const act of cfg.actions) {
    const b = document.createElement('button');
    b.className = 'sim-btn';
    b.style.borderColor = act.accent;
    b.textContent = `${act.emoji} ${act.giftName} (${act.coins})`;
    b.addEventListener('click', () => { adapter.triggerAction(act.id); setSimOpen(false); });
    simActionsWrap.appendChild(b);
  }
  const extraBtns = [
    { label: '➕ 10 Bailarines', fn: () => { for (let i = 0; i < 10; i++) adapter.triggerAction('unirse'); } },
    { label: '💬 Comentario', fn: () => adapter.triggerComment() },
    { label: '❤️ Likes', fn: () => adapter.triggerLike() },
    { label: '👋 Se unió', fn: () => adapter.triggerJoin() },
    { label: '🎉 Fiesta Tap Tap', fn: () => addTapTap(TAPTAP_GOAL) },
    { label: '⚔️ Mini-evento', fn: () => dancers.startMiniEvent() },
    { label: '🎥 Cambiar plano', fn: () => { directorShot = (directorShot + 1) % DIRECTOR_SHOTS.length; directorTimer = 0; } },
    { label: '🎨 Ambiente', fn: () => setMood(moodIdx + 1, true) }
  ];
  for (const eb of extraBtns) {
    const b = document.createElement('button');
    b.className = 'sim-btn secondary';
    b.textContent = eb.label;
    b.addEventListener('click', () => { eb.fn(); setSimOpen(false); });
    simActionsWrap.appendChild(b);
  }
}

await dancers.preloadTornadoChars();
dancers.initWaitingLine();
if (SIM_ENABLED) {
  for (let i = 0; i < 14; i++) dancers.spawnOrGet(adapter.pickUser(false));
  adapter.triggerJoin('SofiDance');
  adapter.triggerComment('Luna_99');
  adapter.triggerAction('unirse', 'MateoPro', 3);
}
adapter.start();

window.__BAILE__ = {
  adapter,
  dancers,
  arena,
  camera,
  renderer,
  launchTornado,
  setRoundLeft(s) { roundLeft = s; },
  setDirectorShot(i) { directorShot = ((i % DIRECTOR_SHOTS.length) + DIRECTOR_SHOTS.length) % DIRECTOR_SHOTS.length; directorTimer = 0; },
  setMood(i) { setMood(i, true); },
  triggerMiniEvent(type) { return dancers.startMiniEvent(type); },
  triggerTapTapParty() { addTapTap(TAPTAP_GOAL); },
  toggleSimPanel(open) { simPanel.classList.toggle('open', open); simDock.classList.toggle('open', open); simToggleBtn.style.display = open ? 'none' : ''; },
  dbg() { return { look: camLook.toArray().map(v=>+v.toFixed(2)), goal: camGoalPos.toArray().map(v=>+v.toFixed(2)), goalLook: camGoalLook.toArray().map(v=>+v.toFixed(2)), shot: directorShot, timer: directorTimer, roundLeft, subj: Object.fromEntries(Object.entries(shotSubject).map(([k,v])=>[k, v && [v.user||v.name, +v.root.position.x.toFixed(1), +v.root.position.z.toFixed(1)]])) }; },
  proj(x,y,z) { const v = new THREE.Vector3(x,y,z).project(camera); return [+v.x.toFixed(2), +v.y.toFixed(2)]; },
  theme: THEME.id,
  get quality() { return { lite: LITE_MODE, level: qualityLevel, fpsCap, useBloom, avgFrameMs: Number(avgFrameMs.toFixed(1)), theme: THEME.id }; },
  step(sec) {
    const steps = Math.max(1, Math.round(sec / 0.04));
    for (let i = 0; i < steps; i++) {
      elapsed += 0.04;
      arena.update(elapsed);
      dancers.update(0.04, elapsed);
      updateDirectorCamera(0.04);
    }
    if (useBloom) composer.render(); else renderer.render(scene, camera);
  }
};

function updateDirectorCamera(dt) {
  // Cámara directora: cambia de plano cada ~8 s cuando no hay tornado ni cine activo
  const cine = dancers.getCine();
  if (!dancers.tornadoState.active && !cine) {
    directorTimer += dt;
    if (directorTimer >= DIRECTOR_INTERVAL) {
      directorTimer = 0;
      directorShot = (directorShot + 1) % DIRECTOR_SHOTS.length;
    }
  }
  const activeShot = dancers.tornadoState.active ? 0 : (roundLeft <= 12 && !cine ? 1 : directorShot);
  computeDirectorTarget(activeShot, elapsed, widePos, wideLook);

  // Objetivo final: plano de cine (entrada / regalo / mini-evento) si está activo, si no el plano del director
  if (cine && cine.blend > 0.001) {
    const b = cine.blend * cine.blend * (3 - 2 * cine.blend);
    camGoalPos.lerpVectors(widePos, cine.pos, b);
    camGoalLook.lerpVectors(wideLook, cine.look, b);
  } else {
    camGoalPos.copy(widePos);
    camGoalLook.copy(wideLook);
  }
  if (!camPrimed) {
    camPosCur.copy(camGoalPos);
    camLookCur.copy(camGoalLook);
    camPrimed = true;
  } else {
    // Amortiguación exponencial independiente del framerate: movimiento suave, sin cortes ni nervios
    const kCam = 1 - Math.exp(-dt * 1.35);
    const kLook = 1 - Math.exp(-dt * 1.7);
    camPosCur.lerp(camGoalPos, kCam);
    camLookCur.lerp(camGoalLook, kLook);
  }
  camera.position.copy(camPosCur);
  camLook.copy(camLookCur);

  // Temblor muy leve solo durante el tornado (nada de vibración nerviosa en los planos normales)
  const shake = dancers.tornadoState.active ? 0.12 : 0;
  if (shake > 0.001) {
    camera.position.x += Math.sin(elapsed * 31.0) * shake;
    camera.position.y += Math.sin(elapsed * 27.0) * shake * 0.6;
  }

  if (window.__CAMDBG) {
    camera.position.set(...window.__CAMDBG.pos);
    camLook.set(...window.__CAMDBG.look);
  }
  camera.lookAt(camLook);
}

// ---- Bucle principal (60 FPS normal / 30 FPS en ?lite=1 o auto-calidad) ----
let lastT = performance.now();
let lastRenderT = lastT;
let elapsed = 0;
let avgFrameMs = 16.7;
let slowAccum = 0;
let sbLastSec = -1;

function tick(now) {
  requestAnimationFrame(tick);
  const rawMs = now - lastRenderT;
  if (fpsCap <= 30 && rawMs < 32.0) return;
  lastRenderT = now;
  const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
  lastT = now;
  elapsed += dt;

  // Ajuste automático de calidad si el tiempo de frame es alto
  avgFrameMs = avgFrameMs * 0.92 + rawMs * 0.08;
  if (!LITE_MODE && qualityLevel < 2 && elapsed > 4.0) {
    const threshold = qualityLevel === 0 ? 42 : 48;
    if (avgFrameMs > threshold) {
      slowAccum += dt;
      if (slowAccum >= 3.0) {
        slowAccum = 0;
        applyQualityLevel(qualityLevel + 1);
      }
    } else {
      slowAccum = Math.max(0, slowAccum - dt * 0.5);
    }
  }

  // Actualiza reloj del marcador del Estadio 1 vez por segundo
  const curSec = Math.ceil(roundLeft);
  if (arena.updateScoreboard && curSec !== sbLastSec) {
    sbLastSec = curSec;
    const top = [...scores.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
    const pred = predictedSurvivor();
    arena.updateScoreboard(top, pred ? pred.user : null, tornadoCooldown > 0 ? '¡YA!' : formatTime(roundLeft));
  }

  if (tornadoCooldown > 0) {
    tornadoCooldown -= dt;
    timerEl.textContent = '🌪️ ¡TORNADO EN PISTA!';
    timerEl.classList.add('danger');
    const htNow = document.getElementById('howto-time');
    if (htNow) htNow.textContent = formatTime(roundLeft);
  } else {
    roundLeft -= dt;
    timerEl.textContent = `🌪️ TORNADO EN ${formatTime(roundLeft)}`;
    const ht = document.getElementById('howto-time');
    if (ht) ht.textContent = formatTime(roundLeft);
    const predSave = predictedSurvivor();
    dancers.setSavedHint(roundLeft <= 12 && predSave ? predSave.user : null);
    timerEl.classList.toggle('danger', roundLeft <= 10);
    if (roundLeft <= 0) launchTornado(null);
  }

  if (dancers.tornadoState.active && !tornadoWas) fovKick = 6;
  tornadoWas = dancers.tornadoState.active;
  fovKick += (0 - fovKick) * Math.min(1, dt * 3.2);
  eventShake = Math.max(0, eventShake - dt * 0.7);
  if (Math.abs(camera.fov - (54 + fovKick)) > 0.01) {
    camera.fov = 54 + fovKick;
    camera.updateProjectionMatrix();
  }
  // Programador de mini-eventos por ronda (cada ~34 s)
  if (!dancers.tornadoState.active && roundLeft > 14) {
    miniEventTimer -= dt;
    if (miniEventTimer <= 0) {
      dancers.startMiniEvent();
      miniEventTimer = 34.0;
    }
  }

  updateDirectorCamera(dt);

  // Transición suave de colores según el ambiente de la ronda
  const md = MOODS[moodIdx];
  const km = Math.min(1, dt * 1.4);
  hemi.color.lerp(md.hemiTop, km);
  hemi.groundColor.lerp(md.hemiBot, km);
  rimCyan.color.lerp(md.rimA, km);
  rimPink.color.lerp(md.rimB, km);
  centerGlow.color.lerp(md.center, km);
  if (scene.fog && scene.fog.color) scene.fog.color.lerp(md.fog, km);

  const beat = Math.pow(Math.max(0, Math.sin(elapsed * 2.1 * Math.PI)), 4);
  rimCyan.intensity = 24 + beat * 16;
  rimPink.intensity = 24 + beat * 16;
  if (centerGlow.visible) centerGlow.intensity = 14 + beat * 12;

  arena.update(elapsed);
  dancers.update(dt, elapsed);
  if (useBloom) composer.render(); else renderer.render(scene, camera);
}

requestAnimationFrame(tick);


const tutorialLines = THEME.tutorialLines;
let tutorialIdx = 0;
setInterval(() => {
  const el = document.getElementById('tutorial-rot');
  if (!el) return;
  tutorialIdx = (tutorialIdx + 1) % tutorialLines.length;
  el.textContent = tutorialLines[tutorialIdx];
}, 3200);
