// DRIFTWOOD — input.js
// One job: InputManager — keyboard + mouse, translated into game actions.
// Keys are polled each frame for movement; presses fire one-shot actions.
DW.InputManager = (function () {
  function create() {
    return { keys: {}, pressed: {}, mouseX: 0, mouseY: 0, clicked: false };
  }
  function attach(input, canvas, onAction) {
    window.addEventListener('keydown', function (e) {
      var k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
      if (!input.keys[k]) input.pressed[k] = true;
      input.keys[k] = true;
      onAction(k);
    });
    window.addEventListener('keyup', function (e) {
      input.keys[e.key.toLowerCase()] = false;
    });
    canvas.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      input.mouseX = (e.clientX - r.left) * (DW.W / r.width);
      input.mouseY = (e.clientY - r.top) * (DW.H / r.height);
    });
    canvas.addEventListener('mousedown', function (e) {
      var r = canvas.getBoundingClientRect();
      input.mouseX = (e.clientX - r.left) * (DW.W / r.width);
      input.mouseY = (e.clientY - r.top) * (DW.H / r.height);
      input.clicked = true;
      onAction('click');
    });
  }
  function moveVector(input) {
    var x = 0, y = 0;
    if (input.keys['a'] || input.keys['arrowleft']) x -= 1;
    if (input.keys['d'] || input.keys['arrowright']) x += 1;
    if (input.keys['w'] || input.keys['arrowup']) y -= 1;
    if (input.keys['s'] || input.keys['arrowdown']) y += 1;
    if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
    return { x: x, y: y };
  }
  function endFrame(input) {
    input.pressed = {};
    input.clicked = false;
  }
  return { create: create, attach: attach, moveVector: moveVector, endFrame: endFrame };
})();
