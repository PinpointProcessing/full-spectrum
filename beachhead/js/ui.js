'use strict';
// Beachhead: the page around the battle. Menu, HUD, deploy cards, squad orders, touch and mouse input, Fortify editor.

const UI = { mode: 'menu', kind: null, lane: 1, pending: null, speed: 1, ed: null, ptrs: new Map(), pinch: null, bannerQ: [], bannerT: 0, tick: 0, hintT: 0, hintMsg: '' };
const $ = id => document.getElementById(id);
const fmtTime = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

function initUI() {
  $('sndBtn').classList.toggle('off', !AU.on);
  $('sndBtn').onclick = () => { audioStart(); const on = audioToggle(); $('sndBtn').classList.toggle('off', !on); $('sndBtn').setAttribute('aria-pressed', String(!on)); };
  $('pauseBtn').onclick = togglePause;
  $('speedBtn').onclick = () => { UI.speed = UI.speed === 1 ? 2 : UI.speed === 2 ? 3 : 1; $('speedBtn').textContent = UI.speed + '×'; };
  $('frontBtn').onclick = () => camToFront();
  $('beachBtn').onclick = () => { R.cam.goal = { x: LANES[UI.lane].x, z: D - 28, zoom: .38 }; };
  document.querySelectorAll('#sel [data-o]').forEach(b => b.onclick = () => { if (G && G.sel) { orderSquad(G.sel, b.dataset.o); sfx('ui'); flashHint(b.dataset.o === 'advance' ? 'Advancing on the nearest position in their lane.' : b.dataset.o === 'hold' ? 'Holding here. They fight from cover but won\'t push.' : 'Falling back 30 m to cover.'); } });
  $('selX').onclick = () => { if (G) G.sel = null; };
  $('assaultBtn').onclick = () => startBattle('assault');
  $('fortBtn').onclick = () => openFortify();
  $('defendBtn').onclick = () => startBattle('defend');
  $('raidBtn').onclick = () => startBattle('raid');
  $('againBtn').onclick = () => startBattle(UI.kind);
  $('endFortBtn').onclick = () => openFortify();
  $('menuBtn').onclick = () => showMenu();
  $('pauseVeil').onclick = togglePause;
  const ov = $('ov');
  ov.addEventListener('pointerdown', onDown);
  ov.addEventListener('pointermove', onMove);
  ov.addEventListener('pointerup', onUp);
  ov.addEventListener('pointercancel', onUp);
  ov.addEventListener('pointerleave', () => { OV.hover = null; if (UI.ed) UI.ed.ghost = null; });
  ov.addEventListener('wheel', e => { e.preventDefault(); R.cam.zoom = clamp(R.cam.zoom - e.deltaY * .0011, 0, 1); R.cam.goal = null; }, { passive: false });
  ov.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('keydown', onKey);
  document.addEventListener('pointerdown', audioStart, { once: true });
  showMenu();
}

// ---------- screens ----------
function showMenu() {
  UI.mode = 'menu';
  $('menu').hidden = false; $('end').hidden = true;
  $('defendBtn').querySelector('small').textContent = localStorage.getItem('bh.layout') ? 'Your strongpoint' : 'The default strongpoint (you haven\'t built one yet)';
  $('raidBtn').querySelector('small').textContent = localStorage.getItem('bh.layout') ? 'Your strongpoint' : 'The default strongpoint (you haven\'t built one yet)';
  const best = localStorage.getItem('bh.best.assault');
  $('bestNote').textContent = best ? 'Best assault: ' + best : '';
  setWorld({ obs: makePreviewObs(loadLayout(true)), craters: START_CRATERS.map(([x, z]) => ({ x, z, r: 2.4 })) }, false);
  R.cam.goal = null; Object.assign(R.cam, { x: 60, z: 105, zoom: .05, vx: 0, vz: 0 });
  $('app').dataset.mode = 'menu';
}
function makePreviewObs(items) {
  const w = { nextId: 1, obs: [] };
  for (const it of TERRAIN) w.obs.push(makeObstacle(w, it, 0));
  for (const it of items) w.obs.push(makeObstacle(w, it, 1));
  return w.obs;
}

function startBattle(kind) {
  audioStart();
  UI.kind = kind; UI.mode = 'battle'; UI.pending = null; UI.speed = 1; $('speedBtn').textContent = '1×';
  $('menu').hidden = true; $('end').hidden = true; $('pauseVeil').hidden = true;
  const layout = kind === 'assault' ? DEFAULT_LAYOUT : loadLayout(true);
  newBattle({ layout, attackerAI: kind === 'defend' });
  setWorld(G, true);
  OV.tracers.length = 0; OV.flashes.length = 0; OV.floats.length = 0;
  UI.bannerQ.length = 0;
  $('modeLabel').textContent = kind === 'assault' ? 'Strongpoint Seven' : kind === 'raid' ? 'Raid · your strongpoint' : 'Defend · AI attacking';
  $('app').dataset.mode = kind === 'defend' ? 'watch' : 'battle';
  buildCards();
  if (kind === 'defend') { Object.assign(R.cam, { x: 60, z: 100, zoom: .12, vx: 0, vz: 0, goal: null }); banner('The AI attacks your strongpoint. Drag to watch, 2× and 3× to speed up.'); }
  else { Object.assign(R.cam, { x: 60, z: D - 30, zoom: .4, vx: 0, vz: 0, goal: null }); banner('Take the command bunker before 7:00'); }
  UI.hintMsg = '';
}

function togglePause() {
  if (UI.mode !== 'battle' || !G || G.over) return;
  G.paused = !G.paused;
  $('pauseVeil').hidden = !G.paused;
  $('pauseBtn').textContent = G.paused ? 'Resume' : 'Pause';
}

function camToFront() {
  if (!G) return;
  let best = null;
  for (const u of G.units) if (u.team === 0 && u.state === 'ok' && (!best || u.z < best.z)) best = u;
  if (best) R.cam.goal = { x: best.x, z: best.z + 8, zoom: Math.max(R.cam.zoom, .45) };
}

function banner(text, kind) { UI.bannerQ.push({ text, kind }); }
function flashHint(text) { UI.hintMsg = text; UI.hintT = 3.5; }

// ---------- cards ----------
function buildCards() {
  const box = $('cards');
  box.innerHTML = '';
  $('lanes').hidden = UI.kind === 'defend';
  document.querySelectorAll('#lanes button').forEach(b => { b.onclick = () => { UI.lane = +b.dataset.l; sfx('ui'); updateLanes(); }; });
  updateLanes();
  if (UI.kind === 'defend') {
    box.innerHTML = '<div class="watch-note">You built this. Now it holds or it doesn\'t. Taps don\'t give orders here.</div>';
    return;
  }
  for (const k in DEPLOY) {
    const d = DEPLOY[k];
    const b = document.createElement('button');
    b.className = 'card'; b.dataset.k = k;
    const pips = d.vehicle ? '<i class="tank"></i>' : d.men.map(() => '<i></i>').join('');
    b.innerHTML = `<span class="fill"></span><b>${d.short}</b><span class="pips">${pips}</span><small>${d.cost}</small>`;
    b.title = d.tip;
    b.onclick = () => {
      if (!G || G.over) return;
      const s = deploy(k, UI.lane);
      if (s) { sfx('ui'); flashHint(d.name + ' landing on the ' + LANES[UI.lane].name.toLowerCase() + '. ' + d.tip); }
      else flashHint('Not enough supply for ' + d.name.toLowerCase() + ' (' + d.cost + ').');
    };
    box.appendChild(b);
  }
  const sep = document.createElement('span'); sep.className = 'sep'; box.appendChild(sep);
  for (const k in SUPPORT) {
    const s = SUPPORT[k];
    const b = document.createElement('button');
    b.className = 'card sup'; b.dataset.s = k;
    b.innerHTML = `<span class="fill"></span><span class="cd"></span><b>${s.name}</b><span class="ico ${k}"></span><small>${s.cost}</small>`;
    b.title = s.tip;
    b.onclick = () => {
      if (UI.pending === k) { UI.pending = null; return; }
      if (!canSupport(k)) { flashHint(G.cd[k] > 0 ? s.name + ' ready in ' + Math.ceil(G.cd[k]) + ' s.' : 'Not enough supply for ' + s.name.toLowerCase() + ' (' + s.cost + ').'); return; }
      UI.pending = k; sfx('ui');
    };
    box.appendChild(b);
  }
}
function updateLanes() { document.querySelectorAll('#lanes button').forEach(b => b.classList.toggle('on', +b.dataset.l === UI.lane)); }

// ---------- per frame ----------
function uiTick(dt) {
  UI.tick -= dt;
  if (UI.mode === 'battle' && G) {
    // messages from the battle
    for (const m of G.msgs) banner(m.text, m.kind);
    G.msgs.length = 0;
    if (G.over && $('end').hidden && !UI.endT) UI.endT = 1.6;
    if (UI.endT) { UI.endT -= dt; if (UI.endT <= 0) { UI.endT = 0; showEnd(); } }
  }
  UI.bannerT -= dt;
  if (UI.bannerT <= 0 && UI.bannerQ.length) {
    const b = UI.bannerQ.shift();
    const el = $('banner');
    el.textContent = b.text; el.className = 'show ' + (b.kind || '');
    UI.bannerT = UI.bannerQ.length > 2 ? 1.2 : 2.4;
  } else if (UI.bannerT <= -.3 && !UI.bannerQ.length) $('banner').className = '';
  if (UI.tick > 0) return;
  UI.tick = .12;
  if (UI.mode === 'battle' && G) hudBattle();
  if (UI.mode === 'fortify') hudFortify();
}

function hudBattle() {
  $('supply').textContent = Math.floor(G.supply);
  $('supplyFill').style.width = (G.supply / SUPPLY.cap * 100) + '%';
  $('clock').textContent = fmtTime(MATCH_TIME - G.t);
  $('clock').classList.toggle('late', MATCH_TIME - G.t < 60);
  if (G.hq) { $('hqFill').style.width = (Math.max(0, G.hq.hp) / G.hq.maxHp * 100) + '%'; $('hqPct').textContent = Math.ceil(Math.max(0, G.hq.hp) / G.hq.maxHp * 100) + '%'; }
  document.querySelectorAll('#cards .card[data-k]').forEach(b => {
    const c = DEPLOY[b.dataset.k].cost;
    const ok = G.supply >= c;
    b.classList.toggle('off', !ok);
    b.querySelector('.fill').style.height = ok ? '0' : (100 - G.supply / c * 100) + '%';
  });
  document.querySelectorAll('#cards .card[data-s]').forEach(b => {
    const k = b.dataset.s, s = SUPPORT[k];
    b.classList.toggle('off', !canSupport(k));
    b.classList.toggle('armed', UI.pending === k);
    b.querySelector('.fill').style.height = G.supply >= s.cost ? '0' : (100 - G.supply / s.cost * 100) + '%';
    b.querySelector('.cd').textContent = G.cd[k] > 0 ? Math.ceil(G.cd[k]) : '';
  });
  // the selected squad
  const s = G.sel;
  const box = $('sel');
  if (s && !s.dead && UI.kind !== 'defend') {
    box.hidden = false;
    const lead = s.members.find(m => m.state === 'ok') || s.members[0];
    $('selName').textContent = (DEPLOY[s.key] ? DEPLOY[s.key].name : 'Squad') + (lead.kind === 'man' ? ' · ' + lead.name : '');
    $('selState').textContent = s.pinned ? 'Pinned' : s.mode === 'hold' ? (s.forceMove ? 'Moving' : 'Holding') : s.mode === 'retreat' ? 'Falling back' : s.focus ? 'Attacking target' : 'Advancing';
    $('selState').className = s.pinned ? 'bad' : '';
    $('selMen').innerHTML = s.members.filter(m => m.state !== 'gone').map(m => {
      const k = m.state === 'ok' ? m.hp / m.max : 0;
      const cls = m.state === 'down' ? 'down' : m.state === 'dead' ? 'dead' : k < .35 ? 'low' : k < .7 ? 'mid' : '';
      return `<span class="man ${cls}" title="${m.name}"><i style="width:${Math.round(k * 100)}%"></i></span>`;
    }).join('');
    document.querySelectorAll('#sel [data-o]').forEach(b => b.classList.toggle('on', (b.dataset.o === 'advance' && s.mode === 'advance') || (b.dataset.o === 'hold' && s.mode === 'hold') || (b.dataset.o === 'retreat' && s.mode === 'retreat')));
  } else box.hidden = true;
  // hint line
  let h;
  if (UI.hintT > 0) { UI.hintT -= .12; h = UI.hintMsg; }
  else if (UI.kind === 'defend') h = 'The attacker picks the weakest lane, cuts wire, smokes your guns and shells your bunkers. Watch where it breaks through.';
  else if (UI.pending) h = UI.pending === 'smoke' ? 'Tap where the smoke shells should land. Smoke blocks sight both ways. Tap Smoke again to cancel.' : 'Tap the target for the barrage: nine heavy shells over four seconds. Keep your own men clear. Tap Barrage again to cancel.';
  else if (s && !s.dead) h = 'Tap the ground to send them there, or an enemy to make it their target. Advance lets them push on their own again.';
  else if (G.t < 45) h = 'Your first rifle squad and MG team are dug in at the dunes. Land more, then tap a squad and press Advance.';
  else h = 'Pick a lane, then tap a card to land troops there. Tap one of your men to command his squad.';
  if ($('hint').textContent !== h) $('hint').textContent = h;
}

function showEnd() {
  const won = G.result === 'win';
  const player = UI.kind !== 'defend';
  const good = player ? won : !won;
  $('end').hidden = false;
  $('endEyebrow').textContent = player ? 'After-action report' : 'Your strongpoint';
  $('endTitle').textContent = player ? (won ? 'Strongpoint taken' : 'The attack failed') : (won ? 'Your strongpoint fell' : 'Your strongpoint held');
  $('endTitle').className = good ? 'good' : 'bad';
  const st = G.stats, t = fmtTime(G.t);
  let lead;
  if (player) lead = won ? `The command bunker went up at ${t}. ${st.lost} of your men didn't come back.` : `Seven minutes and the command bunker still stands at ${Math.ceil(G.hq.hp / G.hq.maxHp * 100)}%. The attack is called off.`;
  else lead = won ? `The AI broke through and blew the command bunker at ${t}.` : `The AI threw ${st.sent} men at it. The command bunker ended at ${Math.ceil(G.hq.hp / G.hq.maxHp * 100)}%.`;
  $('endText').textContent = lead;
  let stars = '';
  if (player && won) {
    const n = 1 + (G.t < 300 ? 1 : 0) + (st.lost <= 15 ? 1 : 0);
    stars = '<div class="stars">' + '★'.repeat(n) + '<span>' + '★'.repeat(3 - n) + '</span></div><p class="star-note">One for winning, one for under 5:00, one for losing 15 men or fewer.</p>';
    if (UI.kind === 'assault') {
      const prev = localStorage.getItem('bh.best.assault');
      const prevS = prev ? +prev.split(' ')[0].split(':').reduce((a, b) => a * 60 + +b) : 1e9;
      if (G.t < prevS) localStorage.setItem('bh.best.assault', t + ' · ' + '★'.repeat(n));
    }
  }
  $('endStars').innerHTML = stars;
  const rows = [['Time', t], ['Men landed', st.sent], ['Men lost', st.lost], ['Defenders killed', st.killed], ['Positions destroyed', st.structs], ['Supply spent', st.spent]];
  $('endRows').innerHTML = rows.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
  // best soldiers
  const best = G.units.filter(u => u.team === 0 && u.kind === 'man' && u.kills > 0).sort((a, b) => b.kills - a.kills).slice(0, 3);
  $('endMen').innerHTML = best.length && player ? '<h3>Mentioned in dispatches</h3>' + best.map(u => `<div><span>${u.name} · ${ROLE_NAME[u.role] || u.role}${u.state === 'dead' ? ' <em>KIA</em>' : ''}</span><b>${u.kills} ${u.kills === 1 ? 'kill' : 'kills'}</b></div>`).join('') : '';
  $('againBtn').textContent = UI.kind === 'defend' ? 'Watch again' : 'Try again';
}
const ROLE_NAME = { rifle: 'Rifleman', leader: 'Squad leader', mg: 'Machine gunner', bazooka: 'Bazooka', engineer: 'Engineer', medic: 'Medic', mortar: 'Mortarman' };

// ---------- input ----------
function evPos(e) { const r = $('ov').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
function onDown(e) {
  const p = evPos(e);
  $('ov').setPointerCapture(e.pointerId);
  UI.ptrs.set(e.pointerId, { x: p.x, y: p.y, x0: p.x, y0: p.y, t0: performance.now(), moved: false, lx: p.x, ly: p.y, lt: performance.now() });
  R.cam.goal = null; R.cam.vx = R.cam.vz = 0;
  if (UI.ptrs.size === 2) {
    const [a, b] = [...UI.ptrs.values()];
    UI.pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y), z0: R.cam.zoom };
    for (const q of UI.ptrs.values()) q.moved = true;
  }
  R.cam.drag = true;
}
function onMove(e) {
  const p = evPos(e);
  const q = UI.ptrs.get(e.pointerId);
  if (!q) {
    if (e.pointerType === 'mouse') {
      OV.hover = screenToGround(p.x, p.y);
      if (UI.mode === 'fortify' && UI.ed && UI.ed.tool && OV.hover) edGhost(OV.hover.x, OV.hover.z);
    }
    return;
  }
  const dx = p.x - q.x, dy = p.y - q.y;
  q.x = p.x; q.y = p.y;
  if (UI.ptrs.size >= 2 && UI.pinch) {
    const [a, b] = [...UI.ptrs.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    R.cam.zoom = clamp(UI.pinch.z0 + (d / UI.pinch.d0 - 1) * .9, 0, 1);
    return;
  }
  if (!q.moved && Math.hypot(p.x - q.x0, p.y - q.y0) > 9) q.moved = true;
  if (!q.moved) return;
  const k = worldPerPx(), pitch = camPose().pitch;
  const wx = -dx * k, wz = -dy * k / Math.sin(pitch);
  R.cam.x += wx; R.cam.z += wz;
  const now = performance.now(), dtm = Math.max(1, now - q.lt) / 1000;
  R.cam.vx = R.cam.vx * .5 + wx / dtm * .5; R.cam.vz = R.cam.vz * .5 + wz / dtm * .5;
  q.lt = now;
  if (e.pointerType === 'mouse') OV.hover = null;
}
function onUp(e) {
  const q = UI.ptrs.get(e.pointerId);
  UI.ptrs.delete(e.pointerId);
  if (UI.ptrs.size < 2) UI.pinch = null;
  R.cam.drag = UI.ptrs.size > 0;
  if (!q) return;
  if (performance.now() - q.lt > 80) { R.cam.vx = R.cam.vz = 0; }
  if (!q.moved && performance.now() - q.t0 < 500 && e.type === 'pointerup') tap(q.x0, q.y0);
}
function onKey(e) {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') { e.preventDefault(); togglePause(); }
  else if (e.key === 'Escape') { UI.pending = null; if (G) G.sel = null; if (UI.ed) { UI.ed.tool = null; UI.ed.sel = null; UI.ed.ghost = null; renderFortPanel(); } }
  else if (['1', '2', '3'].includes(e.key) && UI.mode === 'battle') { UI.lane = +e.key - 1; updateLanes(); }
}

function tap(px, py) {
  const gp = screenToGround(px, py);
  if (!gp) return;
  if (UI.mode === 'fortify') { edTap(gp.x, gp.z); return; }
  if (UI.mode !== 'battle' || !G || G.over || UI.kind === 'defend') return;
  if (UI.pending) {
    if (callSupport(UI.pending, gp.x, gp.z)) { tapMark(gp.x, gp.z, UI.pending === 'smoke' ? '#e6e8e2' : '#ff5a48'); flashHint(UI.pending === 'smoke' ? 'Smoke on the way.' : 'Barrage on the way. Shells land in two seconds.'); }
    UI.pending = null;
    return;
  }
  // one of ours?
  let best = null, bd = 26;
  for (const u of G.units) {
    if (u.team !== 0 || (u.state !== 'ok' && u.state !== 'down')) continue;
    const p = project(u.x, u.kind === 'tank' ? 1.6 : 1.4, u.z);
    const d = Math.hypot(p.x - px, p.y - py) - (u.kind === 'tank' ? 12 : 0);
    if (d < bd) { bd = d; best = u; }
  }
  // a downed man tapped with a medic selected: go get him
  if (best && best.state === 'down' && G.sel && G.sel.key === 'medic') {
    const m = G.sel.members.find(x => x.state === 'ok');
    if (m) { m.job = { type: 'revive', t: best }; m.jobT = 0; moveTo(m, best.x, best.z + 1, true); flashHint(m.name + ' is going for ' + best.name + '.'); sfx('ui'); }
    return;
  }
  if (best && best.squad) { G.sel = best.squad; sfx('ui'); return; }
  // an enemy?
  let tgt = null; bd = 24;
  for (const u of G.units) {
    if (u.team !== 1 || u.state !== 'ok' || !G.seen[0].has(u.id)) continue;
    const p = project(u.x, u.kind === 'tank' ? 1.6 : 1.4, u.z);
    const d = Math.hypot(p.x - px, p.y - py) - (u.kind === 'tank' ? 12 : 0);
    if (d < bd) { bd = d; tgt = u; }
  }
  if (!tgt) for (const o of G.obs) if (armedStruct(o) && inRect(o, gp.x, gp.z, 1.5)) { tgt = o; break; }
  if (tgt) {
    if (!G.sel) { flashHint('Select a squad first (tap one of your men), then tap the target.'); return; }
    focusSquad(G.sel, tgt); tapMark(tgt.x, tgt.z, '#ffcf4a'); sfx('ui');
    flashHint((DEPLOY[G.sel.key] ? DEPLOY[G.sel.key].name : 'Squad') + ' going after the ' + (isUnit(tgt) ? (tgt.kind === 'tank' ? 'tank' : 'man') : tgt.def.name.toLowerCase()) + '.');
    return;
  }
  if (G.sel) {
    const x = clamp(gp.x, 2, W - 2), z = clamp(gp.z, 2, D - 4);
    orderSquad(G.sel, 'move', x, z); tapMark(x, z, '#5ec8ff'); sfx('ui');
    return;
  }
  // nothing: a tap on the beach picks that lane
  if (gp.z > ENEMY_ZONE.z1 + 50) {
    let li = 0, ld = 1e9;
    LANES.forEach((l, i) => { const d = Math.abs(l.x - gp.x); if (d < ld) { ld = d; li = i; } });
    UI.lane = li; updateLanes(); sfx('ui');
  }
}

// ---------- Fortify ----------
function loadLayout(fallback) {
  try {
    const s = JSON.parse(localStorage.getItem('bh.layout') || 'null');
    if (Array.isArray(s) && s.some(i => i.t === 'hq') && s.every(i => STRUCT[i.t] && isFinite(i.x) && isFinite(i.z))) return s;
  } catch (e) { /* fall through */ }
  return fallback === false ? null : DEFAULT_LAYOUT.map(i => Object.assign({}, i));
}
function saveLayout() { localStorage.setItem('bh.layout', JSON.stringify(UI.ed.items)); }

function openFortify() {
  UI.mode = 'fortify';
  $('menu').hidden = true; $('end').hidden = true; $('pauseVeil').hidden = true;
  $('app').dataset.mode = 'fortify';
  $('modeLabel').textContent = 'Fortify';
  UI.ed = { items: loadLayout(true).map(i => Object.assign({}, i)), sel: null, tool: null, ghost: null };
  edRebuild();
  Object.assign(R.cam, { x: 60, z: 62, zoom: .22, vx: 0, vz: 0, goal: null });
  renderFortPanel();
  banner('Build your strongpoint. The attackers land on the beach to the south.');
}
function edRebuild() {
  const E = UI.ed;
  E.world = { nextId: 1, obs: makePreviewObs(E.items), craters: START_CRATERS.map(([x, z]) => ({ x, z, r: 2.4 })) };
  setWorld(E.world, false);
}
function edCost(items) { return layoutCost(items); }
function rectOf(it) { const fp = footprint(it.t, it.r); return { x0: it.x - fp.w / 2, x1: it.x + fp.w / 2, z0: it.z - fp.d / 2, z1: it.z + fp.d / 2 }; }
function rectsOverlap(a, b, pad) { return a.x0 < b.x1 + pad && a.x1 > b.x0 - pad && a.z0 < b.z1 + pad && a.z1 > b.z0 - pad; }

// Can this item go here? Returns a reason if not.
function edCheck(items, idx, it) {
  const r = rectOf(it);
  if (r.x0 < ENEMY_ZONE.x0 || r.x1 > ENEMY_ZONE.x1 || r.z0 < ENEMY_ZONE.z0 || r.z1 > ENEMY_ZONE.z1) return 'Outside the build area.';
  for (let i = 0; i < items.length; i++) {
    if (i === idx) continue;
    if (rectsOverlap(r, rectOf(items[i]), .3)) return 'Overlaps the ' + STRUCT[items[i].t].name.toLowerCase() + '.';
  }
  for (const t of TERRAIN) if (rectsOverlap(r, rectOf(t), .3)) return 'Overlaps the ' + STRUCT[t.t].name.toLowerCase() + '.';
  const next = items.slice(); if (idx >= 0) next[idx] = it; else next.push(it);
  if (edCost(next) > BUILD_BUDGET) return 'Over budget.';
  if (it.t === 'panzer' && next.filter(i => i.t === 'panzer').length > 1) return 'One panzer reserve at most.';
  if (it.t === 'reserve' && next.filter(i => i.t === 'reserve').length > 3) return 'Three reserve squads at most.';
  // the attackers must still be able to walk to the command bunker
  const tmp = { obs: makePreviewObs(next), mines: [] };
  buildGrids(tmp);
  const hq = next.find(i => i.t === 'hq');
  if (!findPath(tmp.gridInf, 60, DEPLOY_Z, hq.x, hq.z + 7)) return 'That would seal the strongpoint off completely. Leave the attackers a way in.';
  return null;
}
function edSnap(x, z) { return { x: Math.round(x), z: Math.round(z) }; }
function edGhost(x, z) {
  const E = UI.ed;
  const p = edSnap(x, z);
  const it = { t: E.tool, x: p.x, z: p.z, r: E.toolR || 0 };
  it.ok = !edCheckFast(E.items, -1, it);
  E.ghost = it;
}
function edCheckFast(items, idx, it) {
  const r = rectOf(it);
  if (r.x0 < ENEMY_ZONE.x0 || r.x1 > ENEMY_ZONE.x1 || r.z0 < ENEMY_ZONE.z0 || r.z1 > ENEMY_ZONE.z1) return 'out';
  for (let i = 0; i < items.length; i++) if (i !== idx && rectsOverlap(r, rectOf(items[i]), .3)) return 'overlap';
  for (const t of TERRAIN) if (rectsOverlap(r, rectOf(t), .3)) return 'overlap';
  if (edCost(items) + STRUCT[it.t].cost > BUILD_BUDGET) return 'budget';
  return null;
}
function edTap(x, z) {
  const E = UI.ed;
  // tapping a piece selects it
  let hit = -1, ha = 1e9;
  E.items.forEach((it, i) => { const r = rectOf(it); if (x >= r.x0 - .8 && x <= r.x1 + .8 && z >= r.z0 - .8 && z <= r.z1 + .8) { const a = (r.x1 - r.x0) * (r.z1 - r.z0); if (a < ha) { ha = a; hit = i; } } });
  if (hit >= 0 && !(E.tool && hit === E.sel)) {
    E.sel = hit === E.sel && !E.tool ? null : hit; E.tool = null; E.ghost = null; sfx('ui'); renderFortPanel(); return;
  }
  const p = edSnap(x, z);
  if (E.tool) {
    const it = { t: E.tool, x: p.x, z: p.z, r: E.toolR || 0 };
    const why = edCheck(E.items, -1, it);
    if (why) { banner(why, 'bad'); return; }
    E.items.push(it); E.sel = E.items.length - 1;
    saveLayout(); edRebuild(); sfx('ui'); renderFortPanel();
    return;
  }
  if (E.sel !== null) {
    const it = Object.assign({}, E.items[E.sel], { x: p.x, z: p.z });
    if (E.items[E.sel].t === 'hq') { banner('The command bunker stays where it is.', 'bad'); return; }
    const why = edCheck(E.items, E.sel, it);
    if (why) { banner(why, 'bad'); return; }
    E.items[E.sel] = it; saveLayout(); edRebuild(); sfx('ui'); renderFortPanel();
  }
}
function edRotate() {
  const E = UI.ed;
  if (E.tool) { E.toolR = E.toolR ? 0 : 1; renderFortPanel(); return; }
  if (E.sel === null) return;
  const it = Object.assign({}, E.items[E.sel]); it.r = it.r ? 0 : 1;
  if (it.t === 'hq') return;
  const why = edCheck(E.items, E.sel, it);
  if (why) { banner(why, 'bad'); return; }
  E.items[E.sel] = it; saveLayout(); edRebuild(); renderFortPanel();
}
function edRemove() {
  const E = UI.ed;
  if (E.sel === null || E.items[E.sel].t === 'hq') return;
  E.items.splice(E.sel, 1); E.sel = null; saveLayout(); edRebuild(); renderFortPanel();
}

function renderFortPanel() {
  const E = UI.ed;
  if (!E) return;
  const box = $('cards');
  $('lanes').hidden = true;
  const cost = edCost(E.items);
  const sel = E.sel !== null ? E.items[E.sel] : null;
  let html = `<div class="fort-row"><span class="chip budget ${cost > BUILD_BUDGET * .95 ? 'late' : ''}">Budget ${cost.toLocaleString()} / ${BUILD_BUDGET.toLocaleString()}</span>`;
  html += `<button id="edRot" ${!sel && !E.tool ? 'disabled' : ''}>Rotate</button><button id="edDel" ${!sel || sel.t === 'hq' ? 'disabled' : ''}>Remove</button>`;
  html += `<button id="edDef">Default</button><button id="edClr">Clear</button></div><div class="pal">`;
  for (const k of BUILDABLE) {
    const s = STRUCT[k];
    const off = cost + s.cost > BUILD_BUDGET;
    html += `<button class="card pal-card ${E.tool === k ? 'armed' : ''} ${off ? 'off' : ''}" data-t="${k}" title="${s.tip}"><b>${s.name}</b><small>${s.cost}</small></button>`;
  }
  html += `</div><div class="fort-row go-row"><button class="go" id="edWatch">Watch the AI attack</button><button id="edRaid">Attack it yourself</button><button id="edMenu">Menu</button></div>`;
  box.innerHTML = html;
  box.querySelectorAll('.pal-card').forEach(b => b.onclick = () => { const t = b.dataset.t; E.tool = E.tool === t ? null : t; E.sel = null; E.ghost = null; sfx('ui'); renderFortPanel(); });
  $('edRot').onclick = edRotate; $('edDel').onclick = edRemove;
  $('edDef').onclick = () => { E.items = DEFAULT_LAYOUT.map(i => Object.assign({}, i)); E.sel = null; saveLayout(); edRebuild(); renderFortPanel(); };
  $('edClr').onclick = () => { E.items = E.items.filter(i => i.t === 'hq'); E.sel = null; saveLayout(); edRebuild(); renderFortPanel(); };
  $('edWatch').onclick = () => { saveLayout(); startBattle('defend'); };
  $('edRaid').onclick = () => { saveLayout(); startBattle('raid'); };
  $('edMenu').onclick = () => { saveLayout(); showMenu(); };
  let h;
  if (E.tool) h = STRUCT[E.tool].name + ': ' + STRUCT[E.tool].tip + ' Tap the map to place it' + (E.toolR ? ' (turned)' : '') + '.';
  else if (sel) h = STRUCT[sel.t].name + (sel.t === 'hq' ? ': it has to survive seven minutes.' : ' selected. Tap the ground to move it, or Rotate or Remove.');
  else h = 'Pick a piece below and tap the map to place it. Tap a placed piece to move, turn or remove it.';
  $('hint').textContent = h;
}
function hudFortify() { /* the panel is redrawn on change; nothing ticks */ }
