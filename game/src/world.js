// world.js — the whole simulation: keeper, lantern, enemies, bolts, orbs,
// sap, particles and score. Rendering and sound live elsewhere; whenever
// something audible happens the world pushes a cue name onto state.events
// and main.js turns those into sound effects after the tick.

import {
  VIEW_W, VIEW_H, LANTERN_X, LANTERN_Y, LANTERN_MAX_LIGHT, LANTERN_HIT_RADIUS,
  PLAYER_START_HEARTS, PLAYER_RADIUS, PLAYER_SPEED, PLAYER_ACCEL, PLAYER_DRAG,
  BOLT_SPEED, BASE_FIRE_INTERVAL, DASH_TIME, DASH_SPEED, DASH_COOLDOWN,
  HURT_INVULN_TIME, COMBO_WINDOW, COMBO_MAX, GRAZE_POINTS, GRAZE_DISTANCE,
  WAVE_CLEAR_BONUS, SAP_PER_KILL_MIN, SAP_PER_KILL_MAX, SAP_MAGNET_RADIUS,
  SAP_PICKUP_RADIUS, SAP_FLY_SPEED, ENEMY_TYPES, ORB_SPEED, ORB_RADIUS,
  BOSS_BASE_HP, BOSS_HP_PER_CYCLE, BOSS_RADIUS, BOSS_SCORE,
} from './config.js';
import { range, int, chance, rimPoint, shuffled } from './random.js';
import { queueForWave, isBossWave } from './waves.js';
import { drawOffers } from './upgrades.js';

let nextId = 1;

function freshPlayer() {
  return {
    x: LANTERN_X, y: LANTERN_Y + 120, vx: 0, vy: 0,
    radius: PLAYER_RADIUS,
    hearts: PLAYER_START_HEARTS, maxHearts: PLAYER_START_HEARTS,
    fireTimer: 0, dashTimer: 0, dashCooldown: 0, dashDirX: 1, dashDirY: 0,
    invuln: 0, aimAngle: -Math.PI / 2, wingPhase: 0,
  };
}

function freshModifiers() {
  return {
    streams: 1, pierce: 0, fireMult: 1, fireStacks: 0,
    speedMult: 1, speedStacks: 0,
    magnetMult: 1, magnetStacks: 0,
    drainMult: 1, glassStacks: 0,
    novaLevel: 0, novaTimer: 0,
    dashCooldownMult: 1, dashDamage: 1, trailStacks: 0,
  };
}

export function createWorld() {
  return {
    phase: 'title', // title | combat | gift | over
    time: 0,
    wave: 0,
    score: 0,
    best: 0,
    sapCollected: 0,
    kills: 0,
    player: freshPlayer(),
    lantern: { x: LANTERN_X, y: LANTERN_Y, light: LANTERN_MAX_LIGHT, maxLight: LANTERN_MAX_LIGHT, gnawFlash: 0 },
    modifiers: freshModifiers(),
    combo: { chain: 0, mult: 1, timer: 0 },
    enemies: [],
    boss: null,
    bolts: [],
    orbs: [],
    saps: [],
    particles: [],
    floaters: [],
    spawnQueue: [],
    spawnTimer: 0,
    offers: [],
    overReason: '',
    banner: '', // flavour line for the current wave
    events: [],
  };
}

export function resetRun(state) {
  state.phase = 'combat';
  state.time = 0;
  state.score = 0;
  state.sapCollected = 0;
  state.kills = 0;
  state.player = freshPlayer();
  state.lantern.light = state.lantern.maxLight;
  state.lantern.gnawFlash = 0;
  state.modifiers = freshModifiers();
  state.combo = { chain: 0, mult: 1, timer: 0 };
  state.enemies = [];
  state.boss = null;
  state.bolts = [];
  state.orbs = [];
  state.saps = [];
  state.particles = [];
  state.floaters = [];
  state.offers = [];
  state.overReason = '';
  startWave(state, 1);
}

export function startWave(state, wave) {
  state.wave = wave;
  state.spawnQueue = queueForWave(wave).slice();
  state.spawnTimer = 0;
  state.phase = 'combat';
  if (isBossWave(wave)) state.events.push('boss');
}

function cue(state, name) {
  state.events.push(name);
}

function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color: color || '#ffe9c4', life: 0.9, maxLife: 0.9 });
}

function burst(state, x, y, count, color, speed, size) {
  for (let i = 0; i < count; i++) {
    const a = range(0, Math.PI * 2);
    const v = range(speed * 0.3, speed);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: range(0.25, 0.6), maxLife: 0.6, color, size: range(1.5, size),
    });
  }
}

// ---------------------------------------------------------------- enemies

function spawnEnemy(state, kind) {
  const p = rimPoint(VIEW_W, VIEW_H, 36);
  if (kind === 'duskmaw') {
    const cycle = Math.floor(state.wave / 5) - 1;
    const hp = BOSS_BASE_HP + cycle * BOSS_HP_PER_CYCLE;
    state.boss = {
      id: nextId++, kind, x: VIEW_W / 2, y: -BOSS_RADIUS - 10, vx: 0, vy: 0,
      hp, maxHp: hp, radius: BOSS_RADIUS, t: 0,
      mode: 'enter', modeTimer: 1.6, burstTimer: 2.6, summonTimer: 5.5,
      chargeX: 0, chargeY: 0, flash: 0,
    };
    return;
  }
  const base = ENEMY_TYPES[kind];
  const e = {
    id: nextId++, kind, x: p.x, y: p.y, vx: 0, vy: 0,
    hp: base.hp, maxHp: base.hp, radius: base.radius,
    t: range(0, 10), seed: range(0, Math.PI * 2),
    mode: 'chase', modeTimer: range(0.5, 1.5),
    dartX: 0, dartY: 0, gnawing: false, flash: 0,
  };
  state.enemies.push(e);
}

function hurtEnemy(state, e, dmg) {
  e.hp -= dmg;
  e.flash = 0.12;
  if (e.hp > 0) {
    cue(state, 'hit');
    return;
  }
  killEnemy(state, e);
}

function killEnemy(state, e) {
  e.dead = true;
  state.kills += 1;
  const combo = state.combo;
  combo.chain += 1;
  combo.timer = COMBO_WINDOW;
  combo.mult = Math.min(COMBO_MAX, 1 + Math.floor(combo.chain / 2));
  const base = e.kind === 'duskmaw' ? BOSS_SCORE : ENEMY_TYPES[e.kind].score;
  const gained = base * combo.mult;
  state.score += gained;
  addFloater(state, e.x, e.y - 14, `+${gained}`, '#ffd98f');
  burst(state, e.x, e.y, e.kind === 'duskmaw' ? 60 : 14, e.kind === 'duskmaw' ? '#8b5cf6' : '#b9a7ff', 190, 4);
  cue(state, 'die');
  const drops = int(SAP_PER_KILL_MIN, SAP_PER_KILL_MAX);
  for (let i = 0; i < drops; i++) {
    const a = range(0, Math.PI * 2);
    const v = range(30, 110);
    state.saps.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: range(0, 6) });
  }
  if (e.kind === 'duskmaw') state.boss = null;
}

function hurtPlayer(state) {
  const p = state.player;
  if (p.invuln > 0 || state.phase !== 'combat') return;
  p.hearts -= 1;
  p.invuln = HURT_INVULN_TIME;
  burst(state, p.x, p.y, 18, '#ff6b81', 220, 4);
  cue(state, 'hurt');
  if (p.hearts <= 0) endRun(state, 'hearts');
}

function damageLantern(state, amount) {
  state.lantern.light -= amount;
  state.lantern.gnawFlash = 0.15;
  if (state.lantern.light <= 0) {
    state.lantern.light = 0;
    endRun(state, 'lantern');
  }
}

function endRun(state, reason) {
  if (state.phase === 'over') return;
  state.phase = 'over';
  state.overReason = reason;
  state.best = Math.max(state.best, state.score);
  burst(state, state.lantern.x, state.lantern.y, 70, '#ffbf5e', 260, 5);
  cue(state, 'gameOver');
}

// ------------------------------------------------------------- behaviours

function steer(e, tx, ty, speed, dt, turn) {
  const dx = tx - e.x;
  const dy = ty - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const wantX = (dx / d) * speed;
  const wantY = (dy / d) * speed;
  e.vx += (wantX - e.vx) * Math.min(1, turn * dt);
  e.vy += (wantY - e.vy) * Math.min(1, turn * dt);
  e.x += e.vx * dt;
  e.y += e.vy * dt;
}

function updateMoth(state, e, dt) {
  const L = state.lantern;
  const d = Math.hypot(L.x - e.x, L.y - e.y);
  const stopAt = LANTERN_HIT_RADIUS + e.radius - 4;
  e.gnawing = d <= stopAt + 2;
  if (e.gnawing) {
    // Clamp onto the lantern rim and chew: light drains away steadily.
    const a = Math.atan2(e.y - L.y, e.x - L.x);
    e.x = L.x + Math.cos(a) * stopAt;
    e.y = L.y + Math.sin(a) * stopAt;
    e.vx = 0; e.vy = 0;
    damageLantern(state, ENEMY_TYPES.gloommoth.lightDrain * state.modifiers.drainMult * dt);
    if (chance(dt * 3)) burst(state, e.x, e.y, 1, '#ffd98f', 60, 2.5);
  } else {
    const wobble = Math.sin(e.t * 3.1 + e.seed) * 26;
    steer(e, L.x + wobble, L.y + Math.cos(e.t * 2.3 + e.seed) * 18, ENEMY_TYPES.gloommoth.speed, dt, 3);
  }
}

function updateWasp(state, e, dt) {
  const p = state.player;
  e.modeTimer -= dt;
  if (e.mode === 'chase') {
    const orbitA = e.seed + e.t * 0.7;
    steer(e, p.x + Math.cos(orbitA) * 175, p.y + Math.sin(orbitA) * 175, ENEMY_TYPES.cinderwasp.speed, dt, 2.5);
    if (e.modeTimer <= 0) { e.mode = 'aim'; e.modeTimer = 0.5; }
  } else if (e.mode === 'aim') {
    steer(e, e.x, e.y, 0, dt, 6);
    e.dartX = p.x; e.dartY = p.y;
    if (e.modeTimer <= 0) { e.mode = 'dart'; e.modeTimer = 0.42; cue(state, 'hit'); }
  } else if (e.mode === 'dart') {
    const dx = e.dartX - e.x;
    const dy = e.dartY - e.y;
    const d = Math.hypot(dx, dy) || 1;
    e.vx = (dx / d) * 430;
    e.vy = (dy / d) * 430;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.modeTimer <= 0) { e.mode = 'chase'; e.modeTimer = range(1.1, 2.0); }
  }
}

function updateBat(state, e, dt) {
  const p = state.player;
  e.modeTimer -= dt;
  if (e.mode === 'chase') {
    steer(e, p.x, p.y, ENEMY_TYPES.umbralbat.speed, dt, 1.6);
    if (e.modeTimer <= 0) {
      e.mode = 'swoop';
      e.modeTimer = 0.85;
      e.dartX = p.x; e.dartY = p.y;
    }
  } else if (e.mode === 'swoop') {
    const dx = e.dartX - e.x;
    const dy = e.dartY - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const bend = Math.sin((0.85 - e.modeTimer) / 0.85 * Math.PI) * 130;
    e.vx = (dx / d) * 305 + (-dy / d) * bend * 2.2;
    e.vy = (dy / d) * 305 + (dx / d) * bend * 2.2;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.modeTimer <= 0) { e.mode = 'chase'; e.modeTimer = range(1.4, 2.4); }
  }
}

function updateSpitter(state, e, dt) {
  const p = state.player;
  const anchorX = (p.x + state.lantern.x) / 2;
  const anchorY = (p.y + state.lantern.y) / 2;
  const d = Math.hypot(anchorX - e.x, anchorY - e.y);
  const want = d > 320 ? ENEMY_TYPES.spitter.speed : -ENEMY_TYPES.spitter.speed * 0.6;
  steer(e, anchorX, anchorY, Math.abs(want), dt, 2);
  e.modeTimer -= dt;
  if (e.modeTimer <= 0 && d < 430) {
    e.modeTimer = 2.2;
    const a = Math.atan2(p.y - e.y, p.x - e.x);
    state.orbs.push({ x: e.x, y: e.y, vx: Math.cos(a) * ORB_SPEED, vy: Math.sin(a) * ORB_SPEED, grazed: false });
    cue(state, 'hit');
  }
}

function updateBoss(state, dt) {
  const b = state.boss;
  if (!b) return;
  const p = state.player;
  b.t += dt;
  b.modeTimer -= dt;
  b.flash = Math.max(0, b.flash - dt);

  if (b.mode === 'enter') {
    b.y += 95 * dt;
    if (b.modeTimer <= 0) { b.mode = 'hover'; b.modeTimer = range(2.2, 3.4); }
    return;
  }
  if (b.mode === 'hover') {
    const tx = VIEW_W / 2 + Math.sin(b.t * 0.45) * 300;
    steer(b, tx, 138 + Math.sin(b.t * 0.9) * 26, 120, dt, 1.8);
    b.burstTimer -= dt;
    if (b.burstTimer <= 0) {
      b.burstTimer = range(2.6, 3.6);
      const n = int(10, 14);
      const off = range(0, Math.PI * 2);
      for (let i = 0; i < n; i++) {
        const a = off + (i / n) * Math.PI * 2;
        state.orbs.push({ x: b.x, y: b.y + 20, vx: Math.cos(a) * (ORB_SPEED * 0.8), vy: Math.sin(a) * (ORB_SPEED * 0.8), grazed: false });
      }
      cue(state, 'boss');
    }
    b.summonTimer -= dt;
    if (b.summonTimer <= 0) {
      b.summonTimer = range(6, 9);
      spawnEnemy(state, 'gloommoth');
      spawnEnemy(state, 'gloommoth');
    }
    if (b.modeTimer <= 0) {
      b.mode = 'telegraph';
      b.modeTimer = 0.8;
      b.chargeX = p.x; b.chargeY = p.y;
    }
  } else if (b.mode === 'telegraph') {
    b.chargeX = p.x; b.chargeY = p.y;
    b.flash = 0.1;
    if (b.modeTimer <= 0) { b.mode = 'charge'; b.modeTimer = 0.75; cue(state, 'boss'); }
  } else if (b.mode === 'charge') {
    const dx = b.chargeX - b.x;
    const dy = b.chargeY - b.y;
    const d = Math.hypot(dx, dy) || 1;
    b.vx = (dx / d) * 520;
    b.vy = (dy / d) * 520;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.modeTimer <= 0) { b.mode = 'recover'; b.modeTimer = 1.1; }
  } else if (b.mode === 'recover') {
    steer(b, b.x, 140, 70, dt, 2);
    if (b.modeTimer <= 0) { b.mode = 'hover'; b.modeTimer = range(2.4, 3.8); }
  }

  // The boss's bulk hurts on contact, whatever it is doing.
  const d = Math.hypot(p.x - b.x, p.y - b.y);
  if (d < b.radius * 0.72 + p.radius) hurtPlayer(state);
}

// ---------------------------------------------------------------- update

export function updateWorld(state, input, dt) {
  state.time += dt;
  state.events.length = 0;
  const p = state.player;
  const mods = state.modifiers;

  // Particles and floaters drift on in every phase.
  for (const pt of state.particles) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.92;
    pt.vy *= 0.92;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const f of state.floaters) {
    f.life -= dt;
    f.y -= 34 * dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  state.lantern.gnawFlash = Math.max(0, state.lantern.gnawFlash - dt);

  if (state.phase !== 'combat') return;

  // --- spawning
  if (state.spawnQueue.length > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const next = state.spawnQueue.shift();
      spawnEnemy(state, next.kind);
      state.spawnTimer = state.spawnQueue.length > 0 ? state.spawnQueue[0].delay : 0;
    }
  }

  // --- keeper movement
  const ax = input.axisX();
  const ay = input.axisY();
  p.wingPhase += dt * (Math.abs(ax) + Math.abs(ay) > 0 ? 16 : 7);
  p.aimAngle = Math.atan2(input.mouse.y - p.y, input.mouse.x - p.x);
  p.invuln = Math.max(0, p.invuln - dt);
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.fireTimer -= dt;

  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.x += p.dashDirX * DASH_SPEED * dt;
    p.y += p.dashDirY * DASH_SPEED * dt;
    if (chance(0.85)) {
      state.particles.push({
        x: p.x, y: p.y, vx: range(-25, 25), vy: range(-25, 25),
        life: 0.3, maxLife: 0.3, color: '#ffb347', size: range(2, 4),
      });
    }
    // The dash burns what it crosses.
    for (const e of state.enemies) {
      if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < e.radius + p.radius + 4) hurtEnemy(state, e, mods.dashDamage);
    }
    if (state.boss && Math.hypot(state.boss.x - p.x, state.boss.y - p.y) < state.boss.radius * 0.72 + p.radius + 4) {
      hurtEnemy(state, state.boss, mods.dashDamage);
      p.dashTimer = 0;
    }
  } else {
    p.vx += ax * PLAYER_ACCEL * dt;
    p.vy += ay * PLAYER_ACCEL * dt;
    const damp = Math.max(0, 1 - PLAYER_DRAG * dt);
    p.vx *= damp;
    p.vy *= damp;
    const sp = Math.hypot(p.vx, p.vy);
    const cap = PLAYER_SPEED * mods.speedMult;
    if (sp > cap) {
      p.vx = (p.vx / sp) * cap;
      p.vy = (p.vy / sp) * cap;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (input.dashHeld() && p.dashCooldown <= 0 && (ax !== 0 || ay !== 0 || input.firing())) {
      const d = Math.hypot(ax, ay);
      if (d > 0) { p.dashDirX = ax / d; p.dashDirY = ay / d; }
      else { p.dashDirX = Math.cos(p.aimAngle); p.dashDirY = Math.sin(p.aimAngle); }
      p.dashTimer = DASH_TIME;
      p.dashCooldown = DASH_COOLDOWN * mods.dashCooldownMult;
      p.invuln = Math.max(p.invuln, DASH_TIME + 0.05);
      cue(state, 'dash');
    }
  }
  p.x = Math.max(p.radius, Math.min(VIEW_W - p.radius, p.x));
  p.y = Math.max(p.radius, Math.min(VIEW_H - p.radius, p.y));

  // --- firing ember bolts
  if (input.firing() && p.fireTimer <= 0 && p.dashTimer <= 0) {
    p.fireTimer = BASE_FIRE_INTERVAL * mods.fireMult;
    const streams = mods.streams;
    for (let s = 0; s < streams; s++) {
      const spread = (s - (streams - 1) / 2) * 0.09;
      const a = p.aimAngle + spread;
      state.bolts.push({
        x: p.x + Math.cos(a) * 16, y: p.y + Math.sin(a) * 16,
        vx: Math.cos(a) * BOLT_SPEED, vy: Math.sin(a) * BOLT_SPEED,
        pierce: mods.pierce, hitIds: [],
      });
    }
    cue(state, 'shoot');
  }

  // --- nova charm
  if (mods.novaLevel > 0) {
    mods.novaTimer -= dt;
    if (mods.novaTimer <= 0) {
      mods.novaTimer = 6;
      burst(state, p.x, p.y, 26, '#ffd98f', 300, 4);
      for (const e of state.enemies) {
        if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 165) hurtEnemy(state, e, mods.novaLevel);
      }
      if (state.boss && Math.hypot(state.boss.x - p.x, state.boss.y - p.y) < 165 + state.boss.radius * 0.5) {
        hurtEnemy(state, state.boss, mods.novaLevel);
      }
      cue(state, 'die');
    }
  }

  // --- enemies
  for (const e of state.enemies) {
    if (e.dead) continue;
    e.t += dt;
    e.flash = Math.max(0, e.flash - dt);
    if (e.kind === 'gloommoth') updateMoth(state, e, dt);
    else if (e.kind === 'cinderwasp') updateWasp(state, e, dt);
    else if (e.kind === 'umbralbat') updateBat(state, e, dt);
    else if (e.kind === 'spitter') updateSpitter(state, e, dt);
    e.x = Math.max(e.radius, Math.min(VIEW_W - e.radius, e.x));
    e.y = Math.max(e.radius, Math.min(VIEW_H - e.radius, e.y));
    // Body contact with the keeper hurts, and the attacker is spent.
    if (Math.hypot(e.x - p.x, e.y - p.y) < e.radius + p.radius && p.dashTimer <= 0) {
      hurtPlayer(state);
      if (p.invuln > 0 || state.phase === 'over') killEnemyQuiet(state, e);
    }
  }
  updateBoss(state, dt);
  state.enemies = state.enemies.filter((e) => !e.dead);

  // --- bolts vs enemies
  for (const b of state.bolts) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < -20 || b.x > VIEW_W + 20 || b.y < -20 || b.y > VIEW_H + 20) { b.dead = true; continue; }
    const targets = state.boss ? state.enemies.concat([state.boss]) : state.enemies;
    for (const e of targets) {
      if (e.dead || b.hitIds.includes(e.id)) continue;
      const rr = e.kind === 'duskmaw' ? e.radius * 0.78 : e.radius;
      if (Math.hypot(e.x - b.x, e.y - b.y) < rr + 4) {
        b.hitIds.push(e.id);
        hurtEnemy(state, e, 1);
        if (b.pierce > 0) b.pierce -= 1;
        else { b.dead = true; }
        break;
      }
    }
  }
  state.bolts = state.bolts.filter((b) => !b.dead);
  state.enemies = state.enemies.filter((e) => !e.dead);

  // --- orbs vs keeper and lantern
  for (const o of state.orbs) {
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    if (o.x < -20 || o.x > VIEW_W + 20 || o.y < -20 || o.y > VIEW_H + 20) { o.dead = true; continue; }
    const dp = Math.hypot(o.x - p.x, o.y - p.y);
    if (dp < ORB_RADIUS + p.radius) {
      o.dead = true;
      hurtPlayer(state);
      continue;
    }
    if (!o.grazed && dp < GRAZE_DISTANCE + ORB_RADIUS) {
      o.grazed = true;
      state.score += GRAZE_POINTS;
      addFloater(state, p.x, p.y - 22, `+${GRAZE_POINTS} GRAZE`, '#7be3ff');
    }
    if (Math.hypot(o.x - state.lantern.x, o.y - state.lantern.y) < ORB_RADIUS + LANTERN_HIT_RADIUS) {
      o.dead = true;
      damageLantern(state, 4);
      cue(state, 'lanternHurt');
      burst(state, state.lantern.x, state.lantern.y, 8, '#8b5cf6', 140, 3);
    }
  }
  state.orbs = state.orbs.filter((o) => !o.dead);

  // --- sap drift and pickup
  const magnetR = SAP_MAGNET_RADIUS * mods.magnetMult;
  for (const s of state.saps) {
    s.t += dt * 4;
    s.vx *= 0.9;
    s.vy *= 0.9;
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (d < magnetR) {
      const pull = SAP_FLY_SPEED * (1 - d / (magnetR * 1.6));
      s.vx += ((p.x - s.x) / (d || 1)) * pull * dt * 6;
      s.vy += ((p.y - s.y) / (d || 1)) * pull * dt * 6;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (d < SAP_PICKUP_RADIUS) {
      s.dead = true;
      state.sapCollected += 1;
      state.score += 5;
      cue(state, 'pickup');
    }
  }
  state.saps = state.saps.filter((s) => !s.dead);

  // --- combo decay
  if (state.combo.timer > 0) {
    state.combo.timer -= dt;
    if (state.combo.timer <= 0) {
      state.combo.chain = 0;
      state.combo.mult = 1;
    }
  }

  // --- wave clear?
  if (state.phase === 'combat' && state.spawnQueue.length === 0 && state.enemies.length === 0 && !state.boss) {
    const bonus = WAVE_CLEAR_BONUS * state.wave;
    state.score += bonus;
    addFloater(state, state.lantern.x, state.lantern.y - 70, `WAVE ${state.wave} HELD  +${bonus}`, '#ffd98f');
    cue(state, 'waveClear');
    state.offers = drawOffers(state, shuffled);
    state.phase = 'gift';
  }
}

// An enemy that spent itself against the keeper dies without score or sap.
function killEnemyQuiet(state, e) {
  e.dead = true;
  burst(state, e.x, e.y, 10, '#b9a7ff', 160, 3);
}

// Called by main.js when the player picks one of the offered gifts.
export function chooseGift(state, index) {
  const gift = state.offers[index];
  if (!gift || state.phase !== 'gift') return;
  gift.apply(state);
  cue(state, 'gift');
  state.offers = [];
  startWave(state, state.wave + 1);
}
