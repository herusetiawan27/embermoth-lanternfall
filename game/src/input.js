// Keyboard and mouse, gathered into one place. The game reads a plain control
// object each frame — move axes, aim point, fire and dash — so the same shape
// can come from a player, from the screenshot autopilot, or from a test.

import { FIELD } from './config.js';

const MOVE_KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

/**
 * Attach listeners to the canvas and return the live input state plus the
 * one-shot key presses (start, pause, mute, upgrade picks) as they happen.
 */
export function createInput(canvas) {
  const held = { up: false, down: false, left: false, right: false };
  const input = {
    mouseX: FIELD.width / 2,
    mouseY: FIELD.height / 2 - 120,
    firing: false,
    dashHeld: false,
    pressed: [], // one-shot key codes, drained by the game each frame
    clicked: null, // canvas-space point of the latest click, drained each frame
  };

  const toField = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    const p = toField(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toField(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    if (event.button === 0) {
      input.firing = true;
      input.clicked = p;
    }
    if (event.button === 2) input.dashHeld = true;
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) input.firing = false;
    if (event.button === 2) input.dashHeld = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    const move = MOVE_KEYS[event.code];
    if (move) {
      held[move] = true;
      event.preventDefault();
    }
    if (event.code === 'Space') {
      input.firing = true;
      event.preventDefault();
    }
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.dashHeld = true;
    if (!event.repeat) input.pressed.push(event.code);
  });
  window.addEventListener('keyup', (event) => {
    const move = MOVE_KEYS[event.code];
    if (move) held[move] = false;
    if (event.code === 'Space') input.firing = false;
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.dashHeld = false;
  });
  window.addEventListener('blur', () => {
    held.up = held.down = held.left = held.right = false;
    input.firing = false;
    input.dashHeld = false;
  });

  /** The control object the world steps with, built from the live state. */
  input.control = (player) => ({
    moveX: (held.right ? 1 : 0) - (held.left ? 1 : 0),
    moveY: (held.down ? 1 : 0) - (held.up ? 1 : 0),
    aimX: input.mouseX,
    aimY: input.mouseY,
    firing: input.firing,
    dash: input.dashHeld,
    // Space fires toward the mouse too; without a mouse move the keeper aims
    // at whatever is nearest, which the world resolves when aim is unset.
    autoAim: false,
    px: player ? player.x : 0,
    py: player ? player.y : 0,
  });
  return input;
}
