'use strict';
// Beachhead: game data. Units are metres. The field is W wide (x, west to east) and D deep (z):
// z = 0 is the north edge behind the enemy command bunker, z = D the beach where the Allies land.

const W = 120, D = 200;
const CELL = 2, GW = W / CELL, GD = D / CELL;
const DT = 1 / 30;                       // fixed simulation step
const MATCH_TIME = 420;                  // seconds before the attack is called off
const DEPLOY_Z = 188;
const ENEMY_ZONE = { x0: 4, x1: W - 4, z0: 2, z1: 112 };    // where the defender may build
const BUILD_BUDGET = 3500;           // the default strongpoint costs 3400
const SUPPLY = { start: 220, rate: 5.5, cap: 650 };

const LANES = [
  { id: 'W', name: 'West', x: 24 },
  { id: 'C', name: 'Center', x: 60 },
  { id: 'E', name: 'East', x: 96 },
];
const LANE_HALF = 20;                    // a squad in a lane looks for targets within this x distance of it

// Weapons. kind: bullet | he | at. acc is the base hit chance at point blank.
const WEAPONS = {
  rifle:   { kind: 'bullet', range: 44, acc: .80, dmg: [17, 25], burst: 1, gap: [1.2, 1.8], sup: .05 },
  carbine: { kind: 'bullet', range: 36, acc: .76, dmg: [14, 20], burst: 2, burstGap: .25, gap: [1.4, 2.0], sup: .05 },
  mg:      { kind: 'bullet', range: 56, acc: .58, dmg: [10, 15], burst: 7, burstGap: .085, gap: [1.4, 2.0], sup: .09, setup: 1.4 },
  mg42:    { kind: 'bullet', range: 60, acc: .56, dmg: [10, 15], burst: 8, burstGap: .055, gap: [1.6, 2.3], sup: .075 },
  bazooka: { kind: 'at', range: 38, acc: .72, dmg: [280, 340], splash: 2.5, gap: [5, 6], speed: 42, sup: .3 },
  mortar:  { kind: 'he', range: 96, min: 16, acc: 1, dmg: [80, 105], splash: 6, gap: [6, 8], indirect: true, flight: 2.3, scatter: 5, setup: 2 },
  tank75:  { kind: 'he', range: 62, acc: .74, dmg: [220, 270], splash: 4.5, gap: [3.6, 4.6], speed: 85, sup: .4 },
  coax:    { kind: 'bullet', range: 50, acc: .55, dmg: [9, 14], burst: 6, burstGap: .08, gap: [1.6, 2.4], sup: .1 },
  pak:     { kind: 'at', range: 74, acc: .78, dmg: [420, 500], splash: 2, gap: [4.2, 5.2], speed: 95, sup: .4, vsVehicle: true },
  kwk:     { kind: 'he', range: 62, acc: .72, dmg: [220, 270], splash: 3.5, gap: [4.5, 5.5], speed: 85, sup: .4 },
};

// How much of each damage kind a target class takes.
const DMG_MULT = {
  man:     { bullet: 1, he: 1, at: 1, satchel: 1, grenade: 1, mine: 1 },
  vehicle: { bullet: 0, he: .3, at: 1, satchel: 1, grenade: .15, mine: 1 },
  heavy:   { bullet: .015, he: 1, at: .75, satchel: 1, grenade: .7, mine: 0 },
  soft:    { bullet: .12, he: 1.2, at: .6, satchel: 1.5, grenade: 1, mine: 0 },
  none:    { bullet: 0, he: 0, at: 0, satchel: 0, grenade: 0, mine: 0 },
};

// Soldier roles. weapon: key in WEAPONS. A role with team-specific looks keeps one entry; the team sets the uniform.
const ROLES = {
  rifle:     { weapon: 'rifle', hp: 100, grenades: 1, speed: 3.4 },
  leader:    { weapon: 'carbine', hp: 100, grenades: 1, speed: 3.4 },
  mg:        { weapon: 'mg', hp: 100, speed: 3.0 },
  bazooka:   { weapon: 'bazooka', hp: 100, speed: 3.1 },
  engineer:  { weapon: 'carbine', hp: 100, speed: 3.4, satchel: 1 },
  medic:     { weapon: null, hp: 100, speed: 3.6 },
  mortar:    { weapon: 'mortar', hp: 100, speed: 2.9 },
  grenadier: { weapon: 'rifle', hp: 90, grenades: 2, speed: 3.3 },
  mg42:      { weapon: 'mg42', hp: 90, speed: 3.0 },
  atcrew:    { weapon: 'pak', hp: 90, speed: 3.0 },
  mortarman: { weapon: 'mortar', hp: 90, speed: 2.9 },
  spotter:   { weapon: 'rifle', hp: 90, speed: 3.2 },
};

const VEHICLES = {
  sherman: { hp: 1100, speed: 4.6, gun: 'tank75', mg: 'coax', len: 6, wid: 3 },
  panzer:  { hp: 1000, speed: 4.2, gun: 'kwk', mg: 'coax', len: 6.2, wid: 3 },
};

// What the attacker can send. men: roles. Cards show these in order.
const DEPLOY = {
  rifle:    { name: 'Rifle squad', short: 'Rifles', cost: 60, men: ['leader', 'rifle', 'rifle', 'rifle'], standoff: 22,
              tip: 'Four men. Bound forward by pairs, throw grenades at close targets.' },
  mg:       { name: 'MG team', short: 'MG', cost: 90, men: ['mg', 'rifle'], standoff: 42,
              tip: 'Sets up and pins whatever shoots at your men. Pinned enemies shoot less and miss more.' },
  bazooka:  { name: 'Bazooka team', short: 'Bazooka', cost: 100, men: ['bazooka', 'rifle'], standoff: 30,
              tip: 'Rockets for tanks, AT guns and bunkers.' },
  engineer: { name: 'Engineers', short: 'Engineers', cost: 90, men: ['engineer', 'engineer', 'engineer'], standoff: 26,
              tip: 'Cut wire, find and lift mines, and carry satchel charges to bunkers.' },
  medic:    { name: 'Medic', short: 'Medic', cost: 45, men: ['medic'], standoff: 30,
              tip: 'Brings downed men back and patches the wounded.' },
  mortar:   { name: 'Mortar team', short: 'Mortar', cost: 120, men: ['mortar', 'rifle'], standoff: 70,
              tip: 'Indirect fire from behind cover at anything your men can see.' },
  sherman:  { name: 'Sherman', short: 'Sherman', cost: 300, vehicle: 'sherman', standoff: 34,
              tip: 'Tank. Shrugs off rifles. Hedgehogs, walls and hedgerows stop it; AT guns and mines kill it.' },
};
const SUPPORT = {
  smoke:   { name: 'Smoke', cost: 40, cd: 18, radius: 10, dur: 18, tip: 'Smoke shells. Nothing sees through the cloud.' },
  barrage: { name: 'Barrage', cost: 200, cd: 70, radius: 13, shells: 9, tip: 'Nine heavy shells on one spot. Cracks bunkers.' },
};

// Structures. w and d are the footprint at rotation 0. team: 1 = defender's, 0 = neutral terrain.
// cover: half | full | trench. solid: blocks infantry. tankBlock: blocks tanks. blocks: blocks line of sight.
const STRUCT = {
  hq:       { name: 'Command bunker', w: 16, d: 9, h: 4.2, hp: 3000, armor: 'heavy', cover: 'full', solid: 1, tankBlock: 1, blocks: 1,
              guns: [{ w: 'mg42', ox: -4.5, oz: 4.6 }, { w: 'mg42', ox: 4.5, oz: 4.6 }], cost: 0, fixed: 1, value: 1 },
  bunker:   { name: 'MG bunker', w: 8, d: 6, h: 3, hp: 1500, armor: 'heavy', cover: 'full', solid: 1, tankBlock: 1, blocks: 1,
              guns: [{ w: 'mg42', ox: 0, oz: 3.1 }], cost: 320, tip: 'Concrete. Rifles only pin it; it takes explosives.' },
  nest:     { name: 'MG nest', w: 6, d: 5, h: .9, hp: 600, armor: 'soft', cover: 'half', crew: ['mg42', 'grenadier'], cost: 170,
              tip: 'Sandbagged machine gun and two crew.' },
  trench:   { name: 'Trench', w: 14, d: 2.4, h: .3, hp: 0, armor: 'none', cover: 'trench', crew: ['grenadier', 'grenadier', 'grenadier'], cost: 150,
              tip: 'Three riflemen dug in. Hard to hit except from close up.' },
  pak:      { name: 'AT gun', w: 4.5, d: 4, h: 1.2, hp: 450, armor: 'soft', cover: 'half', solid: 1, crew: ['atcrew', 'grenadier'], cost: 230,
              tip: 'Anti-tank gun. Kills a Sherman in three hits.' },
  mortarpit:{ name: 'Mortar pit', w: 5, d: 5, h: .8, hp: 450, armor: 'soft', cover: 'half', crew: ['mortarman', 'spotter'], cost: 210,
              tip: 'Shells anything the defenders can see.' },
  tower:    { name: 'Watchtower', w: 4, d: 4, h: 7, hp: 380, armor: 'soft', solid: 1, guns: [{ w: 'rifle', ox: 0, oz: 0, high: 1 }], cost: 130, sight: 1,
              tip: 'Sees far. Your mortar pits and MGs shoot what it spots.' },
  wire:     { name: 'Barbed wire', w: 12, d: 1.6, h: 1, hp: 140, armor: 'soft', slows: 1, cost: 30, tip: 'Men crawl through it slowly. Engineers cut it, tanks flatten it.' },
  hedgehog: { name: 'Hedgehogs', w: 2.6, d: 2.6, h: 1.6, hp: 700, armor: 'heavy', cover: 'half', tankBlock: 1, cost: 25, tip: 'Steel. Stops tanks.' },
  sandbags: { name: 'Sandbags', w: 6, d: 1.2, h: .9, hp: 380, armor: 'soft', cover: 'half', cost: 25, tip: 'Cover for your riflemen.' },
  wall:     { name: 'Concrete wall', w: 8, d: 1, h: 2.4, hp: 1100, armor: 'heavy', cover: 'full', solid: 1, tankBlock: 1, blocks: 1, cost: 70, tip: 'Blocks sight, men and tanks.' },
  mines:    { name: 'Minefield', w: 10, d: 8, h: 0, hp: 0, armor: 'none', mines: 6, cost: 110, tip: 'Six hidden mines. Engineers find them.' },
  reserve:  { name: 'Reserve squad', w: 3, d: 3, h: 0, hp: 0, armor: 'none', reserve: 1, cost: 180, tip: 'Four men who counter-attack where the line is weakest.' },
  panzer:   { name: 'Panzer reserve', w: 7, d: 4, h: 0, hp: 0, armor: 'none', panzer: 1, cost: 480, tip: 'A tank that rolls in after two minutes.' },
  // terrain (neutral, not buildable)
  hedgerow: { name: 'Hedgerow', w: 14, d: 2.6, h: 2.6, hp: 520, armor: 'soft', cover: 'full', solid: 1, tankBlock: 1, blocks: 1, terrain: 1 },
  stone:    { name: 'Stone wall', w: 9, d: 1, h: 1, hp: 500, armor: 'soft', cover: 'half', terrain: 1 },
  ruin:     { name: 'Farmhouse wall', w: 8, d: 1, h: 3, hp: 800, armor: 'heavy', cover: 'full', solid: 1, tankBlock: 1, blocks: 1, terrain: 1 },
};
const BUILDABLE = ['bunker', 'nest', 'trench', 'pak', 'mortarpit', 'tower', 'wire', 'mines', 'hedgehog', 'sandbags', 'wall', 'reserve', 'panzer'];

// The default strongpoint ("Strongpoint Seven"). r: 1 = turned 90 degrees.
const DEFAULT_LAYOUT = [
  { t: 'hq', x: 60, z: 11 },
  // rear line
  { t: 'trench', x: 30, z: 36 }, { t: 'trench', x: 90, z: 36 },
  { t: 'mortarpit', x: 46, z: 26 },
  { t: 'tower', x: 104, z: 28 },
  { t: 'wall', x: 60, z: 30 },
  // middle
  { t: 'bunker', x: 32, z: 64 }, { t: 'bunker', x: 88, z: 64 },
  { t: 'pak', x: 60, z: 56 },
  { t: 'sandbags', x: 60, z: 61 },
  { t: 'reserve', x: 60, z: 40 },
  // forward line
  { t: 'trench', x: 18, z: 86 }, { t: 'trench', x: 102, z: 86 },
  { t: 'nest', x: 47, z: 90 }, { t: 'nest', x: 76, z: 90 },
  { t: 'sandbags', x: 30, z: 92 }, { t: 'sandbags', x: 90, z: 92 },
  // wire belt, gaps off the lanes
  { t: 'wire', x: 18, z: 104 }, { t: 'wire', x: 42, z: 104 }, { t: 'wire', x: 61, z: 104 },
  { t: 'wire', x: 80, z: 104 }, { t: 'wire', x: 102, z: 104 },
  { t: 'hedgehog', x: 56, z: 110 }, { t: 'hedgehog', x: 64, z: 110 }, { t: 'hedgehog', x: 26, z: 110 },
  { t: 'mines', x: 94, z: 112 }, { t: 'mines', x: 34, z: 113 },
  { t: 'panzer', x: 60, z: 4 },
];

// Neutral ground between the beach and the strongpoint. Always there.
const TERRAIN = [
  { t: 'hedgerow', x: 9, z: 136 }, { t: 'hedgerow', x: 42, z: 140 }, { t: 'hedgerow', x: 78, z: 138 }, { t: 'hedgerow', x: 111, z: 140 },
  { t: 'stone', x: 60, z: 126 }, { t: 'stone', x: 28, z: 154 }, { t: 'stone', x: 70, z: 156 }, { t: 'stone', x: 100, z: 124 },
  { t: 'ruin', x: 92, z: 150 }, { t: 'ruin', x: 88, z: 154, r: 1 }, { t: 'ruin', x: 96, z: 157 },
  { t: 'hedgehog', x: 14, z: 170 }, { t: 'hedgehog', x: 34, z: 175 }, { t: 'hedgehog', x: 50, z: 166 },
  { t: 'hedgehog', x: 72, z: 172 }, { t: 'hedgehog', x: 86, z: 165 }, { t: 'hedgehog', x: 106, z: 174 },
];
const START_CRATERS = [[22, 160], [46, 150], [64, 142], [84, 168], [104, 152], [58, 176], [38, 128], [80, 120], [16, 122], [70, 132],
  [28, 119], [52, 121], [69, 116], [108, 119], [86, 127], [12, 112], [47, 114], [113, 130]];

const NAMES_A = ['Reyes', 'Kowalski', 'Hayes', 'Okafor', 'Miller', 'Doyle', 'Santos', 'Brennan', 'Walsh', 'Novak', 'Price', 'Ellis',
  'Grant', 'Moreau', 'Barnes', 'Lindqvist', 'Russo', 'Tate', 'Holt', 'Dunn', 'Pike', 'Carver', 'Fisher', 'Vance', 'Quinn', 'Hale'];

function layoutCost(list) {
  let c = 0;
  for (const it of list) c += (STRUCT[it.t] && STRUCT[it.t].cost) || 0;
  return c;
}
function footprint(t, r) {
  const s = STRUCT[t];
  return r ? { w: s.d, d: s.w } : { w: s.w, d: s.d };
}

// localStorage that never throws (it can be missing in a sandboxed frame or private mode)
const store = {
  get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* not kept */ } },
};
