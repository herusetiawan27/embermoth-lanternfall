// shots.js — posed, deterministic scenes for the entry's screenshots. The
// page reads ?shot=<name>&seed=<n> (see shots.json); main.js seeds the
// random generator, starts a run, then calls applyShot to arrange the
// garden into the named moment. The normal game loop keeps running from
// the pose, so captures show a living scene rather than a frozen diorama.

import { VIEW_W, LANTERN_X, LANTERN_Y, ENEMY_TYPES, BOSS_RADIUS } from './config.js';
import { GIFTS } from './upgrades.js';

let shotId = 9000;

function enemy(kind, x, y, extra = {}) {
  const base = ENEMY_TYPES[kind];
  return {
    id: shotId++, kind, x, y, vx: 0, vy: 0,
    hp: base.hp, maxHp: base.hp, radius: base.radius,
    t: 1.3, seed: x * 0.01 + y * 0.02, mode: 'chase', modeTimer: 1.6,
    dartX: 0, dartY: 0, gnawing: false, flash: 0, ...extra,
  };
}

function boss(x, y, hpFrac) {
  const hp = Math.round(130 * hpFrac);
  return {
    id: shotId++, kind: 'duskmaw', x, y, vx: 0, vy: 0,
    hp, maxHp: 130, radius: BOSS_RADIUS, t: 2.2,
    mode: 'hover', modeTimer: 3, burstTimer: 1.4, summonTimer: 5,
    chargeX: 0, chargeY: 0, flash: 0,
  };
}

function bolt(x, y, angle) {
  return {
    x, y, vx: Math.cos(angle) * 580, vy: Math.sin(angle) * 580,
    pierce: 0, hitIds: [],
  };
}

function orb(x, y, angle) {
  return { x, y, vx: Math.cos(angle) * 172, vy: Math.sin(angle) * 172, grazed: false };
}

export const SHOT_NAMES = ['start', 'cover', 'action', 'upgrade', 'gameover'];

export function applyShot(state, name) {
  const p = state.player;
  if (name === 'start') {
    state.phase = 'title';
    return;
  }

  if (name === 'cover') {
    // Wave 5: the Duskmaw duel above the lantern, keeper firing up into it.
    state.wave = 5;
    state.score = 6850;
    state.best = 6850;
    state.sapCollected = 61;
    state.combo.chain = 6;
    state.combo.mult = 4;
    state.combo.timer = 2.4;
    state.boss = boss(768, 148, 0.62);
    state.enemies = [
      enemy('gloommoth', LANTERN_X - 52, LANTERN_Y - 20, { gnawing: true }),
      enemy('gloommoth', LANTERN_X + 240, 210),
      enemy('gloommoth', 210, 560),
      enemy('cinderwasp', 1050, 430),
    ];
    p.x = LANTERN_X + 16;
    p.y = LANTERN_Y + 66;
    state.bolts = [
      bolt(p.x + 6, p.y - 60, -Math.PI / 2 + 0.18),
      bolt(p.x - 4, p.y - 130, -Math.PI / 2 + 0.1),
      bolt(p.x + 12, p.y - 205, -Math.PI / 2 + 0.24),
    ];
    state.orbs = [
      orb(700, 260, 0.7), orb(838, 250, 2.4), orb(768, 330, 1.5),
      orb(640, 210, 0.2), orb(900, 330, 2.9),
    ];
    state.lantern.light = 82;
    return;
  }

  if (name === 'action') {
    // Wave 4 at full tilt: mixed foes, bolts in flight, combo running hot.
    state.wave = 4;
    state.score = 4320;
    state.best = 5100;
    state.sapCollected = 23;
    state.combo.chain = 14;
    state.combo.mult = 8;
    state.combo.timer = 2.8;
    state.enemies = [
      enemy('gloommoth', LANTERN_X - 48, LANTERN_Y + 6, { gnawing: true }),
      enemy('gloommoth', 300, 240),
      enemy('gloommoth', 980, 520),
      enemy('cinderwasp', 880, 210),
      enemy('cinderwasp', 240, 470),
      enemy('umbralbat', 760, 330, { hp: 6 }),
      enemy('spitter', 1080, 610),
      enemy('gloommoth', 520, 130),
    ];
    p.x = 470;
    p.y = 470;
    const aim = Math.atan2(210 - p.y, 880 - p.x);
    state.bolts = [
      bolt(p.x + 60, p.y - 26, aim), bolt(p.x + 130, p.y - 52, aim),
      bolt(p.x + 200, p.y - 78, aim), bolt(330, 300, 2.6),
    ];
    state.orbs = [orb(1010, 560, 2.8), orb(560, 620, -0.4)];
    state.saps = [
      { x: 520, y: 430, vx: 0, vy: 0, t: 1 }, { x: 430, y: 520, vx: 0, vy: 0, t: 2.4 },
      { x: 700, y: 250, vx: 0, vy: 0, t: 0.6 },
    ];
    state.lantern.light = 64;
    return;
  }

  if (name === 'upgrade') {
    // The pause after wave 1: three gifts on offer.
    state.wave = 1;
    state.score = 600;
    state.best = 600;
    state.sapCollected = 0;
    state.combo.mult = 2;
    state.phase = 'gift';
    const wanted = ['swift-wings', 'rekindle', 'sap-magnet'];
    state.offers = wanted.map((id) => GIFTS.find((g) => g.id === id));
    state.lantern.light = 58;
    return;
  }

  if (name === 'gameover' || name === 'end') {
    state.wave = 6;
    state.score = 12850;
    state.best = 12850;
    state.kills = 87;
    state.sapCollected = 112;
    state.phase = 'over';
    state.overReason = 'hearts';
    state.player.hearts = 0;
    state.lantern.light = 23;
    return;
  }

  // 'play' and anything unrecognised: a plain wave-1 moment.
  state.wave = 1;
  state.enemies = [
    enemy('gloommoth', 240, 200),
    enemy('gloommoth', 1020, 300),
    enemy('gloommoth', LANTERN_X - 50, LANTERN_Y - 24, { gnawing: true }),
  ];
  p.x = LANTERN_X - 130;
  p.y = LANTERN_Y + 130;
}
