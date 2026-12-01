// DRIFTWOOD — hud.js
// One job: HudRenderer — every readout, framed in the same driftwood art as
// the world: health, hunger, day + sun/moon dial, inventory strip, fire fuel,
// wolf-threat pips, messages, banners, and the title / win / lose screens.
DW.HudRenderer = (function () {
  function woodPanel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(90,61,34,0.92)';
    ctx.strokeStyle = '#3a2412';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,150,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 7);
    ctx.stroke();
  }
  function bar(ctx, x, y, w, h, frac, fill, label) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.fillStyle = fill;
    if (frac > 0) {
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, (w - 4) * DW.clamp(frac, 0, 1), h - 4, 4);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 8, y + h / 2 + 5);
  }
  function draw(ctx, state) {
    var p = state.player;
    var phase = DW.DayNightCycle.phaseOf(state.t);
    woodPanel(ctx, 12, 10, 560, 64);
    bar(ctx, 24, 20, 210, 20, p.hp / 100, '#e14b4b', 'HP ' + Math.round(p.hp));
    bar(ctx, 24, 46, 210, 20, p.hunger / 100, '#f2a541', 'HUNGER ' + Math.round(p.hunger));
    // Day + sun/moon dial.
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('DAY ' + state.day + '  •  ' + phase.toUpperCase(), 252, 32);
    ctx.fillStyle = '#fff3c4';
    ctx.font = '13px sans-serif';
    ctx.fillText(state.nightsSurvived + ' / ' + DW.CFG.nightsToWin + ' nights survived', 252, 56);
    ctx.save();
    ctx.translate(528, 42);
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.stroke();
    var a = -Math.PI / 2 + state.t * Math.PI * 2;
    ctx.fillStyle = phase === 'night' ? '#e8ecff' : '#ffd94d';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 16, Math.sin(a) * 16, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Wolf-threat pips.
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('WOLVES', 592, 30);
    for (var i = 0; i < 4; i++) {
      ctx.fillStyle = i < state.wolves.length ? '#ff5a5a' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(600 + i * 22, 50, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // One dark-backed line for wolves held at the firelight — the only
    // held-wolf text in the game, bold and high contrast so it reads even
    // at thumbnail size.
    var held = 0;
    for (var h = 0; h < state.wolves.length; h++) if (state.wolves[h].state === 'held') held++;
    if (held > 0) {
      var heldLine = held + (held === 1 ? ' WOLF' : ' WOLVES') + ' HELD BY THE FIRELIGHT';
      ctx.font = 'bold 16px sans-serif';
      var heldW = ctx.measureText(heldLine).width;
      ctx.fillStyle = 'rgba(8,10,22,0.78)';
      ctx.beginPath();
      ctx.roundRect(584, 66, heldW + 20, 26);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.textAlign = 'left';
      ctx.fillText(heldLine, 594, 84);
    }
    // Fire fuel gauge.
    if (state.fire.built) {
      woodPanel(ctx, 12, 82, 220, 34);
      ctx.fillStyle = '#fff3c4';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(state.fire.lit ? 'FIRE FUEL' : 'FIRE OUT — press F', 22, 97);
      bar(ctx, 22, 100, 200, 10, state.fire.fuel / 100, '#ff8a3d', '');
    }
    // Inventory strip.
    var items = [['WOOD', state.inv.wood, '#a9804e'], ['STONE', state.inv.stone, '#9a938a'], ['BERRIES', state.inv.berries, '#e14b6a'], ['FIBER', state.inv.fiber, '#5da85f']];
    woodPanel(ctx, DW.W - 452, DW.H - 52, 440, 40);
    for (var j = 0; j < items.length; j++) {
      var x = DW.W - 438 + j * 108;
      ctx.fillStyle = items[j][2];
      ctx.fillRect(x, DW.H - 40, 16, 16);
      ctx.strokeStyle = '#3a2412';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, DW.H - 40, 16, 16);
      ctx.fillStyle = '#fff3c4';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(items[j][0] + ' ' + items[j][1], x + 22, DW.H - 27);
    }
    // Controls hint.
    ctx.fillStyle = 'rgba(255,243,196,0.9)';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('WASD move  •  E/click gather  •  Q eat berry  •  1 campfire  •  2 lean-to  •  F stoke fire  •  P pause  •  M mute', 12, DW.H - 12);
    // Message line.
    if (state.msgT > 0) {
      ctx.fillStyle = '#fff3c4';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.msg, DW.W / 2, 108);
    }
    // Banner.
    if (state.bannerT > 0) {
      ctx.save();
      ctx.globalAlpha = DW.clamp(state.bannerT, 0, 1);
      ctx.fillStyle = 'rgba(30,20,10,0.75)';
      ctx.fillRect(0, DW.H / 2 - 46, DW.W, 72);
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.banner, DW.W / 2, DW.H / 2);
      ctx.restore();
    }
    // Floaters: a dark pill behind the gain text so it reads over sand,
    // sea and firelight alike.
    for (var f = 0; f < state.floaters.length; f++) {
      var fl = state.floaters[f];
      ctx.globalAlpha = DW.clamp(fl.t, 0, 1);
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      var flY = fl.y - (1.2 - fl.t) * 30;
      var flW = ctx.measureText(fl.text).width;
      ctx.fillStyle = 'rgba(10,12,24,0.62)';
      ctx.beginPath();
      ctx.roundRect(fl.x - flW / 2 - 7, flY - 14, flW + 14, 19);
      ctx.fill();
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, flY);
      ctx.globalAlpha = 1;
    }
    if (state.mode === 'title') drawTitle(ctx);
    else if (state.mode === 'won') drawEnd(ctx, 'SURVIVED', 'Three nights on the isle — Wren sails home at dawn.', '#ffd94d');
    else if (state.mode === 'lost') drawEnd(ctx, 'THE TIDE TAKES YOU', 'Wren\'s strength failed on the isle. Press R to try again.', '#ff8a8a');
    else if (state.mode === 'paused') {
      ctx.fillStyle = 'rgba(10,10,30,0.6)';
      ctx.fillRect(0, 0, DW.W, DW.H);
      ctx.fillStyle = '#fff3c4';
      ctx.font = 'bold 40px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', DW.W / 2, DW.H / 2);
      ctx.font = '16px sans-serif';
      ctx.fillText('Press P to keep surviving', DW.W / 2, DW.H / 2 + 34);
    }
  }
  function drawTitle(ctx) {
    ctx.fillStyle = 'rgba(10,20,40,0.55)';
    ctx.fillRect(0, 0, DW.W, DW.H);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DRIFTWOOD', DW.W / 2, 220);
    ctx.fillStyle = '#fff3c4';
    ctx.font = '20px sans-serif';
    ctx.fillText('A castaway. A tidal isle. Three nights of gloom wolves.', DW.W / 2, 260);
    ctx.font = '16px sans-serif';
    ctx.fillText('Gather by day. Build a campfire and a lean-to. Stay in the light after dark.', DW.W / 2, 292);
    ctx.fillText('Eat berries (Q) when hunger bites. Survive 3 nights to win.', DW.W / 2, 318);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Click or press Enter to begin', DW.W / 2, 380);
    ctx.fillStyle = '#fff3c4';
    ctx.font = '14px sans-serif';
    ctx.fillText('WASD / arrows move  •  E gather  •  1 campfire (5 wood + 3 stone)  •  2 lean-to (8 wood + 4 fiber)  •  F stoke fire', DW.W / 2, 430);
  }
  function drawEnd(ctx, title, sub, color) {
    ctx.fillStyle = 'rgba(10,10,20,0.65)';
    ctx.fillRect(0, 0, DW.W, DW.H);
    ctx.fillStyle = color;
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, DW.W / 2, DW.H / 2 - 10);
    ctx.fillStyle = '#fff3c4';
    ctx.font = '19px sans-serif';
    ctx.fillText(sub, DW.W / 2, DW.H / 2 + 30);
    ctx.font = '16px sans-serif';
    ctx.fillText('Press R to play again', DW.W / 2, DW.H / 2 + 64);
  }
  return { draw: draw };
})();
