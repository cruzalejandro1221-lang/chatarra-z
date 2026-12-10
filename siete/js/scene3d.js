// Siete Vidas: mesa en 3D (Three.js). La cámara sigue a cada jugador; los gatos agarran la pistola, usan objetos y todo queda a la vista.
// Solo dibuja: reglas y botones están en core.js y game.js. Los objetos se dibujan con los SVG de art.js.
import * as THREE from '../../vendor/three-0.160.0.module.min.js';
const canvas = document.querySelector('#c3d');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
if (renderer) {
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07040e); scene.fog = new THREE.Fog(0x07040e, 11, 26);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 60);
  const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, o));
  const mesh = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; o.receiveShadow = true; (p || scene).add(o); return o; };
  const flat = o => { o.castShadow = false; return o; };

  // sala, lámpara y mesa de madera vieja
  scene.add(new THREE.AmbientLight(0x3a2c5c, 1));
  const floor = flat(mesh(new THREE.CircleGeometry(16, 40), mat(0x1c1120), 0, -1.6, 0)); floor.rotation.x = -Math.PI / 2;
  flat(mesh(new THREE.CylinderGeometry(13, 13, 11, 32, 1, true), mat(0x170e22, { side: THREE.BackSide }), 0, 3.4, 0));
  const lamp = new THREE.SpotLight(0xffd9a0, 165, 16, 0.8, 0.5, 1.5); lamp.position.set(0, 6.4, 0); lamp.target.position.set(0, 0, 0); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0015; scene.add(lamp, lamp.target);
  flat(mesh(new THREE.ConeGeometry(1.15, 0.7, 28, 1, true), mat(0x7a3a1c, { side: THREE.DoubleSide }), 0, 6.5, 0));
  const blue = new THREE.PointLight(0x35a8ff, 0, 15, 1.6); blue.position.set(0, 2.4, 0.6); scene.add(blue);
  const table = new THREE.Group(); table.scale.set(1.14, 1, 1); scene.add(table);
  mesh(new THREE.CylinderGeometry(3.5, 3.3, 0.3, 56), mat(0x3f2416, { roughness: 0.55 }), 0, -0.15, 0, table);
  for (let i = -3; i <= 3; i++) flat(mesh(new THREE.BoxGeometry(0.02, 0.005, 6.6 - Math.abs(i) * 0.5), mat(0x241208), i * 0.92, 0.002, 0, table));
  mesh(new THREE.CylinderGeometry(0.5, 0.85, 1.5, 16), mat(0x2b1812), 0, -1, 0);

  const FUR = [[0xf3e6d2, 0x5a4032], [0x8d93a3, 0x4d5263], [0xff9f43, 0xc96a12], [0x3a3a46, 0x1c1c24]];
  function makeCat(i) {
    const [a, b] = FUR[i % 4], fur = mat(a), dark = mat(b), g = new THREE.Group(), eyes = [];
    mesh(new THREE.SphereGeometry(0.62, 20, 16), fur, 0, 0.1, 0, g).scale.set(1, 1.15, 0.85);
    const head = new THREE.Group(); head.position.set(0, 1.02, 0.1); g.add(head);
    mesh(new THREE.SphereGeometry(0.5, 22, 18), fur, 0, 0, 0, head).scale.set(1.06, 0.94, 0.96);
    for (const s of [-1, 1]) {
      const ear = mesh(new THREE.ConeGeometry(0.19, 0.42, 4), dark, s * 0.33, 0.48, 0, head); ear.rotation.z = -s * 0.28;
      const em = new THREE.MeshStandardMaterial({ color: 0xffe27d, emissive: 0xffc629, emissiveIntensity: 1.1 }); eyes.push(em);
      flat(mesh(new THREE.SphereGeometry(0.11, 14, 10), em, s * 0.2, 0.05, 0.42, head));
      const pu = flat(mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0x0b0710 }), s * 0.2, 0.05, 0.515, head)); pu.scale.set(0.6, 1.5, 0.5);
      mesh(new THREE.SphereGeometry(0.13, 12, 10), dark, s * 0.32, -0.32, 0.72, g).scale.set(1, 0.6, 1.2);
    }
    mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(0xe5788f), 0, -0.1, 0.48, head);
    const tail = mesh(new THREE.CapsuleGeometry(0.08, 0.9, 4, 8), dark, 0.62, 0.4, -0.25, g); tail.rotation.z = -0.5;
    const arm = mesh(new THREE.CapsuleGeometry(0.1, 0.72, 4, 8), fur, 0.42, 0.62, 0.58, g); arm.rotation.x = Math.PI / 2 - 0.15; arm.visible = false;
    const ring = flat(mesh(new THREE.TorusGeometry(0.82, 0.035, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffc629 }), 0, -0.3, 0, g)); ring.rotation.x = Math.PI / 2; ring.visible = false;
    // enredado: vueltas de lana rosada alrededor del cuerpo
    const yarn = new THREE.Group(); g.add(yarn); yarn.visible = false;
    for (let k = 0; k < 3; k++) { const y = flat(mesh(new THREE.TorusGeometry(0.66 - k * 0.04, 0.045, 8, 28), mat(0xff7eb3, { roughness: 0.9 }), 0, 0.05 + k * 0.22, 0, yarn)); y.rotation.x = Math.PI / 2 + (k - 1) * 0.35; y.rotation.y = k * 0.6; }
    g.userData = { head, tail, ring, arm, yarn, eyes, phase: i * 1.7, wet: 0 };
    return g;
  }
  const cats = []; let V = null, wide = true;

  // pistola de agua: la boca apunta a +x dentro del grupo
  const gun = new THREE.Group(); gun.position.set(0, 0.15, -0.15); scene.add(gun);
  const orange = mat(0xff7a1a, { roughness: 0.35 }), blueP = mat(0x2f8fe4, { roughness: 0.3 }), yellow = mat(0xffc629, { roughness: 0.35 });
  mesh(new THREE.BoxGeometry(1.15, 0.26, 0.24), orange, 0.05, 0, 0, gun);
  mesh(new THREE.CylinderGeometry(0.075, 0.1, 0.72, 16), yellow, 0.92, 0.04, 0, gun).rotation.z = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 16), blueP, 1.28, 0.04, 0, gun).rotation.z = Math.PI / 2;
  mesh(new THREE.BoxGeometry(0.26, 0.56, 0.21), blueP, -0.32, -0.32, 0, gun).rotation.z = 0.24;
  const tankM = new THREE.MeshPhysicalMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.62, roughness: 0.12, emissive: 0x000000 });
  mesh(new THREE.SphereGeometry(0.29, 20, 16), tankM, -0.08, 0.32, 0, gun).scale.set(1.35, 0.9, 0.85);
  const ice = new THREE.Group(); gun.add(ice); ice.visible = false;
  for (let k = 0; k < 3; k++) mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), new THREE.MeshPhysicalMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.85, roughness: 0.05 }), -0.2 + k * 0.12, 0.3 + (k % 2) * 0.06, (k - 1) * 0.05, ice).rotation.set(k, k * 0.7, 0.3);
  const trigger = mesh(new THREE.BoxGeometry(0.05, 0.16, 0.08), yellow, 0.02, -0.2, 0, gun);
  // cargas en fila frente a la pistola
  const shells = new THREE.Group(); scene.add(shells); let shellMs = [];
  const capG = new THREE.CapsuleGeometry(0.09, 0.22, 6, 12), capM = mat(0xd9dde6, { roughness: 0.3 }), glowM = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9 });
  const SH_Z = 1.6, WATER = 0x2f9dff, EMPTY = 0x8f96a8, GOLD = 0xffc629;
  // objetos sobre la mesa, a la vista de todos (dibujos SVG como texturas)
  const items = new THREE.Group(); scene.add(items);
  const mats = new THREE.Group(); scene.add(mats);
  const texCache = {};
  function tex(k) {
    if (texCache[k]) return texCache[k];
    const c = document.createElement('canvas'); c.width = c.height = 256; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const img = new Image(); img.onload = () => { const x = c.getContext('2d'); x.clearRect(0, 0, 256, 256); x.drawImage(img, 14, 14, 228, 228); t.needsUpdate = true; };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(window.SieteArt.svg(k).replace('<svg ', '<svg width="256" height="256" '));
    return (texCache[k] = t);
  }
  const sprite = (k, s) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(k), transparent: true, depthWrite: false })); o.scale.setScalar(s); return o; };
  // maletín del reparto
  const box = new THREE.Group(); scene.add(box); box.visible = false;
  const purple = mat(0x7b3fe4, { roughness: 0.45 }), ribbon = mat(0xffc629, { roughness: 0.4 });
  mesh(new THREE.BoxGeometry(0.9, 0.42, 0.62), purple, 0, 0.21, 0, box); mesh(new THREE.BoxGeometry(0.16, 0.43, 0.63), ribbon, 0, 0.21, 0, box);
  mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 16, Math.PI), ribbon, 0, 0.62, 0, box);
  const lid = new THREE.Group(); lid.position.set(0, 0.42, -0.31); box.add(lid);
  mesh(new THREE.BoxGeometry(0.96, 0.12, 0.66), purple, 0, 0.06, 0.31, lid); mesh(new THREE.BoxGeometry(0.18, 0.13, 0.67), ribbon, 0, 0.06, 0.31, lid);
  // remolino: anillo que gira alrededor de la mesa
  const swirl = flat(mesh(new THREE.TorusGeometry(2.7, 0.06, 8, 64, Math.PI * 1.6), new THREE.MeshBasicMaterial({ color: 0x35c9a0, transparent: true, opacity: 0 }), 0, 0.5, 0)); swirl.rotation.x = Math.PI / 2;
  // partículas con color: agua, chispas, lana, burbujas
  const NP = 300, pos = new Float32Array(NP * 3), col = new Float32Array(NP * 3), drops = Array.from({ length: NP }, () => ({ v: new THREE.Vector3(), life: 0 }));
  const pg = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dotC = document.createElement('canvas'); dotC.width = dotC.height = 32; { const x = dotC.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); }
  const water = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.16, map: new THREE.CanvasTexture(dotC), vertexColors: true, transparent: true, depthWrite: false, opacity: 0.95 }));
  water.frustumCulled = false; scene.add(water); for (let i = 0; i < NP; i++) pos[i * 3 + 1] = -99;
  const tmpC = new THREE.Color(); let di = 0;
  const drop = (p, v, c, life) => { const d = drops[di = (di + 1) % NP], k = di * 3; pos[k] = p.x; pos[k + 1] = p.y; pos[k + 2] = p.z; d.v.copy(v); d.life = life || 1.3; tmpC.set(c || 0xa8e4ff); col[k] = tmpC.r; col[k + 1] = tmpC.g; col[k + 2] = tmpC.b; };
  const burst = (p, c, n, sp, up) => { for (let i = 0; i < n; i++) drop(p, new THREE.Vector3((Math.random() - 0.5) * sp, (up || 2) + Math.random() * 2, (Math.random() - 0.5) * sp), c, 1); };

  let seats = [], hidden = {};
  const seatXZ = (p, w) => (p === 'top' ? [0, -3.7] : p === 'left' ? [-w, -1.5] : p === 'right' ? [w, -1.5] : [0, 4.2]);
  const toC = i => { const s = seats[i], L = Math.hypot(s.x, s.z) || 1; return { x: -s.x / L, z: -s.z / L }; };
  function slot(i, k) { const s = seats[i], d = toC(i), row = Math.floor(k / 3), c = (k % 3) - 1, r = 1.42 + row * 0.58, sp = wide ? 0.7 : 0.58; return new THREE.Vector3(s.x + d.x * r - d.z * c * sp, 0.36, s.z + d.z * r + d.x * c * sp); }
  function drawItems() {
    items.clear(); if (!V) return;
    V.players.forEach((p, i) => { if (p.out) return; const n = p.items.length - (hidden[i] || 0); for (let k = 0; k < n; k++) { const s = sprite(p.items[k], wide ? 0.62 : 0.54); s.position.copy(slot(i, k)); items.add(s); } });
  }
  const matM = mat(0x2a1622, { roughness: 0.95 }), matG = new THREE.CylinderGeometry(0.24, 0.24, 0.01, 24);
  function drawMats() {
    mats.clear(); if (!V) return;
    seats.forEach((s, i) => { const p = V.players[i]; if (!p || p.out || !V.per) return; const n = p.items.length > 3 ? 6 : 3; for (let k = 0; k < n; k++) { const q = slot(i, k); flat(mesh(matG, matM, q.x, 0.012, q.z, mats)); } });
  }
  function drawShells() {
    shells.clear(); shellMs = []; if (!V) return;
    const n = V.left, span = Math.min(2.2, n * 0.32);
    for (let i = 0; i < n; i++) {
      const x = n > 1 ? -span / 2 + span * i / (n - 1) : 0, s = V.seen.find(q => q.i === i), c = mesh(capG, s ? glowM(s.bad ? WATER : EMPTY) : capM, x, 0.11, SH_Z, shells); c.rotation.x = Math.PI / 2; shellMs.push(c);
      if (i === 0) { const r = flat(mesh(new THREE.TorusGeometry(0.18, 0.02, 8, 20), new THREE.MeshBasicMaterial({ color: GOLD }), x, 0.04, SH_Z, shells)); r.rotation.x = Math.PI / 2; }
    }
  }

  const defaults = () => ({ pos: new THREE.Vector3(0, wide ? 4.7 : 6.2, wide ? 7 : 7.5), look: new THREE.Vector3(0, 0.4, wide ? -0.6 : -0.45) });
  function fit() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; wide = w > h; camera.fov = wide ? 44 : 66; camera.updateProjectionMatrix(); }
  addEventListener('resize', fit); fit();
  const camPos = defaults().pos, camLook = defaults().look; camera.position.copy(camPos); camera.lookAt(camLook);
  function camOn(i) {
    if (i === null || !V || i === V.me) return defaults();
    const c = seats[i], d = toC(i), far = wide ? 3.4 : 4.9;
    return { pos: new THREE.Vector3(c.x + d.x * far, wide ? 2.5 : 3.4, c.z + d.z * far), look: new THREE.Vector3(c.x, 1.05, c.z) };
  }
  const headOf = i => (i === V.me ? new THREE.Vector3(0, 2.1, 5.6) : new THREE.Vector3(seats[i].x, 1.45, seats[i].z));
  const hold = i => { if (i === V.me) return new THREE.Vector3(0.8, 1.6, 4.0); const c = seats[i], d = toC(i); return new THREE.Vector3(c.x + d.x * 1.15, 1.25, c.z + d.z * 1.15); };

  let anim = null, holder = null, aim = new THREE.Vector3(0, 1, 5), shake = 0, flash = 0, aiming = null, lastTurn = -1, lastSq = -1;
  // cámara al apuntar: tú por encima del hombro; si te apuntan (o te apuntas) ves la pistola de frente
  function camAim(i, to) {
    if (i === V.me && to === i) return { pos: new THREE.Vector3(0, wide ? 2.4 : 2.6, wide ? 7 : 7.4), look: new THREE.Vector3(0.6, 1.65, 4.2) };
    if (i === V.me) { const h = headOf(to); return { pos: new THREE.Vector3(0.3, wide ? 2.6 : 2.8, wide ? 6.5 : 6.8), look: new THREE.Vector3(h.x * 0.9, 1.1, h.z) }; }
    if (to === V.me) return { pos: new THREE.Vector3(0, 2.35, wide ? 6.2 : 6.4), look: new THREE.Vector3(seats[i].x, 1.3, seats[i].z) };
    return camOn(i);
  }
  function aimAt(i, to) {
    if (!V || (anim && anim.k === 'shot')) return;
    if (to === null || to === undefined || !seats[to]) { aiming = null; holder = null; return; }
    aiming = { i, to }; holder = i; aim = headOf(to).clone();
  }
  function update(v, posOf, hide) {
    V = v; canvas.hidden = false; hidden = hide || {};
    const sq = v.last ? v.last.seq : 0;
    if (v.turn !== lastTurn || sq !== lastSq) { lastTurn = v.turn; lastSq = sq; aiming = null; if (!anim || anim.k !== 'shot') holder = null; }
    while (cats.length < v.players.length) { const c = makeCat(cats.length); scene.add(c); cats.push(c); }
    seats = v.players.map((p, i) => { const [x, z] = seatXZ(posOf(i), wide ? 3.7 : 2.25); return { x, z }; });
    cats.forEach((c, i) => {
      const p = v.players[i]; if (!p || i === v.me) { c.visible = false; return; }
      const u = c.userData; c.visible = true; c.position.set(seats[i].x, 0.42, seats[i].z); c.lookAt(0, 0.42, 0.2);
      u.ring.visible = i === v.turn && !p.out; u.out = p.out; c.rotation.z = p.out ? 1.2 : 0; if (p.out) c.position.y = 0.05;
      u.yarn.visible = !!p.tied && !p.out;
      u.eyes.forEach(m => { m.color.set(p.danger ? 0xff6b6b : 0xffe27d); m.emissive.set(p.danger ? 0xe5383b : 0xffc629); });
    });
    tankM.color.set(v.saw ? 0xe8fbff : 0x7fd4ff); tankM.emissive.set(v.saw ? 0x5fd0ff : 0x000000); ice.visible = !!v.saw;
    drawShells(); drawMats(); drawItems();
  }
  // Disparo: agarra la pistola, apunta (a otro o a sí mismo), aprieta. Con agua moja; vacía hace clic.
  function shot(L) { aiming = null; anim = { k: 'shot', t: 0, L, fired: false }; holder = L.who; aim = headOf(L.to).clone(); }
  // Reparto: el maletín se abre al centro y cada objeto nuevo vuela al lugar de su dueño
  function deal(gain) {
    box.position.set(0, 0.02, -1.2); box.rotation.set(0, 0, 0); box.visible = true; lid.rotation.x = 0;
    const fly = [];
    V.players.forEach((p, i) => { const g = (gain[i] || []).length; if (!g || p.out) return; for (let n = 0; n < g; n++) { const k = p.items.length - g + n; if (k < 0) continue; const s = sprite(p.items[k], 0.3); s.visible = false; s.position.set(box.position.x, 0.45, box.position.z); scene.add(s); fly.push({ s, to: slot(i, k), i, d: fly.length * 0.07 }); } });
    anim = { k: 'deal', t: 0, fly };
  }
  // Usar un objeto: sube desde su lugar, se ve de cerca y hace lo suyo
  function use(L) {
    const who = L.who, k0 = L.k === 'robo' ? L.item : L.k, from = slot(who, Math.min(5, V.players[who].items.length));
    const it = sprite(L.k === 'robo' ? 'robo' : k0, 0.55); it.position.copy(from); scene.add(it);
    const a = { k: 'use', t: 0, L, it, eff: k0, from, off: 0, dur: 2.7 };
    if (L.k === 'robo') {                                          // zarpazo: la garra aparece donde el otro y su objeto vuela hacia ti
      const vf = slot(L.to, Math.min(5, V.players[L.to].items.length)); it.position.copy(vf).setY(0.9);
      a.st = sprite(k0, 0.55); a.st.position.copy(vf); scene.add(a.st); a.vf = vf; a.off = 1.1; a.dur = 3.7;
    }
    if (k0 === 'pimienta') { const m0 = shellMs[0], tmp = mesh(capG, capM, m0 ? m0.position.x - 0.32 : -0.3, 0.11, SH_Z); tmp.rotation.x = Math.PI / 2; a.sh = a.tmp = tmp; a.sh0 = tmp.position.clone(); }   // la carga que sale ya no está en la fila
    else if (k0 === 'espejo' || k0 === 'monoculo' || k0 === 'bola') { const m = shellMs[L.pos || 0]; if (m) { a.sh = m; a.sh0 = m.position.clone(); } }
    anim = a;
  }
  function hide() { canvas.hidden = true; V = null; anim = null; holder = null; }
  function wetScreen() { document.body.classList.add('wet'); setTimeout(() => document.body.classList.remove('wet'), 1300); }
  const cleanUse = a => { scene.remove(a.it); if (a.st) scene.remove(a.st); if (a.tmp) scene.remove(a.tmp); else if (a.sh) { a.sh.position.copy(a.sh0); a.sh.rotation.set(Math.PI / 2, 0, 0); } swirl.material.opacity = 0; drawShells(); };

  const v3 = new THREE.Vector3(), muzzle = new THREE.Vector3(), dir = new THREE.Vector3(), rest = new THREE.Vector3(0, 0.15, -0.15);
  let yaw = 0, pitch = 0, roll = 0, last = 0;
  const frame = now => { requestAnimationFrame(frame); tick(now); };
  function useStep(a, dt) {                                        // devuelve el punto que mira la cámara
    const k = a.t - a.off, L = a.L, it = a.it, up = a.from.clone().setY(1.35);
    if (a.st && a.t < a.off) {                                     // la garra roba
      const u = Math.min(1, a.t / 0.35); it.scale.setScalar(0.4 + u * 0.5); it.material.rotation = Math.sin(a.t * 18) * 0.3;
      if (a.t > 0.35) { const w = Math.min(1, (a.t - 0.35) / 0.7); a.st.position.lerpVectors(a.vf, a.from, w); a.st.position.y = 0.36 + Math.sin(w * Math.PI) * 1.4; a.st.scale.setScalar(0.55 + Math.sin(w * Math.PI) * 0.2); }
      if (a.t > 0.9) it.visible = false;
      return a.st.position;
    }
    const obj = a.st || it;
    if (k < 0.7) { const u = k / 0.7; obj.position.lerpVectors(a.from, up, u * (2 - u)); obj.scale.setScalar(0.55 + u * 0.4); if (a.st) it.visible = false; return obj.position; }
    const e = k - 0.7, eff = a.eff;
    if (eff === 'monoculo' || eff === 'bola' || eff === 'espejo' || eff === 'pimienta') {
      if (!a.sh) return obj.position;
      const s = a.sh, base = a.sh0;
      if (eff === 'pimienta') {
        if (!a.puff) { a.puff = 1; burst(obj.position, 0xb9bfcc, 22, 3, 0.5); s.material = glowM(L.bad ? WATER : EMPTY); shake = 0.12; }
        s.position.set(base.x + e * 1.6, base.y + e * 3.2 - e * e * 2.4, base.z + e * 1.1); s.rotation.x += dt * 14; s.rotation.z += dt * 9;
        if (L.bad && e > 0.45 && !a.spl) { a.spl = 1; burst(s.position, 0xa8e4ff, 26, 4, 1.5); }
        obj.position.lerp(up.clone().setY(1.6), 0.1);
        return s.position;
      }
      const lift = Math.min(1, e / 0.4); s.position.set(base.x, base.y + lift * 0.9, base.z); s.rotation.y += dt * (eff === 'espejo' ? 16 : 2.4);
      if (!a.lit) { a.lit = 1; const known = V.seen.find(q => q.i === (L.pos || 0)); s.material = glowM(known ? (known.bad ? WATER : EMPTY) : GOLD); if (eff === 'espejo') { flash = 0.6; burst(s.position, 0xffffff, 18, 2.5, 1); } }
      obj.position.lerp(new THREE.Vector3(s.position.x + 0.45, s.position.y + 0.25, s.position.z + 0.35), Math.min(1, dt * 5));
      obj.scale.setScalar(0.7);
      return s.position;
    }
    if (eff === 'remolino') { swirl.material.opacity = Math.max(0, 1 - e / 1.8); swirl.rotation.z += dt * 7; obj.material.rotation += dt * 8; return new THREE.Vector3(0, 0.4, 0); }
    // vuela hacia su destino: la pistola (hielo), el gato enredado (ovillo) o quien lo usa (sardina, leche)
    const dest = eff === 'hielo' ? gun.position.clone() : eff === 'ovillo' ? headOf(L.tie).clone() : headOf(L.who).clone();
    const w = Math.min(1, e / 0.75); obj.position.lerpVectors(up, dest, w); obj.position.y += Math.sin(w * Math.PI) * 0.8; obj.scale.setScalar(0.95 - w * 0.6);
    if (eff === 'ovillo') obj.material.rotation += dt * 12;
    if (w >= 1 && !a.hit) {
      a.hit = 1; obj.visible = false;
      const c = eff === 'hielo' ? 0xe8fbff : eff === 'ovillo' ? 0xff7eb3 : eff === 'leche' && !L.good ? 0x8bd36b : 0xffd25a;
      burst(dest, c, 30, 3, 1.2); if (eff === 'leche' && !L.good) { shake = 0.15; const ct = cats[L.who]; if (ct && L.who !== V.me) ct.userData.wet = 0.8; }
    }
    return e < 0.75 ? obj.position : dest;
  }
  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0)), t = now / 1000; last = now;
    if (!V) return;
    lamp.intensity = 165 + Math.sin(t * 7) * 5;
    let focus = V.turn, close = null, over = false;
    if (anim) {
      anim.t += dt; const k = anim.t;
      if (anim.k === 'shot') {
        const L = anim.L; focus = k > 2.25 && L.bad ? L.to : L.who;
        trigger.position.x = k > 2.1 && k < 2.22 ? -0.04 : 0.02;
        if (!anim.fired && k > 2.2) {
          anim.fired = true; muzzle.set(1.32, 0.04, 0); gun.localToWorld(muzzle);
          if (L.bad) { shake = L.dmg > 1 ? 0.42 : 0.3; flash = 1; const c = cats[L.to]; if (c && L.to !== V.me) c.userData.wet = 1.4; if (L.to === V.me) wetScreen(); }
          else { shake = 0.05; burst(muzzle, 0xb9bfcc, 10, 0.8, 0.4); }
        }
        if (L.bad && k > 2.2 && k < 3.1) { muzzle.set(1.32, 0.04, 0); gun.localToWorld(muzzle); dir.copy(aim).sub(muzzle).normalize(); for (let i = 0; i < (L.dmg > 1 ? 7 : 4); i++) { const v = dir.clone().multiplyScalar(10 + Math.random() * 2); v.x += (Math.random() - 0.5) * 0.9; v.y += (Math.random() - 0.5) * 0.9 + 1; v.z += (Math.random() - 0.5) * 0.9; drop(muzzle, v, L.dmg > 1 ? 0xe8fbff : 0xa8e4ff); } }
        if (k > 3.7) holder = null;
        if (k > 4.2) anim = null;
      } else if (anim.k === 'deal') {
        focus = null; over = true;
        if (k < 0.7) box.rotation.z = Math.sin(k * 40) * 0.05 * (k / 0.7); else { box.rotation.z = 0; lid.rotation.x = -Math.min(1.9, (k - 0.7) * 7); }
        anim.fly.forEach(f => {
          const u = k - 0.8 - f.d; if (u < 0) return; f.s.visible = true;
          if (u < 0.45) { const w = u / 0.45; f.s.position.y = 0.45 + w * 1.1; f.s.scale.setScalar(0.3 + w * 0.5); }
          else { const w = Math.min(1, (u - 0.45) / 0.55); f.s.position.lerpVectors(new THREE.Vector3(box.position.x, 1.55, box.position.z), f.to, w * (2 - w)); f.s.scale.setScalar(0.8 - w * 0.26); }
        });
        if (k > 2.5) { anim.fly.forEach(f => scene.remove(f.s)); box.visible = false; hidden = {}; drawItems(); anim = null; }
      } else if (anim.k === 'use') {
        focus = anim.L.who; close = useStep(anim, dt);
        if (k > anim.dur) { cleanUse(anim); anim = null; close = null; }
      }
    }
    // pistola: al centro o en manos de quien juega
    gun.position.lerp(holder === null ? rest : hold(holder), Math.min(1, dt * 4));
    const a = holder === null ? headOf(V.turn).setY(0.15) : aim, dx = a.x - gun.position.x, dz = a.z - gun.position.z, dy = a.y - gun.position.y;
    const wy = Math.atan2(-dz, dx), wp = Math.atan2(dy, Math.hypot(dx, dz)); let dyaw = wy - yaw; while (dyaw > Math.PI) dyaw -= Math.PI * 2; while (dyaw < -Math.PI) dyaw += Math.PI * 2;
    yaw += dyaw * Math.min(1, dt * 4); pitch += (wp - pitch) * Math.min(1, dt * 4); roll += ((holder === null ? Math.PI / 2 : 0) - roll) * Math.min(1, dt * 5); gun.rotation.set(roll, yaw, pitch, 'YXZ');
    cats.forEach((c, i) => {
      if (!c.visible) return; const u = c.userData; u.arm.visible = holder === i; if (u.out) return;
      const b = Math.sin(t * 1.4 + u.phase); u.head.rotation.y = Math.sin(t * 0.6 + u.phase) * 0.28; u.head.position.y = 1.02 + b * 0.012; u.tail.rotation.z = -0.5 + Math.sin(t * 1.1 + u.phase) * 0.24;
      if (u.yarn.visible) u.yarn.rotation.y += dt * 0.8;
      if (u.wet > 0) { u.wet -= dt; c.position.x = seats[i].x + Math.sin(t * 60) * 0.03; }
    });
    for (let i = 0; i < NP; i++) { const d = drops[i]; if (d.life <= 0) continue; d.life -= dt; const k = i * 3; d.v.y -= 11 * dt; pos[k] += d.v.x * dt; pos[k + 1] += d.v.y * dt; pos[k + 2] += d.v.z * dt; if (d.life <= 0 || pos[k + 1] < 0.05) { d.life = 0; pos[k + 1] = -99; } }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
    flash = Math.max(0, flash - dt * 1.6); blue.intensity = flash * 70;
    // cámara suave hacia quien tiene el foco
    let c;
    if (anim && anim.k === 'shot' && anim.t < 2.25) { c = camAim(anim.L.who, anim.L.to); const u = anim.t / 2.25; c.pos.lerp(c.look, 0.22 * u * u); }
    else if (aiming && !anim) c = camAim(aiming.i, aiming.to);
    else if (over) c = { pos: new THREE.Vector3(0, wide ? 7 : 8.4, wide ? 5.2 : 4.4), look: new THREE.Vector3(0, 0, -0.5) };
    else c = camOn(focus);
    if (close) { c.look.copy(close); c.pos.set(close.x * 0.7, close.y + 2.5, close.z + 3.1); }
    camPos.lerp(c.pos, Math.min(1, dt * 2.6)); camLook.lerp(c.look, Math.min(1, dt * 2.6));
    shake = Math.max(0, shake - dt * 0.8);
    camera.position.copy(camPos); camera.position.x += (Math.random() - 0.5) * shake; camera.lookAt(camLook);
    renderer.render(scene, camera);
    cats.forEach((cat, i) => {
      const el = document.querySelector('.seat[data-p="' + i + '"]'); if (!el || !cat.visible) return;
      v3.set(cat.position.x, cat.position.y + 0.15, cat.position.z).project(camera);
      el.style.left = ((v3.x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - v3.y) / 2 * innerHeight) + 'px'; el.style.opacity = Math.abs(v3.x) > 1.05 ? 0 : 1;
    });
  }
  requestAnimationFrame(frame);
  window.Siete3D = { update, shot, deal, use, hide, tick, aim: aimAt, drops: () => drops.filter(d => d.life > 0).length };
}
