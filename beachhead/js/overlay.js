'use strict';
// Beachhead: the 2D layer over the 3D view: tracers, muzzle flashes, health bars, markers, warnings.

const OV = { cv: null, g: null, tracers: [], flashes: [], floats: [], taps: [], hover: null };
const TEAM_COL = ['#5ec8ff', '#ff5a48'];

function initOverlay(cv) { OV.cv = cv; OV.g = cv.getContext('2d'); }
function resizeOverlay(w, h, dpr) { OV.cv.width = Math.round(w * dpr); OV.cv.height = Math.round(h * dpr); OV.dpr = dpr; }

function overlayShot(f) {
  const d = dist(f.x1, f.z1, f.x2, f.z2);
  const heavy = f.wk === 'mg' || f.wk === 'mg42' || f.wk === 'coax';
  if (!heavy || Math.random() < .55) OV.tracers.push({ x1: f.x1, y1: f.y1 * 1.55 / 1.55, z1: f.z1, x2: f.x2, y2: f.y2, z2: f.z2, t: 0, dur: Math.max(.05, d / 320), team: f.team, heavy });
  OV.flashes.push({ x: f.x1, y: f.y1, z: f.z1, t: 0, big: heavy });
}
function overlayLaunch(f) { OV.flashes.push({ x: f.x, y: 1.6, z: f.z, t: 0, big: true }); }
function floatText(x, z, text, col) { OV.floats.push({ x, z, text, col: col || '#fff', t: 0 }); }
function tapMark(x, z, col) { OV.taps.push({ x, z, col, t: 0 }); }

function groundCircle(g, x, z, r, n) {
  n = n || 28;
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, p = project(x + Math.cos(a) * r, .05, z + Math.sin(a) * r);
    i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y);
  }
}
function groundRect(g, x0, z0, x1, z1, y) {
  const a = project(x0, y || .05, z0), b = project(x1, y || .05, z0), c = project(x1, y || .05, z1), d = project(x0, y || .05, z1);
  g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.closePath();
}
function bar(g, x, y, w, k, col, bg) {
  g.fillStyle = bg || 'rgba(0,0,0,.55)'; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
  g.fillStyle = col; g.fillRect(x - w / 2, y, w * clamp(k, 0, 1), 3);
}

function drawOverlay(dt) {
  const g = OV.g, dpr = OV.dpr || 1;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, R.W, R.H);
  if (UI.mode === 'fortify') { drawFortifyOverlay(g); return; }
  if (UI.mode !== 'battle' || !G) return;
  const now = G.t;
  const fog = !G.attackerAI;

  // lanes on the beach
  if (!G.attackerAI) LANES.forEach((l, i) => {
    const on = i === UI.lane;
    g.strokeStyle = on ? 'rgba(94,200,255,.95)' : 'rgba(215,222,227,.35)';
    g.lineWidth = on ? 2.5 : 1.5;
    for (let k = 0; k < 3; k++) {
      const z = DEPLOY_Z - 4 - k * 4;
      const a = project(l.x - 3, .1, z + 1.6), b = project(l.x, .1, z - .4), c = project(l.x + 3, .1, z + 1.6);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.stroke();
    }
    const p = project(l.x, .1, DEPLOY_Z + 6);
    g.font = '600 11px "Chakra Petch",sans-serif'; g.textAlign = 'center';
    g.fillStyle = on ? '#5ec8ff' : 'rgba(215,222,227,.55)';
    g.fillText(l.name.toUpperCase(), p.x, p.y);
  });

  // support target marks
  for (const m of G.marks) {
    const k = m.t / m.life;
    g.strokeStyle = m.kind === 'smoke' ? 'rgba(230,232,226,' + (1 - k) + ')' : 'rgba(255,90,72,' + (.9 - k * .6) + ')';
    g.setLineDash([6, 5]); g.lineWidth = 2;
    groundCircle(g, m.x, m.z, m.r); g.stroke(); g.setLineDash([]);
  }
  // grenades in flight and on the ground
  for (const gr of G.grenades) {
    const p = project(gr.x, gr.y, gr.z);
    g.fillStyle = '#1b1c18'; g.beginPath(); g.arc(p.x, p.y, 2.6, 0, 6.3); g.fill();
    if (gr.landed) {
      const pulse = .5 + .5 * Math.sin(now * 18);
      g.strokeStyle = 'rgba(255,90,72,' + (.5 + pulse * .45) + ')'; g.lineWidth = 2;
      groundCircle(g, gr.x, gr.z, 5); g.stroke();
    }
  }
  for (const c of G.charges) {
    g.strokeStyle = 'rgba(255,207,74,.9)'; g.lineWidth = 2;
    groundCircle(g, c.x, c.z, 5.5); g.stroke();
    const p = project(c.x, 1, c.z);
    g.font = '700 12px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffcf4a';
    g.fillText(Math.ceil(c.t) + '', p.x, p.y - 6);
  }
  // seen mines
  for (const m of G.mines) if (m.alive && (m.seen || !fog)) {
    const p = project(m.x, .2, m.z);
    g.fillStyle = m.seen ? 'rgba(255,90,72,.9)' : 'rgba(255,90,72,.35)';
    g.beginPath(); g.moveTo(p.x, p.y - 7); g.lineTo(p.x + 5, p.y + 2); g.lineTo(p.x - 5, p.y + 2); g.closePath(); g.fill();
  }

  // the selected squad: rings, the spot it's heading for
  const sel = G.sel;
  if (sel && !sel.dead) {
    for (const u of sel.members) if (u.state === 'ok' || u.state === 'down') {
      g.strokeStyle = 'rgba(94,200,255,.95)'; g.lineWidth = 2;
      groundCircle(g, u.x, u.z, u.kind === 'tank' ? 3.6 : 1.3, 18); g.stroke();
    }
    const goal = sel.mode === 'hold' || sel.mode === 'retreat' ? sel.rally : sel.goalPt;
    if (goal) {
      const c = squadCenter(sel);
      const a = project(c.x, .1, c.z), b = project(goal.x, .1, goal.z);
      g.strokeStyle = 'rgba(94,200,255,.45)'; g.setLineDash([4, 6]); g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.setLineDash([]);
      if (sel.mode === 'hold' || sel.mode === 'retreat') {
        g.fillStyle = '#5ec8ff';
        const f = project(goal.x, 3.2, goal.z), base = project(goal.x, 0, goal.z);
        g.fillRect(base.x - 1, f.y, 2, base.y - f.y);
        g.beginPath(); g.moveTo(base.x + 1, f.y); g.lineTo(base.x + 12, f.y + 4); g.lineTo(base.x + 1, f.y + 8); g.fill();
      }
    }
    if (sel.focus && targetAlive(sel.focus)) {
      const t = sel.focus, p = project(t.x, 1.5, t.z);
      g.strokeStyle = '#ffcf4a'; g.lineWidth = 2;
      g.beginPath(); g.arc(p.x, p.y, 13, 0, 6.3); g.moveTo(p.x - 18, p.y); g.lineTo(p.x - 8, p.y); g.moveTo(p.x + 8, p.y); g.lineTo(p.x + 18, p.y);
      g.moveTo(p.x, p.y - 18); g.lineTo(p.x, p.y - 8); g.moveTo(p.x, p.y + 8); g.lineTo(p.x, p.y + 18); g.stroke();
    }
  }

  // structures: health and "pinned"
  for (const o of G.obs) {
    if (!o.alive || o.team !== 1 || !(o.guns.length || o.def.crew || o === G.hq)) continue;
    if (o.maxHp <= 0) continue;
    const p = project(o.x, (o.def.h || 1) + 2.2, o.z);
    if (!p.on) continue;
    const show = o === G.hq || o.hp < o.maxHp || (sel && sel.focus === o);
    if (show) bar(g, p.x, p.y, o === G.hq ? 54 : 34, o.hp / o.maxHp, o === G.hq ? '#ffcf4a' : '#ff5a48');
    if (o.sup > .6) { g.font = '600 9px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffcf4a'; g.fillText('PINNED', p.x, p.y - 4); }
  }
  // men and tanks
  for (const u of G.units) {
    if (u.state === 'dead' || u.state === 'gone') continue;
    if (u.team === 1 && fog && !G.seen[0].has(u.id)) continue;
    const top = u.kind === 'tank' ? 4.4 : u.state === 'down' ? .8 : 3.3;
    const p = project(u.x, top, u.z);
    if (!p.on || p.x < -20 || p.y < -20 || p.x > R.W + 20 || p.y > R.H + 20) continue;
    if (u.state === 'down') {
      const pulse = .6 + .4 * Math.sin(now * 6);
      g.fillStyle = 'rgba(255,90,72,' + pulse + ')';
      g.fillRect(p.x - 2, p.y - 7, 4, 14); g.fillRect(p.x - 7, p.y - 2, 14, 4);
      g.strokeStyle = 'rgba(255,90,72,.8)'; g.lineWidth = 2;
      g.beginPath(); g.arc(p.x, p.y, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * u.downT / 28); g.stroke();
      continue;
    }
    const mine = u.team === 0;
    const hurt = u.hp < u.max;
    const isSel = sel && u.squad === sel;
    if (mine || hurt) {
      const w = u.kind === 'tank' ? 30 : 16;
      bar(g, p.x, p.y, w, u.hp / u.max, mine ? (u.hp / u.max > .5 ? '#5fe08e' : u.hp / u.max > .25 ? '#ffcf4a' : '#ff5a48') : '#ff5a48');
    }
    if (u.kind === 'man' && u.sup > .65) { g.fillStyle = mine ? '#ffcf4a' : 'rgba(255,207,74,.8)'; g.font = '700 9px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.fillText('!!', p.x, p.y - 4); }
    if (mine && isSel && u.kind === 'man') { g.fillStyle = 'rgba(215,222,227,.85)'; g.font = '500 9px Barlow,sans-serif'; g.textAlign = 'center'; g.fillText(u.name, p.x, p.y + 14 + (u.sup > .65 ? 0 : 0)); }
    if (u.working) { g.strokeStyle = '#ffcf4a'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y - 10, 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, u.jobT / (u.job && u.job.type === 'satchel' ? 2 : u.job && u.job.type === 'revive' ? 3 : 2.6))); g.stroke(); }
  }

  // tracers
  g.lineCap = 'round';
  for (let i = OV.tracers.length - 1; i >= 0; i--) {
    const t = OV.tracers[i];
    t.t += dt;
    const k = t.t / t.dur;
    if (k > 1.15) { OV.tracers.splice(i, 1); continue; }
    const k0 = Math.max(0, k - .35), k1 = Math.min(1, k);
    const a = project(t.x1 + (t.x2 - t.x1) * k0, t.y1 + (t.y2 - t.y1) * k0, t.z1 + (t.z2 - t.z1) * k0);
    const b = project(t.x1 + (t.x2 - t.x1) * k1, t.y1 + (t.y2 - t.y1) * k1, t.z1 + (t.z2 - t.z1) * k1);
    g.strokeStyle = t.team ? 'rgba(255,190,150,.85)' : 'rgba(255,236,170,.9)';
    g.lineWidth = t.heavy ? 1.8 : 1.3;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
  // shells and rockets
  for (const p of G.proj) {
    const s = project(p.x, p.y, p.z);
    g.fillStyle = p.w.kind === 'at' ? '#ffd78a' : '#e8e2d0';
    g.beginPath(); g.arc(s.x, s.y, p.arc ? 2.2 : 2.6, 0, 6.3); g.fill();
    if (!p.arc) { const b = project(p.x - (p.tx - p.sx) * .04, p.y, p.z - (p.tz - p.sz) * .04); g.strokeStyle = 'rgba(255,220,160,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(s.x, s.y); g.stroke(); }
  }
  // muzzle flashes
  for (let i = OV.flashes.length - 1; i >= 0; i--) {
    const f = OV.flashes[i];
    f.t += dt;
    if (f.t > .07) { OV.flashes.splice(i, 1); continue; }
    const p = project(f.x, f.y, f.z), r = f.big ? 6 : 4;
    const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(.5, 'rgba(255,190,80,.8)'); gr.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.3); g.fill();
  }
  // tap feedback and floating words
  for (let i = OV.taps.length - 1; i >= 0; i--) {
    const t = OV.taps[i]; t.t += dt;
    if (t.t > .6) { OV.taps.splice(i, 1); continue; }
    g.strokeStyle = t.col; g.globalAlpha = 1 - t.t / .6; g.lineWidth = 2;
    groundCircle(g, t.x, t.z, 1 + t.t * 5, 20); g.stroke(); g.globalAlpha = 1;
  }
  for (let i = OV.floats.length - 1; i >= 0; i--) {
    const f = OV.floats[i]; f.t += dt;
    if (f.t > 1.6) { OV.floats.splice(i, 1); continue; }
    const p = project(f.x, 4 + f.t * 3, f.z);
    g.globalAlpha = Math.min(1, 2 - f.t * 1.25);
    g.font = '700 12px "Chakra Petch",sans-serif'; g.textAlign = 'center';
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(f.text, p.x + 1, p.y + 1);
    g.fillStyle = f.col; g.fillText(f.text, p.x, p.y);
    g.globalAlpha = 1;
  }
  // aiming a support call
  if (UI.pending && OV.hover) {
    const s = SUPPORT[UI.pending];
    g.strokeStyle = UI.pending === 'smoke' ? 'rgba(230,232,226,.9)' : 'rgba(255,90,72,.9)';
    g.lineWidth = 2; g.setLineDash([6, 5]);
    groundCircle(g, OV.hover.x, OV.hover.z, s.radius); g.stroke(); g.setLineDash([]);
  }
}

// ---------- Fortify ----------
function drawFortifyOverlay(g) {
  const E = UI.ed;
  if (!E) return;
  g.strokeStyle = 'rgba(255,207,74,.6)'; g.setLineDash([8, 6]); g.lineWidth = 1.5;
  groundRect(g, ENEMY_ZONE.x0, ENEMY_ZONE.z0, ENEMY_ZONE.x1, ENEMY_ZONE.z1); g.stroke(); g.setLineDash([]);
  const z = project(W / 2, .1, ENEMY_ZONE.z1 + 3);
  g.font = '600 10px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,207,74,.8)';
  g.fillText('BUILD AREA', z.x, z.y);
  E.items.forEach((it, i) => {
    const fp = footprint(it.t, it.r);
    const on = i === E.sel;
    if (!on && !['mines', 'reserve', 'panzer'].includes(it.t)) return;
    g.strokeStyle = on ? '#5ec8ff' : 'rgba(255,90,72,.55)'; g.lineWidth = on ? 2.5 : 1.2;
    groundRect(g, it.x - fp.w / 2, it.z - fp.d / 2, it.x + fp.w / 2, it.z + fp.d / 2, .1); g.stroke();
    if (on) {
      const p = project(it.x, (STRUCT[it.t].h || 1) + 2, it.z);
      g.font = '600 11px "Chakra Petch",sans-serif'; g.fillStyle = '#5ec8ff';
      g.fillText(STRUCT[it.t].name.toUpperCase(), p.x, p.y);
    } else if (it.t === 'reserve' || it.t === 'panzer') {
      const p = project(it.x, 2.5, it.z);
      g.font = '600 9px "Chakra Petch",sans-serif'; g.fillStyle = 'rgba(255,190,170,.85)';
      g.fillText(it.t === 'reserve' ? 'RESERVE' : 'PANZER (2:30)', p.x, p.y);
    }
  });
  if (E.ghost) {
    const fp = footprint(E.ghost.t, E.ghost.r);
    g.strokeStyle = E.ghost.ok ? 'rgba(95,224,142,.9)' : 'rgba(255,90,72,.9)'; g.lineWidth = 2;
    groundRect(g, E.ghost.x - fp.w / 2, E.ghost.z - fp.d / 2, E.ghost.x + fp.w / 2, E.ghost.z + fp.d / 2, .1); g.stroke();
  }
}
