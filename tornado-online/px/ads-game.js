/* TORNADO LIMPIEZA · banner SOLO en la portada (#sTitle) y en selección de personaje (#sChars).
   Nunca durante la partida, cuenta atrás, pausa, ayuda, mejoras, viaje ni resultados. */
(function () {
  var vis = function (id) {
    var e = document.getElementById(id);
    return !!(e && !e.classList.contains('hidden'));
  };
  window.Ads && Ads.bannerOk && Ads.bannerOk(function () {
    var ld = document.getElementById('loading');
    if (ld && !ld.classList.contains('out')) return false;
    return vis('sTitle') || vis('sChars');
  });
})();
