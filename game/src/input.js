// input.js — one small state object that the rest of the game polls each
// frame. Keyboard and mouse listeners are attached once at boot; "pressed"
// edges (keys that went down since the last frame) are tracked separately so
// menus can react to a tap while movement reads the held state.

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, down: false, rightDown: false };
  let scaleX = 1;
  let scaleY = 1;

  function track(code) {
    if (!held.has(code)) pressed.add(code);
    held.add(code);
  }

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    track(ev.code);
    // Keep the page from scrolling on the keys the game uses.
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code)) {
      ev.preventDefault();
    }
  });
  window.addEventListener('keyup', (ev) => held.delete(ev.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.down = false;
    mouse.rightDown = false;
  });

  function toGameCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (ev.clientX - rect.left) * scaleX;
    mouse.y = (ev.clientY - rect.top) * scaleY;
  }

  canvas.addEventListener('mousemove', toGameCoords);
  canvas.addEventListener('mousedown', (ev) => {
    toGameCoords(ev);
    if (ev.button === 0) {
      mouse.down = true;
      pressed.add('MouseLeft');
    }
    if (ev.button === 2) {
      mouse.rightDown = true;
      pressed.add('MouseRight');
    }
  });
  window.addEventListener('mouseup', (ev) => {
    if (ev.button === 0) mouse.down = false;
    if (ev.button === 2) mouse.rightDown = false;
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  return {
    mouse,
    // Called by main.js whenever the canvas backing store is resized, so
    // mouse positions can be mapped into logical stage coordinates.
    setScale(sx, sy) {
      scaleX = sx;
      scaleY = sy;
    },
    down(code) {
      return held.has(code);
    },
    tapped(code) {
      return pressed.has(code);
    },
    // Movement axes from either WASD or the arrow keys, each in [-1, 1].
    axisX() {
      let v = 0;
      if (held.has('KeyA') || held.has('ArrowLeft')) v -= 1;
      if (held.has('KeyD') || held.has('ArrowRight')) v += 1;
      return v;
    },
    axisY() {
      let v = 0;
      if (held.has('KeyW') || held.has('ArrowUp')) v -= 1;
      if (held.has('KeyS') || held.has('ArrowDown')) v += 1;
      return v;
    },
    firing() {
      return mouse.down || held.has('Space');
    },
    dashHeld() {
      return held.has('ShiftLeft') || held.has('ShiftRight') || mouse.rightDown;
    },
    // Clears the per-frame tap edges; main.js calls this at the end of a tick.
    endFrame() {
      pressed.clear();
    },
  };
}
