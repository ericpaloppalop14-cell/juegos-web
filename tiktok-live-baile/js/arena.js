// Pista de baile 3D inspirada en Copa Galaxia ("Anillo de Saturnino") de Mochi Racers
// Reutiliza la estética toon, bordes cian/rosa neón, Saturnino sonriente con lunas, planetas, donuts y bola disco.
import * as THREE from 'three';
import { toon, mesh, outline } from '../reused/racers/gfx.js';

function addKawaiiFace(parent, y, z, scale = 1, anims = []) {
  const f = new THREE.Group();
  f.position.set(0, y, z);
  f.scale.setScalar(scale);
  parent.add(f);
  const eyeM = toon('#241236', { rim: 0 });
  const whM = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const blM = toon('#ff85b8', { rim: 0 });
  const eyeGeo = new THREE.SphereGeometry(0.18, 12, 10);
  const hlGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const blGeo = new THREE.SphereGeometry(0.16, 10, 8);
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group();
    e.position.set(s * 0.34, 0.12, 0);
    f.add(e);
    mesh(eyeGeo, eyeM, e, [0, 0, 0], null, [1, 1.25, 0.55]);
    mesh(hlGeo, whM, e, [s * -0.04, 0.07, 0.09]);
    eyes.push(e);
    mesh(blGeo, blM, f, [s * 0.52, -0.08, -0.04], null, [1.2, 0.65, 0.3]);
  }
  const smileGeo = new THREE.TorusGeometry(0.17, 0.045, 6, 16, Math.PI);
  mesh(smileGeo, eyeM, f, [0, -0.04, 0.02], [0, 0, Math.PI]);
  if (anims) {
    const phase = Math.random() * 6.28;
    anims.push((t) => {
      const blink = Math.sin(t * 0.8 + phase) > 0.96 ? 0.12 : 1;
      for (const e of eyes) e.scale.y = blink;
    });
  }
  return f;
}

function makeFloorTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  const cx = 512, cy = 512;

  // Base galáctica lavanda-violeta (Anillo de Saturnino)
  const bg = g.createRadialGradient(cx, cy, 20, cx, cy, 512);
  bg.addColorStop(0, '#5a32a8');
  bg.addColorStop(0.32, '#3d1f7a');
  bg.addColorStop(0.72, '#281357');
  bg.addColorStop(1, '#1a0c3d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 1024, 1024);

  // Anillos concéntricos de pista disco
  const ringColors = ['#7ff5ff', '#ff8fe0', '#ffd23f', '#b48cff', '#7ff5ff', '#ff8fe0'];
  for (let r = 1; r <= 6; r++) {
    const rad = r * 74;
    g.strokeStyle = ringColors[r - 1];
    g.globalAlpha = 0.45;
    g.lineWidth = r === 6 ? 12 : 5;
    g.beginPath();
    g.arc(cx, cy, rad, 0, Math.PI * 2);
    g.stroke();
  }

  // Sectores de baldosa luminosa
  g.globalAlpha = 0.22;
  const segs = 24;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    for (let r = 1; r < 6; r++) {
      if ((i + r) % 2 === 0) {
        g.fillStyle = ringColors[(i + r) % ringColors.length];
        g.beginPath();
        g.arc(cx, cy, (r + 1) * 74 - 5, a0 + 0.02, a1 - 0.02);
        g.arc(cx, cy, r * 74 + 5, a1 - 0.02, a0 + 0.02, true);
        g.closePath();
        g.fill();
      }
    }
  }

  // Estrella central brillante
  g.globalAlpha = 0.7;
  g.fillStyle = '#ffe875';
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? 58 : 26;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    if (i === 0) g.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    else g.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  g.closePath();
  g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeSkyDome() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#09041d');
  gr.addColorStop(0.38, '#1a0c47');
  gr.addColorStop(0.68, '#3b1c78');
  gr.addColorStop(0.88, '#5e238c');
  gr.addColorStop(1, '#12082e');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(140, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false })
  );
}

export function buildArena(scene) {
  const anims = [];
  const root = new THREE.Group();
  scene.add(root);

  // 1. Cielo Copa Galaxia + Estrellas centelleantes
  scene.add(makeSkyDome());
  const starN = 650;
  const sp = new Float32Array(starN * 3);
  const sc = new Float32Array(starN * 3);
  const starPalette = [0xffffff, 0x7ff5ff, 0xff8fe0, 0xffe47a, 0xc8b4ff];
  const tmpC = new THREE.Color();
  for (let i = 0; i < starN; i++) {
    const r = 45 + Math.random() * 80;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    sp[i * 3] = r * Math.sin(ph) * Math.cos(th);
    sp[i * 3 + 1] = Math.abs(r * Math.cos(ph)) - 10;
    sp[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    tmpC.set(starPalette[i % starPalette.length]);
    sc[i * 3] = tmpC.r; sc[i * 3 + 1] = tmpC.g; sc[i * 3 + 2] = tmpC.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const starMat = new THREE.PointsMaterial({ size: 0.75, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);
  anims.push((t) => { stars.rotation.y = t * 0.012; });

  // 2. Pista circular flotante "Anillo de Saturnino"
  const FLOOR_R = 11.4;
  const floorTex = makeFloorTexture();
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.28,
    metalness: 0.22,
    emissive: new THREE.Color('#2a1258'),
    emissiveMap: floorTex,
    emissiveIntensity: 0.75
  });
  const floorDisc = new THREE.Mesh(new THREE.CylinderGeometry(FLOOR_R, FLOOR_R + 0.5, 0.9, 64), floorMat);
  floorDisc.position.y = -0.45;
  floorDisc.receiveShadow = true;
  root.add(floorDisc);

  // Base cristalina bajo la pista
  const underBase = new THREE.Mesh(
    new THREE.ConeGeometry(FLOOR_R * 0.85, 7.5, 24),
    toon('#2c1464', { emissive: '#4d229c', ei: 0.35 })
  );
  underBase.position.y = -4.6;
  underBase.rotation.x = Math.PI;
  root.add(underBase);

  // Bordillo neón alterno cian (#7ff5ff) y rosa (#ff8fe0) de Copa Galaxia
  const curbN = 40;
  const curbGeo = new THREE.BoxGeometry(1.65, 0.42, 0.65);
  const curbA = toon('#7ff5ff', { emissive: '#7ff5ff', ei: 0.75 });
  const curbB = toon('#ff8fe0', { emissive: '#ff8fe0', ei: 0.75 });
  const curbs = [];
  for (let i = 0; i < curbN; i++) {
    const a = (i / curbN) * Math.PI * 2;
    const m = new THREE.Mesh(curbGeo, i % 2 === 0 ? curbA : curbB);
    m.position.set(Math.cos(a) * (FLOOR_R + 0.15), 0.12, Math.sin(a) * (FLOOR_R + 0.15));
    m.rotation.y = -a + Math.PI / 2;
    root.add(m);
    curbs.push(m);
  }

  // Anillo exterior flotante luminoso (como los anillos de Saturnino)
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(FLOOR_R + 2.2, 0.16, 10, 72),
    toon('#7ff5ff', { emissive: '#7ff5ff', ei: 0.9 })
  );
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.y = -0.2;
  root.add(outerRing);

  // 3. Escenario VIP elevado al fondo (z = -10.8)
  const stage = new THREE.Group();
  stage.position.set(0, 0, -10.6);
  root.add(stage);

  const stageDeck = mesh(
    new THREE.BoxGeometry(10.4, 1.35, 4.8),
    toon('#3a1b78', { emissive: '#5828a8', ei: 0.45 }),
    stage, [0, 0.675, 0]
  );
  outline(stageDeck, '#7ff5ff', 1.02);

  // Borde LED frontal del escenario
  const stageStrip = mesh(
    new THREE.BoxGeometry(10.5, 0.24, 0.22),
    toon('#ff8fe0', { emissive: '#ff8fe0', ei: 1.0 }),
    stage, [0, 1.25, 2.42]
  );
  // Escalones frontales
  mesh(new THREE.BoxGeometry(3.8, 0.45, 0.9), toon('#6e3cc9', { emissive: '#7ff5ff', ei: 0.35 }), stage, [0, 0.22, 2.8]);
  mesh(new THREE.BoxGeometry(3.4, 0.45, 0.7), toon('#8450e0', { emissive: '#ff8fe0', ei: 0.35 }), stage, [0, 0.67, 2.55]);

  // Arco neón del escenario
  const arch = mesh(
    new THREE.TorusGeometry(5.1, 0.28, 12, 40, Math.PI),
    toon('#7ff5ff', { emissive: '#7ff5ff', ei: 0.9 }),
    stage, [0, 1.35, -0.4]
  );
  const archInner = mesh(
    new THREE.TorusGeometry(4.55, 0.16, 10, 36, Math.PI),
    toon('#ff8fe0', { emissive: '#ff8fe0', ei: 0.95 }),
    stage, [0, 1.35, -0.35]
  );

  // Altavoces laterales que laten con el ritmo
  const speakers = [];
  for (const s of [-1, 1]) {
    const spk = new THREE.Group();
    spk.position.set(s * 4.5, 1.35, 0.8);
    spk.rotation.y = -s * 0.28;
    stage.add(spk);
    mesh(new THREE.BoxGeometry(1.7, 3.1, 1.5), toon('#211044', { emissive: '#381a72', ei: 0.3 }), spk, [0, 1.55, 0]);
    const cone1 = mesh(new THREE.CylinderGeometry(0.58, 0.36, 0.22, 18), toon('#ff8fe0', { emissive: '#ff8fe0', ei: 0.65 }), spk, [0, 0.95, 0.75], [Math.PI / 2, 0, 0]);
    const cone2 = mesh(new THREE.CylinderGeometry(0.42, 0.25, 0.22, 18), toon('#7ff5ff', { emissive: '#7ff5ff', ei: 0.75 }), spk, [0, 2.25, 0.75], [Math.PI / 2, 0, 0]);
    speakers.push(spk, cone1, cone2);
  }

  // Micrófono luminoso para la acción "Cantar"
  const micGroup = new THREE.Group();
  micGroup.position.set(0, 1.35, 1.35);
  stage.add(micGroup);
  mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.1, 16), toon('#ffd23f', { emissive: '#ffd23f', ei: 0.5 }), micGroup, [0, 0.05, 0]);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.65, 10), toon('#e2dcff'), micGroup, [0, 0.88, 0]);
  const micHead = mesh(new THREE.SphereGeometry(0.18, 12, 10), toon('#7ff5ff', { emissive: '#7ff5ff', ei: 0.95 }), micGroup, [0, 1.75, 0.08]);

  // Foco exclusivo de cantante (solo visible durante "cantar")
  const singBeam = new THREE.Mesh(
    new THREE.ConeGeometry(2.3, 12, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: '#7ff5ff', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })
  );
  singBeam.position.set(0, 7.2, 1.0);
  singBeam.visible = false;
  stage.add(singBeam);

  // 4. Instrumentos y láseres de "La Banda" (en el escenario)
  const bandProps = new THREE.Group();
  bandProps.position.set(0, 1.35, -0.35);
  bandProps.visible = false;
  stage.add(bandProps);

  // Batería neón al centro-fondo
  const drums = new THREE.Group();
  drums.position.set(0, 0, -0.6);
  bandProps.add(drums);
  mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.55, 18), toon('#ff5c93', { emissive: '#ff5c93', ei: 0.5 }), drums, [0, 0.68, 0], [Math.PI / 2, 0, 0]);
  mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.4, 14), toon('#ffd23f', { emissive: '#ffd23f', ei: 0.4 }), drums, [-0.65, 1.05, 0.1]);
  mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.4, 14), toon('#7ff5ff', { emissive: '#7ff5ff', ei: 0.4 }), drums, [0.65, 1.05, 0.1]);
  mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 16), toon('#ffe875', { emissive: '#ffe875', ei: 0.7 }), drums, [-1.05, 1.55, 0.15], [0.18, 0, 0.15]);
  mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 16), toon('#ffe875', { emissive: '#ffe875', ei: 0.7 }), drums, [1.05, 1.55, 0.15], [0.18, 0, -0.15]);

  // Teclado sintetizador izquierda
  const synth = new THREE.Group();
  synth.position.set(-2.5, 0, 0.25);
  synth.rotation.y = 0.28;
  bandProps.add(synth);
  mesh(new THREE.BoxGeometry(1.75, 0.18, 0.65), toon('#7ff5ff', { emissive: '#7ff5ff', ei: 0.6 }), synth, [0, 1.0, 0]);
  mesh(new THREE.BoxGeometry(1.55, 0.06, 0.36), toon('#ffffff'), synth, [0, 1.11, 0.08]);
  mesh(new THREE.BoxGeometry(0.14, 1.0, 0.5), toon('#3a1b78'), synth, [-0.65, 0.5, 0]);
  mesh(new THREE.BoxGeometry(0.14, 1.0, 0.5), toon('#3a1b78'), synth, [0.65, 0.5, 0]);

  // Guitarra eléctrica / ampli derecha
  const amp = new THREE.Group();
  amp.position.set(2.5, 0, 0.25);
  amp.rotation.y = -0.28;
  bandProps.add(amp);
  mesh(new THREE.BoxGeometry(1.3, 1.25, 0.8), toon('#c57aff', { emissive: '#c57aff', ei: 0.5 }), amp, [0, 0.62, 0]);
  mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 16), toon('#ffd23f', { emissive: '#ffd23f', ei: 0.6 }), amp, [0, 0.62, 0.41], [Math.PI / 2, 0, 0]);

  // Láseres de concierto
  const lasers = [];
  const laserCols = ['#7ff5ff', '#ff8fe0', '#ffd23f', '#5cff9d'];
  for (let i = 0; i < 4; i++) {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.22, 22, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: laserCols[i], transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide })
    );
    beam.position.set(-3.3 + i * 2.2, 4.8, -0.4);
    bandProps.add(beam);
    lasers.push(beam);
  }

  // 5. Arco de Boda en el centro de la pista (oculto hasta que llegue el regalo "boda")
  const weddingGroup = new THREE.Group();
  weddingGroup.position.set(0, -6, 0);
  weddingGroup.visible = false;
  root.add(weddingGroup);

  mesh(new THREE.TorusGeometry(2.65, 0.24, 12, 36, Math.PI), toon('#ff8fe0', { emissive: '#ff8fe0', ei: 0.8 }), weddingGroup, [0, 0.2, -1.6]);
  for (const s of [-1, 1]) {
    mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.2, 12), toon('#fff2fa', { emissive: '#ffd2e8', ei: 0.4 }), weddingGroup, [s * 2.65, 1.1, -1.6]);
  }
  // Corazón gigante en la cima del arco
  const heart = new THREE.Group();
  heart.position.set(0, 3.25, -1.6);
  weddingGroup.add(heart);
  const hMat = toon('#ff4d8d', { emissive: '#ff4d8d', ei: 0.9 });
  mesh(new THREE.SphereGeometry(0.45, 12, 10), hMat, heart, [-0.28, 0.12, 0]);
  mesh(new THREE.SphereGeometry(0.45, 12, 10), hMat, heart, [0.28, 0.12, 0]);
  mesh(new THREE.ConeGeometry(0.68, 0.95, 14), hMat, heart, [0, -0.32, 0], [Math.PI, 0, 0]);
  // Alfombra / aro dorado bajo los novios
  const wedRing = new THREE.Mesh(
    new THREE.RingGeometry(0.1, 2.55, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffe07d', transparent: true, opacity: 0.38, depthWrite: false })
  );
  wedRing.position.y = 0.06;
  weddingGroup.add(wedRing);

  // 6. Bola disco colgando sobre la pista (de Mochi Racers tormenta) + haces de foco
  const discoGroup = new THREE.Group();
  discoGroup.position.set(0, 15.2, -3.5);
  discoGroup.scale.setScalar(0.62);
  root.add(discoGroup);
  mesh(new THREE.CylinderGeometry(0.08, 0.08, 7, 8), toon('#d6ccff'), discoGroup, [0, 4.2, 0]);
  const discoBall = mesh(
    new THREE.IcosahedronGeometry(1.75, 2),
    new THREE.MeshStandardMaterial({ color: '#eef4ff', metalness: 0.95, roughness: 0.1, flatShading: true, emissive: '#6e5aff', emissiveIntensity: 0.45 }),
    discoGroup, [0, 0, 0]
  );

  // Haces de luz giratorios sobre la pista
  const spotCones = [];
  const spotCols = ['#7ff5ff', '#ff8fe0', '#ffd23f'];
  for (let i = 0; i < 3; i++) {
    const piv = new THREE.Group();
    piv.position.set((i - 1) * 5.2, 11.5, -6.5);
    root.add(piv);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(3.2, 15, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: spotCols[i], transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide })
    );
    cone.position.y = -7.5;
    piv.add(cone);
    spotCones.push(piv);
  }

  // 7. SATURNO SONRIENTE GIGANTE (reutilizado de Mochi Racers props26.js "galaxia") + 3 lunas con carita
  const saturn = new THREE.Group();
  saturn.position.set(0, 12.8, -32);
  saturn.scale.setScalar(0.76);
  root.add(saturn);
  const satBody = mesh(new THREE.SphereGeometry(7.2, 36, 24), toon('#b9a2f7', { rim: 0.65 }), saturn);
  outline(satBody, '#5a4aa0', 1.025);
  for (let k = 0; k < 3; k++) {
    const yy = -3.2 + k * 3.2;
    const rr = Math.sqrt(Math.max(1, 51.8 - yy * yy));
    mesh(new THREE.TorusGeometry(rr, 0.25, 8, 40), toon(k % 2 ? '#9f8ae8' : '#dfd2ff', { rim: 0 }), saturn, [0, yy, 0], [Math.PI / 2, 0, 0]);
  }
  const satRing = mesh(
    new THREE.TorusGeometry(11.6, 1.15, 10, 56),
    toon('#fff0a8', { emissive: '#ffd24d', ei: 0.4 }),
    saturn, [0, 0, 0], [Math.PI / 2 - 0.34, 0, 0.14], [1, 1, 0.22]
  );
  addKawaiiFace(saturn, 0.4, 7.05, 3.6, anims);

  const moons = ['#ffd36b', '#7ee3c4', '#ff9ec7'].map((col, k) => {
    const mg = new THREE.Group();
    saturn.add(mg);
    const mb = mesh(new THREE.SphereGeometry(1.55, 20, 14), toon(col, { rim: 0.7 }), mg);
    outline(mb, '#5a4aa0', 1.04);
    addKawaiiFace(mg, 0.05, 1.5, 0.85, anims);
    return { g: mg, k };
  });

  // 8. Planetas mini, donuts espaciales y cristales flotando alrededor (de Mochi Racers props26.js "space")
  const floaters = [];
  const flDefs = [
    { kind: 'planet', pos: [-16, 8.5, -14], col: '#ff9ec7', s: 1.9 },
    { kind: 'planet', pos: [16.5, 10, -16], col: '#7ee3c4', s: 2.2 },
    { kind: 'donut', pos: [-14.5, 4.2, -3], col: '#ffd23f', s: 1.55 },
    { kind: 'donut', pos: [14.8, 5.0, -4], col: '#7ff5ff', s: 1.5 },
    { kind: 'donut', pos: [-12.5, 13.5, -20], col: '#ff8fe0', s: 1.7 },
    { kind: 'crystal', pos: [-13.8, 1.6, 4.5], col: '#c9b8ff', s: 1.3 },
    { kind: 'crystal', pos: [13.8, 2.0, 4.0], col: '#9ff0ff', s: 1.35 },
    { kind: 'crystal', pos: [12.5, 12.2, -21], col: '#ffb8ea', s: 1.45 },
  ];
  for (const d of flDefs) {
    const fg = new THREE.Group();
    fg.position.set(...d.pos);
    root.add(fg);
    if (d.kind === 'planet') {
      const pm = mesh(new THREE.SphereGeometry(d.s, 20, 14), toon(d.col, { rim: 0.7 }), fg);
      outline(pm, '#4b2d7a', 1.04);
      mesh(new THREE.TorusGeometry(d.s * 1.55, d.s * 0.14, 8, 32), toon('#fff3c4', { emissive: '#ffe080', ei: 0.3 }), fg, [0, 0, 0], [1.2, 0.2, 0.3]);
      addKawaiiFace(fg, 0, d.s * 0.96, d.s * 0.55, anims);
    } else if (d.kind === 'donut') {
      mesh(new THREE.TorusGeometry(d.s, d.s * 0.38, 12, 28), toon(d.col, { emissive: d.col, ei: 0.45 }), fg);
    } else {
      mesh(new THREE.OctahedronGeometry(d.s, 0), toon(d.col, { emissive: d.col, ei: 0.55 }), fg, [0, 0, 0], null, [0.7, 1.5, 0.7]);
    }
    floaters.push({ g: fg, y0: d.pos[1], phase: Math.random() * 6.28, kind: d.kind });
  }

  // Estado de efectos del escenario
  let bandActive = false;
  let weddingActive = false;
  let singActive = false;

  anims.push((t) => {
    // Pulso musical (126 BPM = 2.1 beats/s)
    const beat = Math.pow(Math.max(0, Math.sin(t * 2.1 * Math.PI)), 4);
    floorMat.emissiveIntensity = 0.65 + beat * 0.42;
    outerRing.rotation.z = t * 0.25;
    stageStrip.material.emissiveIntensity = 0.75 + beat * 0.6;
    arch.material.emissiveIntensity = 0.7 + beat * 0.5;
    archInner.material.emissiveIntensity = 0.75 + beat * 0.5;
    for (let i = 0; i < speakers.length; i++) {
      if (i % 3 === 0) speakers[i].scale.set(1 + beat * 0.05, 1 + beat * 0.08, 1 + beat * 0.05);
    }
    discoBall.rotation.y = t * 0.95;
    discoBall.rotation.x = Math.sin(t * 0.5) * 0.15;

    for (let i = 0; i < spotCones.length; i++) {
      spotCones[i].rotation.z = Math.sin(t * 0.9 + i * 2.1) * 0.48;
      spotCones[i].rotation.x = 0.35 + Math.cos(t * 0.7 + i * 1.4) * 0.22;
    }

    // Saturnino + lunas
    saturn.position.y = 12.8 + Math.sin(t * 0.55) * 0.7;
    saturn.rotation.y = Math.sin(t * 0.22) * 0.26;
    satRing.rotation.z = t * 0.18;
    for (const m of moons) {
      const a = t * (0.45 + m.k * 0.16) + m.k * 2.1;
      m.g.position.set(Math.cos(a) * (13.2 + m.k * 2.2), Math.sin(a * 1.4) * 2.4, Math.sin(a) * (11.5 + m.k * 2.0));
      m.g.rotation.y = -a + Math.PI / 2;
    }

    // Planetas, donuts y cristales flotantes
    for (const f of floaters) {
      f.g.position.y = f.y0 + Math.sin(t * 0.9 + f.phase) * 0.85;
      if (f.kind === 'donut') { f.g.rotation.x = t * 0.7 + f.phase; f.g.rotation.y = t * 0.5; }
      else if (f.kind === 'crystal') { f.g.rotation.y = t * 1.1 + f.phase; }
      else { f.g.rotation.y = Math.sin(t * 0.4 + f.phase) * 0.35; }
    }

    // Láseres de la banda
    bandProps.visible = bandActive;
    if (bandActive) {
      for (let i = 0; i < lasers.length; i++) {
        lasers[i].rotation.z = Math.sin(t * 2.8 + i * 1.5) * 0.55;
        lasers[i].rotation.x = 0.32 + Math.cos(t * 2.1 + i) * 0.2;
      }
    }

    // Arco de boda sube/baja suavemente
    if (weddingActive) {
      weddingGroup.visible = true;
      weddingGroup.position.y += (0 - weddingGroup.position.y) * 0.1;
      heart.scale.setScalar(1 + beat * 0.22);
      heart.rotation.y = Math.sin(t * 2) * 0.25;
    } else if (weddingGroup.visible) {
      weddingGroup.position.y += (-6.5 - weddingGroup.position.y) * 0.12;
      if (weddingGroup.position.y < -5.8) weddingGroup.visible = false;
    }

    singBeam.visible = singActive;
    micHead.scale.setScalar(singActive ? 1.2 + beat * 0.3 : 1);
  });

  return {
    root,
    FLOOR_R,
    stagePos: new THREE.Vector3(0, 1.35, -10.6),
    setBand(on) { bandActive = !!on; },
    setWedding(on) { weddingActive = !!on; },
    setSing(on) { singActive = !!on; },
    update(t) { for (const fn of anims) fn(t); }
  };
}
