// Embermoth's boot and heartbeat: set up the canvas, run the fixed-step
// world, turn its events into sound, and walk the screens — title, play,
// the upgrade pause, game over — instant restarts included. When the page
// is opened with ?shot=<scene>&seed=<n>, it stages that scene instead and
// holds it still for the screenshot.

import { FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createWorld } from './world.js';
import { rollChoices, takeUpgrade } from './upgrades.js';
import {
  SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_UPGRADE,
  renderGame, upgradeCardRects,
} from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const audio = createAudio();
const input = createInput(canvas);
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7') >>> 0;
const world = createWorld(seed);

let best = 0;
try { best = Number(window.localStorage.getItem('embermoth-best') || 0) || 0; } catch { best = 0; }

const view = {
  screen: SCREEN_TITLE,
  choices: [],
  best,
  muted: false,
  mouseX: FIELD.width / 2,
  mouseY: FIELD.height / 2,
  t: 0,
};

// The title screen's living backdrop: a run nobody is playing, stepped with
// a keeper who only watches, reset whenever the night ends.
function stepAmbient(dt) {
  if (world.over || world.time > 80) {
    world.reset();
    world.startWave();
  }
  const p = world.player;
  const control = {
    moveX: Math.sin(view.t * 0.24),
    moveY: Math.cos(view.t * 0.31) * 0.6,
    aimX: p.x + Math.cos(view.t * 0.5) * 200,
    aimY: p.y + Math.sin(view.t * 0.5) * 200,
    firing: false,
    dash: false,
  };
  world.step(dt, control);
  world.events.length = 0;
}

function startRun() {
  audio.unlock();
  world.reset();
  world.startWave();
  view.screen = SCREEN_PLAY;
}

function openUpgrade() {
  view.choices = rollChoices(world.stats, world.rng, 3);
  if (view.choices.length === 0) {
    world.startWave();
    return;
  }
  view.screen = SCREEN_UPGRADE;
}

function pickUpgrade(index) {
  const choice = view.choices[index];
  if (!choice) return;
  takeUpgrade(world.stats, world, choice);
  audio.upgrade();
  view.choices = [];
  world.startWave();
  view.screen = SCREEN_PLAY;
}

let lastShootSound = 0;
let lastLanternSound = 0;
function playEvents(now) {
  for (const event of world.events) {
    if (event === 'shoot') {
      if (now - lastShootSound > 70) { audio.shoot(); lastShootSound = now; }
    } else if (event === 'burn') audio.burn();
    else if (event === 'bigburn') audio.bigBurn();
    else if (event === 'hurt') audio.hurt();
    else if (event === 'lanternHit') {
      if (now - lastLanternSound > 200) { audio.lanternHit(); lastLanternSound = now; }
    } else if (event.startsWith('pickup:')) audio.pickup(Number(event.slice(7)));
    else if (event === 'dash') audio.dash();
    else if (event === 'waveStart') audio.waveStart();
    else if (event === 'bossRoar') audio.bossRoar();
    else if (event === 'nova') audio.burn();
    else if (event === 'waveclear') {
      if (!world.over) openUpgrade();
    } else if (event === 'gameover') {
      view.best = Math.max(view.best, world.score);
      view.choices = [];
      view.screen = SCREEN_OVER;
      try { window.localStorage.setItem('embermoth-best', String(view.best)); } catch { /* private mode */ }
      audio.gameOver();
    }
  }
  world.events.length = 0;
}

function handlePressed() {
  for (const code of input.pressed) {
    if (code === 'KeyM') {
      view.muted = audio.toggleMute();
      continue;
    }
    if (view.screen === SCREEN_TITLE && (code === 'Enter' || code === 'Space')) startRun();
    else if (view.screen === SCREEN_PLAY && (code === 'KeyP' || code === 'Escape')) view.screen = SCREEN_PAUSE;
    else if (view.screen === SCREEN_PAUSE && (code === 'KeyP' || code === 'Escape' || code === 'Enter')) view.screen = SCREEN_PLAY;
    else if (view.screen === SCREEN_UPGRADE && code.startsWith('Digit')) {
      const index = Number(code.slice(5)) - 1;
      if (index >= 0 && index < view.choices.length) pickUpgrade(index);
    } else if (view.screen === SCREEN_OVER && (code === 'KeyR' || code === 'Enter' || code === 'Space')) startRun();
  }
  input.pressed.length = 0;

  if (input.clicked) {
    const click = input.clicked;
    input.clicked = null;
    audio.unlock();
    if (view.screen === SCREEN_TITLE || view.screen === SCREEN_OVER) startRun();
    else if (view.screen === SCREEN_UPGRADE) {
      const rects = upgradeCardRects();
      const index = rects.findIndex((r) => click.x >= r.x && click.x <= r.x + r.w && click.y >= r.y && click.y <= r.y + r.h);
      if (index >= 0) pickUpgrade(index);
    }
  }
}

// Screenshot mode: stage the scene, then hold it. The world is not stepped;
// only the cosmetic clock runs, so text can pulse over a still garden.
const shotName = params.get('shot');
let frozen = false;
if (shotName) {
  const staged = stageShot(shotName, world);
  view.screen = staged.screen;
  view.choices = staged.choices || [];
  view.best = Math.max(view.best, staged.best || 0);
  frozen = true;
} else {
  world.reset();
  world.startWave();
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  view.t += dt;
  view.mouseX = input.mouseX;
  view.mouseY = input.mouseY;

  handlePressed();

  if (!frozen) {
    if (view.screen === SCREEN_TITLE) {
      accumulator += dt;
      while (accumulator >= STEP) { stepAmbient(STEP); accumulator -= STEP; }
    } else if (view.screen === SCREEN_PLAY) {
      accumulator += dt;
      let guard = 0;
      // At most 40 fixed steps per frame: a long tab-away must not spiral
      // into a catch-up loop, and any leftover time is simply dropped.
      while (accumulator >= STEP && guard < 40) {
        world.step(STEP, input.control(world.player));
        accumulator -= STEP;
        guard += 1;
        if (view.screen !== SCREEN_PLAY) { accumulator = 0; break; }
      }
      playEvents(now);
    } else if (view.screen === SCREEN_OVER) {
      accumulator += dt;
      while (accumulator >= STEP) {
        world.step(STEP, { moveX: 0, moveY: 0, aimX: world.player.x, aimY: world.player.y - 100, firing: false, dash: false });
        accumulator -= STEP;
      }
      world.events.length = 0;
    }
  }

  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  renderGame(ctx, world, view);
  status.textContent = view.screen === SCREEN_PLAY
    ? `Wave ${world.wave}. Score ${world.score}. Lives ${world.lives}. Lantern light ${Math.round(world.lantern.light)} percent.`
    : `Embermoth: ${view.screen}.`;
}
requestAnimationFrame(frame);

// A handle for playtests and debugging: the real world and view, nothing else.
window.__ember = { world, view };
