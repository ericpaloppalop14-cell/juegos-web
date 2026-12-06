/* ads.js · AdMob + UMP para TORNADO LIMPIEZA (Capacitor 8)
   - Initialize ANTES de UMP; aunque falle el consentimiento, AdMob sigue activo con npa:true.
   - Banner abajo SOLO en portada y selección de personaje, acortando el WebView con TornadoExtras.setBottomInset.
   - Un único intersticial al salir de resultados tras una ronda completa (mínimo 180 s entre intersticiales).
   - Sin anuncios recompensados. */
(function () {
  'use strict';
  var C = window.ADS_CONFIG; if (!C) return;
  var cap = window.Capacitor, NATIVE = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  var Q = new URLSearchParams(location.search), DEBUG = !NATIVE && Q.has('adsdebug');
  if (!NATIVE && !DEBUG) {
    window.Ads = {
      native: false, debug: false, privacyReq: function () { return false; }, privacyForm: function () { return Promise.resolve(); },
      ready: function () { return false; }, rewarded: function () { return Promise.resolve(false); },
      game: function () {}, bannerOk: function () {}, setBanner: function () {}, maxRev: function () { return 0; },
      owner: function () { return false; }, prepareInter: function () { return Promise.resolve(); },
      interReady: function () { return false; }, interstitial: function () { return Promise.resolve(false); },
      consentState: function () { return 'web'; }
    };
    return;
  }

  var L = C.limits || {}, KEY = 'ads_state_' + C.app, TEST = !!C.testing;
  var TESTU = {
    banner: 'ca-app-pub-3940256099942544/6300978111',
    interstitial: 'ca-app-pub-3940256099942544/8691691433' // intersticial de VÍDEO de prueba de Google
  };
  var st = { games: 0, last: 0, lastInter: 0, hour: [], day: '', cnt: {} };
  try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  var today = function () { return new Date().toISOString().slice(0, 10); };
  if (st.day !== today()) { st.day = today(); st.cnt = {}; save(); }

  var noAds = function () { try { return !!(window.Shop && Shop.noAds()); } catch (e) { return false; } };
  var privReq = false, AdMob = null, consentOk = DEBUG, inited = false, showing = false;
  var validUnit = function (u) { return typeof u === 'string' && /^ca-app-pub-\d+\/\d+$/.test(u); };
  var unitB = function () { return TEST ? TESTU.banner : (validUnit(C.banner) ? C.banner : null); };
  var unitI = function () { return TEST ? TESTU.interstitial : (validUnit(C.interstitial) ? C.interstitial : null); };
  var consentState = 'pending'; // pending | ok | error | config | denied
  var npa = function () { return C.nonPersonalized !== false || consentState !== 'ok'; };
  var warn = function (m, e) { try { console.warn('[ads] ' + m, e && (e.message || e)); } catch (x) {} };

  var ERRKEY = 'ads_err_' + C.app, consentTry = 0, consentTimer = 0, consentBusy = false;
  var CONSENT_MAX = 4, CONSENT_BACKOFF = [30000, 60000, 120000];
  var logErr = function (where, e) {
    var i = { where: where, msg: String((e && (e.message || e)) || '').slice(0, 300), t: Date.now() };
    warn(where, e);
    try { localStorage.setItem(ERRKEY, JSON.stringify(i)); } catch (x) {}
  };
  var cfgErr = function (e) {
    return /misconfiguration|no form\(s\) configured|failed to read publisher|account configuration/i.test(String((e && (e.message || e)) || ''));
  };

  async function consent() {
    if (consentBusy || !AdMob || consentTry >= CONSENT_MAX) return;
    consentBusy = true; clearTimeout(consentTimer); consentTry++;
    try {
      var info = await AdMob.requestConsentInfo();
      if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') {
        info = await AdMob.showConsentForm();
      }
      privReq = !!(info && info.privacyOptionsRequirementStatus === 'REQUIRED');
      if (info && info.canRequestAds === false) {
        consentState = 'denied';
        consentOk = false;
        logErr('consent', 'canRequestAds=false status=' + info.status);
        if (bShown) bHide(false);
      } else {
        consentState = 'ok';
        consentOk = true;
        consentTry = CONSENT_MAX;
      }
    } catch (e) {
      consentOk = true; // aunque falle UMP, seguimos con npa:true
      if (cfgErr(e)) {
        consentState = 'config';
        consentTry = CONSENT_MAX;
        logErr('consent-config', e);
      } else {
        consentState = 'error';
        logErr('consent', e);
        if (consentTry < CONSENT_MAX) {
          consentTimer = setTimeout(consent, CONSENT_BACKOFF[Math.min(consentTry - 1, CONSENT_BACKOFF.length - 1)]);
        }
      }
    } finally {
      consentBusy = false;
    }
    if (consentOk && inited) { prepareInter(); apply(); }
  }

  async function init() {
    if (DEBUG) { inited = true; prepareInter(); return; }
    try {
      AdMob = cap.Plugins && cap.Plugins.AdMob;
      if (!AdMob && typeof cap.registerPlugin === 'function') AdMob = cap.registerPlugin('AdMob');
      if (!AdMob) throw new Error('AdMob unavailable');
    } catch (e) { logErr('plugin', e); return; }

    try { await AdMob.removeBanner(); } catch (e) {}
    inset(0);

    try {
      await AdMob.initialize({
        initializeForTesting: TEST,
        maxAdContentRating: C.maxAdContentRating || 'General',
        tagForChildDirectedTreatment: !!C.tagForChildDirectedTreatment,
        tagForUnderAgeOfConsent: !!C.tagForUnderAgeOfConsent
      });
    } catch (e) {
      logErr('initialize', e);
    }
    inited = true;

    try {
      AdMob.addListener('bannerAdLoaded', function () {
        try { console.warn('[ads] onAdLoaded banner npa=' + npa() + ' consent=' + consentState); } catch (x) {}
        if (bShown && curIn <= 0) {
          var fallbackH = bH > 0 ? bH : (+localStorage.getItem('tl_ban_raw') || 50);
          inset(Math.ceil(fallbackH + GAP));
        }
      });
      AdMob.addListener('interstitialAdLoaded', function () {
        try { console.warn('[ads] onAdLoaded interstitial npa=' + npa() + ' consent=' + consentState); } catch (x) {}
      });
    } catch (e) {}

    await consent();
  }

  var retryConsent = function () {
    if (!NATIVE || !inited || consentBusy || consentState === 'ok' || consentState === 'config' || consentTry >= CONSENT_MAX) return;
    consent();
  };
  document.addEventListener('visibilitychange', function () { if (!document.hidden) retryConsent(); });
  document.addEventListener('resume', retryConsent);
  try {
    if (NATIVE && cap.Plugins && cap.Plugins.App && cap.Plugins.App.addListener) {
      cap.Plugins.App.addListener('appStateChange', function (s) { if (s && s.isActive) retryConsent(); });
    }
  } catch (e) {}

  // ---------- Intersticial ----------
  var iLoaded = false, iLoading = false, iFail = 0;
  var INTER_MIN = ((L.interMinSec != null ? L.interMinSec : 180) * 1000), T0 = Date.now();
  try {
    var t0s = +sessionStorage.getItem('ads_t0_' + C.app);
    if (t0s > 0 && t0s <= T0) T0 = t0s;
    else sessionStorage.setItem('ads_t0_' + C.app, String(T0));
  } catch (e) {}
  if (Q.has('interfast')) INTER_MIN = 0;

  function prepareInter() {
    if (DEBUG) { iLoaded = true; return Promise.resolve(); }
    if (!AdMob || !inited || !consentOk || iLoaded || iLoading || !unitI() || noAds()) return Promise.resolve();
    if (Date.now() < iFail) return Promise.resolve();
    iLoading = true;
    return AdMob.prepareInterstitial({ adId: unitI(), isTesting: TEST, npa: npa() })
      .then(function () { iLoaded = true; })
      .catch(function (e) { iLoaded = false; iFail = Date.now() + 60000; warn('load interstitial', e); })
      .then(function () { iLoading = false; });
  }

  function interOk() {
    var n = Date.now();
    return !showing && !noAds() && iLoaded && (n - (st.lastInter || 0) >= INTER_MIN) && (n - T0 >= INTER_MIN);
  }

  function showInter() {
    if (!interOk()) { prepareInter(); return Promise.resolve(false); }
    showing = true;
    iLoaded = false;
    Ads.setBanner(false, true);
    try { Ads.onShow && Ads.onShow(); } catch (e) {}
    return new Promise(async function (res) {
      var fin = false, hs = [], tmo = 0;
      var finish = function (ok) {
        if (fin) return;
        fin = true;
        clearTimeout(tmo);
        hs.forEach(function (h) { try { h && h.remove && h.remove(); } catch (e) {} });
        showing = false;
        if (ok) { st.lastInter = Date.now(); save(); }
        try { Ads.onHide && Ads.onHide(); } catch (e) {}
        setTimeout(prepareInter, 1500);
        res(ok);
      };
      tmo = setTimeout(function () { finish(false); }, 120000);
      if (DEBUG) {
        var o = document.createElement('div');
        o.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#000d;color:#fff;display:flex;align-items:center;justify-content:center;font:700 22px sans-serif';
        o.textContent = '📺 Intersticial (simulado)';
        document.body.appendChild(o);
        setTimeout(function () { o.remove(); finish(true); }, 1500);
        return;
      }
      try {
        hs.push(await AdMob.addListener('interstitialAdDismissed', function () { finish(true); }));
        hs.push(await AdMob.addListener('interstitialAdFailedToShow', function () { finish(false); }));
        await AdMob.showInterstitial();
      } catch (e) {
        warn('show interstitial', e);
        finish(false);
      }
    });
  }

  // ---------- Banner inferior con reserva real de hueco en WebView ----------
  var curIn = 0;
  function inset(dp) {
    dp = Math.max(0, Math.round(dp || 0));
    if (curIn === dp) return;
    curIn = NATIVE ? dp : 0;
    try {
      if (NATIVE) cap.nativePromise('TornadoExtras', 'setBottomInset', { dp: dp }).catch(function () {});
    } catch (e) {}
  }

  var Ads = window.Ads = {
    privacyReq: function () { return !!privReq || DEBUG; },
    privacyForm: function () {
      if (DEBUG || !AdMob) return Promise.resolve();
      return AdMob.showPrivacyOptionsForm().catch(function (e) { warn('privacyForm', e); });
    },
    native: NATIVE,
    debug: DEBUG,
    game: function () { st.games++; save(); },
    maxRev: function () { return 0; },
    owner: function () { return false; },
    ready: function () { return false; },
    rewarded: function () { return Promise.resolve(false); },
    setBanner: function (on, force) {
      bannerWant = !!on;
      if (!on && force) { okStreak = 0; badStreak = 3; }
      if (force) apply();
    },
    bannerOk: function (fn) { Ads._screen = fn; },
    prepareInter: function () { return prepareInter(); },
    interReady: function () { return interOk(); },
    interstitial: function () { return showInter(); },
    consentState: function () { return consentState; },
    _insetDp: function () { return curIn; }
  };

  var bannerWant = false, bShown = false, bCreated = false, bFail = 0, okStreak = 0, badStreak = 0, bH = 0;
  var GAP = C.bannerGapDp != null ? C.bannerGapDp : 16;
  var HYST = 40;

  function apply() {
    var want = bannerWant && !showing && !noAds();
    if (want && !bShown) bShow();
    else if (!want && bShown) bHide(false);
  }

  async function bShow() {
    if (!unitB() || !inited || !consentOk) return;
    if (Date.now() < bFail) return;
    bShown = true;
    if (DEBUG) {
      var d = document.getElementById('adsDbgBanner') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'adsDbgBanner', textContent: 'Banner de prueba (simulado)' }));
      d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:50px;z-index:2147483000;background:#ddd;color:#333;display:flex;align-items:center;justify-content:center;font:14px sans-serif';
      d.style.display = 'flex';
      return;
    }
    try {
      if (!bCreated) {
        bCreated = true;
        await AdMob.addListener('bannerAdSizeChanged', function (s) {
          var h = (s && s.height) || 0;
          if (h > 0) {
            bH = h;
            try {
              localStorage.setItem('tl_ban_raw', String(h));
              localStorage.setItem('tl_ban_dp', String(Math.ceil(bH + GAP)));
            } catch (e) {}
            if (bShown) inset(Math.ceil(bH + GAP));
          }
        });
        await AdMob.addListener('bannerAdFailedToLoad', function (e) {
          warn('banner failed', e);
          bFail = Date.now() + 60000;
          bShown = false;
          bCreated = false;
          bH = 0;
          inset(0);
          AdMob.removeBanner().catch(function () {});
        });
        await AdMob.showBanner({
          adId: unitB(),
          adSize: 'ADAPTIVE_BANNER',
          position: 'BOTTOM_CENTER',
          margin: 0,
          isTesting: TEST,
          npa: npa()
        });
      } else {
        await AdMob.resumeBanner();
        if (bH > 0) inset(Math.ceil(bH + GAP));
      }
    } catch (e) {
      warn('banner', e);
      bShown = false;
      bCreated = false;
      bFail = Date.now() + 60000;
      inset(0);
    }
  }

  async function bHide(keepGap) {
    bShown = false;
    if (!keepGap) inset(0);
    if (DEBUG) {
      var d = document.getElementById('adsDbgBanner');
      if (d) d.style.display = 'none';
      return;
    }
    try { await AdMob.hideBanner(); } catch (e) {}
  }

  setInterval(function () {
    var ok = false;
    try { ok = !!(Ads._screen && Ads._screen()); } catch (e) {}
    var fullH = innerHeight + curIn;
    var estBan = bH > 0 ? bH : Math.max(50, Math.min(90, Math.round(fullH * 0.15)));
    var need = Math.ceil(estBan + GAP);
    var remain = fullH - (NATIVE ? need : 0);
    var minH = C.minViewportH != null ? C.minViewportH : 250;
    if (bShown || bannerWant) {
      if (remain < minH - HYST) ok = false;
    } else {
      if (remain < minH) ok = false;
    }
    if (ok) { okStreak++; badStreak = 0; }
    else { badStreak++; okStreak = 0; }

    if (NATIVE && ok && curIn === 0 && unitB() && inited && consentOk && !noAds()) {
      var rd = bH > 0 ? Math.ceil(bH + GAP) : (+localStorage.getItem('tl_ban_dp') || 0);
      if (rd > 0 && fullH - rd >= minH) inset(rd);
    }
    if (okStreak >= 2) bannerWant = true;
    if (badStreak >= 1) bannerWant = false;
    apply();
    if (!bShown && !bannerWant && curIn > 0 && badStreak >= 1) inset(0);
  }, 400);

  // Compra «quitar_anuncios»: fuera banner (y su hueco) e intersticial al momento, para siempre
  try {
    if (window.Shop && Shop.onChange) Shop.onChange(function () {
      if (!noAds()) return;
      bannerWant = false; iLoaded = false;
      if (bShown) bHide(false);
      inset(0);
      if (AdMob && !DEBUG) AdMob.removeBanner().catch(function () {});
      bCreated = false;
      warn('quitar_anuncios activo: anuncios desactivados');
    });
  } catch (e) {}
  if (document.readyState === 'complete') setTimeout(init, 1000);
  else addEventListener('load', function () { setTimeout(init, 1000); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && inited && consentOk) prepareInter(); });
})();
