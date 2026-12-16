'use strict';
// Beachhead: boot and the frame loop. The simulation runs in fixed steps; the view at the display's rate.

(function boot() {
  const cv = $('cv'), ov = $('ov');
  try { initRender(cv); }
  catch (e) { $('nogl').hidden = false; console.error(e); return; }
  initOverlay(ov);
  initUI();
  const stage = $('stage');
  const resize = () => {
    const r = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    resizeRender(Math.max(1, r.width), Math.max(1, r.height), dpr);
    resizeOverlay(r.width, r.height, dpr);
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  let last = performance.now(), acc = 0;
  function frame(now) {
    const real = Math.min(.1, (now - last) / 1000);
    last = now;
    if (UI.mode === 'battle' && G && !G.paused && !G.over) {
      acc += real * UI.speed;
      let n = 0;
      while (acc >= DT && n < 14) { step(DT); acc -= DT; n++; }
      if (n >= 14) acc = 0;
    }
    renderFrame(real);
    drawOverlay(real);
    uiTick(real);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // for automated checks
  window.__bh = { get G() { return G; }, R, UI, startBattle, openFortify, showMenu, step, deploy, callSupport };
})();
