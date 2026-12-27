// Escenario "Verbena / Feria" — Feria española de pueblo de noche
// Noria gigante, tiovivo giratorio, puestos de Churros y Tómbola, guirnaldas de bombillas y banderines,
// escenario de verbena con charanga (banda de pueblo) y fuegos artificiales en el cielo.
import * as THREE from 'three';
import { buildEntranceAndBouncer } from './entrance-bouncer.js';

function makePlazaFloorTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  // Base de piedra cálida de plaza de pueblo
  const gr = g.createRadialGradient(256, 256, 16, 256, 256, 256);
  gr.addColorStop(0, '#5a2335');
  gr.addColorStop(0.35, '#411a2e');
  gr.addColorStop(0.72, '#2d162a');
  gr.addColorStop(1, '#1e0f20');
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 512);

  // Mosaico festivo radial estilo feria andaluza/castellana
  const rings = [58, 118, 178, 224, 248];
  const cols = ['#ffd23f', '#ff5c7c', '#ff9f43', '#3fe0b0', '#ffd23f'];
  rings.forEach((r, idx) => {
    g.strokeStyle = cols[idx];
    g.lineWidth = idx === 4 ? 7 : 3;
    g.globalAlpha = idx === 4 ? 0.9 : 0.45;
    g.beginPath(); g.arc(256, 256, r, 0, Math.PI * 2); g.stroke();
  });
  g.globalAlpha = 0.22;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.strokeStyle = i % 2 ? '#ffd23f' : '#ff6b6b';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(a) * 246, 256 + Math.sin(a) * 246); g.stroke();
  }
  // Adoquines sutiles
  g.globalAlpha = 0.12;
  g.strokeStyle = '#ffe5b4';
  g.lineWidth = 1.5;
  for (let r = 34; r < 245; r += 26) {
    const n = Math.max(8, Math.floor(r * 0.24));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      g.beginPath();
      g.arc(256, 256, r, a, a + (Math.PI * 2 / n) * 0.82);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeCobbleTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#1c1220';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 24) {
    const off = ((y / 24) % 2) * 18;
    for (let x = -18; x < 256; x += 36) {
      const shade = 36 + ((x * 7 + y * 13) & 15);
      g.fillStyle = `rgb(${shade + 10}, ${shade}, ${shade + 14})`;
      g.fillRect(x + off + 2, y + 2, 32, 20);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(9, 9);
  return t;
}

function makeStripeTex(colA, colB, count = 8) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  const w = 256 / count;
  for (let i = 0; i < count; i++) {
    g.fillStyle = i % 2 === 0 ? colA : colB;
    g.fillRect(i * w, 0, w + 1, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function makeStallSignTex(text, sub, bg, border, txtCol = '#fff6d6') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 140;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 140);
  g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(8, 8, 496, 124);
  // Bombillas pintadas alrededor del rótulo
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 ? '#ffe98a' : '#ff9f43';
    g.beginPath(); g.arc(24 + i * 31, 14, 4.5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(24 + i * 31, 126, 4.5, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = txtCol; g.font = '900 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, sub ? 56 : 72);
  if (sub) {
    g.fillStyle = '#ffd23f'; g.font = '800 24px sans-serif';
    g.fillText(sub, 256, 102);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildFeriaArena(scene, opts = {}) {
  const FLOOR_R = 11.4;
  let qualityLevel = opts.lite ? 2 : 0;
  const root = new THREE.Group();
  scene.add(root);
  const anims = [];

  // ---- 1. Cielo nocturno cálido de verbena con estrellas y luna ----
  const skyGeo = new THREE.SphereGeometry(130, 28, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color('#09051a') },
      mid: { value: new THREE.Color('#251038') },
      bot: { value: new THREE.Color('#471934') }
    },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top,mid,bot; varying vec3 vP; void main(){ float h=clamp((normalize(vP).y+0.15)/0.95,0.0,1.0); vec3 c=mix(bot,mid,smoothstep(0.0,0.45,h)); c=mix(c,top,smoothstep(0.45,1.0,h)); gl_FragColor=vec4(c,1.0); }'
  });
  root.add(new THREE.Mesh(skyGeo, skyMat));

  // Estrellas
  const starN = opts.lite ? 280 : 650;
  const sPos = new Float32Array(starN * 3);
  for (let i = 0; i < starN; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.random() * 0.65 + 0.12;
    const r = 95 + Math.random() * 20;
    sPos[i * 3] = Math.cos(u) * Math.cos(v) * r;
    sPos[i * 3 + 1] = Math.sin(v) * r + 8;
    sPos[i * 3 + 2] = Math.sin(u) * Math.cos(v) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  root.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#fff3d1', size: 0.75, transparent: true, opacity: 0.85 })));

  // Luna cálida
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 18, 14),
    new THREE.MeshBasicMaterial({ color: '#fff1c4' })
  );
  moon.position.set(-28, 34, -55);
  root.add(moon);

  // ---- 2. Suelo de la plaza + Pista circular de verbena ----
  const plazaGround = new THREE.Mesh(
    new THREE.CircleGeometry(46, 40),
    new THREE.MeshStandardMaterial({ map: makeCobbleTex(), roughness: 0.9, metalness: 0.05 })
  );
  plazaGround.rotation.x = -Math.PI / 2;
  plazaGround.position.y = -0.05;
  plazaGround.receiveShadow = !opts.lite;
  root.add(plazaGround);

  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(FLOOR_R, FLOOR_R + 0.4, 0.55, 48),
    new THREE.MeshStandardMaterial({ map: makePlazaFloorTex(), roughness: 0.42, metalness: 0.18 })
  );
  floor.position.y = -0.275;
  floor.receiveShadow = !opts.lite;
  root.add(floor);

  const rimMat = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ff9f43', emissiveIntensity: 1.5, roughness: 0.3 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(FLOOR_R + 0.05, 0.18, 10, 56), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.05;
  root.add(rim);

  // Bombillas cálidas alrededor del borde de la pista
  const bulbGeo = new THREE.SphereGeometry(0.14, 8, 6);
  const bulbCols = [0xffe066, 0xff5c7c, 0xff9f43, 0x3fe0b0];
  const bulbMats = bulbCols.map(col => new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2.0, roughness: 0.3 }));
  const rimBulbs = [];
  const rimCount = opts.lite ? 24 : 36;
  for (let i = 0; i < rimCount; i++) {
    const a = (i / rimCount) * Math.PI * 2;
    const b = new THREE.Mesh(bulbGeo, bulbMats[i % bulbMats.length]);
    b.position.set(Math.cos(a) * (FLOOR_R + 0.1), 0.22, Math.sin(a) * (FLOOR_R + 0.1));
    root.add(b);
    rimBulbs.push(b);
  }

  // ---- 3. Escenario de Verbena + Charanga (banda de pueblo) ----
  const stageGroup = new THREE.Group();
  stageGroup.position.set(0, 0, -10.8);
  root.add(stageGroup);

  const woodMat = new THREE.MeshStandardMaterial({ color: '#7a4424', roughness: 0.72, metalness: 0.06 });
  const redStripeMat = new THREE.MeshStandardMaterial({ map: makeStripeTex('#d92638', '#fff5dc', 10), roughness: 0.75 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: '#f5b731', metalness: 0.85, roughness: 0.28 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#3b1d12', roughness: 0.82 });

  // Tarima de madera
  const stageBase = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.35, 5.2), darkWoodMat);
  stageBase.position.set(0, 0.675, 0);
  stageBase.receiveShadow = !opts.lite;
  stageGroup.add(stageBase);
  const stageTop = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.16, 5.4), woodMat);
  stageTop.position.set(0, 1.35, 0);
  stageTop.receiveShadow = !opts.lite;
  stageGroup.add(stageTop);

  // Falda festiva roja y crema
  const stageSkirt = new THREE.Mesh(new THREE.BoxGeometry(10.7, 1.25, 0.12), redStripeMat);
  stageSkirt.position.set(0, 0.64, 2.66);
  stageGroup.add(stageSkirt);

  // Columnas y carpa de verbena
  for (const sx of [-4.9, 4.9]) {
    for (const sz of [-2.3, 2.3]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 5.6, 12), goldTrimMat);
      col.position.set(sx, 1.35 + 2.8, sz);
      stageGroup.add(col);
    }
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.4, 4), redStripeMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.12, 1, 0.62);
  roof.position.set(0, 7.8, 0);
  stageGroup.add(roof);

  // Fondo del escenario con telón cálido + rótulo luminoso VERBENA 24H
  const backdrop = new THREE.Mesh(
    new THREE.BoxGeometry(9.8, 5.0, 0.2),
    new THREE.MeshStandardMaterial({ color: '#451128', roughness: 0.88 })
  );
  backdrop.position.set(0, 3.85, -2.35);
  stageGroup.add(backdrop);

  const verbSignTex = makeStallSignTex('VERBENA 24H', '🎡 FIESTAS DEL PUEBLO · LIVE 🎺', '#6d122f', '#ffd23f');
  const verbSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 1.85),
    new THREE.MeshStandardMaterial({ map: verbSignTex, emissiveMap: verbSignTex, emissive: '#ffffff', emissiveIntensity: 0.95, roughness: 0.3 })
  );
  verbSign.position.set(0, 5.7, 2.45);
  stageGroup.add(verbSign);

  // Altavoces de verbena a los lados del escenario
  const spkMat = new THREE.MeshStandardMaterial({ color: '#1b1420', roughness: 0.7, metalness: 0.2 });
  const coneMat = new THREE.MeshStandardMaterial({ color: '#33283c', roughness: 0.5 });
  const woofers = [];
  for (const sx of [-5.8, 5.8]) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 3.4, 1.5), spkMat);
    cab.position.set(sx, 1.7, 0.8);
    stageGroup.add(cab);
    for (const wy of [1.0, 2.4]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.16, 16), coneMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(sx, wy, 1.56);
      stageGroup.add(w);
      woofers.push({ m: w, ph: sx > 0 ? 0.5 : 0 });
    }
  }

  // Charanga (instrumentos de banda de pueblo: bombo, tuba, trompetas, platillos)
  const charangaGroup = new THREE.Group();
  charangaGroup.position.set(0, 1.42, -0.4);
  stageGroup.add(charangaGroup);
  const brassInstMat = new THREE.MeshStandardMaterial({ color: '#ffd24d', metalness: 0.95, roughness: 0.2 });
  const drumShellMat = new THREE.MeshStandardMaterial({ color: '#d92638', metalness: 0.45, roughness: 0.3 });
  const drumHeadMat = new THREE.MeshStandardMaterial({ color: '#fff8e7', roughness: 0.65 });

  // Bombo central de la charanga
  const bombo = new THREE.Group();
  bombo.position.set(0, 0.7, -0.6);
  charangaGroup.add(bombo);
  const bShell = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.62, 20), drumShellMat);
  bShell.rotation.x = Math.PI / 2;
  bombo.add(bShell);
  const bHead = new THREE.Mesh(new THREE.CylinderGeometry(0.71, 0.71, 0.66, 20), drumHeadMat);
  bHead.rotation.x = Math.PI / 2;
  bombo.add(bHead);

  // Tuba dorada a la izquierda + Trompetas/Platillos a la derecha
  const tuba = new THREE.Group();
  tuba.position.set(-2.6, 0.8, 0.2);
  charangaGroup.add(tuba);
  tuba.add(new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.14, 10, 18), brassInstMat));
  const tubaBell = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.75, 16, 1, true), brassInstMat);
  tubaBell.position.set(0.2, 0.65, 0); tubaBell.rotation.z = -0.35;
  tuba.add(tubaBell);

  const trumpetG = new THREE.Group();
  trumpetG.position.set(2.6, 1.0, 0.2);
  charangaGroup.add(trumpetG);
  const tPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 10), brassInstMat);
  tPipe.rotation.z = Math.PI / 2 - 0.2;
  trumpetG.add(tPipe);
  const tBell = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.45, 14), brassInstMat);
  tBell.rotation.z = -Math.PI / 2 - 0.2;
  tBell.position.set(0.6, 0.12, 0);
  trumpetG.add(tBell);

  // Láseres/focos extra cuando se activa el regalo "La Banda"
  const bandBeams = new THREE.Group();
  bandBeams.visible = false;
  stageGroup.add(bandBeams);
  const lasers = [];
  const beamCols = ['#ffd23f', '#ff5c7c', '#3fe0b0', '#7ff5ff', '#ff9f43'];
  for (let i = 0; i < 5; i++) {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.85, 22, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: beamCols[i], transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    beam.position.set(-4 + i * 2, 4.6, 1.6);
    bandBeams.add(beam);
    lasers.push(beam);
  }

  // Micrófono + foco dorado para el regalo "Cantar"
  const micStand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 8), goldTrimMat);
  micStand.position.set(0, 2.2, 1.5);
  stageGroup.add(micStand);
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), goldTrimMat);
  micHead.position.set(0, 3.05, 1.55);
  stageGroup.add(micHead);
  const singBeam = new THREE.Mesh(
    new THREE.ConeGeometry(1.7, 7.2, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: '#ffe58f', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  );
  singBeam.position.set(0, 4.4, 1.5);
  singBeam.visible = false;
  stageGroup.add(singBeam);

  // ---- 4. NORIA GIGANTE (Ferris Wheel) al fondo derecha ----
  const ferris = new THREE.Group();
  ferris.position.set(15.5, 0, -17.5);
  ferris.rotation.y = -0.45;
  root.add(ferris);

  const steelMat = new THREE.MeshStandardMaterial({ color: '#dbe4f5', metalness: 0.82, roughness: 0.3 });
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 12.2, 8), steelMat);
      leg.position.set(s * 2.4, 5.8, f * 1.6);
      leg.rotation.z = s * 0.22;
      leg.rotation.x = -f * 0.08;
      ferris.add(leg);
    }
  }
  const wheel = new THREE.Group();
  wheel.position.set(0, 11.4, 0);
  ferris.add(wheel);
  const W_R = 8.4;
  for (const zOff of [-0.95, 0.95]) {
    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(W_R, 0.2, 8, 32), goldTrimMat);
    outerRim.position.z = zOff;
    wheel.add(outerRim);
    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(W_R * 0.55, 0.12, 8, 24), steelMat);
    innerRim.position.z = zOff;
    wheel.add(innerRim);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.6, 16), bulbMats[0]);
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);

  const cabins = [];
  const cabinCols = ['#ff5c7c', '#ffd23f', '#3fe0b0', '#6ecbff', '#c57aff', '#ff9f43'];
  const nCabins = 12;
  for (let i = 0; i < nCabins; i++) {
    const a = (i / nCabins) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, W_R * 2, 6), steelMat);
    spoke.rotation.z = a;
    wheel.add(spoke);
    // Bombillas en los radios
    if (!opts.lite || i % 2 === 0) {
      const spBulb = new THREE.Mesh(bulbGeo, bulbMats[i % bulbMats.length]);
      spBulb.scale.setScalar(1.3);
      spBulb.position.set(Math.cos(a) * W_R, Math.sin(a) * W_R, 1.05);
      wheel.add(spBulb);
    }
    const cab = new THREE.Group();
    cab.position.set(Math.cos(a) * W_R, Math.sin(a) * W_R, 0);
    const cabMat = new THREE.MeshStandardMaterial({ color: cabinCols[i % cabinCols.length], emissive: cabinCols[i % cabinCols.length], emissiveIntensity: 0.45, roughness: 0.4 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 1.3), cabMat);
    box.position.y = -0.7;
    cab.add(box);
    const roofC = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.45, 4), goldTrimMat);
    roofC.rotation.y = Math.PI / 4;
    roofC.position.y = 0.05;
    cab.add(roofC);
    wheel.add(cab);
    cabins.push(cab);
  }

  // ---- 5. TIOVIVO / CARRUSEL al fondo izquierda ----
  const carousel = new THREE.Group();
  carousel.position.set(-15.5, 0, -13.5);
  root.add(carousel);

  const carBase = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 0.7, 24), goldTrimMat);
  carBase.position.y = 0.35;
  carousel.add(carBase);
  const carCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 4.6, 14), redStripeMat);
  carCenter.position.y = 2.6;
  carousel.add(carCenter);
  const carRoof = new THREE.Mesh(new THREE.ConeGeometry(5.0, 2.3, 18), redStripeMat);
  carRoof.position.y = 5.95;
  carousel.add(carRoof);
  const carFinial = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), bulbMats[0]);
  carFinial.position.y = 7.25;
  carousel.add(carFinial);

  const carSpin = new THREE.Group();
  carousel.add(carSpin);
  const horses = [];
  const horseCols = ['#ffffff', '#ffd23f', '#ff8fe0', '#7ff5ff', '#ff9b42', '#b8f2e6'];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const hx = Math.cos(a) * 3.2, hz = Math.sin(a) * 3.2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.3, 8), goldTrimMat);
    pole.position.set(hx, 2.8, hz);
    carSpin.add(pole);
    const hG = new THREE.Group();
    hG.position.set(hx, 1.65, hz);
    hG.rotation.y = -a;
    const hMat = new THREE.MeshStandardMaterial({ color: horseCols[i], roughness: 0.4 });
    const hBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.75, 6, 10), hMat);
    hBody.rotation.x = Math.PI / 2;
    hG.add(hBody);
    const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, 0.32), hMat);
    hHead.position.set(0, 0.42, 0.42); hHead.rotation.x = 0.35;
    hG.add(hHead);
    carSpin.add(hG);
    horses.push({ g: hG, ph: i * 1.1 });
  }

  // ---- 6. PUESTOS DE FERIA: CHURROS y TÓMBOLA ----
  function makeStall(x, z, rotY, title, sub, colA, colB, signBg) {
    const st = new THREE.Group();
    st.position.set(x, 0, z);
    st.rotation.y = rotY;
    root.add(st);

    const body = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 3.0), new THREE.MeshStandardMaterial({ color: '#3b1e2e', roughness: 0.8 }));
    body.position.set(0, 1.6, 0);
    st.add(body);
    // Mostrador
    const counter = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.1, 0.8), woodMat);
    counter.position.set(0, 0.55, 1.75);
    st.add(counter);
    // Toldo a rayas
    const awning = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.22, 2.2), new THREE.MeshStandardMaterial({ map: makeStripeTex(colA, colB, 10), roughness: 0.7 }));
    awning.position.set(0, 3.15, 1.45);
    awning.rotation.x = 0.28;
    st.add(awning);
    // Letrero luminoso
    const sTex = makeStallSignTex(title, sub, signBg, '#ffd23f');
    const sMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 1.25),
      new THREE.MeshStandardMaterial({ map: sTex, emissiveMap: sTex, emissive: '#ffffff', emissiveIntensity: 0.95, roughness: 0.3 })
    );
    sMesh.position.set(0, 4.05, 1.55);
    st.add(sMesh);
    // Estantería con churros o premios de colores
    for (let i = 0; i < 5; i++) {
      const item = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), bulbMats[i % bulbMats.length]);
      item.position.set(-1.6 + i * 0.8, 1.4, 1.65);
      st.add(item);
    }
    return st;
  }

  makeStall(14.8, 2.5, -1.25, 'CHURROS', '☕ CON CHOCOLATE CALIENTE', '#e63946', '#fff5dc', '#7a1c1c');
  makeStall(-14.6, 0.2, 1.2, 'TÓMBOLA', '🎁 ¡SIEMPRE TOCA PREMIO!', '#1d4ed8', '#ffd23f', '#172554');

  // ---- 7. GUIRNALDAS DE BOMBILLAS Y BANDERINES DE PAPEL POR ENCIMA DE LA PLAZA ----
  const poleCount = 8;
  const polePositions = [];
  const poleMat = new THREE.MeshStandardMaterial({ color: '#5c341d', roughness: 0.85 });
  for (let i = 0; i < poleCount; i++) {
    const a = (i / poleCount) * Math.PI * 2 + 0.2;
    const px = Math.cos(a) * (FLOOR_R + 2.6);
    const pz = Math.sin(a) * (FLOOR_R + 2.6);
    polePositions.push(new THREE.Vector3(px, 6.8, pz));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 7.0, 8), poleMat);
    pole.position.set(px, 3.5, pz);
    root.add(pole);
  }

  const flagGeo = new THREE.ConeGeometry(0.32, 0.58, 3);
  const flagMats = [0xff4d6d, 0xffd23f, 0x3fe0b0, 0x6ecbff, 0xff9f43, 0xc57aff].map(
    col => new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, side: THREE.DoubleSide })
  );
  const wireMat = new THREE.LineBasicMaterial({ color: '#332233' });
  const festoonPairs = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0],
    [0, 4], [2, 6]
  ];
  const flagsToWave = [];
  const stepsPerWire = opts.lite ? 6 : 10;
  for (let w = 0; w < festoonPairs.length; w++) {
    const pA = polePositions[festoonPairs[w][0]];
    const pB = polePositions[festoonPairs[w][1]];
    const mid = pA.clone().add(pB).multiplyScalar(0.5);
    mid.y -= w >= 8 ? 1.3 : 1.05;
    const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
    const pts = curve.getPoints(stepsPerWire);
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    for (let i = 1; i < pts.length - 1; i++) {
      const pt = pts[i];
      const b = new THREE.Mesh(bulbGeo, bulbMats[(i + w) % bulbMats.length]);
      b.position.copy(pt);
      root.add(b);
      if (!opts.lite || i % 2 === 0) {
        const fl = new THREE.Mesh(flagGeo, flagMats[(i + w * 2) % flagMats.length]);
        fl.position.set(pt.x, pt.y - 0.32, pt.z);
        fl.rotation.x = Math.PI;
        root.add(fl);
        flagsToWave.push({ m: fl, ph: i * 0.7 + w });
      }
    }
  }

  // ---- 8. FUEGOS ARTIFICIALES EN EL CIELO (pool fijo sin fugas en 24h) ----
  const FW_COUNT = opts.lite ? 60 : 120;
  const fwGeo = new THREE.SphereGeometry(0.16, 6, 4);
  const fwMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const fwMesh = new THREE.InstancedMesh(fwGeo, fwMat, FW_COUNT);
  fwMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(fwMesh);
  const fwData = Array.from({ length: FW_COUNT }, () => ({ x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 }));
  const fwDummy = new THREE.Object3D();
  const fwCol = new THREE.Color();
  const FW_PALETTE = [0xffd23f, 0xff4d7d, 0x5cf2ff, 0x3fe0b0, 0xff9f43, 0xc57aff];
  let fwCursor = 0;
  let fwNextBurst = 1.2;

  function launchFirework(cx, cy, cz, count = 24) {
    const colHex = FW_PALETTE[Math.floor(Math.random() * FW_PALETTE.length)];
    fwCol.setHex(colHex);
    const n = qualityLevel >= 2 ? Math.max(10, Math.floor(count * 0.5)) : count;
    for (let i = 0; i < n; i++) {
      const p = fwData[fwCursor];
      fwCursor = (fwCursor + 1) % FW_COUNT;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const sp = 3.5 + Math.random() * 5.2;
      p.x = cx; p.y = cy; p.z = cz;
      p.vx = Math.sin(ph) * Math.cos(th) * sp;
      p.vy = Math.cos(ph) * sp + 1.5;
      p.vz = Math.sin(ph) * Math.sin(th) * sp;
      p.life = 1.2 + Math.random() * 0.7;
      p.maxLife = p.life;
      fwMesh.setColorAt(fwCursor, fwCol);
    }
    if (fwMesh.instanceColor) fwMesh.instanceColor.needsUpdate = true;
  }

  // ---- 9. Arco de Boda floral de verbena ----
  const weddingGroup = new THREE.Group();
  weddingGroup.position.set(0, -6.5, 0);
  weddingGroup.visible = false;
  root.add(weddingGroup);
  const wArch = new THREE.Mesh(
    new THREE.TorusGeometry(3.2, 0.24, 10, 32, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#ff6b9d', emissive: '#ff4d7d', emissiveIntensity: 0.7, roughness: 0.4 })
  );
  wArch.position.y = 0.2;
  weddingGroup.add(wArch);
  const heart = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.65, 1),
    new THREE.MeshStandardMaterial({ color: '#ff4d7d', emissive: '#ff4d7d', emissiveIntensity: 1.5, roughness: 0.2 })
  );
  heart.position.set(0, 3.6, 0);
  weddingGroup.add(heart);

  // ---- 10. Entrada + Cola + Portero SDF ----
  const entrance = buildEntranceAndBouncer(scene, root, anims, {
    floorR: FLOOR_R,
    lite: !!opts.lite,
    signFrontTitle: '🎡 VERBENA VIP',
    signFrontSub: 'Manda 🌹 Rosa para pasar',
    signBackTitle: '¡A LA FERIA!',
    signBackSub: '🌹 Manda una Rosa',
    signBgA: '#5a112a',
    signBgB: '#8c1d3d',
    signBorder: '#ffd23f',
    bulbA: '#ffd23f',
    bulbB: '#ff4d6d',
    velvetColor: '#b91c1c'
  });

  let bandActive = false;
  let weddingActive = false;
  let singActive = false;
  let prevT = 0;

  anims.push((t) => {
    const dt = Math.min(0.05, Math.max(0.001, t - prevT || 0.016));
    prevT = t;
    const beat = Math.pow(Math.max(0, Math.sin(t * 2.2 * Math.PI)), 4);

    // Noria girando (cabinas siempre verticales)
    wheel.rotation.z = t * 0.22;
    for (const c of cabins) c.rotation.z = -wheel.rotation.z;

    // Tiovivo girando + caballitos subiendo y bajando
    carSpin.rotation.y = t * 0.55;
    for (const h of horses) h.g.position.y = 1.65 + Math.sin(t * 2.8 + h.ph) * 0.35;

    // Altavoces + charanga al ritmo
    for (const w of woofers) {
      const k = Math.pow(Math.max(0, Math.sin(t * 2.2 * Math.PI - w.ph)), 6);
      w.m.position.z = 1.56 + k * 0.12;
    }
    bombo.scale.setScalar(1 + beat * (bandActive ? 0.16 : 0.08));
    tuba.rotation.z = Math.sin(t * 3.5) * (bandActive ? 0.22 : 0.08);
    trumpetG.rotation.z = Math.cos(t * 4.2) * (bandActive ? 0.25 : 0.09);

    // Banderines ondeando suavemente
    if (qualityLevel < 2) {
      for (const fl of flagsToWave) fl.m.rotation.z = Math.sin(t * 3.2 + fl.ph) * 0.18;
    }

    // Luces del borde de la pista alternando
    rimMat.emissiveIntensity = 1.2 + beat * 1.1;

    // Láseres de charanga y foco de cantar
    bandBeams.visible = bandActive;
    if (bandActive) {
      for (let i = 0; i < lasers.length; i++) {
        lasers[i].rotation.z = Math.sin(t * 2.6 + i * 1.4) * 0.5;
        lasers[i].rotation.x = 0.35 + Math.cos(t * 2.0 + i) * 0.2;
      }
    }
    singBeam.visible = singActive;
    micHead.scale.setScalar(singActive ? 1.2 + beat * 0.25 : 1);

    // Fuegos artificiales periódicos
    fwNextBurst -= dt;
    if (fwNextBurst <= 0) {
      launchFirework((Math.random() - 0.5) * 28, 16 + Math.random() * 9, -22 - Math.random() * 14, bandActive ? 34 : 24);
      fwNextBurst = bandActive ? 1.4 : (qualityLevel >= 2 ? 4.8 : 2.9);
    }
    for (let i = 0; i < FW_COUNT; i++) {
      const p = fwData[i];
      if (p.life > 0) {
        p.life -= dt;
        p.vy -= 4.2 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const s = Math.max(0.001, (p.life / p.maxLife) * 1.25);
        fwDummy.position.set(p.x, p.y, p.z);
        fwDummy.scale.setScalar(s);
      } else {
        fwDummy.position.set(0, -60, 0);
        fwDummy.scale.setScalar(0.001);
      }
      fwDummy.updateMatrix();
      fwMesh.setMatrixAt(i, fwDummy.matrix);
    }
    fwMesh.instanceMatrix.needsUpdate = true;

    // Arco de boda
    if (weddingActive) {
      weddingGroup.visible = true;
      weddingGroup.position.y += (0 - weddingGroup.position.y) * 0.1;
      heart.scale.setScalar(1 + beat * 0.22);
      heart.rotation.y = Math.sin(t * 2) * 0.3;
    } else if (weddingGroup.visible) {
      weddingGroup.position.y += (-6.5 - weddingGroup.position.y) * 0.12;
      if (weddingGroup.position.y < -5.8) weddingGroup.visible = false;
    }
  });

  const detail = {
    ...entrance,
    setBand(on) { bandActive = !!on; if (on) launchFirework(0, 19, -24, 36); },
    setSing(on) { singActive = !!on; }
  };

  return {
    detail,
    root,
    FLOOR_R,
    stagePos: new THREE.Vector3(0, 1.35, -10.8),
    setBand(on) { bandActive = !!on; detail.setBand(on); },
    setWedding(on) { weddingActive = !!on; if (on) launchFirework(0, 18, -18, 36); },
    setSing(on) { singActive = !!on; detail.setSing(on); },
    setQualityLevel(lvl) { qualityLevel = lvl; },
    update(t) { for (const fn of anims) fn(t); }
  };
}
