// Configuración de temas para el motor compartido de TikTok LIVE Baile 24H
// Mantiene 100% intacta la mecánica: regalos, portero, tornado, cámara directora, Tap Tap, chat y mini-eventos.
import * as THREE from 'three';

const C = (hex) => new THREE.Color(hex);

export const THEMES = {
  default: {
    id: 'default',
    title: 'Mochi Live Baile 24H · TikTok LIVE',
    hostName: 'Mochi Baile 24H',
    hostAvatar: 'M',
    ctaText: '🌹 ¡Manda una Rosa para entrar a bailar!',
    bodyClass: '',
    music: { bpm: 126, root: 57, scale: 'dorian', seed: 3 },
    tutorialLines: [
      '🌹 1) Manda una Rosa = entras a bailar',
      '👑 2) Quien más done se salva del tornado',
      '📈 3) Si se salva otra ronda, ¡crece!',
      '🌪️ 4) El tornado se lleva a los demás'
    ],
    moods: [
      { name: 'Neón Galaxia', hemiTop: C('#99a8ff'), hemiBot: C('#231047'), rimA: C('#4df3ff'), rimB: C('#ff4dc4'), center: C('#a855f7'), fog: C('#14082a') },
      { name: 'Fuego Latino', hemiTop: C('#ffc285'), hemiBot: C('#3d0f2a'), rimA: C('#ff6a3d'), rimB: C('#ffd23f'), center: C('#ff3d7f'), fog: C('#240a1e') },
      { name: 'Cyber Esmeralda', hemiTop: C('#8bffdf'), hemiBot: C('#0b2c38'), rimA: C('#3fe0b0'), rimB: C('#6ecbff'), center: C('#22d3ee'), fog: C('#081e29') },
      { name: 'Fiesta de Oro', hemiTop: C('#ffe999'), hemiBot: C('#2d1640'), rimA: C('#ffd23f'), rimB: C('#ff8fe0'), center: C('#f59e0b'), fog: C('#1c0d30') }
    ],
    miniEvents: {
      danceoff: (a, b) => ({ banner: `⚔️ ¡DUELO! ${a} vs ${b}`, accent: '#ff9b42' }),
      conga: () => ({ banner: '🚂 ¡TREN DE LA CONGA! ¡TODOS EN FILA!', accent: '#3fe0b0' }),
      spotlight: (star) => ({ banner: `🔦 ¡FOCO EN ${star.toUpperCase()}!`, accent: '#ffd23f' }),
      freeze: () => ({ banner: '🧊 ¡ESTATUAS DISCO! ¡QUIETOS EN 3, 2, 1...!', accent: '#7ff5ff' }),
      freezeEnd: '💥 ¡A BAILAR OTRA VEZ!',
      tapTapParty: '🎉 ¡FIESTA TAP TAP! ¡TODOS A SALTAR!'
    }
  },

  feria: {
    id: 'feria',
    title: 'Verbena y Feria 24H · TikTok LIVE',
    hostName: 'Verbena 24H',
    hostAvatar: '🎡',
    ctaText: '🌹 ¡Manda una Rosa y entra a la Verbena!',
    bodyClass: 'theme-feria',
    music: { bpm: 132, root: 60, scale: 'major', seed: 11 },
    tutorialLines: [
      '🌹 1) Manda una Rosa = entras a la Verbena',
      '👑 2) Quien más done se salva del tornado',
      '🎡 3) Si aguantas otra ronda, ¡creces!',
      '🎺 4) Escribe «baila» o «salto» gratis'
    ],
    moods: [
      { name: 'Noche de Verbena', hemiTop: C('#ffcf86'), hemiBot: C('#361428'), rimA: C('#ff6b4a'), rimB: C('#ffd23f'), center: C('#ff9f43'), fog: C('#1c0b21') },
      { name: 'Fuegos de Feria', hemiTop: C('#ffa6d8'), hemiBot: C('#25103d'), rimA: C('#ff4d7d'), rimB: C('#5cf2ff'), center: C('#f59e0b'), fog: C('#17092a') },
      { name: 'Farolillos de Oro', hemiTop: C('#ffe89e'), hemiBot: C('#3a1a12'), rimA: C('#ffd23f'), rimB: C('#ff7849'), center: C('#fbbf24'), fog: C('#220e12') },
      { name: 'Charanga Neón', hemiTop: C('#96f7d2'), hemiBot: C('#26123b'), rimA: C('#3fe0b0'), rimB: C('#ff5c93'), center: C('#ec4899'), fog: C('#160b29') }
    ],
    miniEvents: {
      danceoff: (a, b) => ({ banner: `🎺 ¡PASODOBLE! ${a} vs ${b}`, accent: '#ff9b42' }),
      conga: () => ({ banner: '🎉 ¡CONGA DE PUEBLO! ¡TODOS EN FILA!', accent: '#3fe0b0' }),
      spotlight: (star) => ({ banner: `🏮 ¡FOCO DE VERBENA EN ${star.toUpperCase()}!`, accent: '#ffd23f' }),
      freeze: () => ({ banner: '🧊 ¡ESTATUAS DE FERIA! ¡QUIETOS EN 3, 2, 1...!', accent: '#7ff5ff' }),
      freezeEnd: '🎆 ¡QUE SIGA LA VERBENA!',
      tapTapParty: '🎆 ¡FIESTA DE PUEBLO TAP TAP! ¡TODOS A SALTAR!'
    }
  },

  estadio: {
    id: 'estadio',
    title: 'Estadio Pegotón 24H · TikTok LIVE',
    hostName: 'Estadio Pegotón',
    hostAvatar: '🏟️',
    ctaText: '🌹 ¡Manda una Rosa y salta al campo!',
    bodyClass: 'theme-estadio',
    music: { bpm: 128, root: 62, scale: 'mixolydian', seed: 19 },
    tutorialLines: [
      '🌹 1) Manda una Rosa = saltas al campo',
      '👑 2) Quien más done se salva del tornado',
      '🏟️ 3) El marcador enseña quién gana',
      '⚽ 4) Escribe «baila» o «ola» gratis'
    ],
    moods: [
      { name: 'Noche de Estadio', hemiTop: C('#b8e4ff'), hemiBot: C('#0f2d1e'), rimA: C('#3fe0b0'), rimB: C('#6ecbff'), center: C('#34d399'), fog: C('#0b1a2a') },
      { name: 'Final de Copa', hemiTop: C('#ffe999'), hemiBot: C('#1a2818'), rimA: C('#ffd23f'), rimB: C('#ff6b4a'), center: C('#fbbf24'), fog: C('#131b26') },
      { name: 'Fiesta Pegotón', hemiTop: C('#ffb8ec'), hemiBot: C('#102638'), rimA: C('#ff5c93'), rimB: C('#5cf2ff'), center: C('#c57aff'), fog: C('#0d1630') },
      { name: 'Focos Champions', hemiTop: C('#a8d8ff'), hemiBot: C('#0d2236'), rimA: C('#60a5fa'), rimB: C('#3fe0b0'), center: C('#38bdf8'), fog: C('#091529') }
    ],
    miniEvents: {
      danceoff: (a, b) => ({ banner: `⚽ ¡PENALTI DANCE! ${a} vs ${b}`, accent: '#ff9b42' }),
      conga: () => ({ banner: '🌊 ¡LA OLA EN LA GRADA! ¡TODOS EN FILA!', accent: '#3fe0b0' }),
      spotlight: (star) => ({ banner: `🏟️ ¡FOCO DEL ESTADIO EN ${star.toUpperCase()}!`, accent: '#ffd23f' }),
      freeze: () => ({ banner: '🧊 ¡ESTATUAS DEL ESTADIO! ¡QUIETOS EN 3, 2, 1...!', accent: '#7ff5ff' }),
      freezeEnd: '⚽ ¡PITIDO! ¡A BAILAR OTRA VEZ!',
      tapTapParty: '🏟️ ¡GOLAZO TAP TAP! ¡TODO EL ESTADIO SALTA!'
    }
  }
};

export function getTheme(id) {
  return THEMES[id] || THEMES.default;
}
