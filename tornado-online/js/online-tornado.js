/* =====================================================================
   TORNADO LIMPIEZA · ONLINE (v1.0.6)
   Red (servidor Cloudflare común de los juegos de Eric, el mismo que Mochi Racers) + pantallas:
   - Sala pública: emparejamiento rápido (/quick) y bots de relleno hasta 6.
   - Sala privada: código + botón grande «Compartir» con enlace que abre la sala directamente.
   - Modo equipo: desde la sala privada, «Jugar en pública con mis amigos» (y luego volver juntos a la sala).
   - Chat (sigue funcionando tras la partida y al volver a la sala), marcador en vivo y podio final.
   - En pública la pausa NUNCA para la partida; en privada pausa para todos.
   El núcleo de la partida (mundo, avatares, bots) está en game.js (window.TG).
   ===================================================================== */
(function () {
  'use strict';
  var QS = new URLSearchParams(location.search), GAME = 'tornado', MAXP = 6, DUR = Math.max(10, Math.min(300, +QS.get('dur') || 90)), PUB_WAIT = 12000, START_IN = 5500;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var rnd = function (n) { return Math.random().toString(36).slice(2, 2 + (n || 8)); };
  var TG = function () { return window.TG; };
  var BOTN = ['Lucía_09', 'Pablo', 'kiwi.mx', 'Nerea', 'Teo2011', 'Marta G.', 'TigreIker', 'Sofi 🌸', 'alexgamer7', 'Noa', 'Rubén_77', 'Valentina', 'ElPanda_10', 'ines.vega', 'Hugo', 'Aitana', 'Dani', 'Candela', 'turbo_leo', 'Martina'];
  var QUICK = ['¡Hola! 👋', '¡Otra! 🔄', '¡Buena partida! 🏆', '¡Os voy a barrer! 🌪️', 'Jajaja 😂', '¡Qué rápido! ⚡'];
  var myId = (function () { try { var v = sessionStorage.getItem('tl_onl_id'); if (!v) { v = 'p' + rnd(10); sessionStorage.setItem('tl_onl_id', v); } return v; } catch (e) { return 'p' + rnd(10); } })();
  var S = { room: null, code: '', pub: false, phase: 'idle', j: 0, peers: new Map(), lead: false, leaderId: '', chat: [], deadline: 0, mid: '', match: null, fins: {}, ended: false, results: null, privCode: '', team: '', fill: true, local: false, qb: [], adBusy: false, pendGo: null, tries: 0, unread: 0, endT: 0, quitting: false, srv: null };
  function name() { var n = ''; try { n = localStorage.getItem('tl_onl_name') || ''; } catch (e) { } if (!n) { n = 'Limpiadora' + (10 + Math.floor(Math.random() * 89)); try { localStorage.setItem('tl_onl_name', n); } catch (e) { } } return n; }
  function setName(n) { n = String(n || '').replace(/[<>]/g, '').trim().slice(0, 14); if (n) try { localStorage.setItem('tl_onl_name', n); } catch (e) { } return name(); }
  function charId() { return TG() ? TG().ch.id : 'dona'; }

  // ---------------------------------------------------------------- servidor
  // /health no comprueba el origen; /quick sí (si la web no está autorizada en el servidor, da 403)
  function serverOk() {
    if (S.srv) return S.srv;
    var O = window.OnlineCF; if (!O || !O.base()) return Promise.resolve(false);
    S.srv = O.check().then(function (ok) {
      if (!ok) return false;
      return fetch(O.base() + '/quick?game=' + GAME + '-ping&max=8', { cache: 'no-store' }).then(function (r) { return r.ok; }).catch(function () { return false; });
    }).then(function (ok) { if (!ok) setTimeout(function () { S.srv = null; }, 15000); return ok; });
    return S.srv;
  }
  function send(d) { if (S.room && !S.local) S.room.send(d); }
  function sendTo(id, d) { if (S.room && !S.local) S.room.sendTo(id, d); }

  // ---------------------------------------------------------------- salas
  function leaveRoom() { var r = S.room; S.room = null; if (r) { try { r.close(); } catch (e) { } } S.peers.clear(); S.phase = 'idle'; S.local = false; S.lead = false; }
  function connect(code, pub) {
    leaveRoom(); S.code = code; S.pub = pub; S.j = Date.now(); S.phase = 'lobby'; S.match = null; S.deadline = 0; S.ended = false;
    var r = S.room = new OnlineCF.Room({ game: GAME, room: code, id: myId, name: name(), max: MAXP, meta: { j: S.j, c: charId(), tm: S.team } });
    r.on('open', function (m) { if (S.room !== r) return; S.tries = 0; (m.peers || []).forEach(addPeer); elect(); send({ t: 'hi', c: charId(), n: name(), tm: S.team }); showLobby(); });
    r.on('reconnected', function (m) { if (S.room !== r) return; S.peers.clear(); (m.peers || []).forEach(addPeer); elect(); });
    r.on('join', function (m) {
      if (S.room !== r) return; addPeer(m); elect();
      if (S.lead) { if (S.phase === 'play' || S.phase === 'end') { if (S.pub) sendTo(m.id, { t: 'busy' }); else sendTo(m.id, { t: 'lb', ph: 'play', fill: S.fill }); } else lobbyBeat(); }
      if (S.phase === 'lobby') renderLobby(); sysMsg('👋 ' + (m.name || 'Alguien') + ' ha entrado');
    });
    r.on('leave', function (m) {
      if (S.room !== r) return; var p = S.peers.get(m.id); S.peers.delete(m.id); elect();
      if (S.match) { var sl = slotOf(m.id); if (sl >= 0) TG().netGone(sl); }
      if (S.phase === 'lobby') renderLobby(); if (p) sysMsg('🚪 ' + p.n + ' se ha ido');
      if (S.lead && S.phase === 'end') tryFinish();
    });
    r.on('msg', function (d, from) { if (S.room === r) onMsg(d, from); });
    r.on('error', function (e) {
      if (S.room !== r) return;
      if (e.type === 'full') { if (S.pub) { leaveRoom(); quickJoin(); } else { leaveRoom(); toastMsg('Esa sala está llena (máximo 6)'); toMenu(); } }
    });
    r.on('close', function (e) { if (S.room !== r || S.quitting) return; S.room = null; toastMsg('Se ha perdido la conexión online'); if (S.phase !== 'play') toMenu(); });
  }
  function addPeer(m) { var meta = {}; try { meta = m.meta ? JSON.parse(m.meta) : {}; } catch (e) { } var o = S.peers.get(m.id) || {}; S.peers.set(m.id, { id: m.id, n: o.n || m.name || 'Jugador', c: o.c || meta.c || 'dona', j: meta.j || Date.now(), tm: o.tm != null ? o.tm : (meta.tm || '') }); }
  function people() { var a = [{ id: myId, n: name(), c: charId(), j: S.j, tm: S.team, me: true }]; S.peers.forEach(function (p) { a.push(p); }); a.sort(function (x, y) { return x.j - y.j || (x.id < y.id ? -1 : 1); }); return a; }
  function elect() {
    var ps = people(), lid = ps[0].id, was = S.lead; S.leaderId = lid; S.lead = lid === myId;
    if (S.lead && !was) { if (S.pub && S.phase === 'lobby' && !S.deadline) S.deadline = Date.now() + PUB_WAIT; if (S.match && TG()) TG().netLead(true); }
    if (!S.lead && was && S.match && TG()) TG().netLead(false);
  }
  function slotOf(id) { if (!S.match) return -1; for (var i = 0; i < S.match.roster.length; i++) if (S.match.roster[i].id === id) return i; return -1; }
  function quickJoin() {
    S.tries++; showLobby(true);
    if (S.tries > 3) { connect('Q' + OnlineCF.code(6), true); return; }
    OnlineCF.quick(GAME, MAXP).then(function (r) { if (!r || !r.room) throw 0; connect(r.room, true); }).catch(function () { toastMsg('No se pudo buscar partida'); toMenu(); });
  }
  function createPrivate() { S.team = ''; S.privCode = ''; connect(OnlineCF.code(5), false); }
  function joinPrivate(code) { code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length < 4) { toastMsg('Escribe el código de la sala'); return; } S.team = ''; S.privCode = ''; connect(code, false); }

  // ---------------------------------------------------------------- mensajes
  function onMsg(d, from) {
    if (!d || typeof d !== 'object') return; var p = S.peers.get(from);
    switch (d.t) {
      case 'hi': if (p) { p.c = String(d.c || p.c).slice(0, 20); p.n = String(d.n || p.n).slice(0, 16); p.tm = String(d.tm || '').slice(0, 12); } if (S.phase === 'lobby') renderLobby(); break;
      case 'lb': if (from !== S.leaderId) break; S.remoteLeft = d.left; S.remoteAt = Date.now(); if (d.fill != null) S.fill = !!d.fill; S.remotePh = d.ph || 'lobby'; if (S.phase === 'lobby') renderLobby(); break;
      case 'busy': if (S.pub && S.phase === 'lobby') { leaveRoom(); quickJoin(); } break;
      case 'go': onGo(d, from); break;
      case 'st': if (S.match && S.match.roster[d.i] && S.match.roster[d.i].id === from) TG().netState(d.i, +d.x || 0, +d.z || 0, +d.R || 0.9, d.s | 0, d.k | 0); break;
      case 'bt': if (S.match && from === S.leaderId && !S.lead && Array.isArray(d.a)) d.a.forEach(function (b) { var r = S.match.roster[b[0]]; if (r && r.bot) TG().netState(b[0], +b[1], +b[2], +b[3], b[4] | 0, b[5] | 0); }); break;
      case 'e': if (S.match && S.match.roster[d.i] && S.match.roster[d.i].id === from) TG().netEat(d.i, Array.isArray(d.p) ? d.p : null, Array.isArray(d.n) ? d.n : null); break;
      case 'eb': if (S.match && Array.isArray(d.a)) d.a.forEach(function (b) { var r = S.match.roster[b[0]]; if (r && r.bot) TG().netEat(b[0], [b[1]], null); }); break;
      case 'fin': if (S.match && d.mid === S.match.mid) { S.fins[from] = { s: d.s | 0, k: d.k | 0 }; if (S.lead) tryFinish(); } break;
      case 'end': if (S.match && d.mid === S.match.mid && from === S.leaderId) applyEnd(d.sc); break;
      case 'cm': addChat({ n: p ? p.n : 'Jugador', m: String(d.m || '').slice(0, 90), me: false }); break;
      case 'pz': if (!S.pub && S.match && TG()) { TG().pauseNet(!!d.on); if (d.on) setPauseWho(p ? p.n : ''); } break;
      case 'pub': if (!S.pub && from === S.leaderId && d.room) { S.privCode = S.code; S.team = S.code; sysMsg('🌍 ¡Vamos juntos a una sala pública!'); connect(String(d.room), true); } break;
    }
  }
  // líder: latido de la sala (cuenta atrás pública / estado)
  function lobbyBeat() {
    if (!S.lead || S.phase !== 'lobby') return;
    var left = S.pub ? Math.max(0, S.deadline - Date.now()) : -1; send({ t: 'lb', left: left, fill: S.fill, ph: 'lobby' });
    if (S.pub && (left <= 0 || people().length >= MAXP)) startMatch();
  }
  setInterval(function () { if (S.room && S.lead && S.phase === 'lobby') lobbyBeat(); if (S.phase === 'lobby') renderLobbyInfo(); }, 1000);
  setInterval(function () { if (S.qb.length && S.match) { send({ t: 'eb', a: S.qb.splice(0, 60) }); } }, 150);

  function startMatch() {
    if (!S.lead || S.phase !== 'lobby') return;
    var ps = people().slice(0, MAXP), roster = ps.map(function (p) { return { id: p.id, n: p.n, c: p.c, tm: p.tm || '' }; });
    if (S.fill || S.pub || roster.length < 2) { var ids = (TG() && TG().charIds) || ['dona'], used = {}; roster.forEach(function (r) { used[r.n] = 1; });
      while (roster.length < MAXP) { var nm; do { nm = BOTN[Math.floor(Math.random() * BOTN.length)]; } while (used[nm]); used[nm] = 1; roster.push({ id: 'bot' + roster.length, n: nm, c: ids[Math.floor(Math.random() * ids.length)], bot: true }); } }
    var tg = TG(), np = tg ? tg.nPlaces : 1, pl = S.pub ? Math.floor(Math.random() * Math.min(3, np)) : (tg ? Math.min(tg.PLi, np - 1) : 0);
    var go = { t: 'go', mid: rnd(8), seed: (Math.random() * 1e9) | 0, pl: pl, dur: DUR, roster: roster, inMs: START_IN };
    send(go); onGo(go, myId);
  }
  function onGo(d, from) {
    if (from !== S.leaderId && from !== myId) return; if (S.match && S.match.mid === d.mid) return;
    var me = -1; (d.roster || []).forEach(function (r, i) { if (r.id === myId) me = i; });
    if (me < 0) { S.remotePh = 'play'; if (S.phase === 'lobby') renderLobby(); return; }
    var at = performance.now() + Math.max(1500, (d.inMs || START_IN) - 120);
    var cfg = { seed: d.seed | 0, pl: d.pl | 0, dur: d.dur || DUR, roster: d.roster, me: me, lead: S.lead, pub: S.pub, startAt: at };
    S.match = { mid: d.mid, roster: d.roster, me: me }; S.fins = {}; S.ended = false; S.results = null; S.phase = 'play'; S.qb.length = 0;
    if (S.adBusy) { S.pendGo = cfg; return; }
    TG().startOnline(cfg);
  }
  // fin de partida: cada uno manda su resultado; el líder junta todo y manda el resultado final
  function localEnd(fin) {
    if (!S.match) return; S.phase = 'end'; S.ended = true; S.endT = Date.now();
    if (fin) { S.fins[myId] = fin; send({ t: 'fin', mid: S.match.mid, s: fin.s, k: fin.k }); }
    if (S.lead) { tryFinish(); setTimeout(function () { tryFinish(true); }, 2600); }
    else setTimeout(function () { if (S.phase === 'end' && !S.results) applyEnd(null); }, 4500);
  }
  function tryFinish(force) {
    if (!S.lead || !S.match || S.results || !S.ended) return;
    var hum = S.match.roster.filter(function (r) { return !r.bot && (r.id === myId || S.peers.has(r.id)); }), all = hum.every(function (r) { return S.fins[r.id]; });
    if (!all && !force) return;
    var ON = TG().ON, sc = ON.roster.map(function (p) { var f = S.fins[p.id]; return [p.slot, f ? f.s : p.s, f ? f.k : p.k]; });
    send({ t: 'end', mid: S.match.mid, sc: sc }); applyEnd(sc);
  }
  function applyEnd(sc) {
    if (S.results || !S.match) return; var ON = TG().ON;
    if (TG().G.mode === 'play' && !S.endingNow) { S.endingNow = 1; try { TG().endNow(); } finally { S.endingNow = 0; } if (S.results) return; } // el líder cerró: aquí también se para la partida
    if (sc) sc.forEach(function (x) { var p = ON.roster[x[0]]; if (p) { p.s = x[1] | 0; p.k = x[2] | 0; } });
    S.results = TG().onlineResults(); setTimeout(showPodium, 900);
  }

  // ---------------------------------------------------------------- chat
  function addChat(c) { S.chat.push(c); if (S.chat.length > 80) S.chat.shift(); renderChats(true); }
  function sysMsg(t) { addChat({ sys: true, m: t }); }
  function sendChat(t) { t = String(t || '').trim().slice(0, 90); if (!t) return; addChat({ n: name(), m: t, me: true }); send({ t: 'cm', m: t }); }
  function renderChats(fresh) {
    document.querySelectorAll('.ochat .chl').forEach(function (l) {
      var near = l.scrollHeight - l.scrollTop - l.clientHeight < 60;
      l.innerHTML = S.chat.length ? S.chat.map(function (c) { return c.sys ? '<p class="sys">' + esc(c.m) + '</p>' : '<p class="' + (c.me ? 'me' : '') + '"><b>' + esc(c.n) + '</b>' + esc(c.m) + '</p>'; }).join('') : '<p class="sys">Aquí podéis hablar 💬</p>';
      if (near || !fresh || (S.chat.length && S.chat[S.chat.length - 1].me)) l.scrollTop = l.scrollHeight;
    });
  }
  function chatHtml() { return '<div class="ochat"><div class="chl"></div><div class="chq">' + QUICK.map(function (q) { return '<button type="button" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div><form class="chin"><input maxlength="90" enterkeyhint="send" placeholder="Escribe un mensaje…" aria-label="Mensaje"><button type="submit" aria-label="Enviar">➤</button></form></div>'; }
  function wireChat(root) {
    root.querySelector('.chq').addEventListener('click', function (e) { var b = e.target.closest('button[data-q]'); if (b) { sendChat(b.dataset.q); click(); } });
    root.querySelector('.chin').addEventListener('submit', function (e) { e.preventDefault(); var i = e.target.querySelector('input'); sendChat(i.value); i.value = ''; click(); });
  }

  // ---------------------------------------------------------------- pantallas
  function click() { try { TG() && TG().click(); } catch (e) { } }
  function toastMsg(t) { try { TG() ? TG().toast(t, 'warn') : alert(t); } catch (e) { } }
  function toMenu() { S.quitting = true; leaveRoom(); S.match = null; S.privCode = ''; S.team = ''; S.tries = 0; if (TG()) TG().onlineMenu(); setTimeout(function () { S.quitting = false; }, 50); }
  function showLobby(searching) { if (!TG()) return; var G = TG().G; if (G.mode !== 'menu') TG().lobbyMode(); TG().show('sOnLobby'); S.searching = !!searching; renderLobby(); renderChats(); }
  function renderLobby() {
    var L = $('sOnLobby'); if (!L) return; var ps = people(), priv = !S.pub && !S.local;
    $('olTitle').textContent = S.pub ? (S.privCode ? '🌍 Pública con tus amigos' : '🌍 Sala pública') : '👥 Sala privada';
    $('olCodeRow').style.display = priv ? 'flex' : 'none'; $('olCode').textContent = S.code;
    $('olShare').style.display = priv ? '' : 'none';
    var html = ''; for (var i = 0; i < MAXP; i++) { var p = ps[i]; html += p ? '<div class="osl' + (p.me ? ' me' : '') + '"><i>' + (p.id === S.leaderId ? '👑' : '🌪️') + '</i><b>' + esc(p.n) + (p.me ? ' (tú)' : '') + '</b><small>' + esc(TG() ? TG().charName(p.c) : '') + (p.tm && p.tm === S.team && !p.me ? ' · amigo' : '') + '</small></div>' : '<div class="osl empty"><i>' + (S.pub || S.fill ? '🤖' : '·') + '</i><b>' + (S.pub ? 'Buscando…' : S.fill ? 'Hueco libre</b><small>bot si no entra nadie</small><b hidden>' : 'Libre') + '</b></div>'; }
    $('olSlots').innerHTML = html;
    $('olStart').style.display = priv && S.lead ? '' : 'none'; $('olBotsRow').style.display = priv && S.lead ? '' : 'none'; $('olBots').checked = S.fill;
    $('olTeamPub').style.display = priv && S.lead && ps.length > 1 ? '' : 'none';
    renderLobbyInfo();
  }
  function renderLobbyInfo() {
    var el = $('olInfo'); if (!el || S.phase !== 'lobby') return; var n = people().length;
    if (S.searching && !S.room) { el.textContent = '🔎 Buscando partida…'; return; }
    if (S.remotePh === 'play' && !S.lead) { el.textContent = '⏳ Hay una partida en curso: entrarás en la siguiente'; return; }
    if (S.pub) { var left = S.lead ? S.deadline - Date.now() : (S.remoteLeft != null ? S.remoteLeft - (Date.now() - (S.remoteAt || 0)) : PUB_WAIT); var s = Math.max(0, Math.ceil(left / 1000)); el.innerHTML = '🔎 Buscando jugadores… <b>' + s + ' s</b><small>Si no entran más, jugarás con bots</small>'; return; }
    el.innerHTML = S.lead ? (n > 1 ? '¡Ya sois ' + n + '! Pulsa <b>EMPEZAR</b> cuando queráis' : 'Pulsa <b>COMPARTIR</b> e invita a tus amigos') : '⏳ Esperando a que el anfitrión 👑 empiece…';
  }
  function showPodium() {
    var r = S.results; if (!r || !TG()) return; S.phase = 'end';
    var meI = -1; r.forEach(function (p, i) { if (p.me) meI = i; });
    var pod = [r[1], r[0], r[2]], med = ['🥈', '🥇', '🥉'], hh = [64, 92, 46];
    $('opPos').innerHTML = meI === 0 ? '🏆 ¡HAS GANADO! ¡Eres quien más ha limpiado!' : '¡Has quedado <b>' + (meI + 1) + 'º</b>!';
    $('opPod').innerHTML = pod.map(function (p, k) { return p ? '<div class="opc' + (p.me ? ' me' : '') + '"><div class="opn"><span class="opm">' + med[k] + '</span><b>' + esc(p.n) + '</b><small>' + esc(p.cn) + '</small><em>' + fmt(p.s) + '</em></div><div class="opb" style="height:' + hh[k] + 'px;--c:' + p.col + '">' + (k === 1 ? 1 : k === 0 ? 2 : 3) + '</div></div>' : '<div class="opc"></div>'; }).join('');
    $('opList').innerHTML = r.map(function (p, i) { return '<div class="opr' + (p.me ? ' me' : '') + '"><i style="background:' + p.col + '">' + (i + 1) + '</i><span>' + esc(p.n) + (p.bot ? ' 🤖' : '') + (p.gone ? ' (se fue)' : '') + '</span><small>' + p.k + ' cosas</small><em>' + fmt(p.s) + '</em></div>'; }).join('');
    // equipos (amigos que vinieron juntos desde la sala privada)
    var tms = {}; r.forEach(function (p) { if (p.tm) { tms[p.tm] = tms[p.tm] || { n: 0, s: 0 }; tms[p.tm].n++; tms[p.tm].s += p.s; } });
    var tk = Object.keys(tms).filter(function (k) { return tms[k].n > 1; }); $('opTeam').innerHTML = tk.map(function (k) { return '👥 Equipo de amigos: <b>' + fmt(tms[k].s) + '</b> puntos entre ' + tms[k].n; }).join('<br>'); $('opTeam').style.display = tk.length ? '' : 'none';
    $('opRoom').style.display = !S.pub && !S.local ? '' : 'none'; $('opFriends').style.display = S.pub && S.privCode ? '' : 'none';
    TG().show('sOnPodium'); renderChats(); try { TG().coin(); } catch (e) { }
  }
  function fmt(n) { return Math.round(n).toLocaleString('es-ES'); }
  var pauseWho = ''; function setPauseWho(n) { pauseWho = n; var e = $('pWho'); if (e) e.textContent = n ? 'Pausa de ' + n + ' (para todos)' : ''; }
  // tras el podio: intersticial (si toca) y después la acción
  function afterPodium(go) { S.adBusy = true; TG().afterOver(function () { S.adBusy = false; go(); if (S.pendGo) { var c = S.pendGo; S.pendGo = null; TG().startOnline(c); } }); }
  function again() {
    click();
    afterPodium(function () {
      if (S.local) { localMatch(); return; }
      if (S.pub) { S.tries = 0; S.match = null; leaveRoom(); quickJoin(); return; } // pública: otra partida YA, sin esperar a nadie
      backToRoom();
    });
  }
  function backToRoom() { S.match = null; S.results = null; S.phase = 'lobby'; S.remotePh = 'lobby'; send({ t: 'hi', c: charId(), n: name(), tm: S.team }); showLobby(); }
  // partida contra bots sin servidor (si la web no puede conectar)
  function localMatch() {
    leaveRoom(); S.local = true; S.pub = true; S.lead = true; S.leaderId = myId; S.code = ''; S.phase = 'lobby'; S.j = Date.now();
    var ids = (TG() && TG().charIds) || ['dona'], roster = [{ id: myId, n: name(), c: charId() }], used = {}; used[name()] = 1;
    while (roster.length < MAXP) { var nm; do { nm = BOTN[Math.floor(Math.random() * BOTN.length)]; } while (used[nm]); used[nm] = 1; roster.push({ id: 'bot' + roster.length, n: nm, c: ids[Math.floor(Math.random() * ids.length)], bot: true }); }
    var go = { t: 'go', mid: rnd(8), seed: (Math.random() * 1e9) | 0, pl: Math.floor(Math.random() * Math.min(3, TG().nPlaces)), dur: DUR, roster: roster, inMs: 3800 };
    S.match = null; onGo(go, myId);
  }

  // ---------------------------------------------------------------- elección (pública / privada / código)
  function openChooser() {
    var C = $('onChoose'); if (!C) return; click(); C.classList.remove('hidden'); $('ocName').value = name(); $('ocCode').value = ''; $('ocMsg').textContent = ''; $('ocBots').classList.add('hidden');
    $('ocState').textContent = '🔌 Conectando con el servidor…'; $('ocState').className = 'ocst';
    serverOk().then(function (ok) {
      $('ocState').textContent = ok ? '🟢 Servidor online listo' : '🔴 El servidor online no responde desde aquí'; $('ocState').className = 'ocst ' + (ok ? 'ok' : 'ko');
      if (!ok) { $('ocMsg').textContent = 'Puedes jugar igualmente una partida contra 5 bots.'; $('ocBots').classList.remove('hidden'); }
    });
  }
  function closeChooser() { var C = $('onChoose'); if (C) C.classList.add('hidden'); }
  function go(fn) { setName($('ocName').value); serverOk().then(function (ok) { if (!ok) { $('ocMsg').textContent = 'No hay conexión con el servidor online. Prueba «Partida contra bots».'; $('ocBots').classList.remove('hidden'); return; } closeChooser(); fn(); }); }
  function share() {
    var code = S.code, Cap = window.Capacitor, nat = Cap && Cap.isNativePlatform && Cap.isNativePlatform();
    var url = nat ? 'https://eric-soul-sala.ericpaloppalop14.workers.dev/' + GAME + '/' + code : location.origin + location.pathname + '?sala=' + code;
    var text = '¡Entra en mi sala de TORNADO LIMPIEZA! Código: ' + code;
    var Sh = nat ? (Cap.Plugins && Cap.Plugins.Share) || (Cap.registerPlugin && Cap.registerPlugin('Share')) : null;
    var done = function (k) { if (k === 'copied') toastMsg('📋 ¡Enlace copiado! Pégalo en el chat'); };
    var copy = function () { return (window.RoomInvite ? RoomInvite.copy(text + '\n' + url) : Promise.resolve(false)).then(function (k) { done(k ? 'copied' : 'fail'); }); };
    click();
    if (Sh) { Sh.share({ title: 'TORNADO LIMPIEZA', text: text, url: url, dialogTitle: 'Compartir' }).catch(function (e) { if (!/cancel/i.test(String(e && e.message || e))) copy(); }); return; }
    if (navigator.share) { navigator.share({ title: 'TORNADO LIMPIEZA', text: text, url: url }).catch(function (e) { if (!e || e.name !== 'AbortError') copy(); }); return; }
    copy();
  }

  // ---------------------------------------------------------------- API para game.js
  window.TNet = {
    get state() { return S; }, myId: myId,
    sendState: function (p) { if (!p || !S.match) return; send({ t: 'st', i: S.match.me, x: +p.x.toFixed(2), z: +p.z.toFixed(2), R: +p.R.toFixed(3), s: p.s, k: p.k }); },
    sendBots: function (a) { if (S.match) send({ t: 'bt', a: a }); },
    sendEat: function (slot, ps, ns) { if (!S.match) return; var d = { t: 'e', i: slot }; if (ps.length) d.p = ps; if (ns.length) d.n = ns; send(d); },
    queueBotEat: function (slot, id) { S.qb.push([slot, id]); },
    localEnd: localEnd,
    pause: function (on) { if (S.pub) return; send({ t: 'pz', on: !!on }); TG().pauseNet(on); setPauseWho(on ? name() : ''); },
    quit: function () { toMenu(); },
    back: function () {
      var vis = function (id) { var e = $(id); return e && !e.classList.contains('hidden'); };
      if (vis('onChoose')) { closeChooser(); return true; }
      if (vis('sOnLobby') || vis('sOnPodium')) { if (vis('sOnPodium')) afterPodium(toMenu); else toMenu(); return true; }
      if (TG() && TG().ON.on && S.pub && TG().G.mode === 'play') { toastMsg('En online la partida no se para'); return true; }
      return false;
    },
    openChooser: openChooser, localMatch: localMatch, _quick: quickJoin, _create: createPrivate, _join: joinPrivate, _start: startMatch, _again: again,
  };

  // ---------------------------------------------------------------- arranque: botones y enlace de invitación
  function wire() {
    var on = function (id, fn) { var e = $(id); if (e) e.addEventListener('click', function (ev) { try { TG() && TG().init(); } catch (x) { } fn(ev); }); };
    on('bOnline', openChooser);
    on('ocPub', function () { go(function () { S.team = ''; S.privCode = ''; S.tries = 0; quickJoin(); }); });
    on('ocPriv', function () { go(createPrivate); });
    on('ocJoin', function () { var c = $('ocCode').value; go(function () { joinPrivate(c); }); });
    on('ocBots', function () { setName($('ocName').value); closeChooser(); localMatch(); });
    on('ocX', function () { click(); closeChooser(); });
    on('olShare', share);
    on('olStart', function () { click(); startMatch(); });
    on('olTeamPub', function () { click(); OnlineCF.quick(GAME, MAXP).then(function (r) { if (!r || !r.room) return; send({ t: 'pub', room: r.room }); S.privCode = S.code; S.team = S.code; connect(r.room, true); }); });
    on('olLeave', function () { click(); toMenu(); });
    on('opAgain', again);
    on('opRoom', function () { click(); afterPodium(backToRoom); });
    on('opFriends', function () { click(); var c = S.privCode; afterPodium(function () { S.team = ''; S.privCode = ''; connect(c, false); }); });
    on('opMenu', function () { click(); afterPodium(toMenu); });
    var cb = $('olBots'); if (cb) cb.addEventListener('change', function () { S.fill = cb.checked; lobbyBeat(); renderLobby(); });
    document.querySelectorAll('.ochat-host').forEach(function (h) { h.innerHTML = chatHtml(); wireChat(h); });
    ['onChoose', 'sOnLobby', 'sOnPodium'].forEach(function (id) { var e = $(id); if (e) ['pointerdown', 'touchstart'].forEach(function (ev) { e.addEventListener(ev, function (x) { x.stopPropagation(); }, { passive: true }); }); });
    renderChats();
    if (window.RoomInvite) RoomInvite.onJoin(function (code) {
      var tryJoin = function () { if (!TG() || TG().G.mode !== 'menu' || document.getElementById('loading')) { setTimeout(tryJoin, 500); return; } serverOk().then(function (ok) { if (ok) joinPrivate(code); else { openChooser(); } }); };
      tryJoin();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
