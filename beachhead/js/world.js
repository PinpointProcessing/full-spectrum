'use strict';
// Beachhead: the ground. Every obstacle is an axis-aligned rectangle (rotation is 0 or 90 degrees).
// Path grids for men and for tanks, A* with string pulling, line of sight, cover and cover points.

const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist = (ax, az, bx, bz) => Math.hypot(bx - ax, bz - az);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

function makeObstacle(G, it, team) {
  const s = STRUCT[it.t], fp = footprint(it.t, it.r);
  const o = {
    id: G.nextId++, t: it.t, def: s, team, x: it.x, z: it.z, w: fp.w, d: fp.d, r: it.r || 0,
    hp: s.hp, maxHp: s.hp, alive: true, sup: 0, guns: [], crew: [], flash: 0, dmgT: 0,
  };
  o.x0 = o.x - o.w / 2; o.x1 = o.x + o.w / 2; o.z0 = o.z - o.d / 2; o.z1 = o.z + o.d / 2;
  if (s.guns) o.guns = s.guns.map(g => ({
    w: g.w, high: !!g.high,
    x: o.x + (o.r ? 0 : g.ox), z: g.oz ? o.z1 + .2 : o.z,
    cd: rand(.5, 2), burst: 0, bt: 0, target: null, face: 0, scan: rand(0, .4),
  }));
  return o;
}

const inRect = (o, x, z, pad) => x >= o.x0 - pad && x <= o.x1 + pad && z >= o.z0 - pad && z <= o.z1 + pad;
const rectDist = (o, x, z) => Math.hypot(Math.max(o.x0 - x, 0, x - o.x1), Math.max(o.z0 - z, 0, z - o.z1));

// Does the segment a-b cross the rectangle? Slab test.
function segRect(ax, az, bx, bz, x0, z0, x1, z1) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  if (Math.abs(dx) < 1e-9) { if (ax < x0 || ax > x1) return false; }
  else {
    let a = (x0 - ax) / dx, b = (x1 - ax) / dx;
    if (a > b) { const t = a; a = b; b = t; }
    t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false;
  }
  if (Math.abs(dz) < 1e-9) { if (az < z0 || az > z1) return false; }
  else {
    let a = (z0 - az) / dz, b = (z1 - az) / dz;
    if (a > b) { const t = a; a = b; b = t; }
    t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false;
  }
  return true;
}
function segPointDist(ax, az, bx, bz, px, pz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 ? clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1) : 0;
  return Math.hypot(ax + dx * t - px, az + dz * t - pz);
}

// Line of sight. A man right behind a blocker (within 1.5 m) can peek over or round it.
function losBlocked(G, ax, az, bx, bz, skipA, skipB) {
  for (const o of G.obs) {
    if (!o.alive || !o.def.blocks || o === skipA || o === skipB) continue;
    if (inRect(o, ax, az, 1.5) || inRect(o, bx, bz, 1.5)) continue;
    if (segRect(ax, az, bx, bz, o.x0, o.z0, o.x1, o.z1)) return true;
  }
  const len = dist(ax, az, bx, bz);
  if (len > 5) for (const s of G.smokes) {
    if (s.t < 1.5) continue;
    const r = s.r * Math.min(1, s.t / 3, s.life / 3);
    if (segPointDist(ax, az, bx, bz, s.x, s.z) < r * .85) return true;
  }
  return false;
}

// Cover the target at t has against a shooter at s: 0 open, 1 half, 2 heavy.
function coverAt(G, tx, tz, sx, sz) {
  let best = 0;
  const d = dist(tx, tz, sx, sz);
  for (const o of G.obs) {
    if (!o.alive || !o.def.cover) continue;
    if (o.def.cover === 'trench') {
      if (inRect(o, tx, tz, .3)) {
        // dug in: hard to hit from the front, open to fire down the length of the trench (enfilade) or from close up
        const along = o.w > o.d, ddx = Math.abs(sx - tx), ddz = Math.abs(sz - tz);
        if (d < 8 || (along ? ddx > ddz * 1.3 : ddz > ddx * 1.3)) return 0;
        return d > 22 ? 2 : 1;
      }
      continue;
    }
    if (!inRect(o, tx, tz, 1.8)) continue;
    if (segRect(sx, sz, tx, tz, o.x0 - .15, o.z0 - .15, o.x1 + .15, o.z1 + .15)) {
      const c = o.def.cover === 'full' ? 2 : 1;
      if (c > best) best = c;
    }
  }
  if (best < 1) for (const c of G.craters) if (dist(tx, tz, c.x, c.z) < c.r) { best = 1; break; }
  return best;
}
const COVER_NAME = ['open', 'cover', 'heavy'];

// ---------- path grids ----------
function buildGrids(G) {
  const inf = G.gridInf || (G.gridInf = new Float32Array(GW * GD));
  const tank = G.gridTank || (G.gridTank = new Float32Array(GW * GD));
  inf.fill(1); tank.fill(1);
  const stamp = (grid, x0, z0, x1, z1, v, max) => {
    const gx0 = clamp(Math.floor(x0 / CELL), 0, GW - 1), gx1 = clamp(Math.floor(x1 / CELL), 0, GW - 1);
    const gz0 = clamp(Math.floor(z0 / CELL), 0, GD - 1), gz1 = clamp(Math.floor(z1 / CELL), 0, GD - 1);
    for (let gz = gz0; gz <= gz1; gz++) for (let gx = gx0; gx <= gx1; gx++) {
      const cx = (gx + .5) * CELL, cz = (gz + .5) * CELL;
      if (cx < x0 || cx > x1 || cz < z0 || cz > z1) continue;
      const i = gz * GW + gx;
      grid[i] = max ? Math.max(grid[i], v) : v;
    }
  };
  for (const o of G.obs) {
    if (!o.alive) continue;
    const s = o.def;
    if (s.mines || s.reserve || s.panzer) continue;
    if (s.solid) stamp(inf, o.x0 - .7, o.z0 - .7, o.x1 + .7, o.z1 + .7, Infinity, 1);
    else if (s.slows) stamp(inf, o.x0 - .3, o.z0 - .3, o.x1 + .3, o.z1 + .3, 9, 1);
    else if (s.cover === 'trench') stamp(inf, o.x0, o.z0, o.x1, o.z1, 1.2, 1);
    else if (s.cover) stamp(inf, o.x0 - .2, o.z0 - .2, o.x1 + .2, o.z1 + .2, 2.2, 1);
    if (s.solid || s.tankBlock) stamp(tank, o.x0 - 2, o.z0 - 2, o.x1 + 2, o.z1 + 2, Infinity, 1);
    else if (s.cover === 'trench') stamp(tank, o.x0, o.z0, o.x1, o.z1, 2, 1);
    else if (s.cover) stamp(tank, o.x0 - 1, o.z0 - 1, o.x1 + 1, o.z1 + 1, 2.5, 1);
  }
  for (const m of G.mines) if (m.alive && m.seen) {
    stamp(inf, m.x - 1.8, m.z - 1.8, m.x + 1.8, m.z + 1.8, 40, 1);
    stamp(tank, m.x - 3, m.z - 3, m.x + 3, m.z + 3, Infinity, 1);
  }
  // the field's edges
  for (let gz = 0; gz < GD; gz++) { tank[gz * GW] = tank[gz * GW + GW - 1] = Infinity; }
}

const _g = new Float32Array(GW * GD), _came = new Int32Array(GW * GD), _gen = new Uint32Array(GW * GD), _closed = new Uint32Array(GW * GD);
let _genN = 0;
const _hI = new Int32Array(GW * GD * 8), _hF = new Float32Array(GW * GD * 8);
let _hN = 0;
function hPush(i, f) {
  let k = _hN++;
  while (k > 0) { const p = (k - 1) >> 1; if (_hF[p] <= f) break; _hI[k] = _hI[p]; _hF[k] = _hF[p]; k = p; }
  _hI[k] = i; _hF[k] = f;
}
function hPop() {
  const top = _hI[0], li = _hI[--_hN], lf = _hF[_hN];
  let k = 0;
  for (;;) {
    let c = 2 * k + 1; if (c >= _hN) break;
    if (c + 1 < _hN && _hF[c + 1] < _hF[c]) c++;
    if (_hF[c] >= lf) break;
    _hI[k] = _hI[c]; _hF[k] = _hF[c]; k = c;
  }
  _hI[k] = li; _hF[k] = lf;
  return top;
}
const cellOf = (x, z) => clamp(Math.floor(z / CELL), 0, GD - 1) * GW + clamp(Math.floor(x / CELL), 0, GW - 1);
const cellX = i => (i % GW + .5) * CELL, cellZ = i => (Math.floor(i / GW) + .5) * CELL;

function nearestOpen(grid, i, maxR) {
  if (grid[i] < Infinity) return i;
  const gx = i % GW, gz = Math.floor(i / GW);
  for (let r = 1; r <= (maxR || 8); r++) {
    let best = -1, bd = 1e9;
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const x = gx + dx, z = gz + dz;
      if (x < 0 || z < 0 || x >= GW || z >= GD) continue;
      const j = z * GW + x;
      if (grid[j] < Infinity) { const d = dx * dx + dz * dz; if (d < bd) { bd = d; best = j; } }
    }
    if (best >= 0) return best;
  }
  return -1;
}

// A* over the grid; returns world waypoints (string-pulled), or null.
function findPath(grid, sx, sz, tx, tz) {
  let s = nearestOpen(grid, cellOf(sx, sz)), t = nearestOpen(grid, cellOf(tx, tz), 12);
  if (s < 0 || t < 0) return null;
  if (s === t) return [{ x: tx, z: tz }];
  const gen = ++_genN;
  _hN = 0;
  const txc = t % GW, tzc = Math.floor(t / GW);
  const h = i => { const dx = Math.abs(i % GW - txc), dz = Math.abs(Math.floor(i / GW) - tzc); return (dx + dz - .586 * Math.min(dx, dz)); };
  _g[s] = 0; _gen[s] = gen; _came[s] = -1; hPush(s, h(s));
  let found = false, iter = 0;
  while (_hN > 0 && iter++ < 9000) {
    const c = hPop();
    if (_closed[c] === gen) continue;
    _closed[c] = gen;
    if (c === t) { found = true; break; }
    const cx = c % GW, cz = Math.floor(c / GW), gc = _g[c];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const nx = cx + dx, nz = cz + dz;
      if (nx < 0 || nz < 0 || nx >= GW || nz >= GD) continue;
      const n = nz * GW + nx;
      const cost = grid[n];
      if (cost === Infinity || _closed[n] === gen) continue;
      if (dx && dz && (grid[cz * GW + nx] === Infinity || grid[nz * GW + cx] === Infinity)) continue;  // no corner cutting
      const ng = gc + (dx && dz ? 1.4142 : 1) * cost;
      if (_gen[n] !== gen || ng < _g[n]) { _gen[n] = gen; _g[n] = ng; _came[n] = c; hPush(n, ng + h(n)); }
    }
  }
  if (!found) return null;
  const cells = [];
  for (let c = t; c !== -1; c = _came[c]) cells.push(c);
  cells.reverse();
  // string pulling over cheap ground
  const pts = [];
  let a = 0;
  while (a < cells.length - 1) {
    let b = a + 1;
    for (let k = cells.length - 1; k > a + 1; k--) if (lineCheap(grid, cells[a], cells[k])) { b = k; break; }
    pts.push({ x: cellX(cells[b]), z: cellZ(cells[b]) });
    a = b;
  }
  if (pts.length) { pts[pts.length - 1] = grid[cellOf(tx, tz)] < Infinity ? { x: tx, z: tz } : pts[pts.length - 1]; }
  return pts;
}
function lineCheap(grid, a, b) {
  const ax = cellX(a), az = cellZ(a), bx = cellX(b), bz = cellZ(b);
  const n = Math.ceil(dist(ax, az, bx, bz) / (CELL * .5));
  for (let i = 1; i < n; i++) {
    const c = grid[cellOf(ax + (bx - ax) * i / n, az + (bz - az) * i / n)];
    if (c > 2.5) return false;
  }
  return true;
}
function pathLen(p, x, z) {
  let l = 0, px = x, pz = z;
  for (const q of p) { l += dist(px, pz, q.x, q.z); px = q.x; pz = q.z; }
  return l;
}
// The point `along` metres down a path.
function alongPath(p, x, z, along) {
  let px = x, pz = z;
  for (const q of p) {
    const l = dist(px, pz, q.x, q.z);
    if (l >= along) return { x: px + (q.x - px) * along / l, z: pz + (q.z - pz) * along / l };
    along -= l; px = q.x; pz = q.z;
  }
  return { x: px, z: pz };
}

// ---------- cover points ----------
function buildCoverPoints(G) {
  const old = new Map();
  for (const c of G.cpts || []) if (c.occ) old.set(Math.round(c.x * 10) + ',' + Math.round(c.z * 10), c.occ);
  const pts = [];
  const ok = (x, z) => {
    if (x < 1.5 || x > W - 1.5 || z < 1.5 || z > D - 4) return false;
    if (G.gridInf[cellOf(x, z)] === Infinity) return false;
    for (const o of G.obs) if (o.alive && (o.def.solid || o.def.slows) && inRect(o, x, z, .4)) return false;
    return true;
  };
  const add = (x, z, o) => { if (ok(x, z)) pts.push({ x, z, o, occ: null }); };
  for (const o of G.obs) {
    if (!o.alive || !o.def.cover) continue;
    if (o.def.cover === 'trench') {
      const along = o.w > o.d;
      const len = along ? o.w : o.d;
      for (let s = 1.8; s <= len - 1.8 + .01; s += 2.6) along ? add(o.x0 + s, o.z, o) : add(o.x, o.z0 + s, o);
      continue;
    }
    const off = 1.1;
    for (let s = 1; s < o.w; s += 2.6) { add(o.x0 + s, o.z1 + off, o); add(o.x0 + s, o.z0 - off, o); }
    for (let s = 1; s < o.d; s += 2.6) { add(o.x1 + off, o.z0 + s, o); add(o.x0 - off, o.z0 + s, o); }
    if (o.w < 2.8) { add(o.x, o.z1 + off, o); add(o.x, o.z0 - off, o); }
  }
  for (const c of G.craters) { add(c.x, c.z, null); add(c.x - c.r * .45, c.z, null); add(c.x + c.r * .45, c.z, null); }
  // de-duplicate close points
  const out = [];
  for (const p of pts) if (!out.some(q => Math.abs(q.x - p.x) < 1.2 && Math.abs(q.z - p.z) < 1.2)) out.push(p);
  for (const p of out) { const k = old.get(Math.round(p.x * 10) + ',' + Math.round(p.z * 10)); if (k) p.occ = k; }
  G.cpts = out;
  // the men holding a point that went away keep standing where they are; their claim is dropped
  for (const u of G.units) if (u.cp && !out.includes(u.cp)) u.cp = null;
}

// How exposed a spot is to a set of threats: 0 = safe from all, 1 = in the open in front of all.
function exposure(G, x, z, threats) {
  let e = 0, n = 0;
  for (const t of threats) {
    const d = dist(x, z, t.x, t.z);
    if (d > 75) continue;
    n++;
    if (losBlocked(G, t.x, t.z, x, z, t.o, null)) { e += .05; continue; }
    const c = coverAt(G, x, z, t.x, t.z);
    e += c === 2 ? .15 : c === 1 ? .42 : 1;
  }
  return n ? e / n : 0;
}
