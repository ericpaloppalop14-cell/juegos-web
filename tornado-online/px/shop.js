/* shop.js · TORNADO LIMPIEZA · Google Play Billing (@capgo/native-purchases) + tienda
   - Productos NO consumibles: quitar_anuncios, pack_personajes (se reconocen/acknowledge automáticamente).
   - Persistencia local (tl_iap) + comprobación con Google Play al arrancar y al volver a la app.
   - «Restaurar compras». Precio localizado leído de Play (reserva 1,99 € / 2,99 €).
   - IAP_CONFIG.qaSimulate: simulación SOLO para el APK de QA. */
(function () {
  'use strict';
  var C = window.IAP_CONFIG || { products: {} };
  var IDS = Object.keys(C.products);
  var cap = window.Capacitor, NATIVE = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  var SIM = !!C.qaSimulate;
  var KEY = 'tl_iap';
  var ent = {}; try { ent = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { ent = {}; }
  var prices = {}, NP = null, ready = false, busy = false, subs = [];
  var log = function (m) { try { console.warn('[iap] ' + m); } catch (e) {} };
  var persist = function () { try { localStorage.setItem(KEY, JSON.stringify(ent)); } catch (e) {} };
  var emit = function () { subs.forEach(function (f) { try { f(ent); } catch (e) {} }); render(); };
  function grant(id, on) { var was = !!ent[id]; ent[id] = !!on; if (!on) delete ent[id]; persist(); if (was !== !!on) { log((on ? 'grant ' : 'revoke ') + id); emit(); } }

  function plugin() {
    if (NP) return NP;
    try { NP = (cap.Plugins && cap.Plugins.NativePurchases) || (cap.registerPlugin && cap.registerPlugin('NativePurchases')); } catch (e) { NP = null; }
    return NP;
  }
  async function loadPrices() {
    if (SIM || !NATIVE || !plugin()) return;
    try {
      var r = await NP.getProducts({ productIdentifiers: IDS, productType: 'inapp' });
      (r && r.products || []).forEach(function (p) { if (p && p.identifier && p.priceString) prices[p.identifier] = p.priceString; });
      log('precios ' + JSON.stringify(prices)); render();
    } catch (e) { log('getProducts ' + (e && e.message || e)); }
  }
  async function sync(manual) {
    if (SIM) return { ok: true, found: IDS.filter(function (i) { return ent[i]; }) };
    if (!NATIVE || !plugin()) return { ok: false };
    try {
      if (manual) { try { await NP.restorePurchases(); } catch (e) { log('restorePurchases ' + (e && e.message || e)); } }
      var r = await NP.getPurchases({ productType: 'inapp' });
      var list = (r && r.purchases) || [], have = {};
      list.forEach(function (t) { if (t && t.productIdentifier && (t.purchaseState == null || String(t.purchaseState) === '1')) have[t.productIdentifier] = true; });
      IDS.forEach(function (id) { grant(id, !!have[id]); }); // Play es la fuente de verdad (refunds/reembolsos)
      return { ok: true, found: IDS.filter(function (i) { return have[i]; }) };
    } catch (e) { log('getPurchases ' + (e && e.message || e)); return { ok: false }; }
  }
  function simDialog(id) {
    return new Promise(function (res) {
      var p = C.products[id], o = document.createElement('div');
      o.className = 'iap-sim';
      o.innerHTML = '<div class="iap-simc"><div class="iap-gp">▶ Google Play <em>(simulación QA)</em></div><b>' + p.name + '</b><span>TORNADO LIMPIEZA</span><div class="iap-pr">' + price(id) + '</div><div class="iap-row"><button data-x="0">Cancelar</button><button data-x="1" class="buy">Comprar</button></div></div>';
      o.addEventListener('click', function (e) { var b = e.target.closest('button[data-x]'); if (!b) return; o.remove(); res(b.dataset.x === '1'); });
      document.body.appendChild(o);
    });
  }
  async function buy(id) {
    if (busy || ent[id]) return !!ent[id];
    busy = true; render();
    try {
      if (SIM) { var ok = await simDialog(id); if (ok) grant(id, true); return ok; }
      if (!NATIVE || !plugin()) { toast('Las compras solo funcionan en la app de Google Play'); return false; }
      var t = await NP.purchaseProduct({ productIdentifier: id, productType: 'inapp', quantity: 1, isConsumable: false, autoAcknowledgePurchases: true });
      if (t && (t.purchaseState == null || String(t.purchaseState) === '1')) { grant(id, true); return true; }
      if (t && String(t.purchaseState) === '2') toast('Compra pendiente: se activará cuando Google Play la confirme');
      return false;
    } catch (e) {
      var m = String(e && (e.message || e) || '');
      log('purchase ' + m);
      if (/already|owned/i.test(m)) { await sync(false); return !!ent[id]; }
      if (!/cancel/i.test(m)) toast('No se pudo completar la compra');
      return false;
    } finally { busy = false; render(); }
  }
  async function restore() {
    if (busy) return; busy = true; render();
    var r = await sync(true); busy = false; render();
    if (!r.ok) toast('No se pudo conectar con Google Play');
    else toast(r.found.length ? '¡Compras restauradas!' : 'No hay compras que restaurar');
  }
  function price(id) { return prices[id] || (C.products[id] && C.products[id].fallback) || ''; }

  // ---------- UI de la tienda ----------
  var ov = null, toastT = 0;
  function toast(m) {
    var t = document.getElementById('iapToast') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'iapToast' }));
    t.textContent = m; t.className = 'on'; clearTimeout(toastT); toastT = setTimeout(function () { t.className = ''; }, 2600);
  }
  function card(id) {
    var p = C.products[id], own = !!ent[id];
    var extra = id === 'pack_personajes' && Shop.packHtml ? Shop.packHtml() : '';
    return '<div class="iap-card ' + (own ? 'own' : '') + '" data-id="' + id + '">' +
      '<div class="iap-ic">' + p.icon + '</div><div class="iap-tx"><b>' + p.name + '</b><small>' + p.desc + '</small>' + extra + '</div>' +
      (own ? '<div class="iap-ok">✔ Comprado</div>' : '<button class="btn mid go iap-buy" data-buy="' + id + '"' + (busy ? ' disabled' : '') + '>🔒 ' + price(id) + '</button>') + '</div>';
  }
  function render() {
    if (!ov || ov.classList.contains('hidden')) return;
    ov.querySelector('.iap-list').innerHTML = IDS.map(card).join('');
    var rb = ov.querySelector('#bIapRestore'); if (rb) rb.disabled = busy;
  }
  function open() {
    if (!ov) {
      ov = document.createElement('section');
      ov.id = 'sStore'; ov.className = 'iap-ov hidden';
      ov.innerHTML = '<div class="card iap-box"><h2>🛒 Tienda</h2><div class="iap-list"></div>' +
        '<div class="iap-foot"><button class="btn mid help" id="bIapRestore">↻ Restaurar compras</button><button class="btn mid quit" id="bIapClose">Cerrar</button></div>' +
        (SIM ? '<p class="iap-note"><button type="button" id="bIapQaCoins" class="iap-qa">QA · dar 200.000 monedas</button></p>' : '') +
        '<p class="iap-note">Pago único gestionado por Google Play. ' + (SIM ? '<b>Modo QA: compras simuladas.</b>' : '') + '</p></div>';
      ov.addEventListener('click', function (e) {
        var b = e.target.closest('[data-buy]'); if (b) { buy(b.dataset.buy).then(function (ok) { if (ok) toast('¡Gracias! Compra activada'); }); return; }
        if (e.target.closest('#bIapQaCoins')) { if (window.QA_grantCoins) { window.QA_grantCoins(200000); toast('QA: 200.000 monedas'); } return; }
        if (e.target.closest('#bIapRestore')) { restore(); return; }
        if (e.target.closest('#bIapClose') || e.target === ov) close();
      });
      document.body.appendChild(ov);
    }
    ov.classList.remove('hidden'); render(); loadPrices();
    try { Shop.onOpen && Shop.onOpen(); } catch (e) {}
  }
  function close() { if (ov) ov.classList.add('hidden'); try { Shop.onClose && Shop.onClose(); } catch (e) {} }

  var Shop = window.Shop = {
    sim: SIM,
    has: function (id) { return !!ent[id]; },
    noAds: function () { return !!ent.quitar_anuncios; },
    pack: function () { return !!ent.pack_personajes; },
    price: price, buy: buy, restore: restore, open: open, close: close,
    isOpen: function () { return !!(ov && !ov.classList.contains('hidden')); },
    onChange: function (f) { subs.push(f); },
    toast: toast, packHtml: null, onOpen: null, onClose: null
  };

  async function boot() {
    if (ready) return; ready = true;
    if (SIM) { log('modo QA simulado'); return; }
    if (!NATIVE || !plugin()) return;
    try { var s = await NP.isBillingSupported(); if (!s || !s.isBillingSupported) { log('billing no soportado'); return; } } catch (e) { log('isBillingSupported ' + (e && e.message || e)); return; }
    await sync(false); loadPrices();
  }
  if (document.readyState === 'complete') setTimeout(boot, 600); else addEventListener('load', function () { setTimeout(boot, 600); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && ready && !SIM && !busy) sync(false); });
})();
