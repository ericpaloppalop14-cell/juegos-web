// Portero del directo TikTok, esculpido con el motor SDF + surface-nets de TORNADO LIMPIEZA.
// Coordenadas: cada pieza en el espacio local de su grupo de animación del portero actual.
import { Shape, ell, sph, box, cyl, tor, cap, lathe, PI, mixc, tube, bez } from '../kit.js';

const suit = 0x23232e, suitHi = 0x30303e, lapel = 0x16161e, shirt = 0xf6f3ea, tie = 0x14141a;
const skin = 0xe0a47c, skinD = 0xc98a64, gold = 0xffc93a, goldD = 0xd99a1c;
const glass = 0x0c0c12, frame = 0xe0aa2e, pink = 0xff4fa3, yellow = 0xffd23f, shoe = 0x0e0e12, sole = 0x2a2a30;
const brow = 0x3a2418, lip = 0xb5564a, stub = 0xb98a6c;

function chainArc(S, R, n, linkR, col, yOff = 0) {
  for (let i = 0; i < n; i++) {
    const a = PI * 0.14 + (i / (n - 1)) * PI * 0.72;
    const x = Math.cos(a) * R, y = -Math.sin(a) * R * 0.75 + yOff;
    S.u(tor([x, y, 0], linkR, linkR * 0.34, { rot: [i % 2 ? PI / 2 : 0, 0, a + PI / 2] }), i % 2 ? col : goldD, 0.006);
  }
}

export default function () {
  const meta = { id: 'portero', h: 3.2, headY: 2.3, eyes: [], lids: [] };

  // ---------- CUERPO (espacio del torso; torso en y=0.82 del portero) ----------
  const B = new Shape();
  // torso musculoso en V: cintura estrecha, pecho y espalda anchos
  B.u(ell([0, 0.62, 0], [0.66, 0.66, 0.50]), suit, 0.0);
  B.u(ell([0, 0.22, 0], [0.54, 0.30, 0.42]), suit, 0.12);
  B.u(ell([0, 0.98, 0], [0.72, 0.26, 0.52]), suit, 0.10);
  // pectorales bajo la chaqueta
  B.u(ell([0, 0.86, 0.30], [0.52, 0.24, 0.20]), suit, 0.14);
  // trapecios y hombros
  B.u(ell([0, 1.16, -0.02], [0.46, 0.14, 0.30]), suit, 0.08);
  for (const s of [-1, 1]) B.u(ell([s * 0.60, 1.04, 0.0], [0.22, 0.17, 0.22]), suit, 0.08);
  // cuello grueso
  B.u(cap([0, 1.22, 0.0], [0, 1.52, 0.0], 0.20, 0.18), skin, 0.04);
  // (camisa, solapas, botones, pañuelo y pliegues: mallas nítidas en js/entrance-bouncer.js)
  // cinturón
  B.u(tor([0, 0.06, 0], 0.47, 0.035, { sc: [1.08, 1, 0.8] }), 0x0c0c10, 0.01);
  // hebilla: malla nítida

  // (cadena: malla nítida)

  // corbata (pieza aparte para que se balancee), en espacio del torso
  const T = new Shape();
  for (const s of [-1, 1]) {
    T.u(ell([s * 0.13, 1.17, 0.40], [0.115, 0.065, 0.035], { rot: [0, 0, s * 0.25] }), 0xc4162a, 0.012);
    T.u(ell([s * 0.20, 1.17, 0.405], [0.035, 0.05, 0.03]), 0xa01022, 0.01);
  }
  T.u(box([0, 1.17, 0.435], [0.038, 0.048, 0.025], 0.012), 0xd99a1c, 0.008);

  // cadenas (piezas aparte)
  const CA = new Shape(); chainArc(CA, 0.33, 15, 0.05, gold);
  const CB = new Shape(); chainArc(CB, 0.41, 17, 0.046, gold);

  // ---------- CABEZA (espacio de head; head en y=1.52 del torso) ----------
  const H = new Shape();
  // cráneo, mandíbula cuadrada, mentón
  H.u(ell([0, 0.32, -0.01], [0.39, 0.40, 0.37]), skin, 0);
  H.u(ell([0, 0.12, 0.05], [0.34, 0.20, 0.31]), skin, 0.10);
  H.u(box([0, 0.04, 0.16], [0.20, 0.07, 0.12], 0.06), skin, 0.06);
  for (const s of [-1, 1]) H.u(ell([s * 0.23, 0.20, 0.24], [0.13, 0.10, 0.09]), skin, 0.07);
  // nariz
  H.u(cap([0, 0.34, 0.36], [0, 0.22, 0.42], 0.035, 0.06), skin, 0.03);
  H.u(ell([0, 0.21, 0.43], [0.065, 0.045, 0.05]), skin, 0.025);
  for (const s of [-1, 1]) H.u(ell([s * 0.05, 0.19, 0.41], [0.028, 0.022, 0.025]), skinD, 0.02);
  // orejas
  for (const s of [-1, 1]) { H.u(ell([s * 0.39, 0.30, -0.01], [0.045, 0.09, 0.07]), skin, 0.025); H.p(ell([s * 0.41, 0.30, 0.0], [0.025, 0.055, 0.045]), skinD, 0.02); }
  // barba de tres días
  H.p(ell([0, 0.08, 0.10], [0.33, 0.15, 0.28]), stub, 0.08);
  for (const s of [-1, 1]) H.u(cap([s * 0.015, 0.165, 0.405], [s * 0.12, 0.15, 0.385], 0.022, 0.012), 0x2a1a12, 0.008);
  H.u(ell([0, 0.03, 0.315], [0.06, 0.035, 0.035]), 0x2a1a12, 0.015);
  H.u(cap([0, 0.02, 0.32], [0, -0.015, 0.315], 0.04, 0.012), 0x2a1a12, 0.012);
  // cejas fruncidas por encima de las gafas
  for (const s of [-1, 1]) { H.u(cap([s * 0.06, 0.455, 0.355], [s * 0.28, 0.525, 0.29], 0.036, 0.024), brow, 0.01); H.u(ell([s * 0.07, 0.45, 0.36], [0.04, 0.03, 0.02]), brow, 0.012); }
  // pelo rapado a los lados
  for (const s of [-1, 1]) H.p(ell([s * 0.31, 0.47, -0.05], [0.12, 0.17, 0.30]), 0x4a3028, 0.05);
  // gafas de sol: montura + lentes
  for (const s of [-1, 1]) {
    H.u(ell([s * 0.16, 0.35, 0.36], [0.165, 0.105, 0.05]), frame, 0.012);
    H.u(ell([s * 0.16, 0.35, 0.385], [0.145, 0.088, 0.035]), (x, y) => mixc(glass, 0x3a3a55, Math.max(0, (y - 0.30) * 3)), 0.006);
    H.u(cap([s * 0.31, 0.38, 0.33], [s * 0.39, 0.36, 0.05], 0.016, 0.014), frame, 0.006);
  }
  H.u(box([0, 0.38, 0.40], [0.05, 0.018, 0.018], 0.008), frame, 0.006);
  // pinganillo
  H.u(ell([0.41, 0.30, 0.0], [0.035, 0.05, 0.045]), frame, 0.01);
  H.u(sph([0.44, 0.30, 0.0], 0.022), gold, 0.006);

  // boca (aparte, para la sonrisa)
  const Mo = new Shape();
  Mo.u(tor([0, 0.12, 0.40], 0.11, 0.024, { rot: [PI / 2, 0, 0] }), lip, 0.006);
  // solo la mitad inferior de la sonrisa: recortar arriba
  Mo.i(box([0, 0.24, 0.40], [0.3, 0.1, 0.3]), 0.0);
  Mo.u(ell([0, 0.15, 0.41], [0.055, 0.018, 0.02]), lip, 0.01);

  // cresta (aparte, se balancea)
  const MH = new Shape();
  const mohCols = [0xd62a86, 0xf03a98, 0xff4fa3, 0xff6fb5, 0xff8fc6];
  for (let i = 0; i < 11; i++) {
    const k = i / 10;
    const prof = Math.sin(PI * (0.18 + 0.72 * k));
    const h = 0.26 + prof * 0.34 + (i % 2) * 0.05;
    const z = -0.34 + i * 0.066;
    const lean = -0.55 + i * 0.10;
    const tip = [0, 0.66 + Math.cos(lean) * h, z - Math.sin(lean) * h];
    const base = mohCols[Math.min(4, Math.floor(k * 5))];
    MH.u(cap([0, 0.60, z], tip, 0.085, 0.012), (x, y) => mixc(base, 0xffc2e0, Math.max(0, Math.min(1, (y - 0.72) / 0.35))), 0.01);
    for (const s of [-1, 1]) MH.u(cap([s * 0.025, 0.59, z], [s * (0.10 + 0.05 * prof), tip[1] - 0.10, tip[2] + 0.01], 0.05, 0.01), i % 2 ? 0xff5fae : 0xe83a92, 0.008);
  }
  MH.u(ell([0, 0.64, -0.01], [0.065, 0.07, 0.36]), 0xe83a92, 0.035);

  // cable en espiral (aparte)
  const CO = new Shape();
  { const pts = []; for (let i = 0; i <= 60; i++) { const k = i / 60, a = k * PI * 8; pts.push([0.43 + Math.cos(a) * 0.035, 0.24 - k * 0.55, Math.sin(a) * 0.035 - k * 0.04]); } tube(CO, pts, 0.012, 0.012, 0x111116, 0.004); }

  // ---------- BRAZOS (espacio del brazo; hombro en el origen, baja hacia -Y) ----------
  const armShape = (side) => {
    const A = new Shape();
    // deltoides
    A.u(ell([0, -0.04, 0], [0.21, 0.24, 0.20]), suit, 0.05);
    // bíceps enorme
    A.u(cap([0, -0.10, 0], [0, -0.50, 0.01], 0.20, 0.18), suit, 0.06);
    A.u(ell([side * 0.06, -0.32, 0.08], [0.13, 0.17, 0.11]), suitHi, 0.05);
    // codo y antebrazo
    A.u(cap([0, -0.46, 0.0], [0, -0.66, 0.01], 0.175, 0.165), suit, 0.09);
    A.u(cap([0, -0.62, 0.01], [0, -0.80, 0.025], 0.175, 0.15), suit, 0.06);
    A.u(cap([0, -0.78, 0.025], [0, -0.94, 0.035], 0.15, 0.125), suit, 0.05);
    // puño de la manga
    A.u(cyl([0, -0.975, 0.035], 0.138, 0.04, 0.015), shirt, 0.008);
    A.u(sph([side * 0.12, -0.975, 0.09], 0.016), gold, 0.004);
    // mano: palma + dedos con nudillos
    A.u(ell([0, -1.10, 0.05], [0.13, 0.12, 0.075]), skin, 0.03);
    for (let f = 0; f < 4; f++) {
      const fx = (f - 1.5) * 0.06;
      const len = 0.15 - Math.abs(f - 1.5) * 0.015;
      A.u(cap([fx, -1.18, 0.06], [fx, -1.18 - len * 0.55, 0.10], 0.03, 0.028), skin, 0.018);
      A.u(sph([fx, -1.18 - len * 0.55, 0.105], 0.03), skin, 0.012);
      A.u(cap([fx, -1.18 - len * 0.55, 0.105], [fx, -1.20 - len, 0.06], 0.028, 0.024), skin, 0.012);
    }
    // pulgar
    A.u(cap([side * 0.11, -1.06, 0.07], [side * 0.15, -1.18, 0.12], 0.036, 0.03), skin, 0.02);
    return A;
  };
  const AL = armShape(-1);
  // (lista VIP: malla nítida)
  const AR = armShape(1);

  // pulgar del gesto (espacio de handR; handR en (0,-1.12,0.05) del brazo)
  const TH = new Shape();
  TH.u(cap([0, 0.10, 0.10], [0.0, 0.44, 0.13], 0.085, 0.07), skin, 0.02);
  TH.u(sph([0, 0.44, 0.13], 0.07), skin, 0.015);

  // ---------- PIERNAS (espacio de la pierna; cadera en y=0.78) ----------
  const legShape = () => {
    const L = new Shape();
    L.u(lathe([0, 0, 0], [[-0.62, 0.15], [-0.45, 0.17], [-0.20, 0.20], [0.02, 0.23], [0.14, 0.21]]), suit, 0.0);
    L.u(box([0, -0.28, 0.20], [0.009, 0.31, 0.006], 0.003), suitHi, 0.004);
    // zapato de piel brillante
    L.u(ell([0, -0.675, 0.08], [0.17, 0.10, 0.24]), shoe, 0.03);
    L.u(ell([0, -0.70, 0.27], [0.145, 0.072, 0.13]), shoe, 0.035);
    L.u(ell([0, -0.715, 0.36], [0.11, 0.052, 0.07]), 0x26262e, 0.03);
    L.u(ell([0, -0.755, 0.12], [0.165, 0.028, 0.31]), sole, 0.012);
    L.u(box([0, -0.745, -0.14], [0.12, 0.035, 0.07], 0.02), sole, 0.012);
    L.u(box([0, -0.605, 0.15], [0.075, 0.010, 0.018], 0.005), 0x3a3a44, 0.004);
    return L;
  };

  return { meta, parts: {
    body: { shape: B, h: 0.022 },
    tie: { shape: T, h: 0.012 },
    chainA: { shape: CA, h: 0.009 },
    chainB: { shape: CB, h: 0.009 },
    head: { shape: H, h: 0.014 },
    mouth: { shape: Mo, h: 0.006, ao: 0 },
    mohawk: { shape: MH, h: 0.012 },
    coil: { shape: CO, h: 0.006 },
    armL: { shape: AL, h: 0.014 },
    armR: { shape: AR, h: 0.014 },
    thumb: { shape: TH, h: 0.01 },
    legL: { shape: legShape(), h: 0.016 },
    legR: { shape: legShape(), h: 0.016 },
  } };
}
