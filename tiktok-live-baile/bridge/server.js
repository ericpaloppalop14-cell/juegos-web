// Puente opcional Node.js: conecta un directo real de TikTok con el juego web por WebSocket local.
// Uso:
//   npm install
//   TIKTOK_USER=tu_usuario_sin_arroba npm start

const { WebcastPushConnection } = require('tiktok-live-connector');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.WS_PORT || 8765);
const TIKTOK_USER = (process.env.TIKTOK_USER || '').replace(/^@/, '').trim();

if (!TIKTOK_USER) {
  console.error('Falta TIKTOK_USER. Ejemplo: TIKTOK_USER=mi_cuenta npm start');
  process.exit(1);
}

const wss = new WebSocketServer({ port: PORT });
console.log('[Bridge] WebSocket local listo en ws://localhost:' + PORT);

function broadcast(payload) {
  const raw = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === 1) client.send(raw);
  }
}

const tiktok = new WebcastPushConnection(TIKTOK_USER, { enableExtendedGiftInfo: true });

async function connectLoop() {
  try {
    const state = await tiktok.connect();
    console.log('[Bridge] Conectado al directo de @' + TIKTOK_USER + ' (roomId=' + state.roomId + ')');
  } catch (err) {
    console.error('[Bridge] No se pudo conectar (¿está el directo encendido?):', err.message || err);
    setTimeout(connectLoop, 8000);
  }
}

tiktok.on('gift', (data) => {
  if (data.giftType === 1 && !data.repeatEnd) return;
  broadcast({
    type: 'gift',
    user: data.nickname || data.uniqueId || 'Viewer',
    giftName: data.giftName || 'Rosa',
    count: Number(data.repeatCount || 1)
  });
});

tiktok.on('chat', (data) => {
  broadcast({
    type: 'comment',
    user: data.nickname || data.uniqueId || 'Viewer',
    text: data.comment || ''
  });
});

tiktok.on('like', (data) => {
  broadcast({
    type: 'like',
    user: data.nickname || data.uniqueId || 'Viewer',
    count: Number(data.likeCount || 1)
  });
});

tiktok.on('member', (data) => {
  broadcast({
    type: 'join',
    user: data.nickname || data.uniqueId || 'Viewer'
  });
});

tiktok.on('follow', (data) => {
  broadcast({
    type: 'follow',
    user: data.nickname || data.uniqueId || 'Viewer'
  });
});

tiktok.on('disconnected', () => {
  console.log('[Bridge] Directo desconectado. Reintentando en 8 s...');
  setTimeout(connectLoop, 8000);
});

connectLoop();
