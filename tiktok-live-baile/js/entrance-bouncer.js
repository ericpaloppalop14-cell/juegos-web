// Puerta de entrada + cola con cordones de terciopelo + portero esculpido SDF (models/portero.bin)
// Compartido por las versiones temáticas (Verbena / Feria y Estadio Pegotón) para mantener 100% idéntica la mecánica.
import * as THREE from 'three';
import { loadPacks, getPack, charMat } from '../reused/tornado/charpack.js';
import { dressBouncer } from './bouncer-details.js';

const ASSET_BASE = new URL('../', import.meta.url).href;

function makeSignTex(title, sub, bgA = '#1a0a38', bgB = '#381260', border = '#ffd86b') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 512, 128);
  gr.addColorStop(0, bgA); gr.addColorStop(1, bgB);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = border; g.lineWidth = 8; g.strokeRect(6, 6, 500, 116);
  g.fillStyle = '#fff'; g.font = '900 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(title, 256, sub ? 48 : 64);
  if (sub) {
    g.fillStyle = '#ffd86b'; g.font = '800 28px sans-serif';
    g.fillText(sub, 256, 94);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildEntranceAndBouncer(scene, root, anims, opts = {}) {
  const FLOOR_R = opts.floorR || 11.4;
  const lite = !!opts.lite;
  const group = new THREE.Group();
  root.add(group);

  const entA = Math.PI * 0.62;
  const ex = Math.cos(entA), ez = Math.sin(entA);
  const tx = -ez, tz = ex;

  const brassMat = new THREE.MeshStandardMaterial({ color: opts.brassColor || '#e6b85c', metalness: 0.92, roughness: 0.28 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#ffd36b', metalness: 0.95, roughness: 0.22 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: opts.velvetColor || '#a8132c', roughness: 0.72, metalness: 0.05 });
  const bulbAMat = new THREE.MeshStandardMaterial({ color: opts.bulbA || '#ffd86b', emissive: opts.bulbA || '#ffd86b', emissiveIntensity: 2.0, roughness: 0.35 });
  const bulbBMat = new THREE.MeshStandardMaterial({ color: opts.bulbB || '#ff5c93', emissive: opts.bulbB || '#ff5c93', emissiveIntensity: 2.0, roughness: 0.35 });

  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 14);
  const sphGeo = new THREE.SphereGeometry(1, 12, 10);

  // Puerta de entrada
  const gate = new THREE.Group();
  gate.position.set(ex * (FLOOR_R + 1.0), 0, ez * (FLOOR_R + 1.0));
  gate.rotation.y = -entA + Math.PI;
  group.add(gate);

  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(cylGeo, brassMat);
    post.scale.set(0.13, 3.5, 0.13); post.position.set(s * 1.9, 1.75, 0); gate.add(post);
    const cap = new THREE.Mesh(sphGeo, goldMat);
    cap.scale.setScalar(0.22); cap.position.set(s * 1.9, 3.6, 0); gate.add(cap);
    const base = new THREE.Mesh(cylGeo, brassMat);
    base.scale.set(0.32, 0.12, 0.32); base.position.set(s * 1.9, 0.06, 0); gate.add(base);
  }

  const gateArch = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.13, 10, 28, Math.PI), brassMat);
  gateArch.position.set(0, 3.5, 0);
  gate.add(gateArch);

  const signFrontTex = makeSignTex(
    opts.signFrontTitle || 'ENTRADA VIP',
    opts.signFrontSub || 'Manda 🌹 Rosa para pasar',
    opts.signBgA || '#1a0a38',
    opts.signBgB || '#381260',
    opts.signBorder || '#ffd86b'
  );
  const signBackTex = makeSignTex(
    opts.signBackTitle || '¡A BAILAR!',
    opts.signBackSub || '🌹 Manda una Rosa',
    opts.signBgA || '#1a0a38',
    opts.signBgB || '#381260',
    opts.signBorder || '#ffd86b'
  );
  const signMat = new THREE.MeshStandardMaterial({ map: signFrontTex, emissiveMap: signFrontTex, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.35 });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), signMat);
  sign.position.set(0, 4.35, 0.02);
  gate.add(sign);
  const signBackMat = signMat.clone(); signBackMat.map = signBackTex; signBackMat.emissiveMap = signBackTex;
  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), signBackMat);
  signBack.position.set(0, 4.35, -0.02); signBack.rotation.y = Math.PI;
  gate.add(signBack);

  const bulbCount = lite ? 6 : 10;
  for (let i = 0; i <= bulbCount; i++) {
    const a = (i / bulbCount) * Math.PI;
    const b = new THREE.Mesh(sphGeo, i % 2 ? bulbAMat : bulbBMat);
    b.scale.setScalar(0.085);
    b.position.set(Math.cos(a) * 1.9, 3.5 + Math.sin(a) * 1.9, 0.16);
    gate.add(b);
  }

  // Cola exterior con cordones de terciopelo
  const queueSlots = [];
  const QN = 5;
  for (let i = 0; i < QN; i++) {
    const r = FLOOR_R + 2.5;
    const side = -0.15 - i * 1.12;
    queueSlots.push(new THREE.Vector3(ex * r + tx * side, 0, ez * r + tz * side));
  }
  const postShadowMat = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.3, depthWrite: false });
  const postShadowGeo = new THREE.CircleGeometry(0.26, 14).rotateX(-Math.PI / 2);

  for (const s of [-1, 1]) {
    const posts = [];
    for (let i = 0; i < 5; i++) {
      const r = FLOOR_R + 2.5 + s * 1.35;
      const side = 0.7 - i * 1.25;
      const px = ex * r + tx * side, pz = ez * r + tz * side;
      posts.push([px, pz]);
      const p = new THREE.Mesh(cylGeo, brassMat); p.scale.set(0.07, 1.1, 0.07); p.position.set(px, 0.55, pz); group.add(p);
      const c = new THREE.Mesh(sphGeo, goldMat); c.scale.setScalar(0.12); c.position.set(px, 1.15, pz); group.add(c);
      const ba = new THREE.Mesh(cylGeo, brassMat); ba.scale.set(0.24, 0.06, 0.24); ba.position.set(px, 0.03, pz); group.add(ba);
      const sh = new THREE.Mesh(postShadowGeo, postShadowMat); sh.position.set(px, 0.02, pz); sh.scale.setScalar(0.75); group.add(sh);
    }
    for (let i = 0; i < posts.length - 1; i++) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(posts[i][0], 1.05, posts[i][1]),
        new THREE.Vector3((posts[i][0] + posts[i + 1][0]) / 2, 0.62, (posts[i][1] + posts[i + 1][1]) / 2),
        new THREE.Vector3(posts[i + 1][0], 1.05, posts[i + 1][1])
      );
      const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, lite ? 8 : 14, 0.06, 6, false), velvetMat);
      group.add(rope);
    }
  }

  // Valla de terciopelo pivotante
  const barrier = new THREE.Group();
  gate.add(barrier);
  barrier.position.set(-1.75, 0, 0);
  const ropeCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 1.08, 0),
    new THREE.Vector3(1.75, 0.62, 0),
    new THREE.Vector3(3.5, 1.08, 0)
  );
  const barrierRope = new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, lite ? 10 : 16, 0.075, 8, false), velvetMat);
  barrier.add(barrierRope);
  const hook = new THREE.Mesh(sphGeo, goldMat);
  hook.scale.setScalar(0.1); hook.position.set(3.5, 1.08, 0);
  barrier.add(hook);

  // Portero esculpido SDF (models/portero.bin)
  const bouncer = new THREE.Group();
  bouncer.position.set(ex * (FLOOR_R + 1.35) + tx * 1.45, 0, ez * (FLOOR_R + 1.35) + tz * 1.45);
  bouncer.scale.setScalar(1.12);
  bouncer.rotation.y = Math.atan2(ex, ez);
  group.add(bouncer);

  if (!lite) {
    const bLight = new THREE.PointLight('#ffe6b0', 5.5, 8, 1.8);
    bLight.position.set(0, 3.2, 1.4);
    bouncer.add(bLight);
  }

  const legL = new THREE.Group(); legL.position.set(-0.26, 0.78, 0); bouncer.add(legL);
  const legR = new THREE.Group(); legR.position.set(0.26, 0.78, 0); bouncer.add(legR);
  const torso = new THREE.Group(); torso.position.y = 0.82; bouncer.add(torso);
  const chainA = new THREE.Group(); torso.add(chainA);
  const chainB = new THREE.Group(); torso.add(chainB);
  const tieBlade = new THREE.Group(); torso.add(tieBlade);
  const armL = new THREE.Group(); armL.position.set(-0.74, 1.08, 0); torso.add(armL);
  const armR = new THREE.Group(); armR.position.set(0.74, 1.08, 0); torso.add(armR);
  const handL = new THREE.Group(); handL.position.set(0, -1.12, 0.05); armL.add(handL);
  const handR = new THREE.Group(); handR.position.set(0, -1.12, 0.05); armR.add(handR);
  const head = new THREE.Group(); head.position.set(0, 1.52, 0); torso.add(head);
  const mohawk = new THREE.Group(); head.add(mohawk);
  const coil = new THREE.Group(); head.add(coil);
  const mouth = new THREE.Group(); head.add(mouth);
  const thumb = new THREE.Group(); thumb.visible = false; handR.add(thumb);

  const bShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.85, 20).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.38, depthWrite: false })
  );
  bShadow.position.y = 0.015;
  bShadow.scale.set(1.15, 1, 0.85);
  bouncer.add(bShadow);

  (async () => {
    try {
      await loadPacks(['portero'], ASSET_BASE, '2');
      const pk = getPack('portero');
      if (!pk) return;
      const P = pk.parts;
      const put = (name, parent) => {
        const m = new THREE.Mesh(P[name].geo, charMat);
        m.castShadow = !lite && name !== 'mouth';
        m.userData.sdf = true;
        parent.add(m);
        return m;
      };
      put('body', torso);
      const tieM2 = put('tie', torso);
      put('chainA', chainA);
      put('chainB', chainB);
      put('head', head);
      put('mohawk', mohawk);
      const coilM = put('coil', head);
      put('armL', armL);
      put('armR', armR);
      put('legL', legL);
      put('legR', legR);
      const mouthM = put('mouth', head);
      const thumbM = put('thumb', handR);
      thumbM.visible = thumb.visible;
      bouncer.userData.sdfSync = () => {
        mouthM.scale.copy(mouth.scale);
        thumbM.visible = thumb.visible;
        tieM2.rotation.z = tieBlade.rotation.z;
        coilM.rotation.z = coil.rotation.z;
      };
      dressBouncer({ torso, armL, armR, handL, handR, mohawk }, lite);
      bouncer.userData.sdf = true;
    } catch (e) {
      console.warn('portero sdf', e);
    }
  })();

  const bouncerState = {
    mode: 'idle', t: 0, idleT: 0, open: 0, queue: 0,
    reactT: 0, hitStop: 0, burst: false, admitted: false
  };
  let lastAnimT = 0;
  const armGoalL = new THREE.Euler();
  const armGoalR = new THREE.Euler();
  let armPrimed = false;

  function setArms(mode, t) {
    thumb.visible = false;
    if (mode === 'cross') { armGoalL.set(-1.15, 0.2, 0.85); armGoalR.set(-1.15, -0.2, -0.85); }
    else if (mode === 'list') { armGoalL.set(-1.35, 0.4, 0.35); armGoalR.set(-0.2, 0, -0.15); head.rotation.x = 0.35; }
    else if (mode === 'flex') { armGoalL.set(-0.2, 0, 1.7 + Math.sin(t * 8) * 0.08); armGoalR.set(-0.2, 0, -1.7 - Math.sin(t * 8) * 0.08); }
    else if (mode === 'thumb') { armGoalL.set(-1.0, 0.2, 0.7); armGoalR.set(-2.7, 0.15, -0.15); thumb.visible = true; }
    else if (mode === 'open') { armGoalL.set(-0.4, 0, 0.4); armGoalR.set(-1.6, -0.8, -1.1); }
    else { armGoalL.set(0.15, 0, 0.25); armGoalR.set(0.15, 0, -0.25); }
  }
  function followArms(dt) {
    if (!armPrimed) { armL.rotation.copy(armGoalL); armR.rotation.copy(armGoalR); armPrimed = true; return; }
    const a = 1 - Math.exp(-dt * 9);
    const h = 1 - Math.exp(-dt * 5.2);
    armL.rotation.x += (armGoalL.x - armL.rotation.x) * a;
    armL.rotation.y += (armGoalL.y - armL.rotation.y) * a;
    armL.rotation.z += (armGoalL.z - armL.rotation.z) * a;
    armR.rotation.x += (armGoalR.x - armR.rotation.x) * a;
    armR.rotation.y += (armGoalR.y - armR.rotation.y) * a;
    armR.rotation.z += (armGoalR.z - armR.rotation.z) * a;
    handR.rotation.x += (((armGoalR.x - armR.rotation.x) * 0.35) - handR.rotation.x) * h;
    handR.rotation.z += (((armGoalR.z - armR.rotation.z) * 0.25) - handR.rotation.z) * h;
    handL.rotation.x += (((armGoalL.x - armL.rotation.x) * 0.3) - handL.rotation.x) * h;
  }

  const spring = { mohawk: 0, mohawkV: 0, chain: 0, chainV: 0, tie: 0, tieV: 0, coil: 0, coilV: 0 };
  function springTo(st, key, target, dt, stiff, damp) {
    const v = key + 'V';
    st[v] += (target - st[key]) * stiff * dt;
    st[v] *= Math.exp(-damp * dt);
    st[key] += st[v] * dt;
  }
  const lookLocal = new THREE.Vector3();

  const bouncerApi = {
    requestAdmit() {
      if (bouncerState.mode === 'idle' || bouncerState.mode === 'react') {
        bouncerState.mode = 'check'; bouncerState.t = 0; bouncerState.admitted = false;
      } else if (bouncerState.mode !== 'check' && bouncerState.mode !== 'thumb' && bouncerState.mode !== 'open') {
        bouncerState.queue++;
      }
    },
    isOpen() { return bouncerState.open > 0.82; },
    closeGate() {
      if (bouncerState.mode === 'hold' || bouncerState.mode === 'open') {
        bouncerState.mode = 'close'; bouncerState.t = 0;
      }
    },
    react() { bouncerState.reactT = 2.2; bouncerState.hitStop = 0.05; bouncerState.burst = true; },
    consumeBurst() { const b = !!bouncerState.burst; bouncerState.burst = false; return b; },
    lookTarget: null,
    state: bouncerState,
    group: bouncer
  };

  anims.push((t) => {
    let dt = Math.min(0.05, Math.max(0, t - lastAnimT || 0.016));
    lastAnimT = t;
    if (bouncerState.hitStop > 0) { bouncerState.hitStop -= dt; dt = 0; }
    bouncerState.t += dt;
    bouncerState.idleT += dt;
    head.rotation.x += (0 - head.rotation.x) * Math.min(1, dt * 4);
    const breath = Math.sin(t * 2.2);
    torso.position.y = 0.82 + breath * 0.018;
    torso.rotation.z = Math.sin(t * 1.4) * 0.03;
    const squash = bouncerState.reactT > 1.9 ? 0.965 : 1;
    torso.scale.set(1 + breath * 0.012, (1 + breath * 0.02) * squash, 1 + breath * 0.01);

    if (bouncerState.reactT > 0 && bouncerState.mode === 'idle') {
      bouncerState.reactT -= dt; setArms('flex', t); head.rotation.y = Math.sin(t * 6) * 0.25;
    } else if (bouncerState.mode === 'idle') {
      const cycle = bouncerState.idleT % 9;
      if (cycle < 3) setArms('cross', t);
      else if (cycle < 6) setArms('list', t);
      else setArms('flex', t);
      head.rotation.y = Math.sin(t * 0.7) * 0.35;
    }
    if (bouncerState.mode === 'check') { setArms('list', t); if (bouncerState.t > 0.85) { bouncerState.mode = 'thumb'; bouncerState.t = 0; } }
    else if (bouncerState.mode === 'thumb') { setArms('thumb', t); if (bouncerState.t > 0.7) { bouncerState.mode = 'open'; bouncerState.t = 0; } }
    else if (bouncerState.mode === 'open') {
      setArms('open', t); bouncerState.open = Math.min(1, bouncerState.open + dt * 1.8);
      if (bouncerState.open >= 1) { bouncerState.mode = 'hold'; bouncerState.t = 0; bouncerState.admitted = true; }
    } else if (bouncerState.mode === 'hold') { setArms('thumb', t); bouncerState.open = 1; }
    else if (bouncerState.mode === 'close') {
      setArms('cross', t); bouncerState.open = Math.max(0, bouncerState.open - dt * 1.6);
      if (bouncerState.open <= 0) {
        bouncerState.admitted = false;
        if (bouncerState.queue > 0) { bouncerState.queue--; bouncerState.mode = 'check'; bouncerState.t = 0; }
        else { bouncerState.mode = 'idle'; bouncerState.t = 0; }
      }
    }
    followArms(Math.max(dt, 0.0001));

    let wantYaw = Math.sin(t * 0.7) * 0.18;
    if (bouncerApi.lookTarget) {
      lookLocal.copy(bouncerApi.lookTarget);
      bouncer.worldToLocal(lookLocal);
      wantYaw = THREE.MathUtils.clamp(Math.atan2(lookLocal.x, lookLocal.z), -0.7, 0.7);
    }
    if (bouncerState.mode !== 'check') head.rotation.y += (wantYaw - head.rotation.y) * Math.min(1, Math.max(dt, 0.016) * 3.2);

    const smile = (bouncerState.mode === 'thumb' || bouncerState.mode === 'hold' || bouncerState.reactT > 0) ? 1.28 : 1;
    mouth.scale.x += (smile - mouth.scale.x) * Math.min(1, Math.max(dt, 0.016) * 6);
    mouth.scale.y += (smile - mouth.scale.y) * Math.min(1, Math.max(dt, 0.016) * 6);

    const drive = Math.sin(t * 2.2) * 0.05 + torso.rotation.z * 0.8 + (bouncerState.reactT > 0 ? Math.sin(t * 10) * 0.08 : 0);
    const sdt = Math.max(dt, 0.001);
    springTo(spring, 'mohawk', drive * 0.9, sdt, 38, 7);
    springTo(spring, 'chain', -drive * 0.7, sdt, 32, 6);
    springTo(spring, 'tie', drive * 0.55, sdt, 28, 6.5);
    springTo(spring, 'coil', -drive * 1.1, sdt, 26, 5.5);
    mohawk.rotation.z = spring.mohawk;
    mohawk.rotation.x = spring.mohawk * 0.35;
    chainA.rotation.z = spring.chain;
    chainB.rotation.z = spring.chain * 1.15;
    tieBlade.rotation.z = spring.tie;
    coil.rotation.z = spring.coil;

    if (bouncer.userData.sdfSync) bouncer.userData.sdfSync();
    barrier.rotation.y = bouncerState.open * 1.55;
  });

  return {
    group,
    queueSlots,
    gateZ: FLOOR_R + 1.0,
    gatePos: new THREE.Vector3(ex * (FLOOR_R + 1.0), 0, ez * (FLOOR_R + 1.0)),
    entranceDir: new THREE.Vector3(ex, 0, ez),
    floorR: FLOOR_R,
    bouncer: bouncerApi,
    gate
  };
}
