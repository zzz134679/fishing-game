// input.js — keyboard + mouse, with edge detection (pressed this frame)
// so the game can tell a fresh click/space from a held one.
const Input = (() => {
  const keys = {};
  const pressed = {};
  const mouse = { x: 0, y: 0, down: false, clicked: false, clickedX: 0, clickedY: 0 };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys[e.code] = true;
    pressed[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    mouse.down = false;
  });

  function trackMouse(e) {
    const r = document.getElementById('game').getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (CFG.W / r.width);
    mouse.y = (e.clientY - r.top) * (CFG.H / r.height);
  }
  window.addEventListener('mousemove', trackMouse);
  window.addEventListener('mousedown', (e) => {
    trackMouse(e);
    mouse.down = true;
    mouse.clicked = true;
    mouse.clickedX = mouse.x;
    mouse.clickedY = mouse.y;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  return {
    down(code) { return !!keys[code]; },
    pressed(code) { return !!pressed[code]; },
    mouse,
    // Call once per frame after the game has read the edges.
    endFrame() {
      for (const k in pressed) pressed[k] = false;
      mouse.clicked = false;
    },
  };
})();
