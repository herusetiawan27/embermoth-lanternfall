// main.js — the bootstrap and the frame loop. It wires the input, audio,
// world and renderer together, runs the screen state machine (title,
// combat, gift choice, pause, game over), and turns the world's sound cues
// into actual WebAudio effects after each tick.

import { VIEW_W, VIEW_H } from './config.js';
import { reseed } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, resetRun, updateWorld, chooseGift } from './world.js';
import { createRenderer, giftCardRects } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('stage');
const input = createInput(canvas);
const audio = createAudio();
const renderer = createRenderer(canvas);
const state = createWorld();

let paused = false;

// Mouse coordinates arrive in CSS pixels; map them onto the logical stage.
function syncInputScale() {
  const rect = canvas.getBoundingClientRect();
  if (rect.width > 0) input.setScale(VIEW_W / rect.width, VIEW_H / rect.height);
}
window.addEventListener('resize', syncInputScale);
syncInputScale();

// --- screenshot scenes -------------------------------------------------
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') || '1');
reseed(Number.isFinite(seedParam) ? seedParam : 1);
if (shotName) {
  resetRun(state);
  applyShot(state, shotName);
}

// --- sound --------------------------------------------------------------
const CUE_TO_SOUND = {
  shoot: 'shoot', hit: 'enemyHit', die: 'enemyDie', pickup: 'pickup',
  dash: 'dash', hurt: 'hurt', lanternHurt: 'lanternHurt', gift: 'gift',
  waveClear: 'waveClear', gameOver: 'gameOver', boss: 'bossStir',
};

function playCues(cues) {
  for (const cue of cues) {
    const fn = CUE_TO_SOUND[cue];
    if (fn && audio[fn]) audio[fn]();
  }
}

// Limit how many shoot blips can stack in one frame; they get harsh.
function drainEvents() {
  const cues = state.events.splice(0, state.events.length);
  let shoots = 0;
  playCues(cues.filter((c) => c !== 'shoot' || ++shoots <= 2));
}

// --- screen flow ----------------------------------------------------------

function startRun() {
  paused = false;
  resetRun(state);
}

function handleScreenInput() {
  const tapped = (code) => input.tapped(code);
  if (state.phase === 'title') {
    if (tapped('Enter') || tapped('MouseLeft')) startRun();
    return;
  }
  if (state.phase === 'over') {
    if (tapped('KeyR') || tapped('MouseLeft')) startRun();
    return;
  }
  if (state.phase === 'gift') {
    for (let i = 0; i < 3; i++) {
      if (tapped(`Digit${i + 1}`) || tapped(`Numpad${i + 1}`)) {
        chooseGift(state, i);
        return;
      }
    }
    if (tapped('MouseLeft')) {
      const rects = giftCardRects();
      const { x, y } = input.mouse;
      const hit = rects.findIndex((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
      if (hit >= 0) chooseGift(state, hit);
    }
    return;
  }
  // Combat: pause is a toggle, and a tap of R after a fall is handled by
  // the 'over' phase above.
  if (tapped('KeyP')) paused = !paused;
}

// --- frame loop -----------------------------------------------------------

let lastStamp = performance.now();

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - lastStamp) / 1000;
  lastStamp = now;
  if (dt > 0.05) dt = 0.05; // a stalled tab must not teleport the garden
  if (dt <= 0) return;

  if (input.tapped('KeyM')) audio.toggleMute();

  handleScreenInput();
  drainEvents(); // cues raised by menu actions (gift fanfare, boss stir)

  if (!paused) {
    updateWorld(state, input, dt);
  } else if (state.phase === 'title' || state.phase === 'over') {
    // Let the title and game-over screens keep breathing while paused.
    state.time += dt;
  }
  drainEvents();

  renderer.draw(state, paused && state.phase === 'combat');
  input.endFrame();
}

window.addEventListener('pointerdown', () => audio.unlock(), { once: false });
window.addEventListener('keydown', () => audio.unlock(), { once: false });

// If the player tabs away mid-wave, hold the garden still for them rather
// than letting the lantern be eaten in absentia.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.phase === 'combat') paused = true;
});

requestAnimationFrame(frame);

// Hooks for the headless playtest and for curious players in devtools.
window.__embermoth = {
  state,
  start: startRun,
  pickGift: (i) => chooseGift(state, i),
  endWave: () => {
    state.spawnQueue.length = 0;
    for (const e of state.enemies) e.dead = true;
    state.enemies = state.enemies.filter((e) => !e.dead);
    state.boss = null;
  },
  forceOver: () => {
    state.player.hearts = 0;
    state.phase = 'over';
    state.overReason = 'hearts';
    state.best = Math.max(state.best, state.score);
  },
  get paused() { return paused; },
};
