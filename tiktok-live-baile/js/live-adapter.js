// Capa adaptadora de eventos en directo (TikTok LIVE Bridge por WebSocket + Modo Simulación)
// Interfaz de evento unificada:
//   { type: 'gift' | 'like' | 'comment' | 'follow' | 'join', user: string, giftName?: string, count?: number, text?: string }

const FAKE_USERS = [
  'Luna_99', 'MateoPro', 'ValeriaMix', 'ElTitoDani', 'SofiDance', 'KiraNeon',
  'Hugo_YT', 'NereaFlow', 'Bauti88', 'PaulaStar', 'LeoCosmic', 'MartaMochi',
  'SantiDJ', 'AlbaVibes', 'Izan_24', 'ClauParty', 'NicoTurbo', 'VegaPop',
  'RafaBoom', 'Aitana_X', 'GaelGamer', 'NoaSpark', 'JaviLive', 'CeliaGlow',
  'AdriWave', 'LolaBeat', 'Marcos3D', 'ElenaSky', 'DarioFun', 'InesDisco'
];

const FAKE_COMMENTS = [
  '¡¡Qué guapo el live!! 🔥', '¡Quiero entrar a bailar!', '¡Manda Galaxia para tornadooo!',
  'Me encanta Saturnino 😍', '¡A mí que me manteén!', 'JAJAJA la croqueta bailando',
  '¡Sube la música! 🎵', 'Mochi es la mejor 💖', '¡Vaya temazo!',
  '¡Boda en el centro! 💍', 'Soy gigante jajaja', '¡Hola desde España! 🇪🇸',
  '¡Falta nada para el tornado!', 'Doña Remolina crack 🌪️', '¡Dale tap tap a la pantalla! ❤️', 'baila 🕺', 'salto 🚀', 'voltereta 🔄', 'giro 🌀', 'fuego 🔥'
];

export class LiveAdapter {
  constructor({ wsUrl, simEnabled = true, actions = [], onEvent, onStatus }) {
    this.wsUrl = wsUrl;
    this.simEnabled = simEnabled;
    this.actions = actions;
    this.onEvent = onEvent || (() => {});
    this.onStatus = onStatus || (() => {});
    this.ws = null;
    this.wsConnected = false;
    this.simTimer = null;
    this.simAuto = simEnabled;
    this.reconnectMs = 2000;
    this.stopped = false;
    this._usedUsers = [];
  }

  start() {
    this.stopped = false;
    if (this.wsUrl) this._connectWs();
    if (this.simAuto) this._scheduleSim(550);
    this._emitStatus();
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.simTimer);
    if (this.ws) { try { this.ws.close(); } catch {} }
  }

  setSimAuto(on) {
    this.simAuto = !!on;
    clearTimeout(this.simTimer);
    if (this.simAuto && !this.wsConnected) this._scheduleSim(850);
    this._emitStatus();
  }

  emit(ev) {
    if (!ev || !ev.type) return;
    this.onEvent({
      type: ev.type,
      user: String(ev.user || 'Invitado').slice(0, 22),
      giftName: ev.giftName || '',
      count: Math.max(1, Number(ev.count) || 1),
      text: ev.text ? String(ev.text).slice(0, 72) : ''
    });
  }

  pickUser(preferExisting = false) {
    if (preferExisting && this._usedUsers.length > 0 && Math.random() < 0.75) {
      return this._usedUsers[Math.floor(Math.random() * this._usedUsers.length)];
    }
    const u = FAKE_USERS[Math.floor(Math.random() * FAKE_USERS.length)];
    if (!this._usedUsers.includes(u)) {
      this._usedUsers.push(u);
      if (this._usedUsers.length > 45) this._usedUsers.shift();
    }
    return u;
  }

  triggerAction(actionId, user, count = 1) {
    const act = this.actions.find(a => a.id === actionId) || this.actions[0];
    if (!act) return;
    const u = user || this.pickUser(actionId !== 'unirse');
    this.emit({ type: 'gift', user: u, giftName: act.giftName, count });
  }

  triggerComment(user) {
    const u = user || this.pickUser(true);
    const text = FAKE_COMMENTS[Math.floor(Math.random() * FAKE_COMMENTS.length)];
    this.emit({ type: 'comment', user: u, text });
  }

  triggerLike(user) {
    const u = user || this.pickUser(true);
    this.emit({ type: 'like', user: u, count: 4 + Math.floor(Math.random() * 10) });
  }

  triggerJoin(user) {
    const u = user || this.pickUser(false);
    this.emit({ type: 'join', user: u });
  }

  triggerFollow(user) {
    const u = user || this.pickUser(true);
    this.emit({ type: 'follow', user: u });
  }

  _scheduleSim(delay) {
    clearTimeout(this.simTimer);
    if (this.stopped || !this.simAuto || this.wsConnected) return;
    this.simTimer = setTimeout(() => {
      if (this.stopped || !this.simAuto || this.wsConnected) return;
      const r = Math.random();
      if (r < 0.28) {
        // Combo realista de Rosas (x1, x3 o x5)
        const combo = Math.random() < 0.35 ? (Math.random() < 0.5 ? 3 : 5) : 1;
        this.triggerAction('unirse', null, combo);
      } else if (r < 0.44) {
        this.triggerLike();
      } else if (r < 0.58) {
        this.triggerComment();
      } else if (r < 0.69) {
        this.triggerJoin();
      } else if (r < 0.77) {
        this.triggerAction('dorado');
      } else if (r < 0.84) {
        this.triggerAction('manteo');
      } else if (r < 0.89) {
        this.triggerAction('cantar');
      } else if (r < 0.94) {
        this.triggerAction('gigante');
      } else if (r < 0.97) {
        this.triggerAction('banda');
      } else if (r < 0.99) {
        this.triggerAction('boda');
      } else {
        this.triggerFollow();
      }
      this._scheduleSim(950 + Math.random() * 1450);
    }, delay);
  }

  _connectWs() {
    if (this.stopped || !this.wsUrl) return;
    try {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.onopen = () => {
        this.wsConnected = true;
        this.reconnectMs = 2000;
        clearTimeout(this.simTimer);
        this._emitStatus();
      };
      ws.onmessage = (msg) => {
        try {
          const data = JSON.parse(msg.data);
          this.emit(data);
        } catch {}
      };
      ws.onclose = () => {
        const was = this.wsConnected;
        this.wsConnected = false;
        this.ws = null;
        if (was && this.simAuto) this._scheduleSim(1200);
        this._emitStatus();
        if (!this.stopped) {
          setTimeout(() => this._connectWs(), this.reconnectMs);
          this.reconnectMs = Math.min(15000, this.reconnectMs * 1.5);
        }
      };
      ws.onerror = () => {
        try { ws.close(); } catch {}
      };
    } catch {
      this._emitStatus();
    }
  }

  _emitStatus() {
    this.onStatus({
      connected: this.wsConnected,
      simAuto: this.simAuto,
      label: this.wsConnected ? 'TikTok LIVE conectado' : (this.simAuto ? 'Modo simulación' : 'En pausa (sin bridge)')
    });
  }
}
