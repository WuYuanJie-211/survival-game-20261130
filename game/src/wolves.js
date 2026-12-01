// DRIFTWOOD — wolves.js
// One job: WolfAI — the night threat. Gloom wolves spawn at the treeline when
// night falls, close on Wren, but halt at the campfire's light edge and pace
// there; outside the light (or if the fire dies) they attack. At dawn they flee.
DW.WolfAI = (function () {
  function spawnNight(state) {
    var n = DW.CFG.wolfCountBase + Math.min(state.day - 1, 2);
    var rng = DW.makeRng(4000 + state.day * 97);
    for (var i = 0; i < n; i++) {
      var edge = rng() < 0.5 ? -1 : 1;
      state.wolves.push({
        x: state.world.cx + edge * (state.world.rx - 40),
        y: state.world.cy + (rng() - 0.5) * 260,
        state: 'stalk',
        attackCd: 0,
        phase: rng() * 6.28,
        speed: DW.CFG.wolfSpeed + rng() * 22
      });
    }
    DW.AudioSynth.growl();
  }
  function fleeAll(state) {
    for (var i = 0; i < state.wolves.length; i++) state.wolves[i].state = 'flee';
  }
  function update(state, dt) {
    var p = state.player;
    var lightR = DW.CraftSystem.lightRadius(state);
    for (var i = state.wolves.length - 1; i >= 0; i--) {
      var w = state.wolves[i];
      w.attackCd -= dt;
      w.phase += dt * 3;
      if (w.state === 'flee') {
        var dx = w.x - state.world.cx, dy = w.y - state.world.cy;
        var d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        w.x += (dx / d) * 160 * dt;
        w.y += (dy / d) * 160 * dt;
        if (d > state.world.rx + 120) state.wolves.splice(i, 1);
        continue;
      }
      var dFire = state.fire.built ? DW.dist(w.x, w.y, state.fire.x, state.fire.y) : 9999;
      var dPlayer = DW.dist(w.x, w.y, p.x, p.y);
      var playerLit = state.fire.built && state.fire.lit && DW.dist(p.x, p.y, state.fire.x, state.fire.y) < lightR;
      if (state.fire.built && state.fire.lit && dFire < lightR + 26) {
        // Held at the light's edge: pace sideways, pale eyes on Wren.
        w.state = 'held';
        var tx = state.fire.x + Math.cos(w.phase * 0.4) * (lightR + 20);
        var ty = state.fire.y + Math.sin(w.phase * 0.4) * (lightR + 20) * 0.45;
        w.x += DW.clamp(tx - w.x, -1, 1) * 55 * dt;
        w.y += DW.clamp(ty - w.y, -1, 1) * 55 * dt;
        continue;
      }
      w.state = 'stalk';
      var mx = (p.x - w.x) / Math.max(1, dPlayer);
      var my = (p.y - w.y) / Math.max(1, dPlayer);
      var sp = w.speed * (playerLit ? 0.45 : 1);
      w.x += mx * sp * dt;
      w.y += my * sp * dt;
      if (dPlayer < 44 && w.attackCd <= 0) {
        w.attackCd = 1.3;
        DW.HealthSystem.damage(state, DW.CFG.wolfDamage, 'A gloom wolf bites Wren!');
        DW.AudioSynth.growl();
      }
    }
  }
  function drawWolves(ctx, state) {
    for (var i = 0; i < state.wolves.length; i++) {
      var w = state.wolves[i];
      ctx.save();
      ctx.translate(w.x, w.y);
      var facing = state.player.x >= w.x ? 1 : -1;
      ctx.scale(facing, 1);
      ctx.fillStyle = '#232338';
      ctx.strokeStyle = '#0e0e1a';
      ctx.lineWidth = 3;
      // Body, head, ears, tail, legs.
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(24, -8, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(18, -16);
      ctx.lineTo(22, -26);
      ctx.lineTo(27, -15);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-24, -4);
      ctx.quadraticCurveTo(-40, -12, -38, 4);
      ctx.quadraticCurveTo(-30, 2, -24, 4);
      ctx.fill();
      var step = Math.sin(w.phase * 2) * 3;
      ctx.fillRect(-18, 8, 5, 12 + step);
      ctx.fillRect(-6, 8, 5, 12 - step);
      ctx.fillRect(8, 8, 5, 12 + step);
      ctx.fillRect(18, 8, 5, 12 - step);
      // Pale eyes — the readable threat at night.
      ctx.fillStyle = w.state === 'held' ? '#ffe9a8' : '#bfe9ff';
      ctx.beginPath();
      ctx.arc(27, -10, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Held wolves carry no per-wolf text any more: the single HUD line
      // below the pips states how many are held, so the label is never
      // repeated over the night sand. Each held wolf instead gets one
      // small flame badge above it, marking the light that holds it.
      if (w.state === 'held') {
        ctx.fillStyle = '#ff8a3d';
        ctx.beginPath();
        ctx.ellipse(w.x, w.y - 36, 6, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd94d';
        ctx.beginPath();
        ctx.ellipse(w.x, w.y - 34, 3, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return { spawnNight: spawnNight, fleeAll: fleeAll, update: update, drawWolves: drawWolves };
})();
