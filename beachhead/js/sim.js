'use strict';
// Beachhead: the battle simulation. Nothing here draws: the renderer reads G and drains G.fx.
// Team 0 attacks from the beach (south, large z). Team 1 holds the strongpoint (north, small z).

let G = null;

function newBattle(opts) {
  G = {
    t: 0, over: false, result: null, paused: false,
    attackerAI: !!opts.attackerAI, label: opts.label || 'Assault',
    nextId: 1, obs: [], units: [], squads: [], proj: [], grenades: [], smokes: [], craters: [], mines: [], charges: [], timers: [],
    fx: [], msgs: [], marks: [],
    supply: SUPPLY.start, cd: { smoke: 0, barrage: 0 }, lane: 1, sel: null,
    stats: { sent: 0, lost: 0, killed: 0, structs: 0, spent: 0 },
    hq: null, cmdT: 1, reinfT: 60, panzerDue: null, panzerAt: null, visT: 0,
    seen: [new Set(), new Set()], dirty: true, cpts: [],
    names: NAMES_A.slice().sort(() => Math.random() - .5), nameI: 0,
    ai: { t: 2, lane: 1, laneT: 0, qi: 0 },
  };
  for (const it of TERRAIN) G.obs.push(makeObstacle(G, it, 0));
  for (const [x, z] of START_CRATERS) G.craters.push({ x, z, r: 2.4, fresh: 0 });
  for (const it of opts.layout) addLayoutItem(it);
  buildGrids(G); buildCoverPoints(G); G.dirty = false;
  for (const o of G.obs) if (o.team === 1) spawnCrew(o);
  // the first wave lands for free
  const s1 = deploy('rifle', 1, true), s2 = deploy('mg', 1, true);
  if (opts.attackerAI) G.ai.lane = randi(0, 2);
  else {
    // the player's first wave digs in at the dunes and waits for orders
    s1.mode = 'hold'; s1.rally = { x: LANES[1].x - 4, z: 160 };
    s2.mode = 'hold'; s2.rally = { x: LANES[1].x + 5, z: 163 };
  }
  return G;
}

function addLayoutItem(it) {
  const s = STRUCT[it.t];
  if (!s) return;
  if (s.mines) {
    const fp = footprint(it.t, it.r);
    const pts = [];
    for (let k = 0; k < 60 && pts.length < s.mines; k++) {
      const x = it.x + rand(-fp.w / 2 + .8, fp.w / 2 - .8), z = it.z + rand(-fp.d / 2 + .8, fp.d / 2 - .8);
      if (pts.every(p => dist(p.x, p.z, x, z) > 2.6)) pts.push({ x, z });
    }
    for (const p of pts) G.mines.push({ id: G.nextId++, x: p.x, z: p.z, alive: true, seen: false });
    return;
  }
  if (s.reserve) {
    const sq = newSquad(1, 'reserve', 1);
    sq.mode = 'reserve'; sq.home = { x: it.x, z: it.z };
    for (let i = 0; i < 4; i++) spawnMan(1, i ? 'grenadier' : 'grenadier', it.x + rand(-3, 3), it.z + rand(-2, 2), sq);
    return;
  }
  if (s.panzer) { G.panzerDue = 150; G.panzerAt = { x: it.x, z: Math.max(3, it.z) }; return; }
  const o = makeObstacle(G, it, 1);
  G.obs.push(o);
  if (it.t === 'hq') G.hq = o;
}

function spawnCrew(o) {
  const s = o.def;
  if (!s.crew) return;
  const n = s.crew.length;
  s.crew.forEach((role, i) => {
    let x = o.x, z = o.z;
    if (s.cover === 'trench') {
      const along = o.w > o.d, len = (along ? o.w : o.d) - 3;
      const k = n > 1 ? -len / 2 + len * i / (n - 1) : 0;
      x = along ? o.x + k : o.x; z = along ? o.z : o.z + k;
    } else if (s.solid) { x = o.x + (i - (n - 1) / 2) * 1.6; z = o.z0 - 1.2; }   // behind the gun
    else { x = o.x + (i - (n - 1) / 2) * 1.8; z = o.z + (i ? -.8 : .4); }
    const u = spawnMan(1, role, x, z, null);
    u.emp = o; u.post = { x, z }; o.crew.push(u);
    const cp = nearestCP(x, z, 1.6);
    if (cp && !cp.occ) { cp.occ = u.id; u.cp = cp; }
  });
}

function nextName() { return G.names[G.nameI++ % G.names.length]; }

function newSquad(team, key, lane) {
  const def = DEPLOY[key] || null;
  const s = {
    id: G.nextId++, team, key, def, members: [], lane, laneX: LANES[lane].x, mode: 'advance', rally: null, focus: null,
    think: rand(.1, .6), movePair: 0, boundT: 0, pinnedT: 0, goal: null, route: null, routeT: 0, home: null,
    standoff: def ? def.standoff : 18, waypoint: null, quietT: 0, dead: false, tag: '',
  };
  G.squads.push(s);
  return s;
}

function spawnMan(team, role, x, z, squad) {
  const r = ROLES[role];
  const u = {
    id: G.nextId++, kind: 'man', team, role, x, z, face: team ? 0 : Math.PI,
    hp: r.hp, max: r.hp, wk: r.weapon, w: r.weapon ? WEAPONS[r.weapon] : null,
    grenades: r.grenades || 0, satchel: r.satchel || 0, speed: r.speed * rand(.95, 1.05),
    squad, path: null, pi: 0, dest: null, pathT: 0,
    sup: 0, cd: rand(.4, 1.6), burst: 0, bt: 0, target: null, scan: rand(0, .5), setup: 0,
    state: 'ok', downT: 0, deadT: 0, cp: null, exposedT: 0, gcd: rand(4, 8), job: null, jobT: 0, jobScan: rand(0, .6),
    emp: null, post: null, postT: rand(0, 1), fallback: false, firedT: 9, hitT: 9, kills: 0, anim: Math.random() * 6,
    name: team === 0 ? nextName() : '', dodge: 0,
  };
  G.units.push(u);
  if (squad) squad.members.push(u);
  return u;
}

function spawnTank(team, type, x, z, squad) {
  const v = VEHICLES[type];
  const u = {
    id: G.nextId++, kind: 'tank', type, team, role: 'tank', x, z, face: team ? 0 : Math.PI, turret: team ? 0 : Math.PI,
    hp: v.hp, max: v.hp, speed: v.speed, w: WEAPONS[v.gun], wk: v.gun, w2: WEAPONS[v.mg],
    squad, path: null, pi: 0, dest: null, pathT: 0, sup: 0,
    cd: rand(1, 2), target: null, scan: 0, cd2: rand(.5, 1.5), burst2: 0, bt2: 0, target2: null,
    state: 'ok', deadT: 0, firedT: 9, hitT: 9, kills: 0, anim: 0, setup: 9, name: type === 'sherman' ? 'Sherman' : 'Panzer',
    emp: null,
  };
  G.units.push(u);
  if (squad) squad.members.push(u);
  return u;
}

// ---------- player / AI actions ----------
function deploy(key, lane, free) {
  const d = DEPLOY[key];
  if (!d || G.over) return null;
  if (!free) {
    if (G.supply < d.cost) return null;
    G.supply -= d.cost; G.stats.spent += d.cost;
  }
  const lx = LANES[lane].x;
  const s = newSquad(0, key, lane);
  const bx = clamp(lx + rand(-5, 5), 8, W - 8), bz = DEPLOY_Z + rand(2, 6);
  if (d.vehicle) spawnTank(0, d.vehicle, bx, bz + 2, s);
  else d.men.forEach((role, i) => spawnMan(0, role, bx + (i - (d.men.length - 1) / 2) * 2.2, bz + rand(-1, 1), s));
  G.stats.sent += s.members.length;
  G.fx.push({ type: 'land', x: bx, z: bz, vehicle: !!d.vehicle });
  s.think = .3;
  return s;
}

function canSupport(key) { const s = SUPPORT[key]; return !G.over && G.supply >= s.cost && G.cd[key] <= 0; }
function callSupport(key, x, z) {
  if (!canSupport(key)) return false;
  const s = SUPPORT[key];
  G.supply -= s.cost; G.stats.spent += s.cost; G.cd[key] = s.cd;
  if (key === 'smoke') {
    for (let i = 0; i < 3; i++) {
      const px = x + rand(-4, 4), pz = z + rand(-4, 4);
      G.timers.push({ t: 1.2 + i * .35, f: () => { G.smokes.push({ x: px, z: pz, r: s.radius * rand(.75, .95), t: 0, life: s.dur }); G.fx.push({ type: 'smokeshell', x: px, z: pz }); } });
    }
  } else {
    for (let i = 0; i < s.shells; i++) {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * s.radius;
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      G.timers.push({ t: 2 + i * .42 + rand(0, .2), f: () => { G.fx.push({ type: 'whistle', x: px, z: pz }); explode(px, pz, 330, 6.5, 'he', 0, null); } });
    }
  }
  G.fx.push({ type: 'support', key, x, z });
  G.marks.push({ kind: key, x, z, r: s.radius, t: 0, life: key === 'smoke' ? 2.4 : 2 + s.shells * .45 + .5 });
  return true;
}

function orderSquad(s, kind, x, z) {
  if (!s || s.dead) return;
  if (kind === 'advance') { s.mode = 'advance'; s.rally = null; s.boundT = 0; }
  else if (kind === 'hold') { const c = squadCenter(s); s.mode = 'hold'; s.rally = { x: c.x, z: c.z }; s.boundT = 0; }
  else if (kind === 'move') { s.mode = 'hold'; s.rally = { x, z }; s.boundT = 0; s.forceMove = true; }
  else if (kind === 'retreat') { const c = squadCenter(s); s.mode = 'retreat'; s.rally = { x: c.x, z: Math.min(D - 12, c.z + 30) }; s.boundT = 0; s.forceMove = true; }
  s.think = 0;
}
function focusSquad(s, target) { if (s && !s.dead) { s.focus = target; s.mode = s.mode === 'retreat' ? 'advance' : s.mode; s.think = 0; } }

// ---------- helpers ----------
const aliveMen = s => s.members.filter(u => u.state === 'ok');
function squadCenter(s) {
  let x = 0, z = 0, n = 0;
  for (const u of s.members) if (u.state === 'ok') { x += u.x; z += u.z; n++; }
  if (!n) for (const u of s.members) if (u.state !== 'gone') { x += u.x; z += u.z; n++; }
  return n ? { x: x / n, z: z / n } : { x: 60, z: 100 };
}
function nearestCP(x, z, r) {
  let best = null, bd = r;
  for (const c of G.cpts) { const d = dist(x, z, c.x, c.z); if (d < bd) { bd = d; best = c; } }
  return best;
}
const isUnit = t => t && t.kind !== undefined;
function targetAlive(t) {
  if (!t) return false;
  return isUnit(t) ? t.state === 'ok' : t.alive && t.hp > 0;
}
function tpos(t) { return isUnit(t) ? t : { x: t.x, z: t.z }; }
function armedStruct(o) { return o.alive && o.team === 1 && (o.guns.length || (o.def.crew && o.crew.some(c => c.state === 'ok')) || o === G.hq); }

// Enemies a team knows about near a point: seen men and tanks, plus (for the attacker) the enemy's armed structures.
function knownThreats(team, x, z, r) {
  const out = [];
  const seen = G.seen[team];
  for (const u of G.units) {
    if (u.team === team || u.state !== 'ok' || !seen.has(u.id)) continue;
    if (dist(x, z, u.x, u.z) < r) out.push({ x: u.x, z: u.z, o: u.emp, u });
  }
  if (team === 0) for (const o of G.obs) {
    if (!o.alive || o.team !== 1 || !o.guns.length) continue;
    for (const g of o.guns) if (dist(x, z, g.x, g.z) < r) out.push({ x: g.x, z: g.z, o });
  }
  out.sort((a, b) => dist(x, z, a.x, a.z) - dist(x, z, b.x, b.z));
  return out.slice(0, 5);
}

function moveTo(u, x, z, force) {
  if (u.state !== 'ok') return false;
  if (!force && u.pathT > 0 && u.dest && dist(u.dest.x, u.dest.z, x, z) < 1) return true;
  const grid = u.kind === 'tank' ? G.gridTank : G.gridInf;
  const p = findPath(grid, u.x, u.z, x, z);
  u.pathT = .4;
  if (!p || !p.length) return false;
  u.path = p; u.pi = 0; u.dest = { x, z }; u.setup = 0;
  if (u.cp && dist(u.cp.x, u.cp.z, x, z) > .5) { u.cp.occ = null; u.cp = null; }
  return true;
}
function claimCP(u, cp) {
  if (u.cp && u.cp !== cp) u.cp.occ = null;
  u.cp = cp; if (cp) cp.occ = u.id;
}

// ---------- damage ----------
function damage(u, amt, kind, src) {
  if (u.state === 'dead' || u.state === 'gone') return;
  const cls = u.kind === 'tank' ? 'vehicle' : 'man';
  amt *= DMG_MULT[cls][kind] ?? 1;
  if (amt <= 0) return;
  if (u.state === 'down') { if (amt > 45) kill(u, src); return; }
  u.hp -= amt; u.hitT = 0; u.lastHit = src || null;
  if (u.hp > 0) return;
  if (u.kind === 'man' && u.team === 0 && kind !== 'satchel' && kind !== 'mine' && u.hp > -60) {
    u.state = 'down'; u.hp = 0; u.downT = 28; u.path = null;
    if (u.cp) { u.cp.occ = null; u.cp = null; }
    G.fx.push({ type: 'down', u });
    return;
  }
  kill(u, src);
}
function kill(u, src) {
  if (u.state === 'dead' || u.state === 'gone') return;
  u.state = 'dead'; u.deadT = 0; u.path = null; u.hp = 0;
  if (u.cp) { u.cp.occ = null; u.cp = null; }
  if (u.team === 0) G.stats.lost++; else G.stats.killed++;
  if (src && src.kills !== undefined) src.kills++;
  G.fx.push({ type: u.kind === 'tank' ? 'tankdead' : 'die', u });
  if (u.kind === 'tank') explode(u.x, u.z, 60, 4, 'he', -1, null, true);
  if (G.sel && G.sel.members && !G.sel.members.some(m => m.state === 'ok' || m.state === 'down')) G.sel = null;
}
function damageStruct(o, amt, kind, src) {
  if (!o.alive || o.maxHp <= 0) return;
  const mult = DMG_MULT[o.def.armor][kind] ?? 1;
  amt *= mult;
  if (amt <= 0) return;
  o.hp -= amt; o.flash = 1; o.dmgT = 0;
  if (o.hp <= 0) destroyStruct(o, src);
}
function destroyStruct(o, src) {
  o.alive = false; o.hp = 0; G.dirty = true;
  G.fx.push({ type: 'structdead', o });
  if (o.team === 1 && (o.guns.length || o.def.crew || o === G.hq)) {
    G.stats.structs++;
    say(o.def.name + ' destroyed', 'good');
  }
  for (const c of o.crew) if (c.state === 'ok' && c.emp === o) {
    c.emp = null;
    if (c.wk === 'pak' || c.wk === 'mortar') { c.wk = 'rifle'; c.w = WEAPONS.rifle; }
    c.hp = Math.min(c.hp, c.max * .5);
  }
  if (o === G.hq) endBattle('win');
}
function say(text, kind) {
  if (G.lastSay && G.lastSay.text === text && G.t - G.lastSay.t < 5) return;
  G.lastSay = { text, t: G.t };
  G.msgs.push({ text, kind: kind || '', t: G.t });
}

function explode(x, z, dmg, radius, kind, team, src, noCrater) {
  G.fx.push({ type: 'boom', x, z, r: radius, kind });
  for (const u of G.units) {
    if (u.state === 'dead' || u.state === 'gone') continue;
    const d = dist(x, z, u.x, u.z);
    if (d < radius) {
      let f = 1 - d / radius;
      if (u.kind === 'man' && u.state === 'ok') {
        const c = coverAt(G, u.x, u.z, x, z);   // being behind something takes the edge off
        if (c && d > 1.5) f *= c === 2 ? .35 : .6;
      }
      damage(u, dmg * Math.pow(f, .8), kind, src);
    }
    if (u.kind === 'man' && d < radius * 1.9) u.sup = Math.min(1, u.sup + .55 * (1 - d / (radius * 1.9)));
  }
  for (const o of G.obs) {
    if (!o.alive) continue;
    const rd = rectDist(o, x, z);
    if (rd >= radius) continue;
    if (o.def.slows && rd < radius * .75 && kind !== 'bullet') { destroyStruct(o, src); continue; }
    damageStruct(o, dmg * (1 - rd / radius * .7), kind, src);
    if (o.guns.length) o.sup = Math.min(1, o.sup + .5);
  }
  for (const m of G.mines) if (m.alive && dist(x, z, m.x, m.z) < radius * .6 && kind !== 'mine') {
    m.alive = false; G.dirty = true;
    G.timers.push({ t: .15, f: () => explode(m.x, m.z, 450, 3.5, 'mine', 1, null) });
  }
  if (!noCrater && radius >= 4 && (kind === 'he' || kind === 'satchel' || kind === 'mine') && z < D - 6) {
    let inside = false;
    for (const o of G.obs) if (o.alive && inRect(o, x, z, 1)) { inside = true; break; }
    const near = G.craters.some(c => dist(c.x, c.z, x, z) < c.r + 1.2);
    if (!inside && !near && Math.random() < .75) {
      G.craters.push({ x, z, r: Math.min(2.8, radius * .42), fresh: 1 });
      G.dirty = true;
      if (G.craters.length > 90) G.craters.shift();
    }
  }
}

// ---------- visibility ----------
function sightOf(u) { return u.kind === 'tank' ? 55 : u.team === 0 ? 58 : 62; }
function computeVisibility() {
  for (let team = 0; team < 2; team++) {
    const set = G.seen[team]; set.clear();
    const viewers = [];
    for (const u of G.units) if (u.team === team && u.state === 'ok') viewers.push({ x: u.x, z: u.z, r: sightOf(u), o: u.emp, high: false });
    if (team === 1) for (const o of G.obs) if (o.alive && o.team === 1) {
      if (o.def.sight) viewers.push({ x: o.x, z: o.z, r: 100, o, high: true });
      else if (o.guns.length) for (const g of o.guns) viewers.push({ x: g.x, z: g.z, r: 64, o, high: false });
    }
    for (const t of G.units) {
      if (t.team === team || t.state !== 'ok') continue;
      for (const v of viewers) {
        const d = dist(v.x, v.z, t.x, t.z);
        if (d > v.r) continue;
        if (v.high ? !smokeBlocks(v.x, v.z, t.x, t.z) : !losBlocked(G, v.x, v.z, t.x, t.z, v.o, t.emp)) { set.add(t.id); break; }
      }
    }
  }
}
function smokeBlocks(ax, az, bx, bz) {
  for (const s of G.smokes) if (s.t > 1.5 && segPointDist(ax, az, bx, bz, s.x, s.z) < s.r * .85) return true;
  return false;
}

// ---------- targeting ----------
function candidates(team) {
  const out = [];
  for (const u of G.units) if (u.team !== team && u.state === 'ok') out.push(u);
  if (team === 0) for (const o of G.obs) if (o.team === 1 && o.alive && o.maxHp > 0 && !o.def.slows && o.t !== 'hedgehog' && o.t !== 'sandbags' && o.t !== 'wall') out.push(o);
  return out;
}

// Choose what a shooter (man, tank gun, structure gun) at x,z fires at.
function pickTarget(sh, x, z, w, opts) {
  const team = sh.team, focus = sh.squad && sh.squad.focus;
  const list = [];
  for (const c of G.candidates[team]) {
    const cu = isUnit(c);
    const cx = c.x, cz = c.z;
    const d = cu ? dist(x, z, cx, cz) : Math.max(0, rectDist(c, x, z));
    if (d > w.range || (w.min && d < w.min)) continue;
    if (opts && opts.arc && cz < z - 2) continue;   // structure guns face south
    let sc = d / w.range;
    if (cu) {
      if (c.kind === 'tank') {
        if (w.kind === 'bullet' || (w.kind === 'he' && !w.indirect && sh.kind !== 'tank')) continue;
        if (w.kind === 'at') sc -= 2; else if (w.indirect) sc += .4; else sc -= .6;
      } else {
        if (w.vsVehicle) continue;
        if (w.kind === 'at') sc += .8;
        if (w.indirect || (w.kind === 'he')) { let n = 0; for (const o of G.units) if (o.team !== team && o.state === 'ok' && o.kind === 'man' && dist(o.x, o.z, cx, cz) < 5) n++; sc -= n * .3; if (n < 2) sc += .4; }
        if (w.kind === 'bullet') { sc += coverAt(G, cx, cz, x, z) * .25 - (1 - c.hp / c.max) * .2; if (sh.attackedBy === c.id) sc -= .3; }
        if (c.emp && c.emp.alive && (c.wk === 'pak' || c.wk === 'mg42' || c.wk === 'mortar') && w.kind !== 'bullet') sc -= .3;
      }
      if (w.indirect && !G.seen[team].has(c.id)) continue;
    } else {
      if (w.vsVehicle) continue;
      if (w.kind === 'bullet') { if (!c.guns.length) continue; sc += .5 - c.sup * .4; }
      else {
        const v = c === G.hq ? .3 : c.t === 'pak' ? -.9 : c.t === 'bunker' ? -.6 : c.t === 'nest' || c.t === 'mortarpit' ? -.4 : c.t === 'tower' ? -.2 : .5;
        sc += v;
        if (c.t === 'trench' || c.maxHp <= 0) continue;
      }
    }
    if (c === focus) sc -= 5;
    list.push({ c, sc, d });
  }
  list.sort((a, b) => a.sc - b.sc);
  let checks = 0;
  for (const it of list) {
    const c = it.c;
    if (w.indirect) return c;
    if (++checks > 6) break;
    const cu = isUnit(c);
    if (opts && opts.high) { if (!smokeBlocks(x, z, c.x, c.z)) return c; continue; }
    if (!losBlocked(G, x, z, c.x, c.z, opts && opts.skip, cu ? c.emp : c)) return c;
  }
  return null;
}

// One bullet, rocket or shell from a shooter. high: a tower rifleman (ignores half cover).
function fire(sh, x, z, w, wk, t, high) {
  const cu = isUnit(t);
  const d = dist(x, z, t.x, t.z);
  sh.firedT = 0;
  let p = w.acc - d / w.range * .36;
  let cov = 0;
  if (cu && t.kind === 'man') {
    cov = coverAt(G, t.x, t.z, x, z);
    if (high && cov === 1) cov = 0;
    p -= [0, .26, .44][cov];
    if (t.path) p -= .06;
  }
  if (cu && t.kind === 'tank') { p += .1; if (t.path) p -= .1; }
  else if (cu && w.kind !== 'bullet') p -= .15;      // a gun laid on one man is a poor bet
  if (sh.team === 1) p -= .07;
  if (!cu) p = .88;
  if (sh.path) p -= .15;
  p -= (sh.sup || 0) * .28;
  if (high) p += .06;
  p = clamp(p, .05, .95);
  const hit = Math.random() < p;
  const ty = cu ? (t.kind === 'tank' ? 1.6 : t.state === 'ok' && (t.cp || t.emp) ? .9 : 1.4) : Math.min(2, (t.def.h || 1) * .6);
  if (w.kind === 'bullet') {
    let ex = t.x, ez = t.z;
    if (!hit) { const a = Math.random() * 6.283; ex += Math.cos(a) * rand(.8, 2.2); ez += Math.sin(a) * rand(.8, 2.2); }
    G.fx.push({ type: 'shot', team: sh.team, wk, x1: x, z1: z, y1: high ? 7 : sh.kind === 'tank' ? 2.2 : 1.3, x2: ex, z2: ez, y2: ty, hit });
    if (cu) {
      if (hit) damage(t, rand(w.dmg[0], w.dmg[1]), 'bullet', sh);
      t.sup = Math.min(1, t.sup + w.sup * (t.kind === 'tank' ? 0 : 1));
      if (sh.id) t.attackedBy = sh.id;
      for (const o of G.units) if (o !== t && o.team === t.team && o.kind === 'man' && o.state === 'ok' && Math.abs(o.x - ex) < 3 && Math.abs(o.z - ez) < 3) o.sup = Math.min(1, o.sup + w.sup * .5);
    } else {
      if (hit) damageStruct(t, rand(w.dmg[0], w.dmg[1]), 'bullet', sh);
      t.sup = Math.min(1, t.sup + w.sup * 1.2);
    }
    return;
  }
  // rockets and shells fly
  let ex = t.x, ez = t.z;
  if (!hit) { const a = Math.random() * 6.283, r = rand(2, 5); ex += Math.cos(a) * r; ez += Math.sin(a) * r; }
  G.proj.push({ team: sh.team, src: sh, wk, w, x, z, y: sh.kind === 'tank' ? 2.3 : 1.4, y0: sh.kind === 'tank' ? 2.3 : 1.4, sx: x, sz: z, tx: ex, tz: ez, ty: hit ? ty : 0, t: 0, dur: Math.max(.08, d / w.speed), target: hit ? t : null });
  G.fx.push({ type: 'launch', team: sh.team, wk, x, z, tx: ex, tz: ez });
}
function fireIndirect(sh, w, wk, t) {
  const d = dist(sh.x, sh.z, t.x, t.z);
  const sc = w.scatter * (.4 + d / w.range);
  const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * sc;
  const tx = t.x + Math.cos(a) * r, tz = t.z + Math.sin(a) * r;
  G.proj.push({ team: sh.team, src: sh, wk, w, x: sh.x, z: sh.z, y: 1, sx: sh.x, sz: sh.z, tx, tz, ty: 0, t: 0, dur: w.flight, arc: true, target: null });
  G.fx.push({ type: 'launch', team: sh.team, wk, x: sh.x, z: sh.z, tx, tz });
  sh.firedT = 0;
}

function updateProjectiles(dt) {
  for (let i = G.proj.length - 1; i >= 0; i--) {
    const p = G.proj[i];
    p.t += dt;
    const k = Math.min(1, p.t / p.dur);
    p.x = p.sx + (p.tx - p.sx) * k; p.z = p.sz + (p.tz - p.sz) * k;
    p.y = p.arc ? 1 + Math.sin(k * Math.PI) * 28 * (1 - k * .03) : p.y0 + (p.ty - p.y0) * k;
    if (k < 1) continue;
    G.proj.splice(i, 1);
    const w = p.w;
    const dmg = rand(w.dmg[0], w.dmg[1]);
    if (p.target) {
      if (isUnit(p.target)) damage(p.target, dmg, w.kind, p.src);
      else damageStruct(p.target, dmg * (w.kind === 'he' ? 1.1 : 1), w.kind, p.src);
      explode(p.tx, p.tz, dmg * .35, w.splash, w.kind === 'at' ? 'he' : w.kind, p.team, p.src, w.kind === 'at');
    } else explode(p.tx, p.tz, dmg * .6, w.splash, 'he', p.team, p.src, w.kind === 'at');
  }
}

// ---------- grenades and charges ----------
function tryGrenade(u) {
  if (u.grenades <= 0 || u.gcd > 0 || u.path || u.sup > .7 || u.state !== 'ok') return;
  u.gcd = 1.2;
  let best = null, bv = 1.4;
  for (const t of G.units) {
    if (t.team === u.team || t.state !== 'ok' || t.kind !== 'man') continue;
    const d = dist(u.x, u.z, t.x, t.z);
    if (d < 7 || d > 24 || !G.seen[u.team].has(t.id)) continue;
    let v = 0;
    for (const o of G.units) if (o.team === t.team && o.state === 'ok' && o.kind === 'man' && dist(o.x, o.z, t.x, t.z) < 4.2) v++;
    if (coverAt(G, t.x, t.z, u.x, u.z) > 0) v += .8;
    if (t.emp && t.emp.alive) v += 1;
    if (v > bv) { bv = v; best = { x: t.x, z: t.z }; }
  }
  if (!best && u.team === 0) for (const o of G.obs) {
    if (!o.alive || o.team !== 1 || !(o.guns.length || o.def.crew)) continue;
    const d = rectDist(o, u.x, u.z);
    if (d > 7 && d < 20) { best = { x: clamp(u.x, o.x0, o.x1), z: o.z1 - .3 }; break; }
  }
  if (!best) return;
  const d = dist(u.x, u.z, best.x, best.z);
  const a = Math.random() * 6.283, r = Math.random() * d * .1;
  const g = { team: u.team, src: u, sx: u.x, sz: u.z, tx: best.x + Math.cos(a) * r, tz: best.z + Math.sin(a) * r, t: 0, flight: .9 + d * .02, fuse: 1.3, x: u.x, z: u.z, y: 1.5, landed: false };
  G.grenades.push(g);
  u.grenades--; u.gcd = rand(7, 10); u.firedT = 0;
  G.fx.push({ type: 'throw', u });
}
function updateGrenades(dt) {
  for (let i = G.grenades.length - 1; i >= 0; i--) {
    const g = G.grenades[i];
    g.t += dt;
    if (!g.landed) {
      const k = Math.min(1, g.t / g.flight);
      g.x = g.sx + (g.tx - g.sx) * k; g.z = g.sz + (g.tz - g.sz) * k; g.y = 1.5 + Math.sin(k * Math.PI) * 5 - 1.5 * k;
      if (k >= 1) {
        g.landed = true; g.t = 0; g.y = .15;
        // men who see it land scramble out of the way
        for (const u of G.units) {
          if (u.kind !== 'man' || u.state !== 'ok' || u.emp && u.emp.alive && u.wk !== 'rifle') continue;
          const d = dist(u.x, u.z, g.x, g.z);
          if (d > 5.5 || u.sup > .8 || Math.random() > (u.team === 0 ? .8 : .6)) continue;
          const ax = (u.x - g.x) / (d || 1), az = (u.z - g.z) / (d || 1);
          const nx = clamp(g.x + (ax || rand(-1, 1)) * 7.5, 2, W - 2), nz = clamp(g.z + (az || rand(-1, 1)) * 7.5, 2, D - 2);
          if (moveTo(u, nx, nz, true)) { u.dodge = 2.5; G.fx.push({ type: 'dodge', u }); }
        }
      }
    } else if (g.t >= g.fuse) {
      G.grenades.splice(i, 1);
      explode(g.x, g.z, 125, 5, 'grenade', g.team, g.src, true);
    }
  }
  for (let i = G.charges.length - 1; i >= 0; i--) {
    const c = G.charges[i];
    c.t -= dt;
    if (c.t > 0) continue;
    G.charges.splice(i, 1);
    if (c.o.alive) damageStruct(c.o, 950, 'satchel', c.src);
    explode(c.x, c.z, 300, 5.5, 'satchel', 0, c.src);
  }
}

// ---------- movement ----------
function moveUnit(u, dt) {
  if (!u.path) return;
  const p = u.path[u.pi];
  let sp = u.speed;
  if (u.kind === 'man') {
    sp *= 1 - Math.min(.45, u.sup * .5);
    if (G.gridInf[cellOf(u.x, u.z)] >= 9 && G.gridInf[cellOf(u.x, u.z)] < 30) sp *= .3;
    if (u.dodge > 0) sp *= 1.4;
  }
  const dx = p.x - u.x, dz = p.z - u.z, d = Math.hypot(dx, dz);
  if (u.kind === 'tank') {
    const want = Math.atan2(dx, dz);
    let da = want - u.face; da = Math.atan2(Math.sin(da), Math.cos(da));
    const turn = 1.3 * dt;
    u.face += clamp(da, -turn, turn);
    if (Math.abs(da) > .7) return;
    sp *= Math.max(.2, Math.cos(da));
  } else if (d > .01) {
    const want = Math.atan2(dx, dz);
    let da = want - u.face; da = Math.atan2(Math.sin(da), Math.cos(da));
    u.face += clamp(da, -9 * dt, 9 * dt);
  }
  const s = sp * dt;
  if (d <= s + .02) {
    u.x = p.x; u.z = p.z; u.pi++;
    if (u.pi >= u.path.length) { u.path = null; u.dest = null; u.setup = 0; }
  } else { u.x += dx / d * s; u.z += dz / d * s; }
  u.anim += s * 2.4;
  if (u.kind === 'tank') {
    for (const o of G.obs) if (o.alive && inRect(o, u.x, u.z, 1.4)) {
      if (o.def.slows) destroyStruct(o, u);
      else if (o.t === 'sandbags' || o.t === 'nest' || o.t === 'mortarpit') damageStruct(o, 300 * dt, 'he', u);
    }
  }
}
function separate() {
  const men = G.units;
  for (let i = 0; i < men.length; i++) {
    const a = men[i];
    if (a.state !== 'ok') continue;
    for (let j = i + 1; j < men.length; j++) {
      const b = men[j];
      if (b.state !== 'ok') continue;
      const dx = b.x - a.x, dz = b.z - a.z;
      if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue;
      const rr = a.kind === 'tank' || b.kind === 'tank' ? (a.kind === b.kind ? 4.6 : 2.6) : .95;
      const d2 = dx * dx + dz * dz;
      if (d2 >= rr * rr || d2 < 1e-6) continue;
      const d = Math.sqrt(d2), push = (rr - d) * .5;
      const nx = dx / d, nz = dz / d;
      const wa = a.kind === 'tank' && b.kind !== 'tank' ? 0 : b.kind === 'tank' && a.kind !== 'tank' ? 2 : 1;
      const wb = 2 - wa;
      a.x -= nx * push * wa; a.z -= nz * push * wa;
      b.x += nx * push * wb; b.z += nz * push * wb;
    }
  }
  for (const u of men) {
    if (u.state === 'dead' || u.state === 'gone') continue;
    u.x = clamp(u.x, 1, W - 1); u.z = clamp(u.z, 1, D - 1);
    if (u.kind === 'man' && G.gridInf[cellOf(u.x, u.z)] === Infinity && !u.emp) {
      // pushed into something solid: step back out
      const c = nearestOpen(G.gridInf, cellOf(u.x, u.z), 4);
      if (c >= 0) { u.x += (cellX(c) - u.x) * .3; u.z += (cellZ(c) - u.z) * .3; }
    }
  }
}

// ---------- squads ----------
function pickGoal(s, c) {
  if (s.focus && targetAlive(s.focus)) return { x: s.focus.x, z: s.focus.z, t: s.focus };
  s.focus = null;
  const enemyTeam = 1 - s.team;
  const bandX = c.z > ENEMY_ZONE.z1 + 10 ? s.laneX : (s.laneX * .5 + c.x * .5);
  let best = null, bs = 1e9;
  const consider = (t, x, z) => {
    if (z > c.z + 10) return;
    const lane = Math.abs(x - bandX);
    const sc = (c.z - z) + (lane > LANE_HALF ? 40 + lane : lane * .4);
    if (sc < bs) { bs = sc; best = { x, z, t }; }
  };
  for (const o of G.obs) if (armedStruct(o)) consider(o, o.x, o.z1);
  for (const u of G.units) if (u.team === enemyTeam && u.state === 'ok' && !u.emp && G.seen[s.team].has(u.id)) consider(u, u.x, u.z);
  if (!best && G.hq && G.hq.alive) best = { x: G.hq.x, z: G.hq.z1, t: G.hq };
  return best;
}

function standoffFor(s, goal) {
  let so = s.standoff;
  const t = goal && goal.t;
  if (!t) return 2;
  const tu = isUnit(t);
  if (s.key === 'rifle' && !tu && t.def.armor === 'heavy') so = 26;          // rifles can only pin concrete
  if (s.key === 'rifle' && (tu ? t.sup > .5 : t.sup > .55 || (t.crew.length && t.crew.every(m => m.state !== 'ok' || m.sup > .5)))) so = 13;  // it's pinned: close in and grenade it
  if (s.key === 'engineer') so = 30;
  if (s.key === 'sherman' && !tu && t.t === 'pak') so = 45;
  if (s.team === 1) so = 16;
  return so;
}

function squadThink(s) {
  const men = s.members.filter(u => u.state === 'ok');
  if (!men.length) {
    if (!s.members.some(u => u.state === 'down')) { s.dead = true; if (G.sel === s) G.sel = null; }
    return;
  }
  const c = squadCenter(s);
  const fwd = s.team === 0 ? -1 : 1;
  const threats = knownThreats(s.team, c.x, c.z, 70);
  s.threats = threats;
  const avgSup = men.reduce((a, u) => a + u.sup, 0) / men.length;
  const pinned = avgSup > .6;
  s.pinned = pinned;
  s.pinnedT = pinned ? s.pinnedT + .8 : 0;
  if (s.focus && !targetAlive(s.focus)) s.focus = null;

  // tanks: drive to a firing spot short of the goal
  if (men[0].kind === 'tank') {
    const u = men[0];
    let goal = s.mode === 'hold' || s.mode === 'retreat' ? (s.rally ? { x: s.rally.x, z: s.rally.z, t: null } : null) : s.team === 1 ? s.goal : pickGoal(s, c);
    if (s.mode === 'retreat' && dist(u.x, u.z, s.rally.x, s.rally.z) < 4) { s.mode = 'hold'; }
    if (!goal) return;
    const so = s.mode === 'advance' ? standoffFor(s, goal) : 0;
    const d = dist(u.x, u.z, goal.x, goal.z);
    if (d > so + 4 && (!u.path || s.routeT <= 0)) {
      const route = findPath(G.gridTank, u.x, u.z, goal.x, goal.z);
      s.routeT = 3;
      if (route) { const len = pathLen(route, u.x, u.z); const p = alongPath(route, u.x, u.z, Math.max(0, len - so)); moveTo(u, p.x, p.z, true); }
      else s.blocked = true;
    } else if (d <= so && u.path && s.mode === 'advance') { u.path = null; }
    s.routeT -= .8;
    return;
  }

  // medics follow the squad with the most hurt men
  if (s.key === 'medic') {
    const m = men[0];
    if (m.job) return;
    let best = null, bv = 0;
    for (const o of G.squads) {
      if (o === s || o.team !== s.team || o.dead) continue;
      let v = 0; for (const u of o.members) v += u.state === 'down' ? 2 : u.state === 'ok' ? (1 - u.hp / u.max) : 0;
      const oc = squadCenter(o);
      v += .3 - dist(c.x, c.z, oc.x, oc.z) / 300;
      if (v > bv) { bv = v; best = oc; }
    }
    if (s.mode === 'hold' && s.rally) best = s.rally;
    if (best && dist(m.x, m.z, best.x, best.z) > 9 && !m.path) {
      const cp = bestCover(m, best.x, best.z - fwd * 4, 7, threats);
      if (cp) { moveTo(m, cp.x, cp.z); claimCP(m, cp); } else moveTo(m, best.x, best.z - fwd * 4);
    }
    return;
  }

  let goal, so;
  if (s.mode === 'hold' || s.mode === 'retreat') { goal = { x: s.rally.x, z: s.rally.z, t: null }; so = 0; }
  else if (s.team === 1) {
    if (s.mode === 'reserve' || s.mode === 'return') { goal = { x: s.home.x, z: s.home.z, t: null }; so = 0; }
    else { goal = s.waypoint || s.goal; so = s.waypoint ? 0 : standoffFor(s, s.goal); }
    if (!goal) return;
  } else {
    goal = pickGoal(s, c);
    if (!goal) return;
    so = standoffFor(s, goal);
  }
  s.goalPt = goal;
  const dGoal = dist(c.x, c.z, goal.x, goal.z);
  const movers = men.filter(u => u.path && !u.job);
  s.boundT -= .8;

  if (s.waypoint && dGoal < 6) { s.waypoint = null; s.boundT = 0; return; }
  if (s.mode === 'retreat' && dGoal < 5) { s.mode = 'hold'; s.forceMove = false; }
  if (s.mode === 'return' && dGoal < 6) s.mode = 'reserve';

  if (movers.length && s.boundT > 0) return;          // a bound is still running
  if (pinned && !s.forceMove && s.mode !== 'retreat') { shuffleCover(s, men, threats, 6); return; }

  if (dGoal <= so + 3) { s.forceMove = false; shuffleCover(s, men, threats, 8); return; }

  // next bound
  s.routeT -= .8;
  if (!s.route || s.routeT <= 0 || s.routeGoal !== goal.t) {
    s.route = findPath(G.gridInf, c.x, c.z, goal.x, goal.z);
    s.routeT = 4; s.routeGoal = goal.t;
  }
  if (!s.route) { shuffleCover(s, men, threats, 8); return; }
  const len = pathLen(s.route, c.x, c.z);
  const stepLen = Math.min(threats.length && !s.forceMove ? 17 : 26, Math.max(0, len - so));
  if (stepLen < 2) { shuffleCover(s, men, threats, 8); return; }
  const bp = alongPath(s.route, c.x, c.z, stepLen);
  s.route = null;    // recompute from the new spot next bound
  const free = men.filter(u => !u.job && !(u.emp && u.emp.alive));
  const both = !threats.length || free.length < 2 || s.forceMove || s.mode === 'retreat';
  const go = both ? free : free.filter((u, i) => i % 2 === s.movePair);
  s.movePair ^= 1;
  const taken = new Set();
  go.forEach((u, i) => {
    const cp = bestCover(u, bp.x, bp.z, 8, threats, taken);
    if (cp) { taken.add(cp); moveTo(u, cp.x, cp.z); claimCP(u, cp); }
    else {
      const a = (i - (go.length - 1) / 2) * 2.6;
      moveTo(u, clamp(bp.x + a, 2, W - 2), clamp(bp.z + rand(-1, 1), 2, D - 2));
      claimCP(u, null);
    }
  });
  s.boundT = both ? 9 : 6;
}

// Best free cover point within r of (x,z) for a man, against the given threats.
function bestCover(u, x, z, r, threats, taken) {
  let best = null, bs = 1e9;
  const fwdZ = u.team === 0 ? -1 : 1;
  for (const c of G.cpts) {
    if (Math.abs(c.x - x) > r || Math.abs(c.z - z) > r) continue;
    if (c.occ && c.occ !== u.id) continue;
    if (taken && taken.has(c)) continue;
    const d = dist(x, z, c.x, c.z);
    if (d > r) continue;
    const e = threats.length ? exposure(G, c.x, c.z, threats) : .3;
    const sc = e * 10 + d * .25 - (c.z - z) * fwdZ * .05;
    if (sc < bs) { bs = sc; best = c; }
  }
  return best;
}
// Men standing in the open for a while shift to nearby cover.
function shuffleCover(s, men, threats, r) {
  if (!threats.length) return;
  const taken = new Set();
  for (const u of men) {
    if (u.path || u.job || (u.emp && u.emp.alive)) continue;
    const e = exposure(G, u.x, u.z, threats.slice(0, 3));
    if (e < .5) { u.exposedT = 0; continue; }
    u.exposedT += .8;
    if (u.exposedT < 1.6) continue;
    const cp = bestCover(u, u.x, u.z, r, threats, taken);
    if (cp && exposure(G, cp.x, cp.z, threats.slice(0, 3)) < e - .2) { taken.add(cp); moveTo(u, cp.x, cp.z); claimCP(u, cp); u.exposedT = 0; }
  }
}

// ---------- per-man jobs ----------
function engineerJob(u, dt) {
  // spot mines around him
  for (const m of G.mines) if (m.alive && !m.seen && dist(u.x, u.z, m.x, m.z) < 9) { m.seen = true; G.dirty = true; G.fx.push({ type: 'mine', m }); say('Mines spotted', ''); }
  if (u.job) {
    const j = u.job;
    if ((j.o && !j.o.alive) || (j.m && !j.m.alive)) { u.job = null; return; }
    const near = j.o ? rectDist(j.o, u.x, u.z) < 2.4 : dist(u.x, u.z, j.m.x, j.m.z) < 2;
    if (!near) { if (!u.path) { if (!moveTo(u, j.x, j.z)) u.job = null; } j.tries = (j.tries || 0) + dt; if (j.tries > 25) u.job = null; return; }
    u.path = null; u.jobT += dt; u.working = true;
    const need = j.type === 'satchel' ? 2 : 2.6;
    if (u.jobT < need) return;
    u.working = false; u.jobT = 0;
    if (j.type === 'cut') { destroyStruct(j.o, u); say('Wire cut', 'good'); }
    else if (j.type === 'defuse') { j.m.alive = false; G.dirty = true; G.fx.push({ type: 'defused', m: j.m }); }
    else if (j.type === 'satchel') {
      u.satchel--;
      G.charges.push({ x: u.x, z: Math.max(j.o.z1 + .4, u.z - .5), o: j.o, t: 4.5, src: u });
      G.fx.push({ type: 'charge', x: u.x, z: u.z });
      say('Charge set', 'good');
      moveTo(u, clamp(u.x + rand(-4, 4), 2, W - 2), Math.min(D - 2, u.z + 14), true);
    }
    u.job = null;
    return;
  }
  u.jobScan -= dt;
  if (u.jobScan > 0 || u.sup > .75) return;
  u.jobScan = .7;
  const taken = j => G.units.some(o => o !== u && o.job && (o.job.o === j || o.job.m === j));
  // mines first, then wire ahead, then charges on concrete
  for (const m of G.mines) if (m.alive && m.seen && dist(u.x, u.z, m.x, m.z) < 26 && !taken(m)) {
    u.job = { type: 'defuse', m, x: m.x, z: m.z + 1.2 }; moveTo(u, u.job.x, u.job.z); return;
  }
  let best = null, bd = 1e9;
  for (const o of G.obs) {
    if (!o.alive || !o.def.slows || taken(o)) continue;
    if (o.z0 > u.z + 4 || o.z1 < u.z - 42 || Math.abs(clamp(u.x, o.x0, o.x1) - u.x) > 24) continue;
    const d = rectDist(o, u.x, u.z);
    if (d < bd) { bd = d; best = o; }
  }
  if (best) { u.job = { type: 'cut', o: best, x: clamp(u.x, best.x0 + .5, best.x1 - .5), z: best.z1 + .9 }; moveTo(u, u.job.x, u.job.z); return; }
  if (u.satchel > 0) {
    for (const o of G.obs) {
      if (!o.alive || o.team !== 1 || !(o.t === 'bunker' || o === G.hq || o.t === 'pak' || o.t === 'nest' || o.t === 'mortarpit' || o.t === 'tower')) continue;
      if (rectDist(o, u.x, u.z) > 42 || taken(o)) continue;
      const pinnedEnough = o.guns.length ? o.sup > .25 || G.smokes.some(sm => dist(sm.x, sm.z, o.x, o.z1) < sm.r + 4) : true;
      if (!pinnedEnough && u.hp < 60) continue;
      u.job = { type: 'satchel', o, x: clamp(u.x, o.x0 + .6, o.x1 - .6), z: o.z1 + 1 };
      moveTo(u, u.job.x, u.job.z); return;
    }
  }
}
function medicJob(u, dt) {
  if (u.job) {
    const t = u.job.t;
    if (t.state === 'dead' || t.state === 'gone' || (u.job.type === 'heal' && (t.state !== 'ok' || t.hp >= t.max * .9))) { u.job = null; return; }
    if (dist(u.x, u.z, t.x, t.z) > 1.8) { if (!u.path) moveTo(u, t.x, t.z + (u.team ? -1 : 1)); return; }
    u.path = null; u.working = true;
    if (u.job.type === 'revive') {
      u.jobT += dt;
      if (u.jobT >= 3) { t.state = 'ok'; t.hp = 45; t.sup = 0; u.job = null; u.jobT = 0; u.working = false; G.fx.push({ type: 'revive', u: t }); say(t.name + ' is back up', 'good'); }
    } else { t.hp = Math.min(t.max, t.hp + 14 * dt); if (t.hp >= t.max * .9) { u.job = null; u.working = false; } }
    return;
  }
  u.working = false;
  u.jobScan -= dt;
  if (u.jobScan > 0) return;
  u.jobScan = .5;
  let best = null, bs = 1e9;
  for (const t of G.units) {
    if (t.team !== u.team || t.kind !== 'man' || t === u) continue;
    if (G.units.some(o => o !== u && o.job && o.job.t === t)) continue;
    const d = dist(u.x, u.z, t.x, t.z);
    if (t.state === 'down' && d < 55) { const sc = d - 40; if (sc < bs) { bs = sc; best = { type: 'revive', t }; } }
    else if (t.state === 'ok' && t.hp < t.max * .65 && d < 24) { const sc = d; if (sc < bs) { bs = sc; best = { type: 'heal', t }; } }
  }
  if (best) { u.job = best; u.jobT = 0; moveTo(u, best.t.x, best.t.z + 1); }
}

// ---------- per-man update ----------
function manUpdate(u, dt) {
  if (u.state === 'down') { u.downT -= dt; if (u.downT <= 0) kill(u, null); return; }
  u.sup = Math.max(0, u.sup - .26 * dt);
  u.gcd -= dt; u.pathT -= dt; u.dodge -= dt; u.firedT += dt; u.hitT += dt;
  if (u.role === 'engineer') engineerJob(u, dt);
  else if (u.role === 'medic') medicJob(u, dt);
  if (u.team === 1 && !u.squad) defenderThink(u, dt);
  moveUnit(u, dt);
  if (!u.path) u.setup += dt;
  if (u.working) return;
  tryGrenade(u);
  weaponUpdate(u, dt);
}

function weaponUpdate(u, dt) {
  const w = u.w;
  if (!w) return;
  const empGun = u.emp && u.emp.alive && (u.wk === 'pak');
  if (u.wk === 'pak' && !(u.emp && u.emp.alive)) { u.wk = 'rifle'; u.w = WEAPONS.rifle; return; }
  const ox = empGun ? u.emp.x : u.x, oz = empGun ? u.emp.z : u.z;
  if (u.burst > 0) {
    u.bt -= dt;
    if (u.bt <= 0) {
      if (!targetAlive(u.target)) { u.burst = 0; return; }
      fire(u, ox, oz, w, u.wk, u.target, false);
      u.burst--; u.bt = w.burstGap || .1;
    }
    return;
  }
  u.cd -= dt; u.scan -= dt;
  if (u.scan <= 0) {
    u.scan = rand(.35, .6);
    u.target = pickTarget(u, ox, oz, w, { skip: u.emp });
  }
  const t = u.target;
  if (!t || !targetAlive(t)) { u.target = null; return; }
  const dx = t.x - ox, dz = t.z - oz;
  if (!u.path) { const want = Math.atan2(dx, dz); let da = want - u.face; da = Math.atan2(Math.sin(da), Math.cos(da)); u.face += clamp(da, -8 * dt, 8 * dt); }
  if (u.cd > 0) return;
  if (u.path && (w.setup || w.indirect || u.wk === 'bazooka')) return;
  if (w.setup && u.setup < w.setup) return;
  const supF = 1 + u.sup * 1.3;
  u.cd = rand(w.gap[0], w.gap[1]) * supF;
  if (u.sup > .65 && Math.random() < .5) return;     // pinned: keeps his head down half the time
  if (w.indirect) { fireIndirect(u, w, u.wk, t); return; }
  fire(u, ox, oz, w, u.wk, t, false);
  if (w.burst > 1) { u.burst = w.burst - 1; u.bt = w.burstGap; }
}

// A static defender (trench, nest, pak, pit crew, or a man who fell back).
function defenderThink(u, dt) {
  u.postT -= dt;
  if (u.postT > 0) return;
  u.postT = 1;
  if (u.emp && u.emp.alive && u.wk !== 'rifle') return;     // gun crews stay on the gun
  const threats = knownThreats(1, u.x, u.z, 45);
  if (!u.fallback && u.hp < u.max * .35) {
    let best = null, bd = 1e9;
    for (const c of G.cpts) {
      if (c.occ || c.z > u.z - 12 || c.z < 10) continue;
      const d = dist(u.x, u.z, c.x, c.z);
      if (d < bd && d < 45) { bd = d; best = c; }
    }
    if (best) { u.fallback = true; u.emp = null; moveTo(u, best.x, best.z, true); claimCP(u, best); u.post = { x: best.x, z: best.z }; return; }
  }
  if (threats.length && !u.path) {
    const e = exposure(G, u.x, u.z, threats.slice(0, 3));
    u.exposedT = e > .55 ? u.exposedT + 1 : 0;
    if (u.exposedT >= 3) {
      const cp = bestCover(u, u.x, u.z, 11, threats);
      if (cp && exposure(G, cp.x, cp.z, threats.slice(0, 3)) < e - .25) { moveTo(u, cp.x, cp.z); claimCP(u, cp); u.post = { x: cp.x, z: cp.z }; u.emp = null; u.exposedT = 0; return; }
    }
  }
  if (u.post && !u.path && dist(u.x, u.z, u.post.x, u.post.z) > 2) moveTo(u, u.post.x, u.post.z);
}

function tankUpdate(u, dt) {
  u.pathT -= dt; u.firedT += dt; u.hitT += dt;
  moveUnit(u, dt);
  // main gun
  u.cd -= dt; u.scan -= dt;
  if (u.scan <= 0) { u.scan = .5; u.target = pickTarget(u, u.x, u.z, u.w, null); }
  if (u.target && targetAlive(u.target)) {
    const want = Math.atan2(u.target.x - u.x, u.target.z - u.z);
    let da = want - u.turret; da = Math.atan2(Math.sin(da), Math.cos(da));
    u.turret += clamp(da, -1.6 * dt, 1.6 * dt);
    if (Math.abs(da) < .08 && u.cd <= 0) { u.cd = rand(u.w.gap[0], u.w.gap[1]); fire(u, u.x, u.z, u.w, u.wk, u.target, false); }
  } else { let da = u.face - u.turret; da = Math.atan2(Math.sin(da), Math.cos(da)); u.turret += clamp(da, -.8 * dt, .8 * dt); }
  // hull machine gun
  if (u.burst2 > 0) {
    u.bt2 -= dt;
    if (u.bt2 <= 0) { if (targetAlive(u.target2)) fire(u, u.x, u.z, u.w2, 'coax', u.target2, false); u.burst2--; u.bt2 = u.w2.burstGap; }
  } else {
    u.cd2 -= dt;
    if (u.cd2 <= 0) {
      u.cd2 = rand(u.w2.gap[0], u.w2.gap[1]);
      u.target2 = pickTarget({ team: u.team, squad: null, kind: 'tank' }, u.x, u.z, u.w2, null);
      if (u.target2 && isUnit(u.target2) && u.target2.kind === 'man') { fire(u, u.x, u.z, u.w2, 'coax', u.target2, false); u.burst2 = u.w2.burst - 1; u.bt2 = u.w2.burstGap; }
    }
  }
}

function structGuns(o, dt) {
  if (!o.alive || !o.guns.length) return;
  o.sup = Math.max(0, o.sup - .22 * dt);
  for (const g of o.guns) {
    const w = WEAPONS[g.w];
    if (g.burst > 0) {
      g.bt -= dt;
      if (g.bt <= 0) { if (targetAlive(g.target)) fire({ team: 1, sup: o.sup * .8, path: null, kind: 'struct', set firedT(v) { o.firedT = v; } }, g.x, g.z, w, g.w, g.target, g.high); g.burst--; g.bt = w.burstGap; }
      continue;
    }
    g.cd -= dt; g.scan -= dt;
    if (g.scan <= 0) { g.scan = .5; g.target = pickTarget({ team: 1, squad: null }, g.x, g.z, w, { arc: !g.high, skip: o, high: g.high }); }
    if (!g.target || !targetAlive(g.target) || g.cd > 0) continue;
    g.face = Math.atan2(g.target.x - g.x, g.target.z - g.z);
    g.cd = rand(w.gap[0], w.gap[1]) * (1 + o.sup * 1.6);
    if (o.sup > .6 && Math.random() < .55) continue;
    fire({ team: 1, sup: o.sup * .8, path: null, kind: 'struct', set firedT(v) { o.firedT = v; } }, g.x, g.z, w, g.w, g.target, g.high);
    if (w.burst > 1) { g.burst = w.burst - 1; g.bt = w.burstGap; }
  }
}

// ---------- the defender's commander ----------
function commanderThink() {
  const attackers = G.units.filter(u => u.team === 0 && u.state === 'ok');
  // reinforcements from the command bunker
  G.reinfT -= 2;
  const reserves = G.squads.filter(s => s.team === 1 && !s.dead && s.members[0].kind === 'man');
  if (G.reinfT <= 0 && G.hq && G.hq.alive) {
    G.reinfT = 65;
    if (reserves.filter(s => s.mode === 'reserve').length < 2 && reserves.length < 4) {
      const sq = newSquad(1, 'reserve', 1);
      sq.mode = 'reserve'; sq.home = { x: G.hq.x + rand(-14, 14), z: G.hq.z1 + 12 };
      for (let i = 0; i < 4; i++) spawnMan(1, 'grenadier', G.hq.x + rand(-6, 6), G.hq.z0 - 1, sq);
      sq.members.forEach(m => m.speed *= 1.05);
      G.fx.push({ type: 'reinforce' });
    }
  }
  if (G.panzerDue !== null && G.t >= G.panzerDue) {
    G.panzerDue = null;
    const sq = newSquad(1, 'panzer', 1);
    sq.mode = 'counter'; sq.home = { x: G.panzerAt.x, z: 30 };
    sq.goal = { x: G.panzerAt.x, z: 40, t: null };
    spawnTank(1, 'panzer', G.panzerAt.x, 2, sq);
    say('Enemy armour rolling in', 'bad');
  }
  // group the attackers by lane
  const groups = LANES.map((l, i) => ({ i, n: 0, hp: 0, sup: 0, x: 0, z: 0, minZ: 999, men: [] }));
  for (const u of attackers) {
    if (u.z > ENEMY_ZONE.z1 + 28) continue;
    let li = 0, bd = 1e9;
    LANES.forEach((l, i) => { const d = Math.abs(u.x - l.x); if (d < bd) { bd = d; li = i; } });
    const g = groups[li];
    g.n++; g.hp += u.hp + (u.kind === 'tank' ? 0 : 0); g.sup += u.sup || 0; g.x += u.x; g.z += u.z; g.minZ = Math.min(g.minZ, u.z); g.men.push(u);
    if (u.kind === 'tank') g.tank = true;
  }
  for (const g of groups) if (g.n) { g.x /= g.n; g.z /= g.n; g.sup /= g.n; }
  // counter-attack squads: pull back when beaten or the job's done
  for (const s of reserves) {
    if (s.mode !== 'counter' || s.key === 'panzer') continue;
    const men = aliveMen(s);
    const g = groups[s.targetLane];
    if (men.length <= 1 || !g || !g.n) { s.mode = 'return'; s.waypoint = null; continue; }
    s.goal = { x: g.x, z: g.z, t: g.men[0] };
  }
  // the panzer goes for the deepest group, preferring ones without bazookas
  for (const s of G.squads) if (s.team === 1 && s.key === 'panzer' && !s.dead) {
    let best = null, bs = 1e9;
    for (const g of groups) if (g.n) { const sc = g.minZ + (g.men.some(m => m.role === 'bazooka') ? 30 : 0) + (g.tank ? 20 : 0); if (sc < bs) { bs = sc; best = g; } }
    if (best && best.minZ < ENEMY_ZONE.z1 + 10) s.goal = { x: best.x, z: Math.max(best.z - 25, 20), t: null };
    else s.goal = { x: s.home.x, z: s.home.z, t: null };
    s.mode = 'counter';
  }
  // send an idle reserve at the weakest or deepest group
  const idle = reserves.filter(s => s.mode === 'reserve' && aliveMen(s).length >= 3);
  if (!idle.length) return;
  let best = null, bs = 0;
  for (const g of groups) {
    if (!g.n || g.tank && g.n <= 1) continue;
    const depth = ENEMY_ZONE.z1 + 10 - g.minZ;                      // how far into the position they are
    const weak = g.n <= 3 ? 25 : g.n <= 5 ? 10 : -10;
    const sc = depth * 1.1 + g.sup * 40 + weak - (g.tank ? 30 : 0) - (reserves.some(s => s.mode === 'counter' && s.targetLane === g.i) ? 60 : 0);
    if (sc > bs) { bs = sc; best = g; }
  }
  if (!best || bs < 30) return;
  const s = idle.reduce((a, b) => dist(squadCenter(a).x, squadCenter(a).z, best.x, best.z) < dist(squadCenter(b).x, squadCenter(b).z, best.x, best.z) ? a : b);
  s.mode = 'counter'; s.targetLane = best.i;
  s.goal = { x: best.x, z: best.z, t: best.men[0] };
  // come in from the side with more cover rather than straight down the lane
  const sc = squadCenter(s);
  const side = best.x < 30 ? 1 : best.x > 90 ? -1 : (countCover(best.x - 18, best.z - 8) > countCover(best.x + 18, best.z - 8) ? -1 : 1);
  s.waypoint = { x: clamp(best.x + side * 18, 6, W - 6), z: clamp(Math.min(sc.z + 30, best.z - 10), 10, D - 10), t: null };
  say(best.i === 1 ? 'Counter-attack in the center!' : 'Counter-attack on the ' + LANES[best.i].name.toLowerCase() + ' flank!', 'bad');
}
function countCover(x, z) { let n = 0; for (const c of G.cpts) if (Math.abs(c.x - x) < 10 && Math.abs(c.z - z) < 10) n++; return n; }

// ---------- the attacker's AI (when the player defends) ----------
const AI_QUEUE = ['rifle', 'mg', 'rifle', 'engineer', 'bazooka', 'medic', 'rifle', 'sherman', 'mortar', 'rifle', 'bazooka', 'engineer', 'mg', 'rifle', 'medic', 'sherman'];
function laneDanger(i) {
  const lx = LANES[i].x;
  let d = 0;
  for (const o of G.obs) {
    if (!o.alive || o.team !== 1 || Math.abs(o.x - lx) > 26) continue;
    d += { bunker: 4, nest: 3, pak: 2.5, mortarpit: 1.5, tower: 1, trench: 1.5, wire: .7, wall: .5, hedgehog: .3 }[o.t] || 0;
  }
  for (const m of G.mines) if (m.alive && Math.abs(m.x - lx) < 20) d += .25;
  return d;
}
function aiThink() {
  const ai = G.ai;
  ai.laneT -= 1.5;
  if (ai.laneT <= 0) {
    const ds = LANES.map((l, i) => laneDanger(i) + rand(0, 2.5));
    ai.lane = ds.indexOf(Math.min(...ds)); ai.laneT = 45;
  }
  const lane = ai.lane;
  const lx = LANES[lane].x;
  // support first
  const mine = G.squads.filter(s => s.team === 0 && !s.dead);
  for (const s of mine) if (s.pinnedT > 5 && s.threats && s.threats.length && canSupport('smoke') && G.supply > 120) {
    const c = squadCenter(s), t = s.threats[0];
    const d = dist(c.x, c.z, t.x, t.z), k = Math.min(.6, 15 / (d || 1));
    callSupport('smoke', c.x + (t.x - c.x) * k, c.z + (t.z - c.z) * k); s.pinnedT = 0; break;
  }
  if (canSupport('barrage') && G.supply >= 260) {
    let best = null, bv = 0;
    for (const o of G.obs) {
      if (!armedStruct(o) || o.hp < 500) continue;
      const near = G.units.some(u => u.team === 0 && u.state === 'ok' && dist(u.x, u.z, o.x, o.z) < 55);
      if (!near) continue;
      const v = o.hp * (o.t === 'bunker' ? 1.5 : o === G.hq ? 1.2 : 1);
      if (v > bv) { bv = v; best = o; }
    }
    if (best) callSupport('barrage', best.x, best.z);
  }
  let next = AI_QUEUE[ai.qi % AI_QUEUE.length];
  const wireAhead = G.obs.some(o => o.alive && o.def.slows && Math.abs(o.x - lx) < 22);
  const heavy = G.obs.some(o => o.alive && o.team === 1 && (o.t === 'bunker' || o.t === 'pak') && Math.abs(o.x - lx) < 30) || G.units.some(u => u.team === 1 && u.kind === 'tank' && u.state === 'ok');
  if (next === 'engineer' && !wireAhead && !G.mines.some(m => m.alive && Math.abs(m.x - lx) < 20) && !heavy) next = 'rifle';
  if (next === 'bazooka' && !heavy) next = 'mg';
  if (next === 'sherman') {
    const p = findPath(G.gridTank, lx, DEPLOY_Z, G.hq ? G.hq.x : 60, G.hq ? G.hq.z1 + 6 : 20);
    if (!p || G.obs.some(o => o.alive && o.t === 'pak' && Math.abs(o.x - lx) < 40)) next = 'bazooka';
  }
  if (G.supply >= DEPLOY[next].cost) { deploy(next, lane); ai.qi++; }
}

// ---------- the step ----------
function step(dt) {
  if (G.over) return;
  G.t += dt;
  G.supply = Math.min(SUPPLY.cap, G.supply + SUPPLY.rate * dt);
  for (const k in G.cd) G.cd[k] = Math.max(0, G.cd[k] - dt);
  for (let i = G.timers.length - 1; i >= 0; i--) { const tm = G.timers[i]; tm.t -= dt; if (tm.t <= 0) { G.timers.splice(i, 1); tm.f(); } }
  if (G.over) return;
  if (G.dirty) { buildGrids(G); buildCoverPoints(G); G.dirty = false; }
  G.visT -= dt;
  if (G.visT <= 0) { G.visT = .35; computeVisibility(); }
  G.candidates = [candidates(0), candidates(1)];
  for (const s of G.squads) {
    if (s.dead) continue;
    s.think -= dt;
    if (s.think <= 0) { s.think = .8; squadThink(s); }
  }
  G.cmdT -= dt;
  if (G.cmdT <= 0) { G.cmdT = 2; commanderThink(); }
  if (G.attackerAI) { G.ai.t -= dt; if (G.ai.t <= 0) { G.ai.t = 1.5; aiThink(); } }
  for (const u of G.units) {
    if (u.state === 'dead') { u.deadT += dt; if (u.deadT > 40) u.state = 'gone'; continue; }
    if (u.state === 'gone') continue;
    if (u.kind === 'tank') tankUpdate(u, dt); else manUpdate(u, dt);
  }
  for (const o of G.obs) { if (o.guns.length) structGuns(o, dt); o.flash = Math.max(0, o.flash - dt * 4); o.dmgT += dt; }
  separate();
  updateProjectiles(dt);
  updateGrenades(dt);
  for (let i = G.marks.length - 1; i >= 0; i--) { const m = G.marks[i]; m.t += dt; if (m.t >= m.life) G.marks.splice(i, 1); }
  for (let i = G.smokes.length - 1; i >= 0; i--) { const s = G.smokes[i]; s.t += dt; s.life -= dt; if (s.life <= 0) G.smokes.splice(i, 1); }
  for (const m of G.mines) {
    if (!m.alive) continue;
    for (const u of G.units) {
      if (u.team !== 0 || u.state !== 'ok') continue;
      if (dist(u.x, u.z, m.x, m.z) < (u.kind === 'tank' ? 2.4 : .9)) {
        m.alive = false; G.dirty = true;
        explode(m.x, m.z, u.kind === 'tank' ? 300 : 450, 3.5, 'mine', 1, null);
        if (u.kind === 'tank') damage(u, 380, 'mine', null);
        say(u.kind === 'tank' ? 'Tank hit a mine!' : 'Mine!', 'bad');
        break;
      }
    }
  }
  if (G.units.length > 260) G.units = G.units.filter(u => u.state !== 'gone');
  if (G.t >= MATCH_TIME) endBattle('lose');
}

function endBattle(result) {
  if (G.over) return;
  G.over = true; G.result = result;
  G.fx.push({ type: 'end', result });
}
