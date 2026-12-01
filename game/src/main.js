// DRIFTWOOD — main.js
// One job: the game itself — state, the loop, and the world render.
// HealthSystem, HungerSystem and Inventory live here because they are the
// player's own vitals; the named systems in the other files do the rest.
DW.HealthSystem = {
  damage: function (state, amount, why) {
    if (state.mode !== 'play' || state.frozen) return;
    state.player.hp = DW.clamp(state.player.hp - amount, 0, 100);
    state.player.hurtT = 0.5;
    state.msg = why;
    state.msgT = 2;
    DW.AudioSynth.hurt();
    if (state.player.hp <= 0) state.mode = 'lost';
  },
  heal: function (state, amount) {
    state.player.hp = DW.clamp(state.player.hp + amount, 0, 100);
  }
};
DW.HungerSystem = {
  update: function (state, dt) {
    var p = state.player;
    p.hunger = DW.clamp(p.hunger - DW.CFG.hungerDrain * dt, 0, 100);
    if (p.hunger <= 0) {
      p.hp = DW.clamp(p.hp - DW.CFG.starveDps * dt, 0, 100);
      if (p.hp <= 0) state.mode = 'lost';
    }
  },
  eatBerry: function (state) {
    var p = state.player;
    if (state.inv.berries < 1) { state.msg = 'No berries — gather a berry bush.'; state.msgT = 2; return false; }
    state.inv.berries -= 1;
    p.hunger = DW.clamp(p.hunger + 26, 0, 100);
    DW.HealthSystem.heal(state, 3);
    state.floaters.push({ x: p.x, y: p.y - 44, text: '+26 hunger', t: 1.2, color: '#ffd94d' });
    DW.AudioSynth.eat();
    return true;
  }
};

function newGameState() {
  return {
    mode: 'title',
    day: 1,
    t: 0.12,
    nightsSurvived: 0,
    frozen: false,
    world: DW.WorldGen.buildWorld(),
    player: { x: 640, y: 400, hp: 100, hunger: 100, face: 1, moving: false, chopT: 0, chopTarget: null, hurtT: 0, walk: 0 },
    inv: { wood: 0, stone: 0, berries: 2, fiber: 0 },
    fire: { built: false, lit: false, x: 0, y: 0, fuel: 0 },
    shelter: { built: false, progress: 0, x: 0, y: 0 },
    wolves: [],
    floaters: [],
    msg: '',
    msgT: 0,
    banner: '',
    bannerT: 0,
    elapsed: 0
  };
}

function drawPlayer(ctx, state) {
  var p = state.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.hurtT > 0 && Math.floor(p.hurtT * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  var bob = p.moving ? Math.sin(p.walk * 10) * 2 : 0;
  // Legs, body, satchel, head, wide-brim hat.
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(-9, 2 + bob, 7, 12);
  ctx.fillRect(2, 2 - bob, 7, 12);
  ctx.fillStyle = '#c96f3f';
  ctx.beginPath();
  ctx.roundRect(-13, -14, 26, 20, 7);
  ctx.fill();
  ctx.strokeStyle = '#7a3f22';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(p.face > 0 ? 8 : -16, -10, 8, 12);
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(0, -22, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a3f22';
  ctx.stroke();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.arc(p.face * 4, -23, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c25a';
  ctx.beginPath();
  ctx.ellipse(0, -28, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a8842a';
  ctx.stroke();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.ellipse(0, -32, 11, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Chop swing: a pale motion arc, the wooden handle, and a steel axe
  // head at its tip, so the swing reads clearly even at thumbnail size.
  if (p.chopT > 0) {
    var a0 = p.face > 0 ? -1.13 : -2.79;
    var a1 = p.face > 0 ? -0.35 : -2.01;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.face * 12, -8, 38, a0, a1);
    ctx.stroke();
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 4;
    var sw = Math.sin((1 - p.chopT / DW.CFG.chopTime) * Math.PI) * 14;
    ctx.beginPath();
    ctx.moveTo(p.face * 12, -8);
    ctx.lineTo(p.face * (26 + sw), -20 - sw);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd4';
    ctx.strokeStyle = '#5a5a5a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.face * (26 + sw), -20 - sw, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  // Name tag, on a dark pill so it reads over fire glow and bright sand.
  ctx.font = 'bold 12px sans-serif';
  var tw = ctx.measureText('WREN').width;
  ctx.fillStyle = 'rgba(10,12,24,0.62)';
  ctx.beginPath();
  ctx.roundRect(p.x - tw / 2 - 7, p.y - 56, tw + 14, 17);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.textAlign = 'center';
  ctx.fillText('WREN', p.x, p.y - 44);
}

function drawScene(ctx, state) {
  var sky = DW.DayNightCycle.skyFor(state.t);
  var night = DW.DayNightCycle.phaseOf(state.t) === 'night';
  // Sky.
  var grad = ctx.createLinearGradient(0, 0, 0, DW.H);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(1, sky.bot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, DW.W, DW.H);
  // Sun or moon.
  var sp = DW.DayNightCycle.sunPos(state.t);
  ctx.fillStyle = sky.sun;
  ctx.beginPath();
  ctx.arc(sp.x, sp.y, night ? 26 : 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.arc(sp.x, sp.y, night ? 36 : 46, 0, Math.PI * 2);
  ctx.fill();
  if (night) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    var rng = DW.makeRng(7);
    for (var i = 0; i < 40; i++) {
      ctx.fillRect(rng() * DW.W, rng() * 200, 2, 2);
    }
  }
  DW.WorldGen.drawTerrain(ctx, state.world, sky);
  DW.GatherSystem.drawNodes(ctx, state, night);
  DW.CraftSystem.drawShelter(ctx, state);
  DW.CraftSystem.drawFire(ctx, state, state.elapsed);
  DW.WorldGen.drawPalms(ctx, state.world, night);
  drawPlayer(ctx, state);
  DW.WolfAI.drawWolves(ctx, state);
  // Firelight glow + night darkening (drawn over the world, under the HUD).
  if (state.fire.built && state.fire.lit) {
    var lr = DW.CraftSystem.lightRadius(state);
    var glow = ctx.createRadialGradient(state.fire.x, state.fire.y, 10, state.fire.x, state.fire.y, lr);
    glow.addColorStop(0, 'rgba(255,170,60,0.45)');
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(state.fire.x - lr, state.fire.y - lr, lr * 2, lr * 2);
  }
  if (night) {
    if (state.fire.built && state.fire.lit) {
      // Night darkening with a transparent hole around the firelight.
      var lr2 = DW.CraftSystem.lightRadius(state);
      var dark = ctx.createRadialGradient(state.fire.x, state.fire.y, lr2 * 0.55, state.fire.x, state.fire.y, Math.max(DW.W, DW.H) * 0.75);
      dark.addColorStop(0, 'rgba(10,14,48,0)');
      dark.addColorStop(0.45, 'rgba(10,14,48,0.22)');
      dark.addColorStop(1, 'rgba(10,14,48,0.42)');
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, DW.W, DW.H);
    } else {
      ctx.fillStyle = 'rgba(10,14,48,0.34)';
      ctx.fillRect(0, 0, DW.W, DW.H);
    }
  }
  DW.HudRenderer.draw(ctx, state);
}

function updateGame(state, input, dt) {
  if (state.frozen || state.mode !== 'play') return;
  state.elapsed += dt;
  state.msgT = Math.max(0, state.msgT - dt);
  state.bannerT = Math.max(0, state.bannerT - dt);
  state.player.hurtT = Math.max(0, state.player.hurtT - dt);
  for (var i = state.floaters.length - 1; i >= 0; i--) {
    state.floaters[i].t -= dt;
    if (state.floaters[i].t <= 0) state.floaters.splice(i, 1);
  }
  var mv = DW.InputManager.moveVector(input);
  var p = state.player;
  if (mv.x !== 0 || mv.y !== 0) {
    p.moving = true;
    p.walk += dt;
    if (mv.x !== 0) p.face = mv.x > 0 ? 1 : -1;
    var nx = p.x + mv.x * DW.CFG.playerSpeed * dt;
    var ny = p.y + mv.y * DW.CFG.playerSpeed * dt;
    if (DW.WorldGen.onIsland(state.world, nx, p.y)) p.x = nx;
    if (DW.WorldGen.onIsland(state.world, p.x, ny)) p.y = ny;
  } else {
    p.moving = false;
  }
  if (input.clicked) {
    var node = DW.GatherSystem.nearestNode(state, input.mouseX, input.mouseY);
    if (node && DW.dist(p.x, p.y, node.x, node.y) < DW.CFG.gatherRange + 40) {
      p.x = node.x + 52;
      DW.GatherSystem.startGather(state);
    }
  }
  DW.GatherSystem.update(state, dt);
  DW.CraftSystem.update(state, dt);
  DW.HungerSystem.update(state, dt);
  DW.WolfAI.update(state, dt);
  DW.DayNightCycle.advance(state, dt);
  if (state.mode === 'won') DW.AudioSynth.winJingle();
}

function onAction(state, input, key) {
  DW.AudioSynth.ensure();
  if (state.mode === 'title' && (key === 'enter' || key === 'click' || key === ' ')) {
    state.mode = 'play';
    state.banner = 'DAY 1 — GATHER BEFORE DARK';
    state.bannerT = 3;
    return;
  }
  if ((state.mode === 'won' || state.mode === 'lost') && (key === 'r' || key === 'enter' || key === 'click')) {
    var fresh = newGameState();
    fresh.mode = 'play';
    DW.__state = fresh;
    return;
  }
  if (key === 'p' && (state.mode === 'play' || state.mode === 'paused')) {
    state.mode = state.mode === 'play' ? 'paused' : 'play';
    return;
  }
  if (key === 'm') {
    DW.AudioSynth.setMuted(!DW.AudioSynth.isMuted());
    state.msg = DW.AudioSynth.isMuted() ? 'Sound muted.' : 'Sound on.';
    state.msgT = 1.5;
    return;
  }
  if (state.mode !== 'play' || state.frozen) return;
  if (key === 'e') DW.GatherSystem.startGather(state);
  else if (key === 'q') DW.HungerSystem.eatBerry(state);
  else if (key === '1') DW.CraftSystem.tryCampfire(state);
  else if (key === '2') DW.CraftSystem.tryShelter(state);
  else if (key === 'f') DW.CraftSystem.stokeFire(state);
  else if (key === 'click') {
    var node = DW.GatherSystem.nearestNode(state, input.mouseX, input.mouseY);
    if (node) DW.GatherSystem.startGather(state);
  }
}

// Self-test (?selftest=1): scripted play that proves move/gather/craft change
// real game state, and writes the results into #status for --dump-dom.
function runSelfTest(state, input) {
  var out = [];
  function check(name, ok) { out.push((ok ? 'PASS ' : 'FAIL ') + name); }
  state.mode = 'play';
  var x0 = state.player.x;
  input.keys['d'] = true;
  updateGame(state, input, 0.5);
  input.keys['d'] = false;
  check('move-right', state.player.x > x0);
  var node = state.world.nodes[0];
  state.player.x = node.x + 52;
  state.player.y = node.y + 30;
  var wood0 = state.inv.wood;
  DW.GatherSystem.startGather(state);
  updateGame(state, input, 0.7);
  check('gather-wood', state.inv.wood > wood0);
  state.inv.wood = 6;
  state.inv.stone = 4;
  check('craft-campfire', DW.CraftSystem.tryCampfire(state) && state.fire.built && state.fire.lit);
  state.inv.wood = 8;
  state.inv.fiber = 4;
  check('craft-shelter-stage1', DW.CraftSystem.tryShelter(state) && state.shelter.progress === 0.5);
  check('craft-shelter-stage2', DW.CraftSystem.tryShelter(state) && state.shelter.progress === 1);
  state.inv.berries = 2;
  var h0 = state.player.hunger;
  state.player.hunger = 50;
  check('eat-berry', DW.HungerSystem.eatBerry(state) && state.player.hunger > 50 && state.inv.berries === 1);
  state.t = 0.66;
  DW.WolfAI.spawnNight(state);
  check('wolves-spawn', state.wolves.length >= 2);
  var hp0 = state.player.hp;
  DW.HealthSystem.damage(state, 5, 'test');
  check('wolf-damage', state.player.hp === hp0 - 5);
  check('fire-light', DW.CraftSystem.lightRadius(state) > 100);
  var el = document.getElementById('status');
  if (el) el.textContent = 'SELFTEST ' + out.join(' | ');
  document.title = 'SELFTEST ' + out.join(' | ');
  return out;
}

function boot() {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  canvas.width = DW.W;
  canvas.height = DW.H;
  var state = newGameState();
  DW.__state = state;
  var input = DW.InputManager.create();
  DW.InputManager.attach(input, canvas, function (key) {
    onAction(DW.__state, input, key);
  });
  var shot = DW.ShotDirector.shotNumber();
  if (shot >= 1 && shot <= 4) DW.ShotDirector.applyShot(state, shot);
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!state.frozen) updateGame(DW.__state, input, dt);
    state = DW.__state;
    drawScene(ctx, state);
    DW.InputManager.endFrame(input);
    requestAnimationFrame(frame);
  }
  if (DW.ShotDirector.selfTest()) {
    runSelfTest(state, input);
    drawScene(ctx, state);
  } else {
    requestAnimationFrame(frame);
  }
}
window.addEventListener('DOMContentLoaded', boot);
