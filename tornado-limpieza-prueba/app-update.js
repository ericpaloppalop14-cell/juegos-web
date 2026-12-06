/* =====================================================================
   AppUpdateKit v1 · actualización obligatoria dentro de la app (Google Play In-App Updates)
   Reutilizable en cualquier juego Capacitor sin bundler (como monet.js).
   - Solo actúa en Android nativo. En web / iOS no hace NADA. Si Play no está disponible: silencio total.
   - Al abrir la app (y al volver a ella tras >30 s) pregunta a Play si hay versión nueva.
     Si la hay, enseña un bocadillo con el personaje del juego: «Hay una nueva actualización…» + botón grande «Actualizar».
     «Actualizar» lanza la actualización INMEDIATA de Play (pantalla completa; reinicia la app al acabar).
     Si el jugador la rechaza o la cancela, el bocadillo vuelve a salir la próxima vez que abra/vuelva a la app.
   - Plugin: @capawesome/capacitor-app-update (registrado como 'AppUpdate').
   Uso (ver MOCHI en game.js, final del archivo):
     AppUpdateKit.init({
       t: k => T(k),                        // textos: updTitle, updYes, updNo (opcional; hay inglés por defecto)
       canShow: () => state === 'menu',     // cuándo se puede interrumpir al jugador
       anchor: () => ({ x, y }),            // a) personaje YA dibujado en pantalla: punta del bocadillo (px CSS, arriba-centro del personaje)
       character: { draw(ctx,t,w,h){…} },   // b) o personaje propio: { draw } (canvas 2D animado) | { src:'img.png' } | { emoji:'🐱' } | { el: Element }
       onAttention: () => {…},              // se llama cada ~1,4 s con el bocadillo visible (p. ej. hacer saltar al personaje)
       theme: { bubble:'#fff', text:'#8b5cc2', accent:'#ff6fae', accent2:'#f37fb4', shadow:'#c43c7d' }   // colores del juego
     });
   ===================================================================== */
(function () {
  'use strict';
  if (window.AppUpdateKit) return;
  const Cap = window.Capacitor;
  const isAndroid = () => !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.getPlatform && Cap.getPlatform() === 'android');
  const EN = { updTitle: 'There is a new game update, do you want to update now?', updYes: 'Update', updNo: 'Not now', updWait: 'Opening Google Play…' };
  const K = window.AppUpdateKit = { version: 1, pending: false, visible: false };
  let O = null, plugin = null, busy = false, cool = 0, hiddenAt = 0, poll = 0, att = 0, root = null, raf = 0;
  const tx = k => { try { const v = O.t && O.t(k); if (v != null && v !== k) return v; } catch (e) { } return EN[k]; };
  function css() {
    if (document.getElementById('au-css')) return; const th = Object.assign({ bubble: '#ffffff', text: '#8b5cc2', accent: '#ff6fae', accent2: '#f37fb4', shadow: '#c43c7d', dim: 'rgba(80,40,110,.28)' }, O.theme || {});
    const s = document.createElement('style'); s.id = 'au-css'; s.textContent = `
.au-ov{position:fixed;inset:0;z-index:90;background:${th.dim};display:flex;align-items:center;justify-content:center;font-family:var(--mf,inherit);touch-action:none;animation:auFade .25s ease-out}
.au-ov *{box-sizing:border-box}
.au-col{display:flex;flex-direction:column;align-items:center;gap:6px;width:100%}
.au-bubble{position:relative;width:min(88vw,360px);background:${th.bubble};color:${th.text};border-radius:30px;padding:20px 18px 16px;text-align:center;box-shadow:0 8px 0 rgba(180,120,200,.45),0 18px 36px rgba(100,50,130,.3);animation:auPop .55s cubic-bezier(.3,1.6,.5,1)}
.au-bubble.abs{position:absolute;left:50%;transform:translateX(-50%)}
.au-bubble::after{content:"";position:absolute;left:var(--tail,50%);bottom:-15px;margin-left:-15px;border:15px solid transparent;border-top-color:${th.bubble};border-bottom:0;filter:drop-shadow(0 4px 0 rgba(180,120,200,.45))}
.au-txt{font-weight:700;font-size:clamp(18px,5.4vw,23px);line-height:1.22}
.au-go{display:block;width:100%;margin:14px 0 4px;font-family:inherit;font-weight:700;font-size:clamp(24px,7.4vw,32px);padding:16px 12px;border:0;border-radius:32px;color:#fff;cursor:pointer;background:linear-gradient(180deg,${th.accent2},${th.accent});box-shadow:0 6px 0 ${th.shadow},0 0 0 3px rgba(255,255,255,.9),0 0 20px 5px ${th.accent}88;text-shadow:0 2px 0 rgba(0,0,0,.15);animation:auPulse 1.1s ease-in-out infinite}
.au-go:active{transform:translateY(3px)}
.au-no{display:block;margin:6px auto 0;font-family:inherit;font-weight:600;font-size:14px;color:${th.text};opacity:.7;background:none;border:0;text-decoration:underline;cursor:pointer;padding:6px 12px}
.au-char{width:130px;height:130px;display:flex;align-items:center;justify-content:center;font-size:84px;animation:auBob 1s ease-in-out infinite}.au-char canvas,.au-char img{width:100%;height:100%;object-fit:contain}
@keyframes auFade{from{opacity:0}to{opacity:1}}@keyframes auPop{0%{transform:scale(.5);opacity:0}100%{transform:scale(1);opacity:1}}
.au-bubble.abs{animation:auPopAbs .55s cubic-bezier(.3,1.6,.5,1)}@keyframes auPopAbs{0%{transform:translateX(-50%) scale(.5);opacity:0}100%{transform:translateX(-50%) scale(1);opacity:1}}
@keyframes auPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}@keyframes auBob{0%,100%{transform:translateY(0) scale(1,1)}45%{transform:translateY(-14px) scale(.96,1.05)}70%{transform:translateY(0) scale(1.06,.94)}}`;
    document.head.appendChild(s);
  }
  function hide() { if (root) { root.remove(); root = null; } cancelAnimationFrame(raf); clearInterval(att); K.visible = false; }
  function show() {
    if (root || !O) return; css(); K.visible = true;
    const ov = root = document.createElement('div'); ov.className = 'au-ov';
    ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach(ev => ov.addEventListener(ev, e => e.stopPropagation()));
    const b = document.createElement('div'); b.className = 'au-bubble';
    b.innerHTML = '<div class="au-txt"></div><button class="au-go"></button><button class="au-no"></button>';
    b.querySelector('.au-txt').textContent = tx('updTitle'); const go = b.querySelector('.au-go'), no = b.querySelector('.au-no'); go.textContent = tx('updYes'); no.textContent = tx('updNo');
    let a = null; try { a = O.anchor && O.anchor(); } catch (e) { }
    if (a && !O.character) { b.classList.add('abs'); b.style.bottom = Math.max(8, innerHeight - a.y + 18) + 'px'; b.style.setProperty('--tail', Math.min(88, Math.max(12, (a.x - (innerWidth - Math.min(innerWidth * .88, 360)) / 2) / Math.min(innerWidth * .88, 360) * 100)) + '%'); ov.appendChild(b); }
    else { const col = document.createElement('div'); col.className = 'au-col'; col.appendChild(b); const c = O.character || { emoji: '🙂' }, ce = document.createElement('div'); ce.className = 'au-char';
      if (c.el) ce.appendChild(c.el); else if (c.src) { const im = new Image(); im.src = c.src; ce.appendChild(im); } else if (c.draw) { const cv = document.createElement('canvas'); cv.width = cv.height = 260; ce.appendChild(cv); const g = cv.getContext('2d'), t0 = performance.now(); const loop = () => { g.clearRect(0, 0, 260, 260); try { c.draw(g, (performance.now() - t0) / 1000, 260, 260); } catch (e) { } raf = requestAnimationFrame(loop); }; loop(); } else ce.textContent = c.emoji || '🙂';
      col.appendChild(ce); b.style.marginBottom = '14px'; ov.appendChild(col); }
    go.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); run(go); });
    no.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); cool = Infinity; hide(); }); // vuelve a salir al reabrir / volver a la app
    document.body.appendChild(ov);
    if (O.onAttention) { att = setInterval(() => { try { O.onAttention(); } catch (e) { } }, 1400); try { O.onAttention(); } catch (e) { } }
  }
  async function run(btn) {
    if (busy || !plugin) return; busy = true; if (btn) { btn.textContent = tx('updWait'); btn.disabled = true; }
    let r = null;
    try { r = await plugin.performImmediateUpdate(); } catch (e) { r = { code: 2 }; }
    busy = false; cool = performance.now() + 20000; // al volver de la pantalla de Play no repetimos el aviso al instante
    if (r && r.code === 0) return; // aceptada: Play reinicia la app
    hide(); K.pending = true; // cancelada o fallida: seguimos pendientes; vuelve a salir en el próximo arranque/regreso
  }
  async function check() {
    if (!plugin || busy) return;
    try { const i = await plugin.getAppUpdateInfo(), av = i && i.updateAvailability; K.pending = (av === 2 || av === 3) && i.immediateUpdateAllowed !== false; } catch (e) { K.pending = false; }
    if (K.pending) pump();
  }
  function pump() { clearInterval(poll); poll = setInterval(() => { if (!K.pending) { clearInterval(poll); return; } if (root || busy || performance.now() < cool) return; let ok = true; try { ok = !O.canShow || O.canShow(); } catch (e) { } if (ok) { clearInterval(poll); show(); } }, 700); }
  K.init = function (opts) {
    O = opts || {}; plugin = window.__AUPDATE_MOCK || null; // __AUPDATE_MOCK: solo para pruebas en navegador
    if (!plugin) { if (!isAndroid()) return false; try { plugin = Cap.Plugins?.AppUpdate || Cap.registerPlugin?.('AppUpdate'); } catch (e) { plugin = null; } }
    if (!plugin) return false;
    document.addEventListener('visibilitychange', () => { if (document.hidden) { hiddenAt = Date.now(); return; } if (hiddenAt && Date.now() - hiddenAt > 30000 && !busy && !root) { hiddenAt = 0; cool = 0; check(); } });
    setTimeout(check, O.delay != null ? O.delay : 2500); return true;
  };
  K._check = check; K._show = show; K._hide = hide;
})();
