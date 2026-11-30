'use strict';
/* Vòng lặp chính: requestAnimationFrame + delta time, tách update / render. */
(() => {
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const arena = new Arena();
  const player = new Fighter({ name: 'PLAYER', x: 760, facing: 1, floorY: arena.floorY,
    color: { main: '#e0323f', dark: '#8c1c26' }, trunks: '#f2f2f2' });
  const ai = new Fighter({ name: 'AI', x: 1060, facing: -1, floorY: arena.floorY,
    color: { main: '#3d8bff', dark: '#1f4f9c' }, trunks: '#161a24' });
  const fighters = [player, ai];
  let last = performance.now(), time = 0;

  function update(dt) {
    time += dt;
    for (const f of fighters) f.update(dt, f === player ? ai : player);
    arena.update(dt, fighters);
  }
  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    arena.render(ctx, time);
    ctx.save(); ctx.translate(-arena.camX, 0);
    for (const f of fighters) f.render(ctx);
    ctx.restore();
    arena.renderForeground(ctx);
  }
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 1 / 20); last = now;
    update(dt); render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
