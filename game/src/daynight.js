// DRIFTWOOD — daynight.js
// One job: DayNightCycle — the clock that changes what is safe.
// A cycle is day, then dusk, then night, then dawn. t runs 0..1 across one day;
// the sun/moon dial, sky palette and light level all derive from t alone.
DW.DayNightCycle = (function () {
  function phaseOf(t) {
    if (t < 0.52) return 'day';
    if (t < 0.64) return 'dusk';
    if (t < 0.93) return 'night';
    return 'dawn';
  }
  function skyFor(t) {
    var phase = phaseOf(t);
    if (phase === 'day') return { top: '#7ec8e3', bot: '#cfeef7', sea: '#2fa8a0', sand: '#f2e3b8', pool: '#7fd4d0', sun: '#ffd94d', amb: 1 };
    if (phase === 'dusk') return { top: '#e8824a', bot: '#f7c98b', sea: '#3a7d8c', sand: '#e8c98f', pool: '#5fb8b0', sun: '#ff8a3d', amb: 0.85 };
    if (phase === 'night') return { top: '#1b2350', bot: '#3a3f7d', sea: '#173a4d', sand: '#8f835f', pool: '#2a5a66', sun: '#e8ecff', amb: 0.42 };
    return { top: '#f2a56b', bot: '#ffe9c4', sea: '#2f8f96', sand: '#eed9a4', pool: '#6fc4bc', sun: '#ffb347', amb: 0.9 };
  }
  function sunPos(t) {
    // Sun arcs across the sky by day, moon by night.
    var a = Math.PI * DW.clamp(t / 0.64, 0, 1);
    var mx = 120 + (DW.W - 240) * (t < 0.64 ? t / 0.64 : (t - 0.64) / 0.36);
    return { x: mx, y: 120 - Math.sin(a) * 55, angle: a };
  }
  function advance(state, dt) {
    var cycle = DW.CFG.dayLength + DW.CFG.nightLength;
    var before = DW.DayNightCycle.phaseOf(state.t);
    state.t += dt / cycle;
    if (state.t >= 1) {
      state.t -= 1;
      state.day += 1;
      state.banner = 'DAY ' + state.day;
      state.bannerT = 3;
    }
    var after = DW.DayNightCycle.phaseOf(state.t);
    if (before !== 'night' && after === 'night') {
      DW.WolfAI.spawnNight(state);
      state.banner = 'NIGHT ' + state.day + ' — THE GLOOM WOLVES COME';
      state.bannerT = 3.5;
    }
    if (before === 'night' && after === 'dawn') {
      state.nightsSurvived += 1;
      DW.WolfAI.fleeAll(state);
      if (state.nightsSurvived >= DW.CFG.nightsToWin) {
        state.mode = 'won';
      } else {
        state.banner = 'DAY ' + state.day + ' — SURVIVED THE NIGHT';
        state.bannerT = 3.5;
      }
    }
  }
  return { phaseOf: phaseOf, skyFor: skyFor, sunPos: sunPos, advance: advance };
})();
