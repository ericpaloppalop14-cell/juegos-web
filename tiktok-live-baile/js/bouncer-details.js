// Detalles nítidos del portero (traje, camisa, solapas, botones, pañuelo, placa VIP, cinturón,
// cadena con medallón, reloj, anillos, lista VIP, walkie) en mallas Three.js sobre el modelo SDF.
import * as THREE from 'three';

function vipBadgeTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 80;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 80); gr.addColorStop(0, '#ffe89a'); gr.addColorStop(0.5, '#f2c14a'); gr.addColorStop(1, '#c8901e');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 80);
  g.strokeStyle = '#7a5410'; g.lineWidth = 6; g.strokeRect(4, 4, 120, 72);
  g.fillStyle = '#2a1a05'; g.font = '900 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('VIP', 64, 30);
  g.font = '800 17px sans-serif'; g.fillText('SEGURIDAD', 64, 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function listTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, 256, 320);
  g.fillStyle = '#b3122a'; g.font = '900 40px sans-serif'; g.textAlign = 'center';
  g.fillText('LISTA VIP', 128, 52);
  g.strokeStyle = '#b3122a'; g.lineWidth = 4; g.beginPath(); g.moveTo(30, 66); g.lineTo(226, 66); g.stroke();
  const names = ['Mochi', 'LeoCosmic', 'KiraNeon', 'Hugo_YT', 'MateoPro', 'Luna_99'];
  g.textAlign = 'left'; g.font = '700 26px sans-serif';
  names.forEach((n, i) => {
    const y = 104 + i * 34;
    g.strokeStyle = '#3a6ad8'; g.lineWidth = 3; g.strokeRect(26, y - 20, 22, 22);
    if (i % 2 === 0) { g.strokeStyle = '#2a9a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(29, y - 9); g.lineTo(36, y - 1); g.lineTo(48, y - 18); g.stroke(); }
    g.fillStyle = '#222'; g.fillText(n, 60, y);
    g.strokeStyle = '#c9c2ae'; g.lineWidth = 2; g.beginPath(); g.moveTo(24, y + 10); g.lineTo(232, y + 10); g.stroke();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function medalTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(50, 44, 8, 64, 64, 64); gr.addColorStop(0, '#fff1b0'); gr.addColorStop(0.6, '#f0be3e'); gr.addColorStop(1, '#b07d14');
  g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#7a5410'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 52, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#3a2506'; g.font = '900 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VIP', 64, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function dressBouncer(P, lite = false) {
  const { torso, armL, armR, handL, handR, mohawk } = P;
  const seg = lite ? 10 : 18;
  const gold = new THREE.MeshStandardMaterial({ color: '#f2c14a', metalness: 0.95, roughness: 0.22 });
  const goldDark = new THREE.MeshStandardMaterial({ color: '#c8941f', metalness: 0.9, roughness: 0.3 });
  const shirt = new THREE.MeshStandardMaterial({ color: '#f8f6ef', roughness: 0.7, side: THREE.DoubleSide });
  const lapelM = new THREE.MeshStandardMaterial({ color: '#0b0b12', roughness: 0.32, metalness: 0.15, side: THREE.DoubleSide });
  const btnM = new THREE.MeshStandardMaterial({ color: '#1a1a22', roughness: 0.25, metalness: 0.6 });
  const leather = new THREE.MeshStandardMaterial({ color: '#14100e', roughness: 0.38 });
  const pocketM = new THREE.MeshStandardMaterial({ color: '#ff5fae', roughness: 0.6, side: THREE.DoubleSide });
  const black = new THREE.MeshStandardMaterial({ color: '#15151a', roughness: 0.45 });
  const add = (geo, mat, parent, pos, rot, scl) => {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scl) m.scale.set(...scl);
    m.castShadow = !lite;
    m.userData.detail = true;
    parent.add(m);
    return m;
  };

  // ---- Camisa blanca en V (plana, limpia) ----
  const vShape = new THREE.Shape();
  vShape.moveTo(-0.19, 1.25); vShape.lineTo(0.19, 1.25); vShape.lineTo(0.13, 1.02);
  vShape.lineTo(0.0, 0.66); vShape.lineTo(-0.13, 1.02); vShape.closePath();
  add(new THREE.ShapeGeometry(vShape), shirt, torso, [0, 0, 0.535]);
  // cuello de camisa
  for (const s of [-1, 1]) {
    const cs = new THREE.Shape();
    cs.moveTo(0.0, 1.27); cs.lineTo(s * 0.17, 1.25); cs.lineTo(s * 0.12, 1.10); cs.lineTo(s * 0.02, 1.16); cs.closePath();
    add(new THREE.ShapeGeometry(cs), shirt, torso, [0, 0, 0.545]);
  }

  // ---- Solapas de esmoquin (negras satinadas, con pico) ----
  for (const s of [-1, 1]) {
    const lp = new THREE.Shape();
    lp.moveTo(s * 0.20, 1.26);
    lp.lineTo(s * 0.40, 1.12);
    lp.lineTo(s * 0.30, 1.02);   // muesca
    lp.lineTo(s * 0.40, 0.97);   // pico
    lp.lineTo(s * 0.10, 0.60);
    lp.lineTo(s * 0.13, 1.00);
    lp.closePath();
    add(new THREE.ShapeGeometry(lp), lapelM, torso, [0, 0, 0.55]);
    // borde interior de la solapa (línea satinada más clara)
  }

  // ---- Pajarita roja con nudo dorado, delante del cuello de la camisa ----
  const bowM = new THREE.MeshStandardMaterial({ color: '#c4162a', roughness: 0.45, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const bw = new THREE.Shape();
    bw.moveTo(s * 0.03, 1.19); bw.lineTo(s * 0.17, 1.245); bw.lineTo(s * 0.17, 1.135); bw.lineTo(s * 0.03, 1.165); bw.closePath();
    add(new THREE.ShapeGeometry(bw), bowM, torso, [0, 0, 0.575]);
  }
  add(new THREE.BoxGeometry(0.055, 0.06, 0.03), gold, torso, [0, 1.19, 0.585]);

  // ---- Botones metálicos ----
  add(new THREE.CylinderGeometry(0.028, 0.028, 0.014, seg), gold, torso, [0.0, 0.50, 0.525], [Math.PI / 2, 0, 0]);
  add(new THREE.CylinderGeometry(0.028, 0.028, 0.014, seg), gold, torso, [0.0, 0.34, 0.515], [Math.PI / 2, 0, 0]);

  // ---- Bolsillo del pecho con pañuelo doblado (lado izquierdo del portero = +x) ----
  add(new THREE.BoxGeometry(0.20, 0.018, 0.012), lapelM, torso, [0.36, 0.86, 0.525], [0, -0.25, 0]);
  const pk = new THREE.Shape();
  pk.moveTo(-0.075, 0); pk.lineTo(0.075, 0); pk.lineTo(0.06, 0.07); pk.lineTo(0.025, 0.05); pk.lineTo(0.0, 0.095); pk.lineTo(-0.03, 0.055); pk.lineTo(-0.065, 0.075); pk.closePath();
  add(new THREE.ShapeGeometry(pk), pocketM, torso, [0.36, 0.865, 0.53], [0, -0.25, 0]);

  // ---- Placa VIP / SEGURIDAD en la solapa derecha (-x) ----
  const badgeTex = vipBadgeTex();
  add(new THREE.BoxGeometry(0.15, 0.092, 0.012), [gold, gold, gold, gold, new THREE.MeshStandardMaterial({ map: badgeTex, metalness: 0.7, roughness: 0.3 }), gold], torso, [-0.29, 0.97, 0.565], [0, 0.3, -0.35]);

  // ---- Cinturón de cuero con hebilla dorada ----
  add(new THREE.TorusGeometry(0.47, 0.042, 8, lite ? 24 : 40), leather, torso, [0, 0.07, 0], [Math.PI / 2, 0, 0], [1.1, 0.86, 1]);
  add(new THREE.BoxGeometry(0.15, 0.11, 0.025), gold, torso, [0, 0.07, 0.425]);
  add(new THREE.BoxGeometry(0.105, 0.068, 0.02), leather, torso, [0, 0.07, 0.436]);
  add(new THREE.BoxGeometry(0.014, 0.075, 0.018), gold, torso, [0, 0.07, 0.446]);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.022, 0.1, 0.02), goldDark, torso, [s * 0.12, 0.07, 0.41]);

  // ---- Walkie-talkie en el cinturón (lado derecho, -x) ----
  const wk = new THREE.Group(); wk.position.set(-0.50, 0.02, 0.16); wk.rotation.set(0, -0.9, 0.08); torso.add(wk);
  add(new THREE.BoxGeometry(0.11, 0.22, 0.06), black, wk, [0, 0, 0]);
  add(new THREE.CylinderGeometry(0.012, 0.014, 0.16, 8), black, wk, [0.03, 0.18, 0]);
  add(new THREE.BoxGeometry(0.07, 0.05, 0.005), new THREE.MeshStandardMaterial({ color: '#3fd0ff', emissive: '#1a80aa', emissiveIntensity: 0.8 }), wk, [0, 0.05, 0.032]);
  for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(0.07, 0.008, 0.005), goldDark, wk, [0, -0.03 - i * 0.025, 0.032]);

  // ---- Cadena de oro gruesa con medallón VIP sobre el pecho ----
  const chain = new THREE.Group(); torso.add(chain);
  const N = lite ? 18 : 26;
  const linkGeo = new THREE.TorusGeometry(0.034, 0.013, 6, seg);
  for (let i = 0; i < N; i++) {
    const a = Math.PI * 0.12 + (i / (N - 1)) * Math.PI * 0.76; // de lado a lado por delante
    const x = Math.cos(a) * 0.30;
    const y = 1.24 - Math.sin(a) * 0.30;
    const z = 0.30 + Math.sin(a) * 0.27;
    const l = add(linkGeo, i % 2 ? gold : goldDark, chain, [x, y, z]);
    l.rotation.set(0.75, 0, a + Math.PI / 2 + (i % 2 ? Math.PI / 2 : 0));
    l.castShadow = false;
  }
  // enganche + medallón
  add(new THREE.TorusGeometry(0.026, 0.009, 6, 12), gold, chain, [0, 0.925, 0.575]);
  const mt = medalTex();
  add(new THREE.CylinderGeometry(0.085, 0.085, 0.018, lite ? 16 : 28), [goldDark, new THREE.MeshStandardMaterial({ map: mt, metalness: 0.75, roughness: 0.28 }), gold], chain, [0, 0.83, 0.575], [Math.PI / 2, 0, 0]);

  // ---- Reloj dorado grueso (muñeca derecha) y anillos ----
  const watch = new THREE.Group(); watch.position.set(0, -0.93, 0.03); armR.add(watch);
  add(new THREE.TorusGeometry(0.15, 0.028, 8, seg), gold, watch, [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 1.25]);
  add(new THREE.CylinderGeometry(0.062, 0.062, 0.03, seg), gold, watch, [0.0, 0, 0.165], [Math.PI / 2, 0, 0]);
  add(new THREE.CylinderGeometry(0.048, 0.048, 0.032, seg), new THREE.MeshStandardMaterial({ color: '#f4f1e6', roughness: 0.3 }), watch, [0, 0, 0.166], [Math.PI / 2, 0, 0]);
  add(new THREE.BoxGeometry(0.008, 0.036, 0.004), black, watch, [0, 0.012, 0.184]);
  add(new THREE.BoxGeometry(0.03, 0.008, 0.004), black, watch, [0.01, 0, 0.184]);

  // anillos en los dedos (manos SDF: dedos hacia -Y)
  const ringGeo = new THREE.TorusGeometry(0.034, 0.011, 6, 12);
  add(ringGeo, gold, armL, [-0.035, -1.25, 0.085], [Math.PI / 2 - 0.3, 0, 0]);
  add(ringGeo, gold, armR, [0.03, -1.25, 0.085], [Math.PI / 2 - 0.3, 0, 0]);
  add(ringGeo, goldDark, armR, [-0.035, -1.24, 0.085], [Math.PI / 2 - 0.3, 0, 0]);

  // ---- Lista VIP con papel y bolígrafo en la mano izquierda ----
  const clip = new THREE.Group(); clip.position.set(0.0, -1.10, 0.25); clip.rotation.set(-0.25, 0.1, 0.05); armL.add(clip);
  add(new THREE.BoxGeometry(0.34, 0.44, 0.02), new THREE.MeshStandardMaterial({ color: '#4a2e1a', roughness: 0.55 }), clip);
  const lt = listTex();
  add(new THREE.PlaneGeometry(0.30, 0.38), new THREE.MeshStandardMaterial({ map: lt, roughness: 0.8 }), clip, [0, -0.012, 0.0115]);
  add(new THREE.BoxGeometry(0.11, 0.045, 0.03), gold, clip, [0, 0.205, 0.02]);
  const pen = add(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 8), new THREE.MeshStandardMaterial({ color: '#1d3f9a', metalness: 0.4, roughness: 0.3 }), clip, [0.10, -0.05, 0.03], [0, 0, 0.5]);
  add(new THREE.ConeGeometry(0.011, 0.035, 8), gold, clip, [0.10 + 0.066, -0.05 - 0.115, 0.03], [0, 0, 0.5 + Math.PI]);
  void pen; void handL; void handR;
  // ---- Púas nítidas de la cresta (escalonadas, degradado rosa) ----
  if (mohawk) {
    const cols = ['#d62a86', '#e8338f', '#f5409a', '#ff4fa3', '#ff62ad', '#ff74b8', '#ff86c2'];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1);
      const prof = Math.sin(Math.PI * (0.15 + 0.75 * k));
      const h = 0.30 + prof * 0.30 + (i % 2) * 0.06;
      const z = -0.33 + i * 0.08;
      const lean = -0.5 + i * 0.11;
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.075, h, lite ? 5 : 7), new THREE.MeshStandardMaterial({ color: cols[Math.min(6, Math.floor(k * 7))], roughness: 0.55 }));
      m.position.set(0, 0.66 + Math.cos(lean) * h * 0.5, z - Math.sin(lean) * h * 0.5);
      m.rotation.x = -lean;
      m.scale.z = 0.55;
      m.castShadow = !lite; m.userData.detail = true;
      mohawk.add(m);
      for (const s of [-1, 1]) {
        const h2 = h * 0.62;
        const q = new THREE.Mesh(new THREE.ConeGeometry(0.045, h2, lite ? 4 : 6), new THREE.MeshStandardMaterial({ color: i % 2 ? '#ff5fae' : '#e83a92', roughness: 0.55 }));
        q.position.set(s * 0.075, 0.64 + Math.cos(lean) * h2 * 0.5, z - Math.sin(lean) * h2 * 0.5);
        q.rotation.set(-lean, 0, -s * 0.42);
        q.scale.z = 0.6;
        q.castShadow = false; q.userData.detail = true;
        mohawk.add(q);
      }
    }
  }
  return { chain };
}
