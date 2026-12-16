'use strict';
// Beachhead: the 3D view. Three.js r128 (global THREE). Reads the world (G in battle, the editor's world in Fortify)
// and draws it; never changes the simulation.

const R = {
  renderer: null, scene: null, camera: null, world: null, battle: null,
  cam: { x: 60, z: 160, zoom: .35, vx: 0, vz: 0, shake: 0 },
  units: new Map(), structs: new Map(), craters: new Map(), smokes: new Map(), mines: new Map(),
  parts: [], emitters: [], boats: [], tmpV: new THREE.Vector3(), W: 1, H: 1, dpr: 1, t: 0,
};

const COL = {
  ally: 0x59593a, allyDark: 0x46472e, allyHelm: 0x4a4c31, axis: 0x5c6462, axisDark: 0x4a504f, axisHelm: 0x4b5250,
  skin: 0xc49c78, gear: 0x3b3626, steel: 0x2d2f30, concrete: 0x7f7d76, concreteDark: 0x56554f, sand: 0x8c7d58,
  wood: 0x5e4831, bush: 0x34482a, bush2: 0x3f5530, earth: 0x52432f, stone: 0x6e695e, white: 0xa8a192,
  sherman: 0x58603f, panzer: 0x6a6d66,
};

// Three r128 reads hex colours as linear while the output is sRGB, so every colour is converted first
const lin = c => new THREE.Color(c).convertSRGBToLinear();
function mat(c, o) { return new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o || {}, { color: lin(c) })); }
const M = {};
const GEO = {};

function initRender(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.outputEncoding = THREE.sRGBEncoding;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  R.renderer = r;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9ba7ad);
  scene.fog = new THREE.Fog(lin(0x9aa5ab), 240, 600);
  R.scene = scene;
  R.camera = new THREE.PerspectiveCamera(36, 1, 1, 900);
  const hemi = new THREE.HemisphereLight(lin(0xc8d2da), lin(0x5a5140), 1.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(lin(0xfff0dc), 1.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -85; sc.right = 85; sc.top = 85; sc.bottom = -85; sc.near = 10; sc.far = 400;
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  scene.add(sun); scene.add(sun.target);
  R.sun = sun;

  Object.assign(M, {
    ally: mat(COL.ally), allyDark: mat(COL.allyDark), allyHelm: mat(COL.allyHelm, { roughness: .7 }),
    axis: mat(COL.axis), axisDark: mat(COL.axisDark), axisHelm: mat(COL.axisHelm, { roughness: .7 }),
    skin: mat(COL.skin), gear: mat(COL.gear), steel: mat(COL.steel, { roughness: .55, metalness: .4 }),
    concrete: mat(COL.concrete), concreteDark: mat(COL.concreteDark), slit: mat(0x111214), sand: mat(COL.sand),
    wood: mat(COL.wood), bush: mat(COL.bush, { flatShading: true }), bush2: mat(COL.bush2, { flatShading: true }), earth: mat(COL.earth),
    stone: mat(COL.stone, { flatShading: true }), white: mat(COL.white), sherman: mat(COL.sherman, { roughness: .75 }), panzer: mat(COL.panzer, { roughness: .75 }),
    track: mat(0x2b2a26), wreck: mat(0x2a2824, { roughness: 1 }), rubble: mat(0x6c6a63, { flatShading: true }), trench: mat(0x3a3025),
    armband: mat(0xe8e4da), wire: new THREE.LineBasicMaterial({ color: lin(0x2a2a28) }), mine: mat(0x3a3b33, { metalness: .3 }),
  });
  GEO.box = new THREE.BoxGeometry(1, 1, 1);
  GEO.leg = new THREE.BoxGeometry(.2, .86, .24); GEO.leg.translate(0, -.43, 0);
  GEO.torso = new THREE.BoxGeometry(.52, .64, .32);
  GEO.arm = new THREE.BoxGeometry(.13, .52, .13); GEO.arm.translate(0, -.24, 0);
  GEO.head = new THREE.SphereGeometry(.14, 8, 6);
  GEO.helmA = new THREE.SphereGeometry(.2, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  GEO.helmB = new THREE.CylinderGeometry(.16, .21, .17, 10);
  GEO.brim = new THREE.CylinderGeometry(.23, .25, .04, 10);
  GEO.gun = new THREE.BoxGeometry(.06, .07, 1);
  GEO.mg = new THREE.BoxGeometry(.1, .12, 1.25);
  GEO.tube = new THREE.CylinderGeometry(.08, .08, 1.5, 8); GEO.tube.rotateX(Math.PI / 2);
  GEO.pack = new THREE.BoxGeometry(.36, .42, .18);
  GEO.bag = new THREE.BoxGeometry(1, .3, .5);
  GEO.blob = new THREE.IcosahedronGeometry(1, 0);
  GEO.post = new THREE.CylinderGeometry(.05, .06, 1.2, 5); GEO.post.translate(0, .6, 0);
  GEO.barrel = new THREE.CylinderGeometry(.09, .11, 1, 8); GEO.barrel.rotateX(Math.PI / 2); GEO.barrel.translate(0, 0, .5);
  GEO.wheel = new THREE.CylinderGeometry(.5, .5, .2, 12); GEO.wheel.rotateZ(Math.PI / 2);
  GEO.frustum = new THREE.CylinderGeometry(.62, .72, 1, 4, 1); GEO.frustum.rotateY(Math.PI / 4);
  GEO.disc = new THREE.CircleGeometry(1, 20); GEO.disc.rotateX(-Math.PI / 2);
  GEO.mine = new THREE.CylinderGeometry(.32, .36, .12, 10);

  R.tex = {
    soft: radialTex(64, [[0, 'rgba(255,255,255,1)'], [.45, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]),
    glow: radialTex(64, [[0, 'rgba(255,250,230,1)'], [.25, 'rgba(255,200,110,.9)'], [.6, 'rgba(255,120,30,.35)'], [1, 'rgba(255,80,0,0)']]),
    crater: radialTex(128, [[0, 'rgba(32,26,19,.95)'], [.5, 'rgba(48,39,27,.85)'], [.72, 'rgba(92,78,55,.7)'], [.85, 'rgba(110,95,68,.45)'], [1, 'rgba(110,95,68,0)']]),
  };

  // the sandbag pool: one instanced mesh for every bag on the field
  R.bags = new THREE.InstancedMesh(GEO.bag, mat(COL.sand), 2400);
  R.bags.castShadow = true; R.bags.receiveShadow = true; R.bags.count = 0;
  scene.add(R.bags);
  buildGroundAndSea();
}

function radialTex(n, stops) {
  const c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  for (const [k, col] of stops) gr.addColorStop(k, col);
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  return t;
}

// ---------- ground, sea ----------
function buildGroundAndSea() {
  const S = 4;   // texture pixels per metre
  const c = document.createElement('canvas'); c.width = W * S; c.height = (D + 4) * S;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, '#4b5233'); grad.addColorStop(.5, '#555a37'); grad.addColorStop(.68, '#666040');
  grad.addColorStop(.8, '#8a7c59'); grad.addColorStop(.93, '#a59570'); grad.addColorStop(1, '#6f6a5a');
  g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);
  const rnd = mulberry(7);
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * c.width, y = rnd() * c.height, r = 2 + rnd() * 16;
    const sandy = y / c.height > .78;
    const l = rnd();
    g.fillStyle = sandy ? (l < .5 ? 'rgba(120,105,75,.16)' : 'rgba(180,165,130,.14)') : (l < .4 ? 'rgba(40,46,24,.2)' : l < .8 ? 'rgba(110,104,62,.14)' : 'rgba(88,70,46,.18)');
    g.beginPath(); g.ellipse(x, y, r, r * (.5 + rnd() * .6), rnd() * 3, 0, 6.3); g.fill();
  }
  // tracks: a dirt road from the command bunker to the dunes, and tyre ruts
  g.strokeStyle = 'rgba(95,80,56,.55)'; g.lineWidth = 5.5 * S; g.lineCap = 'round';
  g.beginPath(); g.moveTo(60 * S, 0); g.bezierCurveTo(58 * S, 60 * S, 70 * S, 100 * S, 62 * S, 150 * S); g.lineTo(55 * S, 172 * S); g.stroke();
  g.strokeStyle = 'rgba(70,58,40,.35)'; g.lineWidth = .8 * S;
  for (const o of [-1.4, 1.4]) { g.beginPath(); g.moveTo((60 + o) * S, 0); g.bezierCurveTo((58 + o) * S, 60 * S, (70 + o) * S, 100 * S, (62 + o) * S, 150 * S); g.lineTo((55 + o) * S, 172 * S); g.stroke(); }
  // wet sand line
  const wet = g.createLinearGradient(0, (D - 9) * S, 0, (D + 4) * S);
  wet.addColorStop(0, 'rgba(90,82,66,0)'); wet.addColorStop(.6, 'rgba(84,78,64,.7)'); wet.addColorStop(1, 'rgba(70,72,66,.9)');
  g.fillStyle = wet; g.fillRect(0, (D - 9) * S, c.width, 13 * S);
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, D + 4), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(W / 2, 0, (D + 4) / 2);
  ground.receiveShadow = true;
  R.scene.add(ground);
  // the land beyond the field's edges
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(700, 500), mat(0x4d5234, { roughness: 1 }));
  outer.rotation.x = -Math.PI / 2; outer.position.set(W / 2, -.05, -150);
  R.scene.add(outer);
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(300, D + 4), mat(0x464a2f, { roughness: 1 }));
    side.rotation.x = -Math.PI / 2; side.position.set(W / 2 + sx * (W / 2 + 150), -.04, (D + 4) / 2); side.receiveShadow = true;
    R.scene.add(side);
  }
  // treeline and bocage outside the field, so the edges read as country, not a cliff
  for (let i = 0; i < 90; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side < 0 ? -rand(3, 26) : W + rand(3, 26), z = rand(-10, D - 30);
    const s = rand(2.2, 4.6);
    const b = new THREE.Mesh(GEO.blob, i % 3 ? M.bush : M.bush2);
    b.scale.set(s, s * rand(.8, 1.3), s); b.position.set(x, s * .6, z); b.rotation.y = rand(0, 6);
    b.castShadow = true; R.scene.add(b);
  }
  for (let i = 0; i < 40; i++) {
    const x = rand(-30, W + 30), z = -rand(4, 40), s = rand(3, 6);
    const b = new THREE.Mesh(GEO.blob, i % 3 ? M.bush : M.bush2);
    b.scale.set(s, s * rand(.9, 1.5), s); b.position.set(x, s * .7, z); R.scene.add(b);
  }
  // the sea
  const sc = document.createElement('canvas'); sc.width = 64; sc.height = 256;
  const sg = sc.getContext('2d');
  sg.fillStyle = '#3d5359'; sg.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 8) { sg.fillStyle = 'rgba(160,180,180,' + (.05 + Math.random() * .08) + ')'; sg.fillRect(0, y + Math.random() * 3, 64, 1.5); }
  const st = new THREE.CanvasTexture(sc); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(10, 8); st.encoding = THREE.sRGBEncoding;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(800, 300), mat(0xb4c2c4, { map: st, roughness: .35, metalness: .15 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(W / 2, -.25, D + 150);
  R.scene.add(sea); R.seaTex = st;
  const foamC = document.createElement('canvas'); foamC.width = 4; foamC.height = 64;
  const fg = foamC.getContext('2d'), fgr = fg.createLinearGradient(0, 0, 0, 64);
  fgr.addColorStop(0, 'rgba(230,232,226,0)'); fgr.addColorStop(.5, 'rgba(230,232,226,.65)'); fgr.addColorStop(1, 'rgba(230,232,226,0)');
  fg.fillStyle = fgr; fg.fillRect(0, 0, 4, 64);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(800, 5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(foamC), transparent: true, depthWrite: false }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(W / 2, -.1, D + 2.2);
  R.scene.add(foam); R.foam = foam;
  // ships offshore
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Group();
    const len = rand(30, 60);
    const hull = new THREE.Mesh(GEO.box, M.concreteDark); hull.scale.set(len * .14, 4, len); hull.position.y = 1.5; s.add(hull);
    const top = new THREE.Mesh(GEO.box, M.concrete); top.scale.set(len * .1, 5, len * .25); top.position.y = 5.5; s.add(top);
    s.position.set(rand(-120, 240), 0, D + rand(150, 260)); s.rotation.y = Math.PI / 2 + rand(-.2, .2);
    R.scene.add(s);
  }
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- world (structures, craters) ----------
function clearWorld() {
  for (const m of R.structs.values()) R.scene.remove(m.root);
  for (const m of R.units.values()) R.scene.remove(m.root);
  for (const m of R.craters.values()) R.scene.remove(m);
  for (const m of R.smokes.values()) for (const p of m) R.scene.remove(p.s);
  for (const m of R.mines.values()) R.scene.remove(m);
  for (const p of R.parts) R.scene.remove(p.obj);
  for (const b of R.boats) R.scene.remove(b.root);
  R.structs.clear(); R.units.clear(); R.craters.clear(); R.smokes.clear(); R.mines.clear();
  R.parts.length = 0; R.emitters.length = 0; R.boats.length = 0;
  R.bags.count = 0; R.bagFree = 0;
}
function setWorld(world, battle) {
  clearWorld();
  R.world = world; R.battle = !!battle;
  for (const o of world.obs) addStructMesh(o);
  R.bags.instanceMatrix.needsUpdate = true;
}

const _mx = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
function addBag(x, y, z, ry, sx) {
  if (R.bags.count >= 2400) return -1;
  const i = R.bags.count++;
  _e.set(rand(-.05, .05), ry + rand(-.12, .12), rand(-.05, .05)); _q.setFromEuler(_e);
  _p.set(x, y, z); _s.set(sx || 1, 1, 1);
  _mx.compose(_p, _q, _s);
  R.bags.setMatrixAt(i, _mx);
  return i;
}
function hideBags(a, b) {
  _mx.makeScale(0, 0, 0);
  for (let i = a; i < b; i++) R.bags.setMatrixAt(i, _mx);
  R.bags.instanceMatrix.needsUpdate = true;
}
// a row of bags from (x0,z0) to (x1,z1), `layers` high
function bagRow(x0, z0, x1, z1, layers) {
  const len = dist(x0, z0, x1, z1), n = Math.max(1, Math.round(len / .95)), ry = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2;
  for (let l = 0; l < layers; l++) for (let i = 0; i < n; i++) {
    const k = (i + .5 + (l % 2) * .5) / n;
    if (k > 1) continue;
    addBag(x0 + (x1 - x0) * k, .15 + l * .28, z0 + (z1 - z0) * k, ry);
  }
}

function part(root, geo, m, sx, sy, sz, x, y, z, shadow) {
  const me = new THREE.Mesh(geo, m);
  me.scale.set(sx, sy, sz); me.position.set(x, y, z);
  if (shadow !== false) { me.castShadow = true; me.receiveShadow = true; }
  root.add(me); return me;
}

function addStructMesh(o) {
  const root = new THREE.Group();
  root.position.set(o.x, 0, o.z);
  const rec = { root, o, b0: R.bags.count, b1: R.bags.count, dead: false, aim: null };
  const w = o.w, d = o.d, rnd = mulberry(o.id * 97 + 3);
  switch (o.t) {
    case 'hq': {
      part(root, GEO.box, M.concrete, w, 3.8, d, 0, 1.9, 0);
      part(root, GEO.box, M.concreteDark, w + .8, .5, d + .8, 0, 4, 0);
      for (const g of o.guns) part(root, GEO.box, M.slit, 2.4, .35, .3, g.x - o.x, 2.6, d / 2 + .02, false);
      part(root, GEO.box, M.slit, 2.6, 2.2, .3, 0, 1.1, -d / 2 - .02, false);
      const ant = part(root, GEO.box, M.steel, .12, 9, .12, w / 2 - 1.5, 8.5, -d / 2 + 1.2); ant.castShadow = true;
      part(root, GEO.box, M.steel, 2, .08, .08, w / 2 - 1.5, 12, -d / 2 + 1.2);
      for (let i = 0; i < 5; i++) part(root, GEO.blob, i % 2 ? M.bush : M.bush2, 1.6, 1, 1.4, -w / 2 + 1 + i * 3.6, 4.5, rnd() * 2 - 1);
      break;
    }
    case 'bunker': {
      const body = part(root, GEO.frustum, M.concrete, w * 1.25, 2.6, d * 1.25, 0, 1.3, 0);
      part(root, GEO.box, M.concreteDark, w * .7, .35, d * .7, 0, 2.75, 0);
      part(root, GEO.box, M.slit, 2.6, .34, .3, 0, 1.55, d / 2 - .12, false);
      part(root, GEO.box, M.earth, w + 1.2, .5, 1.2, 0, .25, -d / 2 - .2);
      for (let i = 0; i < 3; i++) part(root, GEO.blob, M.bush, 1.1, .6, 1, -w / 3 + i * w / 3, 2.7, rnd() - .5);
      rec.body = body;
      break;
    }
    case 'nest': {
      const hw = w / 2 - .4, hd = d / 2 - .4;
      bagRow(-hw + o.x, hd + o.z, hw + o.x, hd + o.z, 3);
      bagRow(-hw + o.x, -hd + o.z + .5, -hw + o.x, hd + o.z - .4, 3);
      bagRow(hw + o.x, -hd + o.z + .5, hw + o.x, hd + o.z - .4, 3);
      const mg = new THREE.Group(); mg.position.set(0, .95, hd - .5);
      part(mg, GEO.mg, M.steel, 1, 1, 1, 0, 0, .1); part(mg, GEO.box, M.steel, .5, .5, .05, 0, -.4, -.1);
      root.add(mg); rec.aim = mg;
      break;
    }
    case 'trench': {
      const along = w > d;
      const strip = new THREE.Mesh(GEO.box, M.trench);
      strip.scale.set(w - .2, .06, d - .2); strip.position.set(0, .02, 0); strip.receiveShadow = true; root.add(strip);
      if (along) { bagRow(o.x0 + .5, o.z1 + .1, o.x1 - .5, o.z1 + .1, 2); part(root, GEO.box, M.earth, w, .55, 1, 0, .2, -d / 2 - .4); }
      else { bagRow(o.x1 + .1, o.z0 + .5, o.x1 + .1, o.z1 - .5, 2); bagRow(o.x0 - .1, o.z0 + .5, o.x0 - .1, o.z1 - .5, 2); }
      break;
    }
    case 'pak': {
      const gun = new THREE.Group(); gun.position.set(0, 0, .3);
      const shield = part(gun, GEO.box, M.axis, 2.2, 1.15, .08, 0, 1, .4); shield.rotation.x = -.18;
      part(gun, GEO.barrel, M.axisDark, 1.3, 1.3, 3.2, 0, 1, .2);
      part(gun, GEO.wheel, M.track, 1, 1, 1, -1.05, .5, 0); part(gun, GEO.wheel, M.track, 1, 1, 1, 1.05, .5, 0);
      const t1 = part(gun, GEO.box, M.axisDark, .14, .14, 2.4, -.5, .35, -1.3); t1.rotation.y = .25;
      const t2 = part(gun, GEO.box, M.axisDark, .14, .14, 2.4, .5, .35, -1.3); t2.rotation.y = -.25;
      root.add(gun); rec.aim = gun;
      bagRow(o.x - 2.3, o.z1 + .3, o.x + 2.3, o.z1 + .3, 2);
      break;
    }
    case 'mortarpit': {
      const n = 16, rr = Math.min(w, d) / 2 - .2;
      for (let l = 0; l < 2; l++) for (let i = 0; i < n; i++) {
        const a = (i + l * .5) / n * Math.PI * 2;
        if (Math.cos(a) < -.85) continue;   // the gap at the back
        addBag(o.x + Math.sin(a) * rr, .15 + l * .28, o.z + Math.cos(a) * rr, a + Math.PI / 2);
      }
      const tube = part(root, GEO.box, M.steel, .14, 1.3, .14, 0, .65, .1); tube.rotation.x = .6;
      part(root, GEO.box, M.steel, .6, .05, .6, 0, .03, -.2);
      rec.aim = tube;
      break;
    }
    case 'tower': {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = part(root, GEO.box, M.wood, .22, 7, .22, sx * 1.6, 3.5, sz * 1.6); l.rotation.z = -sx * .04; l.rotation.x = sz * .04; }
      part(root, GEO.box, M.wood, 3.9, .22, 3.9, 0, 6.5, 0);
      for (const sz of [-1, 1]) part(root, GEO.box, M.wood, 3.9, .7, .1, 0, 7, sz * 1.9);
      for (const sx of [-1, 1]) part(root, GEO.box, M.wood, .1, .7, 3.9, sx * 1.9, 7, 0);
      const roof = part(root, GEO.frustum, M.wood, 5.6, 1.4, 5.6, 0, 8.6, 0); roof.scale.set(4.5, 1.2, 4.5); roof.geometry = new THREE.ConeGeometry(.75, 1, 4); roof.rotation.y = Math.PI / 4;
      for (let i = 0; i < 4; i++) { const x = part(root, GEO.box, M.wood, .1, 4.6, .1, 0, 3.3, (i < 2 ? -1 : 1) * 1.6); x.rotation.z = (i % 2 ? 1 : -1) * .7; }
      break;
    }
    case 'wire': {
      const along = w > d, len = along ? w : d;
      const n = Math.max(2, Math.round(len / 2.2));
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const k = -len / 2 + len * i / n;
        part(root, GEO.post, M.wood, 1, 1, 1, along ? k : 0, 0, along ? 0 : k);
      }
      // a concertina coil: a helix along the line
      const turns = len * 2.2, seg = Math.round(turns * 10);
      let prev = null;
      for (let i = 0; i <= seg; i++) {
        const k = -len / 2 + len * i / seg, a = i / 10 * Math.PI * 2;
        const p = along ? new THREE.Vector3(k + Math.sin(a) * .12, .5 + Math.cos(a) * .42, Math.sin(a) * .5) : new THREE.Vector3(Math.sin(a) * .5, .5 + Math.cos(a) * .42, k + Math.sin(a) * .12);
        if (prev) pts.push(prev, p);
        prev = p;
      }
      for (const h of [.25, .95]) {
        pts.push(along ? new THREE.Vector3(-len / 2, h, 0) : new THREE.Vector3(0, h, -len / 2), along ? new THREE.Vector3(len / 2, h, 0) : new THREE.Vector3(0, h, len / 2));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      root.add(new THREE.LineSegments(geo, M.wire));
      break;
    }
    case 'hedgehog': {
      for (let i = 0; i < 3; i++) {
        const b = part(root, GEO.box, M.steel, .2, .2, 2.6, 0, .75, 0);
        b.rotation.set(i === 0 ? .7 : i === 1 ? -.7 : 0, i * 2.1, i === 2 ? .8 : 0);
      }
      if (w > 2.7) for (let i = 0; i < 3; i++) { const b = part(root, GEO.box, M.steel, .2, .2, 2.6, w / 3, .75, 0); b.rotation.set(.7, i * 2.1, .3); }
      break;
    }
    case 'sandbags': {
      if (w > d) bagRow(o.x0 + .3, o.z, o.x1 - .3, o.z, 3); else bagRow(o.x, o.z0 + .3, o.x, o.z1 - .3, 3);
      break;
    }
    case 'wall': {
      part(root, GEO.box, M.concrete, w, 2.4, d, 0, 1.2, 0);
      part(root, GEO.box, M.concreteDark, w + .1, .15, d + .1, 0, 2.45, 0);
      break;
    }
    case 'hedgerow': {
      const along = w > d, len = along ? w : d;
      part(root, GEO.box, M.earth, w, .8, d, 0, .4, 0);
      const n = Math.round(len / 1.6);
      for (let i = 0; i < n; i++) {
        const k = -len / 2 + .8 + (len - 1.6) * i / Math.max(1, n - 1);
        const s = .9 + rnd() * .7;
        const b = part(root, GEO.blob, rnd() < .5 ? M.bush : M.bush2, s * 1.1, s * (1.1 + rnd() * .5), s, along ? k : (rnd() - .5) * .6, 1.6 + rnd() * .4, along ? (rnd() - .5) * .6 : k);
        b.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      }
      if (rnd() < .7) { const tr = part(root, GEO.box, M.wood, .35, 6, .35, (rnd() - .5) * len * .6, 3, 0); const cr = part(root, GEO.blob, M.bush2, 3, 2.6, 3, tr.position.x, 6.5, 0); cr.rotation.y = rnd() * 3; if (!along) { tr.position.set(0, 3, tr.position.x); cr.position.set(0, 6.5, tr.position.z); } }
      break;
    }
    case 'stone': {
      const along = w > d, len = along ? w : d, n = Math.round(len / .8);
      for (let i = 0; i < n; i++) {
        const k = -len / 2 + .4 + (len - .8) * i / Math.max(1, n - 1);
        const s = .45 + rnd() * .25;
        const b = part(root, GEO.blob, M.stone, s, s * .8, s, along ? k : 0, .35 + rnd() * .3, along ? 0 : k);
        b.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      }
      break;
    }
    case 'ruin': {
      const along = w > d, len = along ? w : d, n = 5;
      for (let i = 0; i < n; i++) {
        const seg = len / n, k = -len / 2 + seg * (i + .5), h = 1.2 + rnd() * 2.4;
        part(root, GEO.box, M.white, along ? seg + .02 : d, h, along ? d : seg + .02, along ? k : 0, h / 2, along ? 0 : k);
      }
      for (let i = 0; i < 4; i++) { const b = part(root, GEO.box, M.rubble, .6 + rnd(), .4, .6 + rnd(), (rnd() - .5) * 4, .2, (rnd() - .5) * 4); b.rotation.y = rnd() * 3; }
      break;
    }
    case 'mines': {
      // only drawn in Fortify: a fenced, signed patch
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(root, GEO.post, M.wood, .6, .8, .6, sx * w / 2, 0, sz * d / 2);
      const pts = [];
      const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [-w / 2, -d / 2]];
      for (let i = 0; i < 4; i++) pts.push(new THREE.Vector3(c[i][0], .6, c[i][1]), new THREE.Vector3(c[i + 1][0], .6, c[i + 1][1]));
      root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: lin(0x8a3a2a) })));
      for (let i = 0; i < 6; i++) part(root, GEO.mine, M.mine, 1, 1, 1, (rnd() - .5) * (w - 2), .06, (rnd() - .5) * (d - 2));
      break;
    }
    case 'reserve': {
      part(root, GEO.box, M.earth, 3.4, .6, 3.4, 0, .3, 0);
      part(root, GEO.box, M.slit, 1.2, .5, .1, 0, .45, 1.71, false);
      bagRow(o.x - 1.8, o.z + 1.9, o.x + 1.8, o.z + 1.9, 2);
      break;
    }
    case 'panzer': {
      const t = makeTankMesh('panzer'); t.root.rotation.y = 0; root.add(t.root);
      break;
    }
  }
  rec.b1 = R.bags.count;
  R.scene.add(root);
  R.structs.set(o.id, rec);
  return rec;
}

function wreckStruct(rec) {
  const o = rec.o;
  rec.dead = true;
  hideBags(rec.b0, rec.b1);
  R.scene.remove(rec.root);
  const root = new THREE.Group(); root.position.set(o.x, 0, o.z);
  if (o.t === 'wire') { /* gone */ }
  else if (o.t === 'hedgerow') {
    part(root, GEO.box, M.earth, o.w, .5, o.d, 0, .25, 0);
    for (let i = 0; i < 4; i++) { const b = part(root, GEO.blob, M.wreck, .8, .4, .8, (Math.random() - .5) * o.w * .8, .5, (Math.random() - .5) * o.d * .8); b.rotation.y = Math.random() * 3; }
  } else {
    const n = Math.min(14, Math.round((o.w + o.d) * .9));
    const mt = o.def.armor === 'heavy' ? M.rubble : M.wreck;
    for (let i = 0; i < n; i++) {
      const s = rand(.5, 1.6);
      const b = part(root, GEO.box, i % 3 ? mt : M.wreck, s * rand(.8, 1.6), s * .6, s * rand(.8, 1.4), rand(-o.w / 2, o.w / 2), s * .25, rand(-o.d / 2, o.d / 2));
      b.rotation.set(rand(-.3, .3), rand(0, 3), rand(-.3, .3));
    }
    if (o.t === 'bunker' || o.t === 'hq') part(root, GEO.frustum, M.wreck, o.w * .9, 1.1, o.d * .9, 0, .55, 0);
    if (o.t === 'tower') { const l = part(root, GEO.box, M.wood, .22, 6, .22, 0, .3, 0); l.rotation.z = 1.5; }
    if (o.maxHp > 0 && o.t !== 'sandbags') addEmitter(o.x, o.z, o.t === 'hq' || o.t === 'bunker' ? 40 : 22, o.t === 'hq' ? 2.2 : 1.4, true);
  }
  R.scene.add(root);
  rec.root = root;
}

// ---------- soldiers and tanks ----------
function makeSoldier(u) {
  const ax = u.team === 1;
  const cloth = ax ? M.axis : M.ally, dark = ax ? M.axisDark : M.allyDark, helm = ax ? M.axisHelm : M.allyHelm;
  const root = new THREE.Group();
  const fig = new THREE.Group(); root.add(fig);
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-.13, .88, 0); legR.position.set(.13, .88, 0);
  part(legL, GEO.leg, dark, 1, 1, 1, 0, 0, 0); part(legR, GEO.leg, dark, 1, 1, 1, 0, 0, 0);
  fig.add(legL, legR);
  const upper = new THREE.Group(); upper.position.y = .88; fig.add(upper);
  part(upper, GEO.torso, cloth, 1, 1, 1, 0, .32, 0);
  part(upper, GEO.head, M.skin, 1, 1, 1, 0, .78, .02);
  if (ax) { part(upper, GEO.helmB, helm, 1, 1, 1, 0, .88, 0); part(upper, GEO.brim, helm, 1, 1, 1, 0, .8, -.01); }
  else part(upper, GEO.helmA, helm, 1, .78, 1, 0, .8, 0);
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(-.33, .58, 0); armR.position.set(.33, .58, 0);
  part(armL, GEO.arm, cloth, 1, 1, 1, 0, 0, 0); part(armR, GEO.arm, cloth, 1, 1, 1, 0, 0, 0);
  armL.rotation.x = -1.15; armR.rotation.x = -1.05; armL.rotation.z = -.35; armR.rotation.z = .2;
  upper.add(armL, armR);
  if (u.role !== 'mortar' && u.role !== 'mortarman') part(upper, GEO.pack, M.gear, 1, 1, 1, 0, .34, -.25);
  const g = new THREE.Group(); g.position.set(.08, .42, .3); upper.add(g);
  switch (u.role) {
    case 'mg': case 'mg42': part(g, GEO.mg, M.steel, 1, 1, 1, 0, 0, .25); break;
    case 'bazooka': g.position.set(.2, .78, 0); part(g, GEO.tube, M.allyDark, 1, 1, 1, 0, 0, .15); break;
    case 'medic': part(armL, GEO.box, M.armband, .15, .1, .15, 0, -.12, 0); part(upper, GEO.box, M.armband, .2, .2, .02, 0, .88, .2); break;
    case 'mortar': case 'mortarman': { const t = part(upper, GEO.box, M.steel, .12, .9, .12, -.1, .35, -.28); t.rotation.x = .2; part(g, GEO.gun, M.wood, .8, .8, .7, 0, 0, 0); break; }
    case 'engineer': part(upper, GEO.box, M.gear, .3, .24, .14, .28, .02, .1); part(g, GEO.gun, M.wood, 1, 1, .75, 0, 0, 0); break;
    case 'atcrew': case 'spotter': break;
    default: part(g, GEO.gun, M.wood, 1, 1, 1, 0, 0, 0);
  }
  root.scale.setScalar(1.55);
  root.position.set(u.x, 0, u.z);
  return { root, fig, upper, legL, legR, armL, armR, gun: g, x: u.x, z: u.z, face: u.face, lie: 0 };
}

function makeTankMesh(type) {
  const root = new THREE.Group();
  const sh = type === 'sherman', m = sh ? M.sherman : M.panzer;
  const hull = new THREE.Group(); root.add(hull);
  part(hull, GEO.box, M.track, .75, 1.15, 6, -1.4, .58, 0); part(hull, GEO.box, M.track, .75, 1.15, 6, 1.4, .58, 0);
  for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) part(hull, GEO.wheel, M.steel, .8, .62, .62, sx * 1.45, .45, -2.2 + i * 1.1, false);
  if (sh) {
    part(hull, GEO.box, m, 2.3, 1, 5.4, 0, 1.25, 0);
    const glacis = part(hull, GEO.box, m, 2.3, .9, 1.6, 0, 1.45, 2.4); glacis.rotation.x = -.55;
    part(hull, GEO.box, m, 3.05, .18, 5.6, 0, 1.75, -.1);
  } else {
    part(hull, GEO.box, m, 2.5, 1.15, 5.8, 0, 1.3, 0);
    part(hull, GEO.box, m, 3.2, .14, 5.9, 0, 1.88, 0);
    for (const sx of [-1, 1]) part(hull, GEO.box, m, .06, .8, 4.6, sx * 1.85, 1.15, 0);
  }
  const turret = new THREE.Group(); turret.position.set(0, 1.85, sh ? -.2 : .1); root.add(turret);
  if (sh) {
    const t = part(turret, GEO.frustum, m, 2.4, .95, 2.6, 0, .48, 0); t.geometry = new THREE.CylinderGeometry(.42, .5, 1, 12);
    part(turret, GEO.box, m, .9, .6, .4, 0, .45, 1.15);
    part(turret, GEO.barrel, M.allyDark, 1, 1, 2.8, 0, .45, 1.2);
    part(turret, GEO.box, M.allyDark, .6, .15, .6, -.35, 1.02, -.3);
  } else {
    part(turret, GEO.box, m, 1.9, .9, 2.4, 0, .45, 0);
    part(turret, GEO.box, m, 2.5, .8, 2.3, 0, .45, -.2).scale.set(2.5, .8, .06);
    part(turret, GEO.barrel, M.axisDark, .9, .9, 3.6, 0, .5, 1.2);
    part(turret, GEO.box, m, .5, .5, .5, 0, 1.1, -.8);
  }
  return { root, hull, turret };
}
function makeTank(u) {
  const t = makeTankMesh(u.type);
  t.root.position.set(u.x, 0, u.z); t.root.rotation.y = u.face;
  t.x = u.x; t.z = u.z; t.face = u.face; t.tank = true;
  return t;
}

// ---------- particles ----------
const spriteMats = {};
function particle(tex, color, add, x, y, z, size, life, vx, vy, vz, grow, fade, grav) {
  if (R.parts.length > 420) return null;
  const key = tex + color + add;
  const m = new THREE.SpriteMaterial({ map: R.tex[tex], color: lin(color), transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !add });
  const s = new THREE.Sprite(m);
  s.position.set(x, y, z); s.scale.setScalar(size);
  R.scene.add(s);
  const p = { obj: s, m, vx, vy, vz, life, max: life, size, grow: grow || 0, fade: fade == null ? 1 : fade, grav: grav || 0, op: 1 };
  R.parts.push(p);
  return p;
}
function debris(x, z, n, sz, col) {
  for (let i = 0; i < n; i++) {
    if (R.parts.length > 420) return;
    const me = new THREE.Mesh(GEO.box, col || M.earth);
    me.scale.setScalar(rand(.12, .32) * sz); me.position.set(x, .5, z);
    R.scene.add(me);
    const a = Math.random() * 6.283, sp = rand(3, 9) * Math.min(1.5, sz);
    R.parts.push({ obj: me, mesh: true, vx: Math.cos(a) * sp, vy: rand(5, 12), vz: Math.sin(a) * sp, life: rand(.8, 1.4), max: 1.4, grav: 22, spin: rand(-8, 8) });
  }
}
function addEmitter(x, z, life, size, fire) { R.emitters.push({ x, z, life, size, fire, t: 0 }); }

function boom(x, z, r, kind) {
  const s = r / 5;
  particle('glow', 0xffffff, true, x, 1.2, z, r * 2.6, .16, 0, 0, 0, 6, 1);
  for (let i = 0; i < 4 + r; i++) particle('glow', 0xffa040, true, x + rand(-1, 1) * s, rand(.5, 2) * s, z + rand(-1, 1) * s, rand(1.5, 3) * s * 1.6, rand(.3, .55), rand(-2, 2), rand(2, 5), rand(-2, 2), 2, 1);
  for (let i = 0; i < 3 + r * 1.2; i++) particle('soft', kind === 'smoke' ? 0xd8d8d2 : 0x4d473f, false, x + rand(-1, 1) * s * 1.5, rand(.6, 2), z + rand(-1, 1) * s * 1.5, rand(2, 4) * s * 1.4, rand(2.2, 4), rand(-.6, .6), rand(1, 2.4), rand(-.6, .6), 1.4, .85);
  debris(x, z, Math.round(3 + r), s);
  const cd = dist(x, z, R.cam.x, R.cam.z);
  R.cam.shake = Math.max(R.cam.shake, clamp((r - 2.5) * .5 - cd * .012, 0, 1.6));
}

function updateParticles(dt) {
  for (let i = R.parts.length - 1; i >= 0; i--) {
    const p = R.parts[i];
    p.life -= dt;
    if (p.life <= 0) { R.scene.remove(p.obj); if (p.m) p.m.dispose(); R.parts.splice(i, 1); continue; }
    p.vy -= (p.grav || 0) * dt;
    p.obj.position.x += p.vx * dt; p.obj.position.y += p.vy * dt; p.obj.position.z += p.vz * dt;
    if (p.mesh) {
      if (p.obj.position.y < .05) { p.obj.position.y = .05; p.vx *= .5; p.vz *= .5; p.vy = 0; p.spin = 0; }
      p.obj.rotation.x += p.spin * dt; p.obj.rotation.z += p.spin * dt * .7;
      continue;
    }
    if (!p.grav) { p.vx *= 1 - dt * .8; p.vy *= 1 - dt * .9; p.vz *= 1 - dt * .8; }
    const k = 1 - p.life / p.max;
    p.obj.scale.setScalar(p.size * (1 + p.grow * k));
    p.m.opacity = Math.max(0, (p.fade ? 1 - k : 1) * (p.op != null ? p.op : 1));
  }
  for (let i = R.emitters.length - 1; i >= 0; i--) {
    const e = R.emitters[i];
    e.life -= dt; e.t -= dt;
    if (e.life <= 0) { R.emitters.splice(i, 1); continue; }
    if (e.t > 0) continue;
    e.t = .22;
    const fade = Math.min(1, e.life / 6);
    if (e.fire && Math.random() < .8 * fade) particle('glow', 0xff8a30, true, e.x + rand(-1, 1) * e.size, rand(.3, 1), e.z + rand(-1, 1) * e.size, rand(1, 2) * e.size, rand(.4, .7), 0, rand(1.5, 3), 0, .2, 1);
    const p = particle('soft', 0x34302b, false, e.x + rand(-.6, .6) * e.size, 1 + rand(0, 1), e.z + rand(-.6, .6) * e.size, rand(1.6, 2.6) * e.size, rand(4, 6), rand(.3, 1.2), rand(1.4, 2.4), rand(-.4, .2), 2.2, 1);
    if (p) p.op = .7 * fade;
  }
}

// ---------- the landing craft ----------
function landingCraft(x, z, vehicle) {
  const root = new THREE.Group();
  part(root, GEO.box, M.concreteDark, 4.2, 1.6, 9, 0, .5, 0);
  part(root, GEO.box, M.concrete, 4.3, .2, 9.1, 0, 1.35, 0);
  const ramp = part(root, GEO.box, M.concreteDark, 3.8, 2, .2, 0, 1.2, -4.5);
  root.position.set(x, 0, D + 40); root.rotation.y = 0;
  R.scene.add(root);
  R.boats.push({ root, ramp, x, t: 0, z0: D + 40, z1: D + 4 });
  for (let i = 0; i < 5; i++) particle('soft', 0xe4e8e4, false, x + rand(-2, 2), .2, D + 6, rand(2, 3.5), 1.6, rand(-1.5, 1.5), .4, rand(0, 1.5), 1.5, 1);
}
function updateBoats(dt) {
  for (let i = R.boats.length - 1; i >= 0; i--) {
    const b = R.boats[i];
    b.t += dt;
    let z;
    if (b.t < 1.6) z = b.z0 + (b.z1 - b.z0) * (1 - Math.pow(1 - b.t / 1.6, 2));
    else if (b.t < 5) z = b.z1;
    else z = b.z1 + (b.t - 5) * 6;
    b.root.position.z = z;
    b.root.position.y = Math.sin(b.t * 2.2) * .08;
    b.ramp.rotation.x = b.t > 1.5 && b.t < 5.2 ? -Math.min(1.3, (b.t - 1.5) * 3) : 0;
    b.ramp.position.y = b.ramp.rotation.x ? .5 : 1.2;
    if (b.t > 12) { R.scene.remove(b.root); R.boats.splice(i, 1); }
  }
}

// ---------- per-frame sync ----------
function syncBattle(dt) {
  const Gw = R.world;
  // structures
  for (const o of Gw.obs) {
    const rec = R.structs.get(o.id);
    if (!rec) continue;
    if (!o.alive && !rec.dead) wreckStruct(rec);
    if (rec.dead || !rec.aim) continue;
    // crew-served guns turn toward what their crew is shooting at
    let tgt = null;
    for (const c of o.crew) if (c.state === 'ok' && c.target) { tgt = c.target; break; }
    if (tgt && o.t !== 'mortarpit') {
      const want = Math.atan2(tgt.x - o.x, tgt.z - o.z);
      rec.aim.rotation.y += (Math.atan2(Math.sin(want - rec.aim.rotation.y), Math.cos(want - rec.aim.rotation.y))) * Math.min(1, dt * 3);
    }
  }
  // craters
  for (const c of Gw.craters) {
    if (R.craters.has(c)) continue;
    const m = new THREE.Mesh(GEO.disc, new THREE.MeshStandardMaterial({ map: R.tex.crater, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.scale.setScalar(c.r * 1.35); m.position.set(c.x, .03 + (R.craters.size % 20) * .002, c.z); m.rotation.y = Math.random() * 6;
    m.receiveShadow = true;
    R.scene.add(m); R.craters.set(c, m);
  }
  if (!R.battle) return;
  // smoke screens
  for (const s of G.smokes) {
    let list = R.smokes.get(s);
    if (!list) {
      list = [];
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * s.r * .8;
        const m = new THREE.SpriteMaterial({ map: R.tex.soft, color: lin(0xe1e2dc), transparent: true, depthWrite: false, opacity: 0 });
        const sp = new THREE.Sprite(m);
        sp.position.set(s.x + Math.cos(a) * r, rand(1.2, 4.5), s.z + Math.sin(a) * r);
        const sz = rand(7, 11); sp.scale.setScalar(sz);
        R.scene.add(sp); list.push({ s: sp, m, sz, dx: rand(-.3, .3), dz: rand(-.3, .3) });
      }
      R.smokes.set(s, list);
    }
    const op = Math.min(1, s.t / 2.5, s.life / 3) * .82;
    for (const p of list) { p.m.opacity = op; p.s.position.x += p.dx * dt; p.s.position.z += p.dz * dt; p.s.position.y += .15 * dt; }
  }
  for (const [s, list] of R.smokes) if (!G.smokes.includes(s)) { for (const p of list) { R.scene.remove(p.s); p.m.dispose(); } R.smokes.delete(s); }
  // revealed mines
  for (const m of G.mines) {
    const have = R.mines.get(m);
    if (m.seen && m.alive && !have) { const me = new THREE.Mesh(GEO.mine, M.mine); me.position.set(m.x, .06, m.z); R.scene.add(me); R.mines.set(m, me); }
    if (have && !m.alive) { R.scene.remove(have); R.mines.delete(m); }
  }
  // units
  const live = new Set();
  for (const u of G.units) {
    if (u.state === 'gone') continue;
    live.add(u.id);
    let m = R.units.get(u.id);
    if (!m) { m = u.kind === 'tank' ? makeTank(u) : makeSoldier(u); R.units.set(u.id, m); R.scene.add(m.root); m.root.traverse(c => { if (c.isMesh) c.castShadow = true; }); }
    const k = Math.min(1, dt * 14);
    m.x += (u.x - m.x) * k; m.z += (u.z - m.z) * k;
    let df = Math.atan2(Math.sin(u.face - m.face), Math.cos(u.face - m.face));
    m.face += df * Math.min(1, dt * 12);
    m.root.position.set(m.x, 0, m.z);
    m.root.rotation.y = m.face;
    // fog of war: when you attack, you only see the defenders your men can see
    if (u.team === 1 && !G.attackerAI) {
      if (G.seen[0].has(u.id)) u.spotted = G.t;
      m.root.visible = u.spotted !== undefined && (G.t - u.spotted < 1.2 || u.state === 'dead');
    }
    if (m.tank) {
      m.turret.rotation.y = (u.turret || 0) - m.face;
      if (u.state === 'dead' && !m.wrecked) {
        m.wrecked = true;
        m.root.traverse(c => { if (c.isMesh) c.material = M.wreck; });
        m.turret.rotation.z = .15; m.turret.position.y += .1;
        addEmitter(u.x, u.z, 45, 1.6, true);
      }
      if (u.firedT < .05 && !m.fl) { m.fl = true; const a = u.turret; particle('glow', 0xffd080, true, u.x + Math.sin(a) * 4.6, 2.4, u.z + Math.cos(a) * 4.6, 3, .12, 0, 0, 0, 1, 1); particle('soft', 0x9a958a, false, u.x + Math.sin(a) * 5, 2.3, u.z + Math.cos(a) * 5, 2.4, 1.6, Math.sin(a) * 2, .6, Math.cos(a) * 2, 1.6, 1); }
      if (u.firedT > .1) m.fl = false;
      if (u.path && Math.random() < dt * 6) particle('soft', 0x8a7d62, false, u.x - Math.sin(u.face) * 3, .4, u.z - Math.cos(u.face) * 3, 1.8, 1.4, 0, .5, 0, 1.8, 1);
      continue;
    }
    // soldier pose
    const moving = !!u.path && u.state === 'ok';
    const lie = u.state === 'ok' ? 0 : 1;
    m.lie += (lie - m.lie) * Math.min(1, dt * 6);
    const crouch = u.state === 'ok' && !moving && (u.cp || u.emp || u.sup > .35 || u.working || u.target);
    const prone = u.state === 'ok' && !moving && u.sup > .7;
    const ty = prone ? .45 : crouch ? .74 : 1;
    m.fig.scale.y += (ty - m.fig.scale.y) * Math.min(1, dt * 8);
    m.fig.rotation.x = -m.lie * 1.45 - (prone ? .25 : 0);
    m.fig.position.y = m.lie * .18;
    const sw = moving ? Math.sin(u.anim * 1.6) * .75 : 0;
    m.legL.rotation.x = sw; m.legR.rotation.x = -sw;
    m.upper.rotation.x = moving ? .12 : 0;
    m.upper.position.y = .88 + (moving ? Math.abs(Math.cos(u.anim * 1.6)) * .05 : 0);
    if (u.working) { m.armL.rotation.x = -.4 + Math.sin(R.t * 9) * .3; m.armR.rotation.x = -.5 - Math.sin(R.t * 9) * .3; }
    else { m.armL.rotation.x = -1.15; m.armR.rotation.x = -1.05; }
    m.gun.position.z = .3 - (u.firedT < .08 ? .06 : 0);
    if (u.state === 'dead') m.root.position.y = -Math.max(0, u.deadT - 30) * .05;
  }
  for (const [id, m] of R.units) if (!live.has(id)) { R.scene.remove(m.root); R.units.delete(id); }
}

function drainFx() {
  if (!R.battle) return;
  for (const f of G.fx) {
    switch (f.type) {
      case 'boom': boom(f.x, f.z, f.r, f.kind); sfx(f.r > 5 ? 'big' : 'boom', f.x, f.z); break;
      case 'land': landingCraft(f.x, f.z, f.vehicle); break;
      case 'structdead': { const o = f.o; boom(o.x, o.z, Math.max(5, Math.min(9, (o.w + o.d) * .4)), 'he'); debris(o.x, o.z, 10, 1.6, o.def.armor === 'heavy' ? M.rubble : M.wood); sfx('big', o.x, o.z); break; }
      case 'tankdead': sfx('big', f.u.x, f.u.z); break;
      case 'shot': overlayShot(f); sfx(f.wk, f.x1, f.z1); break;
      case 'launch': overlayLaunch(f); sfx(f.wk === 'mortar' ? 'mortar' : f.wk === 'bazooka' ? 'rocket' : 'cannon', f.x, f.z); break;
      case 'smokeshell': boom(f.x, f.z, 2, 'smoke'); break;
      case 'whistle': break;
      case 'support': sfx('radio', f.x, f.z); break;
      case 'end': break;
    }
    if (window.onGameFx) window.onGameFx(f);
  }
  G.fx.length = 0;
}

// ---------- camera ----------
function camPose() {
  const c = R.cam;
  const z = clamp(c.zoom, 0, 1);
  const distc = 200 - 150 * z, pitch = (57 - 19 * z) * Math.PI / 180;
  return { distc, pitch };
}
function updateCamera(dt) {
  const c = R.cam;
  if (!c.drag) { c.x += c.vx * dt; c.z += c.vz * dt; c.vx *= Math.pow(.04, dt); c.vz *= Math.pow(.04, dt); }
  if (c.goal) {
    const k = Math.min(1, dt * 3);
    c.x += (c.goal.x - c.x) * k; c.z += (c.goal.z - c.z) * k;
    if (c.goal.zoom != null) c.zoom += (c.goal.zoom - c.zoom) * k;
    if (Math.abs(c.goal.x - c.x) < .3 && Math.abs(c.goal.z - c.z) < .3) c.goal = null;
  }
  c.x = clamp(c.x, 0, W); c.z = clamp(c.z, -10, D + 12);
  const { distc, pitch } = camPose();
  c.shake = Math.max(0, c.shake - dt * 2.5);
  const sh = c.shake * .6;
  const cam = R.camera;
  cam.position.set(c.x + rand(-sh, sh), Math.sin(pitch) * distc, c.z + Math.cos(pitch) * distc + rand(-sh, sh));
  cam.lookAt(c.x, 0, c.z);
  R.sun.position.set(c.x - 60, 140, c.z + 70);
  R.sun.target.position.set(c.x, 0, c.z - 10);
}
// world units per screen pixel at the look-at point
function worldPerPx() {
  const { distc } = camPose();
  return 2 * distc * Math.tan(R.camera.fov * Math.PI / 360) / R.H;
}
function screenToGround(px, py) {
  const v = new THREE.Vector3(px / R.W * 2 - 1, -(py / R.H) * 2 + 1, .5).unproject(R.camera);
  const o = R.camera.position, d = v.sub(o).normalize();
  if (Math.abs(d.y) < 1e-4) return null;
  const t = -o.y / d.y;
  return { x: o.x + d.x * t, z: o.z + d.z * t };
}
function project(x, y, z) {
  const v = R.tmpV.set(x, y, z).project(R.camera);
  return { x: (v.x + 1) / 2 * R.W, y: (1 - v.y) / 2 * R.H, on: v.z < 1 && v.z > -1 };
}

function resizeRender(w, h, dpr) {
  R.W = w; R.H = h; R.dpr = dpr;
  R.renderer.setPixelRatio(dpr);
  R.renderer.setSize(w, h, false);
  R.camera.aspect = w / h;
  R.camera.fov = w / h < .8 ? 46 : 36;
  R.camera.updateProjectionMatrix();
}

function renderFrame(dt) {
  R.t += dt;
  R.seaTex.offset.y = (R.t * .02) % 1;
  R.foam.material.opacity = .65 + Math.sin(R.t * 1.3) * .3;
  R.foam.position.z = D + 2.2 + Math.sin(R.t * 1.3) * .8;
  if (R.world) syncBattle(dt);
  if (R.battle) drainFx();
  updateParticles(dt);
  updateBoats(dt);
  updateCamera(dt);
  R.renderer.render(R.scene, R.camera);
}
