// DRIFTWOOD — craft.js
// One job: CraftSystem — spend gathered resources to build things that answer
// a danger. Campfire (1) holds the wolves back with light; lean-to shelter (2)
// is built in two stages and shelters Wren at dawn. F stokes a dying fire.
DW.CraftSystem = (function () {
  function canAfford(inv, cost) {
    for (var k in cost) if (inv[k] < cost[k]) return false;
    return true;
  }
  function pay(inv, cost) {
    for (var k in cost) inv[k] -= cost[k];
  }
  function costText(cost) {
    var parts = [];
    for (var k in cost) parts.push(cost[k] + ' ' + k);
    return parts.join(' + ');
  }
  function tryCampfire(state) {
    var p = state.player;
    if (state.fire.built) { state.msg = 'Campfire already built — press F near it to stoke it.'; state.msgT = 2.5; return false; }
    if (!canAfford(state.inv, DW.CFG.fireCost)) {
      state.msg = 'Campfire needs ' + costText(DW.CFG.fireCost) + ' — gather more.';
      state.msgT = 2.5;
      return false;
    }
    pay(state.inv, DW.CFG.fireCost);
    state.fire.built = true;
    state.fire.lit = true;
    state.fire.x = p.x + 56;
    state.fire.y = p.y + 26;
    state.fire.fuel = DW.CFG.fireMaxFuel;
    state.msg = 'Campfire lit! Its light holds the wolves back.';
    state.msgT = 3;
    DW.AudioSynth.craft();
    return true;
  }
  function tryShelter(state) {
    var p = state.player;
    var sh = state.shelter;
    if (sh.built && sh.progress >= 1) { state.msg = 'Shelter complete.'; state.msgT = 2; return false; }
    var cost = sh.progress >= 0.5 ? DW.CFG.shelterCostB : DW.CFG.shelterCostA;
    if (!canAfford(state.inv, cost)) {
      state.msg = 'Shelter needs ' + costText(cost) + '.';
      state.msgT = 2.5;
      return false;
    }
    pay(state.inv, cost);
    if (!sh.built) {
      sh.built = true;
      sh.x = p.x - 70;
      sh.y = p.y + 30;
      sh.progress = 0.5;
      state.msg = 'Lean-to frame up — press 2 again to finish it.';
    } else {
      sh.progress = 1;
      state.msg = 'Lean-to complete — a roof over Wren at dawn.';
    }
    state.msgT = 3;
    DW.AudioSynth.craft();
    return true;
  }
  function stokeFire(state) {
    var f = state.fire;
    if (!f.built) return false;
    if (DW.dist(state.player.x, state.player.y, f.x, f.y) > 130) {
      state.msg = 'Move closer to the fire to stoke it.';
      state.msgT = 2;
      return false;
    }
    if (state.inv.wood < 1) { state.msg = 'No wood to stoke with.'; state.msgT = 2; return false; }
    state.inv.wood -= 1;
    f.fuel = DW.clamp(f.fuel + 28, 0, DW.CFG.fireMaxFuel);
    if (!f.lit) { f.lit = true; state.msg = 'The fire catches again!'; } else state.msg = 'Fire stoked (+fuel).';
    state.msgT = 2;
    DW.AudioSynth.craft();
    return true;
  }
  function lightRadius(state) {
    var f = state.fire;
    if (!f.built || !f.lit) return 0;
    return DW.CFG.fireLightBase + f.fuel * DW.CFG.fireLightPerFuel * 0.6;
  }
  function update(state, dt) {
    var f = state.fire;
    if (f.built && f.lit) {
      f.fuel -= DW.CFG.fireDrain * dt;
      if (f.fuel <= 0) {
        f.fuel = 0;
        f.lit = false;
        state.msg = 'The campfire died! The dark is no longer safe.';
        state.msgT = 3.5;
      }
    }
  }
  function drawFire(ctx, state, t) {
    var f = state.fire;
    if (!f.built) return;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.fillStyle = '#6b6f75';
    for (var i = 0; i < 6; i++) {
      var a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 22, Math.sin(a) * 8 + 6, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8a6a42';
    ctx.beginPath();
    ctx.ellipse(-12, 4, 16, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(12, 4, 16, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    if (f.lit) {
      var flick = 1 + Math.sin(t * 9) * 0.12 + Math.sin(t * 23) * 0.06;
      ctx.fillStyle = '#ff8a3d';
      ctx.beginPath();
      ctx.ellipse(0, -12 * flick, 13 * flick, 20 * flick, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.ellipse(0, -8 * flick, 7 * flick, 12 * flick, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(120,120,120,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-8, -14);
      ctx.quadraticCurveTo(-2, -22, 2, -28);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawShelter(ctx, state) {
    var sh = state.shelter;
    if (!sh.built) return;
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#5a3d22';
    ctx.fillStyle = sh.progress >= 1 ? '#b98a52' : '#cbb28a';
    ctx.beginPath();
    ctx.moveTo(-46, 10);
    ctx.lineTo(0, -42);
    ctx.lineTo(46, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#7a5230';
    for (var i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 16, 10 - Math.abs(i) * 10);
      ctx.lineTo(i * 16, -30 + Math.abs(i) * 8);
      ctx.stroke();
    }
    if (sh.progress < 1) {
      // Dark rounded backing: the hint must read over the pale driftwood
      // pile and sand underneath it. Set a touch larger so it holds up
      // at thumbnail size.
      ctx.font = 'bold 14px sans-serif';
      var hintW = ctx.measureText('HALF BUILT — press 2').width;
      ctx.fillStyle = 'rgba(20,12,6,0.78)';
      ctx.beginPath();
      ctx.roundRect(-hintW / 2 - 8, 16, hintW + 16, 22);
      ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.textAlign = 'center';
      ctx.fillText('HALF BUILT — press 2', 0, 30);
    }
    ctx.restore();
  }
  return { tryCampfire: tryCampfire, tryShelter: tryShelter, stokeFire: stokeFire, lightRadius: lightRadius, update: update, drawFire: drawFire, drawShelter: drawShelter, costText: costText };
})();
