/* ads-config · TORNADO LIMPIEZA · ÚNICO sitio con los IDs de AdMob de esta app */
window.ADS_CONFIG = {
  app: 'tornadolimpieza',
  appId: 'ca-app-pub-1783137870341265~9924852129',                 // App ID real (build.sh lo escribe en strings.xml / AndroidManifest)
  testing: false,                                                    // false = IDs reales de producción para Play
  rewarded: {},                                                      // Sin anuncios recompensados
  banner: 'ca-app-pub-1783137870341265/2879088316',                  // Banner inferior (solo portada y selección de personaje)
  interstitial: 'ca-app-pub-1783137870341265/1566006642',            // Intersticial único de fin de ronda completa (resultados)
  bannerOnResults: false,                                            // En TORNADO LIMPIEZA, NO hay banner en resultados
  bannerGapDp: 16,
  minViewportH: 250,
  nonPersonalized: true,                                             // npa=1 por defecto (prudente para público familiar)
  maxAdContentRating: 'General',
  tagForChildDirectedTreatment: false,
  tagForUnderAgeOfConsent: false,
  limits: { interMinSec: 180, firstGamesFree: 0, cooldownAfterRewardSec: 60, perHour: 8 }
};
