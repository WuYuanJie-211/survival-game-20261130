// DRIFTWOOD — world.js
// One job: WorldGen — build the tidal isle once (seeded) and draw its terrain.
// Island: sand ellipse in a teal sea, tide pools, palm cluster, rock outcrop,
// driftwood / stone / berry / fiber gather nodes. Nothing here moves or fights.
DW.WorldGen = (function () {
  var CX = DW.W / 2, CY = DW.H / 2 + 40;
  var RX = 560, RY = 250;
  function buildNodes() {
    var rng = DW.makeRng(7311);
    var nodes = [];
    var kinds = ['driftwood', 'driftwood', 'driftwood', 'driftwood', 'driftwood',
      'stone', 'stone', 'stone', 'stone',
      'berries', 'berries', 'berries',
      'fiber', 'fiber', 'fiber', 'fiber'];
    for (var i = 0; i < kinds.length; i++) {
      var a = rng() * Math.PI * 2;
      var r = 0.35 + rng() * 0.55;
      var x = CX + Math.cos(a) * RX * r;
      var y = CY + Math.sin(a) * RY * r;
      if (Math.abs(x - CX) < 90 && Math.abs(y - (CY + 10)) < 60) { x += 140; }
      nodes.push({ kind: kinds[i], x: x, y: y, amount: kinds[i] === 'berries' ? 3 : 4, max: 4, respawn: 0, wob: rng() * 6.28 });
    }
    return nodes;
  }
  function buildPalms() {
    var rng = DW.makeRng(991);
    var palms = [];
    var spots = [[150, 210], [205, 165], [1120, 200], [1075, 150], [180, 520], [1110, 520], [940, 130]];
    for (var i = 0; i < spots.length; i++) {
      palms.push({ x: spots[i][0], y: spots[i][1], lean: (rng() - 0.5) * 0.5, h: 70 + rng() * 30, seed: rng() * 6.28 });
    }
    return palms;
  }
  function buildWorld() {
    return {
      cx: CX, cy: CY, rx: RX, ry: RY,
      nodes: buildNodes(),
      palms: buildPalms(),
      rocks: [{ x: 980, y: 470, r: 46 }, { x: 1020, y: 500, r: 30 }, { x: 300, y: 480, r: 26 }],
      pools: [{ x: 420, y: 500, rx: 70, ry: 22 }, { x: 850, y: 480, rx: 56, ry: 18 }, { x: 640, y: 180, rx: 48, ry: 15 }]
    };
  }
  function onIsland(world, x, y) {
    var dx = (x - world.cx) / world.rx, dy = (y - world.cy) / world.ry;
    return dx * dx + dy * dy <= 1;
  }
  function drawTerrain(ctx, world, light) {
    // Sea.
    ctx.fillStyle = light.sea;
    ctx.fillRect(0, 0, DW.W, DW.H);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    for (var i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(180 + i * 240, 60 + (i % 2) * 600, 90, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Sand island.
    ctx.fillStyle = light.sand;
    ctx.beginPath();
    ctx.ellipse(world.cx, world.cy, world.rx, world.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 5;
    ctx.stroke();
    // Wet sand rim.
    ctx.fillStyle = 'rgba(190,150,90,0.35)';
    ctx.beginPath();
    ctx.ellipse(world.cx, world.cy, world.rx - 14, world.ry - 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tide pools.
    for (var p = 0; p < world.pools.length; p++) {
      var pool = world.pools[p];
      ctx.fillStyle = light.pool;
      ctx.beginPath();
      ctx.ellipse(pool.x, pool.y, pool.rx, pool.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // Rocks.
    for (var r = 0; r < world.rocks.length; r++) {
      var rock = world.rocks[r];
      ctx.fillStyle = '#8d8578';
      ctx.beginPath();
      ctx.ellipse(rock.x, rock.y, rock.r, rock.r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5f584c';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(rock.x - rock.r * 0.25, rock.y - rock.r * 0.2, rock.r * 0.4, rock.r * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function drawPalms(ctx, world, night) {
    for (var i = 0; i < world.palms.length; i++) {
      var p = world.palms[i];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = night ? '#3a2c22' : '#7a5230';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(p.lean * 60, -p.h * 0.6, p.lean * 70, -p.h);
      ctx.stroke();
      ctx.translate(p.lean * 70, -p.h);
      ctx.fillStyle = night ? '#1d4d33' : '#2f7d4f';
      for (var f = 0; f < 6; f++) {
        var a = p.seed + (f / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 26, Math.sin(a) * 12 + 4, 30, 9, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath();
      ctx.arc(0, 4, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  return { buildWorld: buildWorld, onIsland: onIsland, drawTerrain: drawTerrain, drawPalms: drawPalms };
})();
