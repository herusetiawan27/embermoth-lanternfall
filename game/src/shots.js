// The screenshot scenes behind ?shot=title|action|boss|upgrade|over. Each one
// plays the real rules forward from a fresh world, steered by an autopilot,
// so the frame is what a real game looks like and the same seed always gives
// the same frame. The pilot flies the keeper the way a careful player does —
// aim at the nearest moth, keep clear of the crowd, dash when cornered —
// except in the 'over' scene, where it flies like a tired beginner and the
// night wins, as it does.

import { FIELD, STEP } from './config.js';
import { rollChoices, takeUpgrade, UPGRADES } from './upgrades.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_UPGRADE } from './render.js';

const IDLE = { moveX: 0, moveY: 0, aimX: 0, aimY: 0, firing: false, dash: false };

/** The nearest live foe to a point, or null when the garden is clear. */
function nearestFoe(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const foe of world.foes) {
    const d = Math.hypot(foe.x - x, foe.y - y);
    if (d < bestD) { bestD = d; best = foe; }
  }
  return best;
}

/**
 * One autopilot decision. `skill` is 1 for the careful pilot, 0.25 for the
 * tired one: it scales how far ahead the pilot looks and whether it dashes.
 */
function pilot(world, skill) {
  const p = world.player;
  const foe = nearestFoe(world, p.x, p.y);
  const control = { ...IDLE, aimX: p.x, aimY: p.y - 100 };
  if (!foe) {
    // Drift back toward a guard post below the lantern.
    const gx = FIELD.width / 2;
    const gy = FIELD.height - 190;
    control.moveX = Math.sign(gx - p.x) * (Math.abs(gx - p.x) > 14 ? 1 : 0);
    control.moveY = Math.sign(gy - p.y) * (Math.abs(gy - p.y) > 14 ? 1 : 0);
    return control;
  }
  // Aim at where the foe will be, not where it is.
  const dist = Math.hypot(foe.x - p.x, foe.y - p.y);
  const lead = Math.min(0.42, dist / 640) * skill;
  control.aimX = foe.x + foe.vx * lead;
  control.aimY = foe.y + foe.vy * lead;
  control.firing = dist < 620;

  // Movement: flee everything close, weighted by closeness, then hold a
  // comfortable range from the target.
  let fx = 0;
  let fy = 0;
  for (const other of world.foes) {
    const d = Math.hypot(other.x - p.x, other.y - p.y);
    const range = 128 + other.radius;
    if (d < range && d > 0.01) {
      const w = (range - d) / range;
      fx += ((p.x - other.x) / d) * w * 2.4;
      fy += ((p.y - other.y) / d) * w * 2.4;
    }
  }
  for (const orb of world.orbs) {
    const d = Math.hypot(orb.x - p.x, orb.y - p.y);
    if (d < 92 && d > 0.01) {
      fx += ((p.x - orb.x) / d) * 1.6;
      fy += ((p.y - orb.y) / d) * 1.6;
    }
  }
  if (dist > 330) { fx += (foe.x - p.x) / dist * 0.7; fy += (foe.y - p.y) / dist * 0.7; }
  if (dist < 170) { fx += (p.x - foe.x) / dist * 0.9; fy += (p.y - foe.y) / dist * 0.9; }
  // Keep off the walls and out of the lantern's own space.
  if (p.x < 90) fx += 1.2;
  if (p.x > FIELD.width - 90) fx -= 1.2;
  if (p.y < 110) fy += 1.2;
  if (p.y > FIELD.height - 80) fy -= 1.2;
  const len = Math.hypot(fx, fy);
  if (len > 0.2) {
    control.moveX = fx / Math.max(1, len);
    control.moveY = fy / Math.max(1, len);
  }
  // Dash out of a crowd, if this pilot knows how.
  if (skill > 0.5) {
    let crowd = 0;
    for (const other of world.foes) if (Math.hypot(other.x - p.x, other.y - p.y) < 96) crowd += 1;
    control.dash = crowd >= 2 && p.dashCooldownTimer <= 0;
  }
  return control;
}

/** Step the world under a pilot until `until(world)` or the step cap.
 *  Between waves the pilot takes the first gift on offer and flies on —
 *  without that, a cleared wave would leave the garden empty forever. */
function playUntil(world, skill, until, capSeconds) {
  const cap = Math.floor(capSeconds / STEP);
  for (let i = 0; i < cap; i += 1) {
    world.step(STEP, pilot(world, skill));
    world.events.length = 0;
    if (until(world)) return true;
    if (world.over) return false;
    if (!world.waveActive) {
      const choices = rollChoices(world.stats, world.rng, 3);
      if (choices.length > 0) takeUpgrade(world.stats, world, choices[0]);
      world.startWave();
    }
  }
  return until(world);
}

const takeById = (world, id) => {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (upgrade) takeUpgrade(world.stats, world, upgrade);
};

// The world is a plain data object with methods, so a scene can be kept:
// clone the fields a frame is drawn from, and pour them back later. The
// screenshot scenes play whole stretches of game and keep the best moment,
// because a trickle of spawns makes most single moments look empty.
const SNAP_FIELDS = ['time', 'score', 'lives', 'wave', 'burned', 'sapCollected', 'over',
  'waveActive', 'banner', 'shake', 'combo', 'player', 'lantern', 'stats',
  'foes', 'bolts', 'orbs', 'saps', 'particles', 'popups'];

function snapshot(world) {
  const snap = {};
  for (const field of SNAP_FIELDS) snap[field] = structuredClone(world[field]);
  return snap;
}

function restore(world, snap) {
  for (const field of SNAP_FIELDS) world[field] = structuredClone(snap[field]);
  world.boss = world.foes.find((f) => f.kind === 'duskmaw') || null;
  for (const foe of world.foes) foe.flash = 0;
  world.events.length = 0;
}

/** How good a frame looks: company in the middle of the garden counts most. */
function frameScore(world) {
  let score = 0;
  for (const foe of world.foes) {
    const d = Math.hypot(foe.x - FIELD.width / 2, foe.y - FIELD.height / 2);
    score += Math.max(0, 1.2 - d / 620) * (foe.kind === 'duskmaw' ? 3 : 1);
  }
  return score + world.bolts.length * 0.22 + world.orbs.length * 0.3 + world.saps.length * 0.08;
}

/**
 * Set `world` to the named scene and return the screen to draw over it, the
 * upgrade choices when the scene is the pause between waves, and a best
 * score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'action') {
    world.startWave();
    // Mid-game, before the boss. Play waves 3 and 4 with a slightly loose
    // pilot and keep the fullest frame: a mixed crowd mid-garden, bolts in
    // the air, sap on the wing.
    let bestSnap = null;
    let bestScore = -1;
    const cap = Math.floor(300 / STEP);
    for (let i = 0; i < cap; i += 1) {
      world.step(STEP, pilot(world, 0.85));
      world.events.length = 0;
      if (world.over || world.wave >= 5) break;
      if (!world.waveActive) {
        const choices = rollChoices(world.stats, world.rng, 3);
        if (choices.length > 0) takeUpgrade(world.stats, world, choices[0]);
        world.startWave();
        continue;
      }
      if (world.wave >= 3 && i % 15 === 0) {
        const s = frameScore(world);
        if (s > bestScore) { bestScore = s; bestSnap = snapshot(world); }
      }
    }
    if (bestSnap) restore(world, bestSnap);
    return { screen: SCREEN_PLAY, best: world.score };
  }
  if (name === 'boss') {
    // A keeper who has already grown: four gifts from the first four waves.
    takeById(world, 'twin');
    takeById(world, 'rapid');
    takeById(world, 'heavy');
    takeById(world, 'swift');
    world.wave = 4;
    world.score = 6850;
    world.sapCollected = 61;
    world.startWave();
    // Keep the fullest moment of the duel: the Duskmaw mid-field with its
    // orb bursts in flight and its summoned moths about it.
    let bestSnap = null;
    let bestScore = -1;
    let bossSeen = false;
    const cap = Math.floor(40 / STEP);
    for (let i = 0; i < cap; i += 1) {
      world.step(STEP, pilot(world, 1));
      world.events.length = 0;
      if (world.boss) bossSeen = true;
      if (world.over || (bossSeen && !world.boss)) break;
      if (world.boss && world.boss.age > 3 && world.boss.hp > world.boss.maxHp * 0.4 && i % 15 === 0) {
        const s = frameScore(world) + world.orbs.length * 0.35 + (world.boss.hp / world.boss.maxHp) * 0.9;
        if (s > bestScore) { bestScore = s; bestSnap = snapshot(world); }
      }
    }
    if (bestSnap) restore(world, bestSnap);
    return { screen: SCREEN_PLAY, best: world.score };
  }
  if (name === 'upgrade') {
    world.startWave();
    const cleared = playUntil(world, 1, (w) => !w.waveActive && !w.over, 240);
    const choices = cleared ? rollChoices(world.stats, world.rng, 3) : [];
    return { screen: SCREEN_UPGRADE, choices, best: world.score };
  }
  if (name === 'over') {
    // A keeper two waves in, with something worth losing.
    world.wave = 2;
    world.score = 2400;
    world.sapCollected = 23;
    world.burned = 41;
    world.startWave();
    playUntil(world, 0.22, (w) => Boolean(w.over), 420);
    if (!world.over) {
      // The night is stubborn: spend the keeper's last hearts in the swarm.
      world.lives = 1;
      world.player.invincibleTimer = 0;
      playUntil(world, 0, (w) => Boolean(w.over), 120);
    }
    return { screen: SCREEN_OVER, best: world.score };
  }
  // 'title' and anything else: the garden at rest, a few moths about.
  world.startWave();
  for (let i = 0; i < 4.5 / STEP; i += 1) {
    world.step(STEP, { ...IDLE, aimX: world.player.x + 160, aimY: world.player.y - 160 });
  }
  world.events.length = 0;
  return { screen: SCREEN_TITLE, best: 0 };
}
