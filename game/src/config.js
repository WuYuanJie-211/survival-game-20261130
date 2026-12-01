// DRIFTWOOD — config.js
// One job: the shared namespace, tuning constants and tiny math helpers.
// Every other file hangs its system off the DW namespace defined here.
var DW = DW || {};
DW.W = 1280;
DW.H = 720;
DW.CFG = {
  playerSpeed: 205,
  playerRadius: 22,
  gatherRange: 96,
  chopTime: 0.55,
  dayLength: 80,
  nightLength: 48,
  hungerDrain: 0.42,
  starveDps: 2.2,
  wolfDamage: 8,
  wolfSpeed: 88,
  fireMaxFuel: 100,
  fireDrain: 1.15,
  fireLightBase: 150,
  fireLightPerFuel: 1.1,
  fireCost: { wood: 5, stone: 3 },
  shelterCostA: { wood: 4, fiber: 2 },
  shelterCostB: { wood: 4, fiber: 2 },
  nightsToWin: 3,
  wolfCountBase: 2
};
DW.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
DW.lerp = function (a, b, t) { return a + (b - a) * t; };
DW.dist = function (x1, y1, x2, y2) {
  var dx = x2 - x1, dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
};
// mulberry32 — deterministic seeded RNG so replays and screenshots are stable.
DW.makeRng = function (seed) {
  var s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    var t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
DW.rng = DW.makeRng(20261130);
