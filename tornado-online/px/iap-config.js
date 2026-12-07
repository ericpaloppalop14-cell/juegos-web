/* iap-config · TORNADO LIMPIEZA · compras dentro de la app (Google Play Billing) */
window.IAP_CONFIG = {
  qaSimulate: false,   // true SOLO en el APK de QA (simula Google Play); build.sh lo fuerza a false en el AAB de Play
  products: {
    quitar_anuncios: { fallback: '1,99 €', name: 'Quitar anuncios', icon: '🚫', desc: 'Sin banners ni anuncios al terminar la ronda. Para siempre.' },
    pack_personajes: { fallback: '2,99 €', name: 'Pack de personajes', icon: '👑', desc: 'Desbloquea de una vez las 16 limpiadoras especiales. También se pueden conseguir una a una con monedas.' }
  }
};
