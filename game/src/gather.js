// DRIFTWOOD — gather.js
// One job: GatherSystem — chop / harvest a node into the inventory.
// E or a mouse click on a node within range starts a short chop; finishing it
// yields the resource, depletes the node, and the node regrows after a while.
DW.GatherSystem = (function () {
  var YIELD = { driftwood: 'wood', stone: 'stone', berries: 'berries', fiber: 'fiber' };
  var LABEL = { driftwood: 'Driftwood', stone: 'Stone', berries: 'Berry bush', fiber: 'Beach grass' };
  function nearestNode(state, x, y) {
    var best = null, bestD = DW.CFG.gatherRange;
    for (var i = 0; i < state.world.nodes.length; i++) {
      var n = state.world.nodes[i];
      if (n.amount <= 0) continue;
      var d = DW.dist(x, y, n.x, n.y);
      if (d < bestD) { bestD = d; best = n; }
    }
    return best;
  }
  function startGather(state) {
    var p = state.player;
    if (p.chopT > 0) return;
    var n = nearestNode(state, p.x, p.y);
    if (!n) return;
    p.chopTarget = n;
    p.chopT = DW.CFG.chopTime;
    DW.AudioSynth.chopTick();
  }
  function update(state, dt) {
    var p = state.player;
    if (p.chopT > 0) {
      p.chopT -= dt;
      if (p.chopT <= 0) {
        p.chopT = 0;
        var n = p.chopTarget;
        p.chopTarget = null;
        if (n && n.amount > 0) {
          var res = YIELD[n.kind];
          var got = n.kind === 'berries' ? 2 : 1;
          state.inv[res] += got;
          n.amount -= 1;
          if (n.amount <= 0) n.respawn = 22;
          state.floaters.push({ x: n.x, y: n.y - 30, text: '+' + got + ' ' + res, t: 1.2, color: '#fff3c4' });
          DW.AudioSynth.pickup();
        }
      }
    }
    for (var i = 0; i < state.world.nodes.length; i++) {
      var node = state.world.nodes[i];
      if (node.amount <= 0 && node.respawn > 0) {
        node.respawn -= dt;
        if (node.respawn <= 0) node.amount = node.max;
      }
    }
  }
  function drawNodes(ctx, state, night) {
    for (var i = 0; i < state.world.nodes.length; i++) {
      var n = state.world.nodes[i];
      if (n.amount <= 0) continue;
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#4a3220';
      if (n.kind === 'driftwood') {
        ctx.fillStyle = '#a9804e';
        ctx.beginPath();
        ctx.ellipse(0, 0, 26, 9, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(6, -8, 18, 7, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (n.kind === 'stone') {
        ctx.fillStyle = '#9a938a';
        ctx.beginPath();
        ctx.ellipse(0, 0, 16, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#7c756c';
        ctx.beginPath();
        ctx.ellipse(10, 4, 9, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (n.kind === 'berries') {
        ctx.fillStyle = night ? '#1d4d33' : '#2f7d4f';
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e14b6a';
        var spots = [[-8, -4], [6, -8], [0, 6], [10, 2]];
        for (var s = 0; s < spots.length; s++) {
          ctx.beginPath();
          ctx.arc(spots[s][0], spots[s][1], 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = night ? '#3f7a4d' : '#5da85f';
        ctx.lineWidth = 4;
        for (var g = -2; g <= 2; g++) {
          ctx.beginPath();
          ctx.moveTo(g * 6, 6);
          ctx.quadraticCurveTo(g * 8, -14, g * 10, -24 - Math.abs(g));
          ctx.stroke();
        }
      }
      ctx.restore();
      if (state.player.chopTarget === n && state.player.chopT > 0) {
        var frac = 1 - state.player.chopT / DW.CFG.chopTime;
        ctx.strokeStyle = '#fff3c4';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(n.x, n.y - 34, 12, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  return { nearestNode: nearestNode, startGather: startGather, update: update, drawNodes: drawNodes, LABEL: LABEL };
})();
