// DRIFTWOOD — shots.js
// One job: ShotDirector — the seeded screenshot harness.
// ?shot=N freezes the game on one composed frame so every screenshot is a
// real render of the game's own code: day gather, dusk build, night wolves,
// dawn survived. HP and hunger fall monotonically across the four shots.
DW.ShotDirector = (function () {
  function shotNumber() {
    var m = /[?&]shot=(\d)/.exec(window.location.search || '');
    return m ? parseInt(m[1], 10) : 0;
  }
  function selfTest() {
    return /[?&]selftest=1/.test(window.location.search || '');
  }
  function placeNearFire(state, x, y) {
    state.player.x = x;
    state.player.y = y;
  }
  function applyShot(state, n) {
    state.frozen = true;
    state.mode = 'play';
    state.bannerT = 0;
    state.msgT = 0;
    if (n === 1) {
      // Day 1 morning: Wren mid-chop on driftwood, sun high, full bars.
      state.day = 1;
      state.t = 0.18;
      state.player.hp = 100;
      state.player.hunger = 100;
      state.inv = { wood: 3, stone: 1, berries: 1, fiber: 1 };
      var node = state.world.nodes[0];
      placeNearFire(state, node.x + 52, node.y + 30);
      state.player.chopTarget = node;
      state.player.chopT = DW.CFG.chopTime * 0.45;
      state.player.face = -1;
      // The frame is frozen, so the gain text is staged outright: the chop
      // is mid-swing and the wood it earns already floats over the node.
      state.floaters.push({ x: node.x, y: node.y - 58, text: '+1 WOOD', t: 1.2, color: '#ffd94d' });
    } else if (n === 2) {
      // Day 1 dusk: campfire lit, lean-to half built, orange sky.
      state.day = 1;
      state.t = 0.60;
      state.player.hp = 96;
      state.player.hunger = 78;
      state.inv = { wood: 2, stone: 1, berries: 3, fiber: 2 };
      state.fire.built = true;
      state.fire.lit = true;
      state.fire.x = 700;
      state.fire.y = 430;
      state.fire.fuel = 82;
      state.shelter.built = true;
      state.shelter.progress = 0.5;
      state.shelter.x = 560;
      state.shelter.y = 450;
      // Stand to the right of the fire, facing it: the name tag stays clear
      // of the flame and the brightest part of the glow.
      placeNearFire(state, 792, 500);
      state.player.face = -1;
    } else if (n === 3) {
      // Night 1: wolves held at the firelight edge, moon up, Wren by the fire.
      state.day = 1;
      state.t = 0.78;
      state.player.hp = 82;
      state.player.hunger = 61;
      state.inv = { wood: 1, stone: 0, berries: 1, fiber: 1 };
      state.fire.built = true;
      state.fire.lit = true;
      state.fire.x = 640;
      state.fire.y = 430;
      state.fire.fuel = 55;
      state.shelter.built = true;
      state.shelter.progress = 1;
      state.shelter.x = 520;
      state.shelter.y = 460;
      // Stand to the right of the fire, facing it: the name tag stays clear
      // of the flame and the brightest part of the glow.
      placeNearFire(state, 728, 482);
      state.player.face = -1;
      var lr = DW.CraftSystem.lightRadius(state);
      var rng = DW.makeRng(55);
      for (var i = 0; i < 3; i++) {
        var a = -0.7 + i * 0.7 + rng() * 0.2;
        state.wolves.push({
          x: state.fire.x + Math.cos(a) * (lr + 24),
          y: state.fire.y + Math.sin(a) * (lr + 24) * 0.6,
          state: 'held', attackCd: 0, phase: rng() * 6.28, speed: 88
        });
      }
    } else if (n === 4) {
      // Dawn Day 2: shelter complete, fire embers, sunrise, survived banner.
      state.day = 2;
      state.t = 0.96;
      state.nightsSurvived = 1;
      state.player.hp = 74;
      state.player.hunger = 48;
      // Dawn inventory is exactly the night inventory: nothing was
      // gathered overnight, so nothing appears out of nowhere.
      state.inv = { wood: 1, stone: 0, berries: 1, fiber: 1 };
      state.fire.built = true;
      state.fire.lit = true;
      state.fire.x = 640;
      state.fire.y = 430;
      state.fire.fuel = 18;
      state.shelter.built = true;
      state.shelter.progress = 1;
      state.shelter.x = 520;
      state.shelter.y = 460;
      placeNearFire(state, 700, 505);
      state.player.face = 1;
      state.banner = 'DAY 2 — SURVIVED THE NIGHT';
      state.bannerT = 99;
    }
  }
  return { shotNumber: shotNumber, selfTest: selfTest, applyShot: applyShot };
})();
