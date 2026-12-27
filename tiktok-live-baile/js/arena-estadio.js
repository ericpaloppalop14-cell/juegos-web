// Escenario "Estadio Pegotón" — Fiesta nocturna en estadio de fútbol lleno
// Césped con líneas blancas y círculo central como pista de baile, gradas repletas de afición animada
// (con La Ola real), marcador gigante con el ranking en directo, 4 torres de focos, cabina DJ y cañones de confeti.
import * as THREE from 'three';
import { buildEntranceAndBouncer } from './entrance-bouncer.js';

function makePitchTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  // Franjas de césped recién cortado
  for (let i = 0; i < 12; i++) {
    g.fillStyle = i % 2 === 0 ? '#1b7a3d' : '#156632';
    g.fillRect(0, (i / 12) * 512, 512, 512 / 12 + 1);
  }
  // Líneas blancas del campo
  g.strokeStyle = 'rgba(255,255,255,0.88)';
  g.lineWidth = 6;
  g.strokeRect(24, 24, 464, 464);
  // Línea de medio campo
  g.beginPath(); g.moveTo(24, 256); g.lineTo(488, 256); g.stroke();
  // Áreas
  g.strokeRect(140, 24, 232, 84);
  g.strokeRect(140, 404, 232, 84);
  // Círculo central
  g.beginPath(); g.arc(256, 256, 92, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(256, 256, 7, 0, Math.PI * 2); g.fill();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeCenterCircleTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  // Césped con franjas dentro de la pista + líneas de círculo central
  for (let i = 0; i < 10; i++) {
    g.fillStyle = i % 2 === 0 ? '#1f8a45' : '#187238';
    g.fillRect(0, (i / 10) * 512, 512, 512 / 10 + 1);
  }
  // Brillo suave de estadio en el centro
  const gr = g.createRadialGradient(256, 256, 12, 256, 256, 256);
  gr.addColorStop(0, 'rgba(63, 224, 176, 0.28)');
  gr.addColorStop(0.65, 'rgba(63, 224, 176, 0.08)');
  gr.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 512);

  // Línea de medio campo + círculo central brillante
  g.strokeStyle = '#ffffff';
  g.lineWidth = 8;
  g.beginPath(); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke();
  g.beginPath(); g.arc(256, 256, 240, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 4;
  g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  g.beginPath(); g.arc(256, 256, 130, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(256, 256, 12, 0, Math.PI * 2); g.fill();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeBannerTex(text, bg, fg = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 96);
  g.strokeStyle = '#ffd23f'; g.lineWidth = 6; g.strokeRect(4, 4, 504, 88);
  g.fillStyle = fg; g.font = '900 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildEstadioArena(scene, opts = {}) {
  const FLOOR_R = 11.4;
  let qualityLevel = opts.lite ? 2 : 0;
  const root = new THREE.Group();
  scene.add(root);
  const anims = [];

  // ---- 1. Cielo nocturno de estadio ----
  const skyGeo = new THREE.SphereGeometry(135, 28, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color('#050b1c') },
      mid: { value: new THREE.Color('#0d2240') },
      bot: { value: new THREE.Color('#133a44') }
    },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top,mid,bot; varying vec3 vP; void main(){ float h=clamp((normalize(vP).y+0.15)/0.95,0.0,1.0); vec3 c=mix(bot,mid,smoothstep(0.0,0.45,h)); c=mix(c,top,smoothstep(0.45,1.0,h)); gl_FragColor=vec4(c,1.0); }'
  });
  root.add(new THREE.Mesh(skyGeo, skyMat));

  // ---- 2. Césped del estadio + Círculo central (pista de baile) ----
  const outerPitch = new THREE.Mesh(
    new THREE.PlaneGeometry(58, 58),
    new THREE.MeshStandardMaterial({ map: makePitchTex(), roughness: 0.85, metalness: 0.04 })
  );
  outerPitch.rotation.x = -Math.PI / 2;
  outerPitch.position.y = -0.05;
  outerPitch.receiveShadow = !opts.lite;
  root.add(outerPitch);

  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(FLOOR_R, FLOOR_R + 0.35, 0.45, 48),
    new THREE.MeshStandardMaterial({ map: makeCenterCircleTex(), roughness: 0.55, metalness: 0.08 })
  );
  floor.position.y = -0.225;
  floor.receiveShadow = !opts.lite;
  root.add(floor);

  const rimMat = new THREE.MeshStandardMaterial({ color: '#3fe0b0', emissive: '#3fe0b0', emissiveIntensity: 1.5, roughness: 0.25 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(FLOOR_R + 0.05, 0.16, 10, 56), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.05;
  root.add(rim);

  // ---- 3. GRADAS REPLETA DE AFICIÓN ANIMADA (InstancedMesh con La Ola) ----
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.88, metalness: 0.1 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.8, roughness: 0.3 });

  // 3 grandes sectores de gradas (izquierda, derecha, fondo) en 4 niveles escalonados
  const fanSlots = [];
  const sectors = [
    { x: -20.5, z: -2.0, rotY: Math.PI / 2, len: 30, tiers: 4 },
    { x: 20.5,  z: -2.0, rotY: -Math.PI / 2, len: 30, tiers: 4 },
    { x: 0,     z: -21.5, rotY: 0, len: 36, tiers: 4 }
  ];
  const bannerTexts = ['⚽ ¡ESTADIO PEGOTÓN!', '🎉 ¡A BAILAR EN EL CAMPO!', '🌊 ¡LA OLA EN LA GRADA!'];
  const bannerCols = ['#0f766e', '#1d4ed8', '#be123c'];

  sectors.forEach((sec, sIdx) => {
    const g = new THREE.Group();
    g.position.set(sec.x, 0, sec.z);
    g.rotation.y = sec.rotY;
    root.add(g);

    // Valla publicitaria frontal de la grada
    const bTex = makeBannerTex(bannerTexts[sIdx], bannerCols[sIdx]);
    const ad = new THREE.Mesh(
      new THREE.PlaneGeometry(sec.len - 2, 1.5),
      new THREE.MeshStandardMaterial({ map: bTex, emissiveMap: bTex, emissive: '#ffffff', emissiveIntensity: 0.6, roughness: 0.4 })
    );
    ad.position.set(0, 1.0, 2.8);
    g.add(ad);

    for (let tier = 0; tier < sec.tiers; tier++) {
      const y = 1.4 + tier * 1.45;
      const z = 1.4 - tier * 1.75;
      const step = new THREE.Mesh(new THREE.BoxGeometry(sec.len, 1.4, 1.8), concreteMat);
      step.position.set(0, y - 0.7, z);
      g.add(step);

      // Barandilla superior en el último nivel
      if (tier === sec.tiers - 1) {
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(sec.len, 1.8, 0.35), concreteMat);
        backWall.position.set(0, y + 0.9, z - 0.85);
        g.add(backWall);
      }

      // Posiciones de aficionados en esta fila (en coordenadas del mundo)
      const stepX = opts.lite ? 2.4 : 1.55;
      for (let lx = -sec.len * 0.45; lx <= sec.len * 0.45; lx += stepX) {
        const wp = new THREE.Vector3(lx + (Math.random() - 0.5) * 0.35, y + 0.55, z + 0.15);
        g.localToWorld(wp);
        const angle = Math.atan2(wp.z, wp.x);
        fanSlots.push({
          x: wp.x, y: wp.y, z: wp.z,
          angle,
          ph: Math.random() * Math.PI * 2,
          colIdx: Math.floor(Math.random() * 6)
        });
      }
    }
  });

  // Renderizado de toda la afición en 2 InstancedMesh (cuerpo + cabeza/gorra)
  const fanN = fanSlots.length;
  const fanBodyGeo = new THREE.CapsuleGeometry(0.32, 0.55, 4, 8);
  const fanHeadGeo = new THREE.SphereGeometry(0.28, 8, 6);
  const fanBodyMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 });
  const fanHeadMat = new THREE.MeshStandardMaterial({ color: '#ffe0c2', roughness: 0.65 });
  const fanBodies = new THREE.InstancedMesh(fanBodyGeo, fanBodyMat, fanN);
  const fanHeads = new THREE.InstancedMesh(fanHeadGeo, fanHeadMat, fanN);
  fanBodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fanHeads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(fanBodies, fanHeads);

  const FAN_COLS = [0xff4d7d, 0x3fe0b0, 0xffd23f, 0x3b82f6, 0xc57aff, 0xff9b42];
  const fCol = new THREE.Color();
  for (let i = 0; i < fanN; i++) {
    fCol.setHex(FAN_COLS[fanSlots[i].colIdx]);
    fanBodies.setColorAt(i, fCol);
  }
  if (fanBodies.instanceColor) fanBodies.instanceColor.needsUpdate = true;

  const fanDummy = new THREE.Object3D();

  // ---- 4. MARCADOR GIGANTE DEL ESTADIO (ranking en directo + cuenta atrás) ----
  const sbCanvas = document.createElement('canvas');
  sbCanvas.width = 512; sbCanvas.height = 256;
  const sbCtx = sbCanvas.getContext('2d');
  const sbTex = new THREE.CanvasTexture(sbCanvas);
  sbTex.colorSpace = THREE.SRGBColorSpace;

  function drawScoreboard(top3 = [], leader = null, timerText = '02:30') {
    const g = sbCtx;
    g.fillStyle = '#071224';
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = '#3fe0b0';
    g.lineWidth = 8;
    g.strokeRect(6, 6, 500, 244);

    // Cabecera
    g.fillStyle = '#0f2947';
    g.fillRect(10, 10, 492, 54);
    g.fillStyle = '#ffd23f';
    g.font = '900 28px sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText('🏟️ ESTADIO PEGOTÓN', 24, 38);

    // Reloj del tornado
    g.fillStyle = '#ff4d6d';
    g.font = '900 26px sans-serif';
    g.textAlign = 'right';
    g.fillText('🌪️ ' + timerText, 488, 38);

    // Top 3 ranking
    const medals = ['🥇', '🥈', '🥉'];
    g.textAlign = 'left';
    if (!top3.length) {
      g.fillStyle = '#94a3b8';
      g.font = '700 26px sans-serif';
      g.textAlign = 'center';
      g.fillText('¡MANDA UNA 🌹 ROSA PARA SALTAR AL CAMPO!', 256, 138);
    } else {
      top3.slice(0, 3).forEach(([name, coins], idx) => {
        const y = 96 + idx * 46;
        g.fillStyle = idx === 0 ? 'rgba(255,210,63,0.18)' : 'rgba(255,255,255,0.06)';
        g.fillRect(20, y - 18, 472, 38);
        g.fillStyle = idx === 0 ? '#ffd23f' : '#ffffff';
        g.font = '800 24px sans-serif';
        g.textAlign = 'left';
        g.fillText(`${medals[idx]} ${String(name).slice(0, 16)}`, 32, y + 2);
        g.fillStyle = '#3fe0b0';
        g.textAlign = 'right';
        g.fillText(`🪙 ${coins}`, 478, y + 2);
      });
    }

    // Pie con quién se salva
    g.fillStyle = '#3fe0b0';
    g.font = '800 20px sans-serif';
    g.textAlign = 'center';
    g.fillText(leader ? `👑 SE SALVA: @${leader}` : '👑 QUIEN MÁS DONE SE SALVA DEL TORNADO', 256, 232);
    sbTex.needsUpdate = true;
  }
  drawScoreboard([], null, '02:30');

  const sbGroup = new THREE.Group();
  sbGroup.position.set(0, 10.6, -17.8);
  root.add(sbGroup);
  const sbFrame = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 6.2, 0.7),
    new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.7, roughness: 0.35 })
  );
  sbGroup.add(sbFrame);
  const sbScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(11.4, 5.6),
    new THREE.MeshStandardMaterial({ map: sbTex, emissiveMap: sbTex, emissive: '#ffffff', emissiveIntensity: 0.95, roughness: 0.25 })
  );
  sbScreen.position.z = 0.38;
  sbGroup.add(sbScreen);
  for (const sx of [-4.6, 4.6]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 10.6, 10), railMat);
    leg.position.set(sx, -5.3, -0.2);
    sbGroup.add(leg);
  }

  // ---- 5. CUATRO TORRES DE FOCOS DEL ESTADIO ----
  const pylonPos = [
    [-21, -21], [21, -21], [-22, 16], [22, 16]
  ];
  const floodCones = [];
  const floodLightMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e0f7ff', emissiveIntensity: 2.6, roughness: 0.1 });
  for (const [px, pz] of pylonPos) {
    const py = new THREE.Group();
    py.position.set(px, 0, pz);
    py.lookAt(0, 0, 0);
    root.add(py);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 22, 10), railMat);
    mast.position.y = 11;
    py.add(mast);

    const bank = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 0.5), new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.3 }));
    bank.position.set(0, 21.6, 0.4);
    bank.rotation.x = 0.42;
    py.add(bank);

    const panel = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.8), floodLightMat);
    panel.position.set(0, 21.5, 0.68);
    panel.rotation.x = 0.42;
    py.add(panel);

    if (!opts.lite) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(7.2, 26, 14, 1, true),
        new THREE.MeshBasicMaterial({ color: '#d6f5ff', transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
      );
      cone.position.set(0, 11.2, 7.2);
      cone.rotation.x = -0.52;
      py.add(cone);
      floodCones.push(cone);
    }
  }

  // ---- 6. ESCENARIO CON CABINA DJ + ALTAVOCES + CAÑONES DE CONFETI ----
  const stageGroup = new THREE.Group();
  stageGroup.position.set(0, 0, -10.8);
  root.add(stageGroup);

  const stageMat = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.55, roughness: 0.4 });
  const neonGreen = new THREE.MeshStandardMaterial({ color: '#3fe0b0', emissive: '#3fe0b0', emissiveIntensity: 2.0, roughness: 0.3 });
  const neonCyan = new THREE.MeshStandardMaterial({ color: '#5cf2ff', emissive: '#5cf2ff', emissiveIntensity: 2.0, roughness: 0.3 });
  const neonPink = new THREE.MeshStandardMaterial({ color: '#ff5c93', emissive: '#ff5c93', emissiveIntensity: 2.0, roughness: 0.3 });

  const stageBase = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.35, 5.2), stageMat);
  stageBase.position.y = 0.675;
  stageBase.receiveShadow = !opts.lite;
  stageGroup.add(stageBase);
  const stageEdge = new THREE.Mesh(new THREE.BoxGeometry(10.9, 0.14, 5.3), neonGreen);
  stageEdge.position.y = 1.36;
  stageGroup.add(stageEdge);

  // Cabina DJ central
  const djBooth = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.15, 1.4), stageMat);
  djBooth.position.set(0, 1.95, 0.2);
  stageGroup.add(djBooth);
  const djLed = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 0.08), neonCyan);
  djLed.position.set(0, 1.95, 0.92);
  stageGroup.add(djLed);

  const platters = [];
  for (const sx of [-0.95, 0.95]) {
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 16), railMat);
    pl.position.set(sx, 2.57, 0.2);
    stageGroup.add(pl);
    platters.push(pl);
  }

  // Barras de ecualizador detrás del DJ
  const eqBars = [];
  for (let i = 0; i < 9; i++) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 1.0, 0.2),
      i % 3 === 0 ? neonGreen : (i % 3 === 1 ? neonCyan : neonPink)
    );
    bar.position.set(-3.2 + i * 0.8, 2.1, -1.8);
    stageGroup.add(bar);
    eqBars.push({ m: bar, ph: i * 0.7 });
  }

  // Torres de altavoces del estadio
  const woofers = [];
  for (const sx of [-5.8, 5.8]) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.8, 1.6), stageMat);
    cab.position.set(sx, 1.9, 0.6);
    stageGroup.add(cab);
    for (const wy of [1.1, 2.65]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.44, 0.16, 16), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45 }));
      w.rotation.x = Math.PI / 2;
      w.position.set(sx, wy, 1.42);
      stageGroup.add(w);
      woofers.push({ m: w, ph: sx > 0 ? 0.5 : 0 });
    }
  }

  // Cañones de confeti a los lados del escenario (pool fijo sin fugas en 24h)
  for (const sx of [-4.4, 4.4]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.2, 10), railMat);
    barrel.position.set(sx, 1.85, 2.1);
    barrel.rotation.x = 0.55;
    barrel.rotation.z = sx > 0 ? 0.25 : -0.25;
    stageGroup.add(barrel);
  }
  const CF_COUNT = opts.lite ? 50 : 110;
  const cfGeo = new THREE.PlaneGeometry(0.28, 0.18);
  const cfMat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const cfMesh = new THREE.InstancedMesh(cfGeo, cfMat, CF_COUNT);
  cfMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(cfMesh);
  const cfData = Array.from({ length: CF_COUNT }, () => ({ x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, life: 0 }));
  const cfDummy = new THREE.Object3D();
  const cfCol = new THREE.Color();
  let cfCursor = 0;
  let cfTimer = 1.6;

  function fireConfetti(burst = 22) {
    const n = qualityLevel >= 2 ? Math.max(10, Math.floor(burst * 0.5)) : burst;
    for (let i = 0; i < n; i++) {
      const p = cfData[cfCursor];
      const side = i % 2 === 0 ? -4.4 : 4.4;
      p.x = side; p.y = 2.4; p.z = -8.6;
      p.vx = (side > 0 ? -1 : 1) * (1.5 + Math.random() * 4.0) + (Math.random() - 0.5) * 2.5;
      p.vy = 6.5 + Math.random() * 5.0;
      p.vz = 3.0 + Math.random() * 5.5;
      p.rx = Math.random() * 6; p.ry = Math.random() * 6;
      p.life = 2.0 + Math.random() * 1.1;
      cfCol.setHex(FAN_COLS[i % FAN_COLS.length]);
      cfMesh.setColorAt(cfCursor, cfCol);
      cfCursor = (cfCursor + 1) % CF_COUNT;
    }
    if (cfMesh.instanceColor) cfMesh.instanceColor.needsUpdate = true;
  }

  // Láseres de "La Banda" y foco de "Cantar"
  const bandBeams = new THREE.Group();
  bandBeams.visible = false;
  stageGroup.add(bandBeams);
  const lasers = [];
  const laserCols = ['#3fe0b0', '#5cf2ff', '#ffd23f', '#ff5c93', '#c57aff'];
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.8, 24, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: laserCols[i], transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    b.position.set(-4 + i * 2, 5.2, 1.4);
    bandBeams.add(b);
    lasers.push(b);
  }

  const micStand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 8), railMat);
  micStand.position.set(0, 2.2, 1.7);
  stageGroup.add(micStand);
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), neonCyan);
  micHead.position.set(0, 3.05, 1.75);
  stageGroup.add(micHead);
  const singBeam = new THREE.Mesh(
    new THREE.ConeGeometry(1.7, 7.5, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: '#7ff5ff', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  );
  singBeam.position.set(0, 4.4, 1.7);
  singBeam.visible = false;
  stageGroup.add(singBeam);

  // ---- 7. Arco de Boda del Estadio ----
  const weddingGroup = new THREE.Group();
  weddingGroup.position.set(0, -6.5, 0);
  weddingGroup.visible = false;
  root.add(weddingGroup);
  const wArch = new THREE.Mesh(
    new THREE.TorusGeometry(3.2, 0.24, 10, 32, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#ff8fe0', emissive: '#ff5c93', emissiveIntensity: 0.75, roughness: 0.35 })
  );
  wArch.position.y = 0.2;
  weddingGroup.add(wArch);
  const heart = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.65, 1),
    new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ff9b42', emissiveIntensity: 1.5, roughness: 0.2 })
  );
  heart.position.set(0, 3.6, 0);
  weddingGroup.add(heart);

  // ---- 8. Entrada + Cola + Portero SDF ----
  const entrance = buildEntranceAndBouncer(scene, root, anims, {
    floorR: FLOOR_R,
    lite: !!opts.lite,
    signFrontTitle: '🏟️ ESTADIO VIP',
    signFrontSub: 'Manda 🌹 Rosa para pasar',
    signBackTitle: '¡AL CAMPO!',
    signBackSub: '🌹 Manda una Rosa',
    signBgA: '#0b223d',
    signBgB: '#0f4c5c',
    signBorder: '#3fe0b0',
    bulbA: '#3fe0b0',
    bulbB: '#ffd23f',
    velvetColor: '#0284c7'
  });

  let bandActive = false;
  let weddingActive = false;
  let singActive = false;
  let waveActive = false;
  let prevT = 0;
  let fanFrame = 0;

  anims.push((t) => {
    const dt = Math.min(0.05, Math.max(0.001, t - prevT || 0.016));
    prevT = t;
    const beat = Math.pow(Math.max(0, Math.sin(t * 2.15 * Math.PI)), 4);

    // Afición en gradas: bota al ritmo y hace LA OLA cuando waveActive=true
    fanFrame++;
    const updateFans = qualityLevel < 2 || (fanFrame % 2 === 0);
    if (updateFans) {
      for (let i = 0; i < fanN; i++) {
        const f = fanSlots[i];
        let hop = Math.abs(Math.sin(t * 4.2 + f.ph)) * 0.28;
        if (waveActive) {
          const w = Math.sin(t * 5.2 - f.angle * 2.2);
          hop += Math.max(0, w) * 1.15;
        }
        fanDummy.position.set(f.x, f.y + hop, f.z);
        fanDummy.rotation.set(0, -f.angle, Math.sin(t * 4.2 + f.ph) * 0.1);
        fanDummy.scale.setScalar(1);
        fanDummy.updateMatrix();
        fanBodies.setMatrixAt(i, fanDummy.matrix);

        fanDummy.position.set(f.x, f.y + hop + 0.62, f.z);
        fanDummy.updateMatrix();
        fanHeads.setMatrixAt(i, fanDummy.matrix);
      }
      fanBodies.instanceMatrix.needsUpdate = true;
      fanHeads.instanceMatrix.needsUpdate = true;
    }

    // DJ Booth, platos, ecualizador y altavoces
    for (const p of platters) p.rotation.y = t * 3.5;
    for (const eq of eqBars) {
      const h = 0.4 + Math.abs(Math.sin(t * 5.0 + eq.ph)) * (bandActive ? 2.4 : 1.5);
      eq.m.scale.y = h;
      eq.m.position.y = 1.5 + h * 0.5;
    }
    for (const w of woofers) {
      const k = Math.pow(Math.max(0, Math.sin(t * 2.15 * Math.PI - w.ph)), 6);
      w.m.position.z = 1.42 + k * 0.13;
    }
    rimMat.emissiveIntensity = 1.2 + beat * 1.1;

    // Focos de estadio (ocultar conos en lite / auto-quality 2)
    for (const cone of floodCones) cone.visible = qualityLevel < 2;

    // Cañones de confeti
    cfTimer -= dt;
    if (cfTimer <= 0) {
      fireConfetti(bandActive || waveActive ? 32 : 18);
      cfTimer = bandActive || waveActive ? 1.8 : (qualityLevel >= 2 ? 5.5 : 3.4);
    }
    for (let i = 0; i < CF_COUNT; i++) {
      const p = cfData[i];
      if (p.life > 0) {
        p.life -= dt;
        p.vy -= 5.2 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.rx += dt * 5; p.ry += dt * 4;
        cfDummy.position.set(p.x, p.y, p.z);
        cfDummy.rotation.set(p.rx, p.ry, 0);
        cfDummy.scale.setScalar(1);
      } else {
        cfDummy.position.set(0, -60, 0);
        cfDummy.scale.setScalar(0.001);
      }
      cfDummy.updateMatrix();
      cfMesh.setMatrixAt(i, cfDummy.matrix);
    }
    cfMesh.instanceMatrix.needsUpdate = true;

    // Láseres y cantar
    bandBeams.visible = bandActive;
    if (bandActive) {
      for (let i = 0; i < lasers.length; i++) {
        lasers[i].rotation.z = Math.sin(t * 2.8 + i * 1.5) * 0.55;
        lasers[i].rotation.x = 0.35 + Math.cos(t * 2.0 + i) * 0.2;
      }
    }
    singBeam.visible = singActive;
    micHead.scale.setScalar(singActive ? 1.2 + beat * 0.25 : 1);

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
    setBand(on) { bandActive = !!on; if (on) fireConfetti(36); },
    setSing(on) { singActive = !!on; }
  };

  return {
    detail,
    root,
    FLOOR_R,
    stagePos: new THREE.Vector3(0, 1.35, -10.8),
    setBand(on) { bandActive = !!on; detail.setBand(on); },
    setWedding(on) { weddingActive = !!on; if (on) fireConfetti(36); },
    setSing(on) { singActive = !!on; detail.setSing(on); },
    setWave(on) { waveActive = !!on; if (on) fireConfetti(32); },
    updateScoreboard: drawScoreboard,
    setQualityLevel(lvl) { qualityLevel = lvl; },
    update(t) { for (const fn of anims) fn(t); }
  };
}
