/* =====================================================================
   RoomInvite v1 · invitar a una sala PRIVADA con un enlace https que abre el juego directamente en esa sala.
   - share(code)  → hoja de compartir nativa (@capacitor/share) con mensaje + enlace; reserva: navigator.share; reserva 2: copiar.
   - onJoin(fn)   → fn(CODE) se llama cuando el juego se abre desde una invitación (app instalada: esquema ericsoul-<juego>://sala/CODE
                    o enlace https; navegador: ?sala=CODE / ?copa=CODE / ?room=CODE). Sirve para unirse a la sala automáticamente.
   - Enlace compartido: https://eric-soul-sala.ericpaloppalop14.workers.dev/<juego>/<CODE>
       página en Cloudflare: en Android intenta abrir la app (intent://) y, si no está instalada, lleva a la ficha de Google Play.
   Config (window.ROOM_INVITE): { game:'pegoton', name:'Pegotón Arena', pkg:'com.ericsoul.pegotonarena', lang:'es' }
   ===================================================================== */
(function () {
  'use strict';
  if (window.RoomInvite) return;
  var C = window.ROOM_INVITE || {}, Cap = window.Capacitor;
  var BASE = C.base || 'https://eric-soul-sala.ericpaloppalop14.workers.dev';
  var SCHEME = C.scheme || ('ericsoul-' + (C.game || 'juego'));
  var D = {
    es: { share: 'Compartir', msg: '¡Entra en mi sala privada de {n}! Código: {c}', copied: '📋 ¡Enlace copiado! Pégalo en el chat', code: 'Código', invite: 'Invita a tus amigos', onTitle: 'Modo online', pub: 'Sala pública', pubS: 'Juega contra gente de todo el mundo', priv: 'Sala privada', privS: 'Solo con tus amigos · código y enlace', cancel: 'Cancelar' },
    en: { share: 'Share', msg: 'Join my private room in {n}! Code: {c}', copied: '📋 Link copied! Paste it in the chat', code: 'Code', invite: 'Invite your friends', onTitle: 'Online mode', pub: 'Public room', pubS: 'Play against people worldwide', priv: 'Private room', privS: 'Only with your friends · code and link', cancel: 'Cancel' },
    'pt-BR': { share: 'Compartilhar', msg: 'Entre na minha sala privada de {n}! Código: {c}', copied: '📋 Link copiado! Cole no chat', code: 'Código', invite: 'Convide seus amigos', onTitle: 'Modo online', pub: 'Sala pública', pubS: 'Jogue contra gente do mundo todo', priv: 'Sala privada', privS: 'Só com seus amigos · código e link', cancel: 'Cancelar' },
    fr: { share: 'Partager', msg: 'Rejoins mon salon privé sur {n} ! Code : {c}', copied: '📋 Lien copié ! Colle-le dans le chat', code: 'Code', invite: 'Invite tes amis', onTitle: 'Mode en ligne', pub: 'Salon public', pubS: 'Joue contre des gens du monde entier', priv: 'Salon privé', privS: 'Seulement avec tes amis · code et lien', cancel: 'Annuler' },
    de: { share: 'Teilen', msg: 'Komm in meinen privaten Raum in {n}! Code: {c}', copied: '📋 Link kopiert! Füge ihn im Chat ein', code: 'Code', invite: 'Lade deine Freunde ein', onTitle: 'Online-Modus', pub: 'Öffentlicher Raum', pubS: 'Spiel gegen Leute aus aller Welt', priv: 'Privater Raum', privS: 'Nur mit deinen Freunden · Code und Link', cancel: 'Abbrechen' },
    it: { share: 'Condividi', msg: 'Entra nella mia stanza privata di {n}! Codice: {c}', copied: '📋 Link copiato! Incollalo nella chat', code: 'Codice', invite: 'Invita i tuoi amici', onTitle: 'Modalità online', pub: 'Stanza pubblica', pubS: 'Gioca contro persone di tutto il mondo', priv: 'Stanza privata', privS: 'Solo con i tuoi amici · codice e link', cancel: 'Annulla' },
    ja: { share: 'シェア', msg: '{n}のプライベートルームに参加しよう！コード：{c}', copied: '📋 リンクをコピーしました！チャットに貼り付けてね', code: 'コード', invite: '友だちを招待', onTitle: 'オンラインモード', pub: '公開ルーム', pubS: '世界中の人と対戦', priv: 'プライベートルーム', privS: '友だちだけ・コードとリンク', cancel: 'キャンセル' },
    ko: { share: '공유', msg: '{n} 비공개 방에 들어와! 코드: {c}', copied: '📋 링크 복사 완료! 채팅에 붙여넣으세요', code: '코드', invite: '친구 초대', onTitle: '온라인 모드', pub: '공개 방', pubS: '전 세계 사람들과 대결', priv: '비공개 방', privS: '친구들끼리만 · 코드와 링크', cancel: '취소' },
    'zh-Hans': { share: '分享', msg: '快来我在{n}的私人房间！房间码：{c}', copied: '📋 链接已复制！粘贴到聊天里吧', code: '房间码', invite: '邀请好友', onTitle: '在线模式', pub: '公开房间', pubS: '与全世界的玩家对战', priv: '私人房间', privS: '仅限好友 · 房间码和链接', cancel: '取消' },
    'zh-Hant': { share: '分享', msg: '快來我在{n}的私人房間！房間碼：{c}', copied: '📋 連結已複製！貼到聊天裡吧', code: '房間碼', invite: '邀請好友', onTitle: '線上模式', pub: '公開房間', pubS: '與全世界的玩家對戰', priv: '私人房間', privS: '僅限好友 · 房間碼和連結', cancel: '取消' }
  };
  function tx(k, lang) {
    var l = String(lang || C.lang || navigator.language || 'es'), o = D[l] || D[l.slice(0, 2)] || (l.indexOf('zh') === 0 ? D[/Hant|TW|HK/.test(l) ? 'zh-Hant' : 'zh-Hans'] : null) || (l.indexOf('pt') === 0 ? D['pt-BR'] : null) || D.es;
    return o[k];
  }
  function clean(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); }
  function link(code) { return BASE + '/' + (C.game || 'juego') + '/' + clean(code); }
  function plugin(n) {
    if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return null;
    try {
      if (Cap.Plugins && Cap.Plugins[n]) return Cap.Plugins[n];
      return typeof Cap.registerPlugin === 'function' ? Cap.registerPlugin(n) : null;
    } catch (e) { return null; }
  }
  function copy(t) {
    return new Promise(function (ok) {
      try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(function () { ok(true); }, function () { ok(fb()); }); } catch (e) { }
      ok(fb());
      function fb() { try { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0;top:0'; document.body.appendChild(a); a.select(); var r = document.execCommand('copy'); a.remove(); return !!r; } catch (e) { return false; } }
    });
  }
  /** → Promise<'shared'|'copied'|'fail'|'cancel'> */
  function share(code, o) {
    o = o || {}; code = clean(code); var url = link(code), name = o.name || C.name || 'el juego';
    var text = tx('msg', o.lang).replace('{n}', name).replace('{c}', code);
    var Sh = window.__SHARE_MOCK || plugin('Share');
    var step = Sh ? Sh.share({ title: name, text: text, url: url, dialogTitle: tx('share', o.lang) }).then(function () { return 'shared'; }) : Promise.reject('no-plugin');
    return step.catch(function (e) {
      if (e && /cancel/i.test(String(e.message || e))) return 'cancel';
      if (navigator.share && !Sh) return navigator.share({ title: name, text: text, url: url }).then(function () { return 'shared'; }, function (er) { return er && er.name === 'AbortError' ? 'cancel' : copy(text + '\n' + url).then(function (k) { return k ? 'copied' : 'fail'; }); });
      return copy(text + '\n' + url).then(function (k) { return k ? 'copied' : 'fail'; });
    });
  }

  /** Elección «Modo online»: Sala pública / Sala privada (nunca se entra a una pública sin elegirla). o:{onPublic,onPrivate,lang,accent,accent2,shadow,text} */
  function choose(o) {
    o = o || {}; if (document.getElementById('ri-ch')) return; var th = { a: o.accent || '#3fb8ff', b: o.accent2 || '#2a7bd6', s: o.shadow || '#1a4f9a', t: o.text || '#7a3fb0' };
    var st = document.createElement('style'); st.id = 'ri-ch-css'; if (!document.getElementById('ri-ch-css')) { st.textContent = '.ri-ch{position:fixed;inset:0;z-index:2147480000;background:rgba(40,16,60,.6);display:flex;align-items:center;justify-content:center;padding:14px;font-family:var(--mf,Fredoka,system-ui,sans-serif);animation:riF .2s}.ri-ch *{box-sizing:border-box}.ri-card{width:min(92vw,380px);background:#fff;border-radius:30px;padding:18px 16px 12px;text-align:center;box-shadow:0 8px 0 rgba(120,70,160,.4),0 20px 40px rgba(0,0,0,.3);animation:riP .45s cubic-bezier(.3,1.6,.5,1)}.ri-card h3{margin:0 0 10px;font-size:24px;color:' + th.t + '}.ri-b{display:flex;flex-direction:column;align-items:center;width:100%;margin:8px 0;padding:14px 10px;border:0;border-radius:26px;color:#fff;font:700 26px/1.1 inherit;font-family:inherit;cursor:pointer;text-shadow:0 2px 0 rgba(0,0,0,.18)}.ri-b small{font-size:13px;font-weight:600;margin-top:4px;opacity:.95;text-shadow:none}.ri-b.p{background:linear-gradient(180deg,#8fe3ff,' + th.a + ' 55%,' + th.b + ');box-shadow:0 6px 0 ' + th.s + '}.ri-b.v{background:linear-gradient(180deg,#ffb3d6,#ff6fae);box-shadow:0 6px 0 #c43c7d}.ri-b:active{transform:translateY(3px)}.ri-x{background:none;border:0;color:' + th.t + ';opacity:.7;font:600 15px inherit;font-family:inherit;text-decoration:underline;padding:8px;cursor:pointer}@keyframes riF{from{opacity:0}}@keyframes riP{from{transform:scale(.6);opacity:0}}'; document.head.appendChild(st); }
    var ov = document.createElement('div'); ov.id = 'ri-ch'; ov.className = 'ri-ch'; ov.innerHTML = '<div class="ri-card"><h3></h3><button class="ri-b p" data-k="pub"><span></span><small></small></button><button class="ri-b v" data-k="priv"><span></span><small></small></button><button class="ri-x"></button></div>';
    var q = function (s) { return ov.querySelector(s); };
    q('h3').textContent = '🌐 ' + tx('onTitle', o.lang); q('[data-k=pub] span').textContent = '🌍 ' + tx('pub', o.lang); q('[data-k=pub] small').textContent = tx('pubS', o.lang); q('[data-k=priv] span').textContent = '👥 ' + tx('priv', o.lang); q('[data-k=priv] small').textContent = tx('privS', o.lang); q('.ri-x').textContent = tx('cancel', o.lang);
    ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach(function (ev) { ov.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    var close = function () { ov.remove(); };
    q('[data-k=pub]').onclick = function () { close(); o.onPublic && o.onPublic(); }; q('[data-k=priv]').onclick = function () { close(); o.onPrivate && o.onPrivate(); }; q('.ri-x').onclick = close; ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.body.appendChild(ov);
  }
  // ---- recibir la invitación
  var handlers = [], seen = '', pend = '';
  function fromUrl(u) {
    if (!u) return '';
    var m = /[?&](?:sala|copa|room|r)=([A-Za-z0-9]{3,8})/i.exec(u) || /^[a-z0-9-]+:\/\/(?:sala|room)\/([A-Za-z0-9]{3,8})/i.exec(u) || new RegExp('/' + (C.game || 'juego') + '/([A-Za-z0-9]{3,8})(?:[/?#]|$)', 'i').exec(u);
    return m ? clean(m[1]) : '';
  }
  function fire(code) {
    code = clean(code); if (!code) return; if (window.TeamGroup && TeamGroup.intercept(code)) return; if (!handlers.length) { pend = code; return; } pend = '';
    // esperar a que el servidor online (Cloudflare) esté comprobado: si no, la unión podría ir por la vía de reserva y no encontrar la sala
    var go = function () { handlers.forEach(function (h) { try { h(code); } catch (e) { } }); }, done = false, once = function () { if (!done) { done = true; setTimeout(go, 350); } };
    try { if (window.OnlineCF && window.ONLINE_URL) { var t0 = Date.now(), iv = setInterval(function () { if (document.documentElement.dataset.online === 'cf' || OnlineCF.ready || Date.now() - t0 > 45000) { clearInterval(iv); once(); } }, 200); return; } } catch (e) { }
    go();
  }
  function take(u) { var c = fromUrl(u); if (c) { try { history.replaceState(null, '', location.pathname); } catch (e) { } fire(c); } }
  var R = window.RoomInvite = {
    version: 1, link: link, share: share, choose: choose, t: tx, copy: copy, fromUrl: fromUrl, scheme: SCHEME,
    onJoin: function (fn) { handlers.push(fn); if (pend) { var c = pend; pend = ''; setTimeout(function () { fire(c); }, 0); } }
  };
  var A = window.__APP_MOCK || plugin('App');
  if (A) {
    // Android retains its original launch intent across page navigation.
    // Consume that intent once per app session; warm links are always live.
    var launchKey = 'roominvite.native.launch.' + (C.game || 'juego'), launchRead = false;
    try { launchRead = sessionStorage.getItem(launchKey) === '1'; if (!launchRead) sessionStorage.setItem(launchKey, '1'); } catch (e) { }
    try { A.addListener('appUrlOpen', function (e) { take(e && e.url); }); } catch (e) { }
    if (!launchRead) try { A.getLaunchUrl().then(function (r) { r && r.url && take(r.url); }, function () { }); } catch (e) { }
  }
  if (location.search && !C.noQuery) setTimeout(function () { take(location.search); }, 600);
  window.addEventListener('rinvite', function (e) { fire(e.detail); }); // pruebas
})();
