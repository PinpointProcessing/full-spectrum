'use strict';
// Beachhead: synthesised sound. No files: gunfire, blasts and surf are shaped noise and tones.

const AU = { ctx: null, master: null, noise: null, on: localStorage.getItem('bh.sound') !== 'off', last: {}, surf: null };

function audioStart() {
  if (AU.ctx || !window.AudioContext && !window.webkitAudioContext) return;
  const C = window.AudioContext || window.webkitAudioContext;
  const ctx = new C();
  AU.ctx = ctx;
  AU.master = ctx.createGain(); AU.master.gain.value = AU.on ? .55 : 0;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
  AU.master.connect(comp); comp.connect(ctx.destination);
  const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  AU.noise = buf;
  // surf and a far-off barrage, always there, quiet
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = .05;
  const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = .11; lfoG.gain.value = .035;
  lfo.connect(lfoG); lfoG.connect(gain.gain); lfo.start();
  src.connect(lp); lp.connect(gain); gain.connect(AU.master); src.start();
  AU.surf = gain;
}
function audioToggle() {
  AU.on = !AU.on;
  localStorage.setItem('bh.sound', AU.on ? 'on' : 'off');
  if (AU.master) AU.master.gain.value = AU.on ? .55 : 0;
  return AU.on;
}

function noiseHit(t0, vol, f, q, dur, type, pan) {
  const ctx = AU.ctx;
  const s = ctx.createBufferSource(); s.buffer = AU.noise;
  const fl = ctx.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.0008, t0 + dur);
  const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  s.connect(fl); fl.connect(g);
  if (p) { p.pan.value = pan || 0; g.connect(p); p.connect(AU.master); } else g.connect(AU.master);
  s.start(t0, Math.random() * 1.5, dur + .05);
}
function thump(t0, vol, f0, f1, dur) {
  const ctx = AU.ctx, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.0008, t0 + dur);
  o.connect(g); g.connect(AU.master); o.start(t0); o.stop(t0 + dur + .05);
}

// a sound at a spot on the field; quieter the further it is from the middle of the view
function sfx(kind, x, z) {
  if (!AU.ctx || !AU.on || AU.ctx.state !== 'running') return;
  const now = AU.ctx.currentTime;
  const gap = { rifle: .03, carbine: .03, mg: .045, mg42: .035, coax: .045, boom: .05, big: .08 }[kind] || .02;
  if (AU.last[kind] && now - AU.last[kind] < gap) return;
  AU.last[kind] = now;
  const d = x === undefined ? 0 : dist(x, z, R.cam.x, R.cam.z);
  const v = clamp(1.15 - d / 140, .08, 1);
  const pan = x === undefined ? 0 : clamp((x - R.cam.x) / 60, -.8, .8);
  switch (kind) {
    case 'rifle': case 'carbine': noiseHit(now, .5 * v, 1700, .7, .14, 'bandpass', pan); noiseHit(now, .35 * v, 300, .8, .2, 'lowpass', pan); break;
    case 'mg': case 'coax': noiseHit(now, .35 * v, 1300, .8, .08, 'bandpass', pan); noiseHit(now, .25 * v, 260, .8, .12, 'lowpass', pan); break;
    case 'mg42': noiseHit(now, .32 * v, 2100, .9, .06, 'bandpass', pan); noiseHit(now, .22 * v, 380, .8, .09, 'lowpass', pan); break;
    case 'boom': noiseHit(now, .9 * v, 500, .5, 1.1, 'lowpass', pan); thump(now, .7 * v, 110, 38, .6); break;
    case 'big': noiseHit(now, 1.1 * v, 380, .5, 2.2, 'lowpass', pan); thump(now, .9 * v, 90, 28, 1.1); break;
    case 'cannon': case 'tank75': case 'kwk': case 'pak': noiseHit(now, .9 * v, 900, .6, .5, 'lowpass', pan); thump(now, .6 * v, 140, 50, .35); break;
    case 'mortar': thump(now, .45 * v, 180, 70, .25); noiseHit(now, .2 * v, 600, 1, .2, 'bandpass', pan); break;
    case 'rocket': { const s = AU.ctx.createBufferSource(); s.buffer = AU.noise; const f = AU.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(600, now); f.frequency.exponentialRampToValueAtTime(2400, now + .5); const g = AU.ctx.createGain(); g.gain.setValueAtTime(.4 * v, now); g.gain.exponentialRampToValueAtTime(.001, now + .6); s.connect(f); f.connect(g); g.connect(AU.master); s.start(now, 0, .7); break; }
    case 'radio': for (let i = 0; i < 2; i++) { const o = AU.ctx.createOscillator(), g = AU.ctx.createGain(); o.frequency.value = 1150; g.gain.setValueAtTime(.08, now + i * .16); g.gain.setValueAtTime(0, now + i * .16 + .09); o.connect(g); g.connect(AU.master); o.start(now + i * .16); o.stop(now + i * .16 + .1); } break;
    case 'ui': { const o = AU.ctx.createOscillator(), g = AU.ctx.createGain(); o.frequency.value = 660; g.gain.setValueAtTime(.05, now); g.gain.exponentialRampToValueAtTime(.001, now + .08); o.connect(g); g.connect(AU.master); o.start(now); o.stop(now + .1); break; }
  }
}
