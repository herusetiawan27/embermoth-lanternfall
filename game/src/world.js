// The world: every rule of Embermoth, stepped at a fixed rate. It owns the
// keeper, the lantern, the moths, the bolts, the sap and the score, and it
// speaks to the rest of the game through events ('shoot', 'burn', 'hurt', ...)
// that main.js turns into sound. Nothing here touches the canvas or the DOM,
// so the screenshot scenes can step the same world the player plays.

import { COMBO, FIELD, FOE, LANTERN, PLAYER, SAP } from './config.js';
import { makeRandom } from './random.js';
import { BOSS, foeScaling, isBossWave, waveGroups } from './waves.js';

const TAU = Math.PI * 2;

export function createWorld(seed) {
  const rng = makeRandom(seed);
  const world = {
    rng,
    time: 0,
    events: [],
    shake: 0,
    // The run.
    score: 0,
    lives: PLAYER.lives,
    wave: 0,
    sapCollected: 0,
    burned: 0,
    over: null, // null | 'lives' | 'lantern'
    waveActive: false,
    // The keeper and its grown stats.
    player: null,
    stats: null,
    lantern: { x: LANTERN.x, y: LANTERN.y, light: LANTERN.maxLight, max: LANTERN.maxLight, gnawers: 0 },
    // Combo scoring.
    combo: { count: 0, timer: 0, multiplier: 1 },
    // Entities.
    foes: [],
    bolts: [],
    orbs: [],
    saps: [],
    particles: [],
    popups: [],
    boss: null,
    spawnQueue: [],
    banner: 0, // seconds of wave banner left to show
  };

  const freshStats = () => ({
    fireInterval: PLAYER.fireInterval,
    boltDamage: PLAYER.boltDamage,
    boltSpeed: PLAYER.boltSpeed,
    streams: 1,
    pierce: 0,
    speed: PLAYER.speed,
    magnetRadius: SAP.magnetRadius,
    novaEvery: 0,
    novaTimer: 0,
    dashCooldown: PLAYER.dashCooldown,
    taken: {},
    maxLives: PLAYER.maxLives,
  });

  const freshPlayer = () => ({
    x: FIELD.width / 2,
    y: FIELD.height - 150,
    radius: PLAYER.radius,
    vx: 0,
    vy: 0,
    aim: -Math.PI / 2,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldownTimer: 0,
    dashDirX: 0,
    dashDirY: -1,
    invincibleTimer: 0,
    wingPhase: rng.range(0, TAU),
  });

  world.reset = () => {
    world.time = 0;
    world.score = 0;
    world.lives = PLAYER.lives;
    world.wave = 0;
    world.sapCollected = 0;
    world.burned = 0;
    world.over = null;
    world.waveActive = false;
    world.player = freshPlayer();
    world.stats = freshStats();
    world.lantern.light = LANTERN.maxLight;
    world.lantern.gnawers = 0;
    world.combo = { count: 0, timer: 0, multiplier: 1 };
    world.foes = [];
    world.bolts = [];
    world.orbs = [];
    world.saps = [];
    world.particles = [];
    world.popups = [];
    world.boss = null;
    world.spawnQueue = [];
    world.banner = 0;
    world.shake = 0;
  };

  // ---- spawning -----------------------------------------------------------

  const spawnFoe = (kind, x, y) => {
    const base = FOE[kind];
    const scale = foeScaling(kind, world.wave);
    const foe = {
      kind, x, y, vx: 0, vy: 0,
      hp: scale.hp, maxHp: scale.hp,
      radius: base.radius, speed: scale.speed,
      score: base.score, sap: base.sap, drain: base.drain,
      age: rng.range(0, 100), phase: rng.range(0, TAU),
      flash: 0, state: 'enter', stateTimer: rng.range(0.3, 0.7),
      fireTimer: rng.range(1.4, 2.6), grazed: false, gnawing: false,
      burstTimer: BOSS.burstEvery, summonTimer: BOSS.summonEvery, chargeTimer: BOSS.chargeEvery,
      chargeState: '', chargeDirX: 0, chargeDirY: 0,
    };
    world.foes.push(foe);
    if (kind === 'duskmaw') world.boss = foe;
    return foe;
  };

  world.startWave = () => {
    world.wave += 1;
    world.waveActive = true;
    world.banner = 2.0;
    world.spawnQueue = [];
    if (isBossWave(world.wave)) {
      world.spawnQueue.push({ kind: 'duskmaw', at: 1.2 });
      for (let t = 9; t < 70; t += 7) world.spawnQueue.push({ kind: 'gloommoth', at: t });
      world.events.push('bossRoar');
    } else {
      let at = 0.8;
      for (const group of waveGroups(world.wave)) {
        for (let i = 0; i < group.count; i += 1) {
          world.spawnQueue.push({ kind: group.kind, at });
          at += group.gap * rng.range(0.75, 1.25);
        }
        at += 1.2;
      }
      world.events.push('waveStart');
    }
    world.spawnQueue.sort((a, b) => a.at - b.at);
    world.waveClock = 0;
  };

  // ---- particles and popups ------------------------------------------------

  const burst = (x, y, count, color, speed, size, life) => {
    for (let i = 0; i < count; i += 1) {
      if (world.particles.length > 420) break;
      const a = rng.range(0, TAU);
      const v = rng.range(speed * 0.25, speed);
      world.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: rng.range(life * 0.5, life), maxLife: life,
        size: rng.range(size * 0.5, size * 1.4), color,
      });
    }
  };

  const popup = (x, y, text, color) => {
    world.popups.push({ x, y, text, color, life: 0.9 });
    if (world.popups.length > 24) world.popups.shift();
  };

  // ---- scoring --------------------------------------------------------------

  const addScore = (base, x, y) => {
    const gained = base * world.combo.multiplier;
    world.score += gained;
    if (base >= 100) popup(x, y, `+${gained}`, '#ffd97a');
  };

  const registerKill = (foe) => {
    world.burned += 1;
    world.combo.count += 1;
    world.combo.timer = COMBO.window;
    world.combo.multiplier = Math.min(COMBO.maxMultiplier, 1 + Math.floor(world.combo.count / 5));
    addScore(foe.score, foe.x, foe.y);
    for (let i = 0; i < foe.sap; i += 1) {
      const a = rng.range(0, TAU);
      world.saps.push({
        x: foe.x + Math.cos(a) * 8, y: foe.y + Math.sin(a) * 8,
        vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, age: rng.range(0, TAU),
      });
    }
  };

  // ---- damage -----------------------------------------------------------------

  const hurtPlayer = (fromX, fromY) => {
    const p = world.player;
    if (p.invincibleTimer > 0 || p.dashTimer > 0 || world.over) return;
    world.lives -= 1;
    p.invincibleTimer = PLAYER.hurtInvincible;
    world.shake = Math.max(world.shake, 13);
    world.combo.count = 0;
    world.combo.multiplier = 1;
    burst(p.x, p.y, 26, '#ff5d73', 260, 3.4, 0.6);
    burst(p.x, p.y, 14, '#ffb43a', 180, 2.6, 0.5);
    popup(p.x, p.y - 26, 'HIT!', '#ff5d73');
    world.events.push('hurt');
    if (world.lives <= 0) {
      world.over = 'lives';
      world.events.push('gameover');
    }
  };

  const killFoe = (foe) => {
    foe.dead = true;
    registerKill(foe);
    if (foe.kind === 'duskmaw') {
      burst(foe.x, foe.y, 90, '#b48be8', 340, 4, 1.1);
      burst(foe.x, foe.y, 50, '#ffb43a', 240, 3, 0.9);
      world.shake = Math.max(world.shake, 16);
      world.boss = null;
      world.events.push('bigburn');
    } else {
      burst(foe.x, foe.y, foe.kind === 'umbralbat' ? 22 : 13, foe.kind === 'cinderwasp' ? '#ff5d8f' : '#8b7bd8', 210, 3, 0.6);
      world.events.push('burn');
    }
  };

  const damageFoe = (foe, damage, angle) => {
    foe.hp -= damage;
    foe.flash = 0.09;
    foe.x += Math.cos(angle) * 2.2;
    foe.y += Math.sin(angle) * 2.2;
    if (foe.hp <= 0 && !foe.dead) killFoe(foe);
  };

  // ---- the step -----------------------------------------------------------------

  world.waveClock = 0;

  world.step = (dt, control) => {
    if (world.over) {
      stepCosmetics(dt);
      return;
    }
    world.time += dt;
    if (world.banner > 0) world.banner -= dt;
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
    stepCombo(dt);
    stepSpawning(dt);
    stepPlayer(dt, control);
    stepFoes(dt);
    stepBolts(dt);
    stepOrbs(dt);
    stepSaps(dt);
    stepNova(dt);
    stepCosmetics(dt);
    // Wave cleared?
    if (world.waveActive && world.spawnQueue.length === 0 && world.foes.length === 0) {
      world.waveActive = false;
      const bonus = 100 * world.wave;
      world.score += bonus;
      popup(LANTERN.x, LANTERN.y - 90, `WAVE ${world.wave} CLEAR  +${bonus}`, '#7ae7ff');
      world.events.push('waveclear');
    }
  };

  const stepCombo = (dt) => {
    if (world.combo.timer > 0) {
      world.combo.timer -= dt;
      if (world.combo.timer <= 0) {
        world.combo.count = 0;
        world.combo.multiplier = 1;
      }
    }
  };

  const stepSpawning = (dt) => {
    if (!world.waveActive) return;
    world.waveClock += dt;
    while (world.spawnQueue.length > 0 && world.spawnQueue[0].at <= world.waveClock) {
      const next = world.spawnQueue.shift();
      if (next.kind === 'duskmaw') {
        spawnFoe('duskmaw', FIELD.width / 2, -70);
      } else {
        const p = rng.edgePoint(FIELD.width, FIELD.height, 30);
        spawnFoe(next.kind, p.x, p.y);
      }
    }
  };

  const stepPlayer = (dt, control) => {
    const p = world.player;
    const s = world.stats;
    if (p.invincibleTimer > 0) p.invincibleTimer -= dt;
    if (p.dashCooldownTimer > 0) p.dashCooldownTimer -= dt;
    p.wingPhase += dt * 26;

    let mx = control.moveX;
    let my = control.moveY;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }

    if (control.dash && p.dashCooldownTimer <= 0 && p.dashTimer <= 0) {
      p.dashTimer = PLAYER.dashTime;
      p.dashCooldownTimer = s.dashCooldown;
      if (len > 0.1) { p.dashDirX = mx; p.dashDirY = my; }
      else { p.dashDirX = Math.cos(p.aim); p.dashDirY = Math.sin(p.aim); }
      world.events.push('dash');
      burst(p.x, p.y, 8, '#7ae7ff', 120, 2.4, 0.35);
    }
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = p.dashDirX * PLAYER.dashSpeed;
      p.vy = p.dashDirY * PLAYER.dashSpeed;
    } else {
      p.vx = mx * s.speed;
      p.vy = my * s.speed;
    }
    p.x = Math.min(FIELD.width - p.radius - 4, Math.max(p.radius + 4, p.x + p.vx * dt));
    p.y = Math.min(FIELD.height - p.radius - 4, Math.max(p.radius + 4, p.y + p.vy * dt));

    // Aim and fire.
    p.aim = Math.atan2(control.aimY - p.y, control.aimX - p.x);
    if (p.fireTimer > 0) p.fireTimer -= dt;
    if (control.firing && p.fireTimer <= 0) {
      p.fireTimer = s.fireInterval;
      const streams = s.streams;
      for (let i = 0; i < streams; i += 1) {
        const spread = streams === 1 ? 0 : (i - (streams - 1) / 2) * 0.11;
        const a = p.aim + spread;
        world.bolts.push({
          x: p.x + Math.cos(p.aim) * 16, y: p.y + Math.sin(p.aim) * 16,
          vx: Math.cos(a) * s.boltSpeed, vy: Math.sin(a) * s.boltSpeed,
          damage: s.boltDamage, pierce: s.pierce, life: 1.15, angle: a,
        });
      }
      world.events.push('shoot');
    }
  };

  const stepFoes = (dt) => {
    const p = world.player;
    const L = world.lantern;
    let gnawers = 0;
    for (const foe of world.foes) {
      foe.age += dt;
      if (foe.flash > 0) foe.flash -= dt;
      const toLantern = Math.atan2(L.y - foe.y, L.x - foe.x);
      const distLantern = Math.hypot(L.x - foe.x, L.y - foe.y);
      const distPlayer = Math.hypot(p.x - foe.x, p.y - foe.y);

      if (foe.kind === 'gloommoth' || foe.kind === 'umbralbat') {
        const wobble = Math.sin(foe.age * 3.1 + foe.phase) * 0.75;
        const reach = LANTERN.radius + foe.radius + 4;
        if (distLantern > reach) {
          foe.gnawing = false;
          const a = toLantern + wobble * 0.5;
          foe.vx = Math.cos(a) * foe.speed;
          foe.vy = Math.sin(a) * foe.speed;
        } else {
          foe.gnawing = true;
          foe.vx = 0; foe.vy = 0;
          foe.x = L.x + Math.cos(toLantern) * reach;
          foe.y = L.y + Math.sin(toLantern) * reach;
        }
      } else if (foe.kind === 'cinderwasp') {
        foe.stateTimer -= dt;
        if (foe.state === 'enter' || foe.state === 'rest') {
          const a = Math.atan2(p.y - foe.y, p.x - foe.x);
          foe.vx = Math.cos(a) * foe.speed * 0.45;
          foe.vy = Math.sin(a) * foe.speed * 0.45;
          if (foe.stateTimer <= 0) { foe.state = 'aim'; foe.stateTimer = 0.42; }
        } else if (foe.state === 'aim') {
          foe.vx *= 0.86; foe.vy *= 0.86;
          foe.aimX = p.x; foe.aimY = p.y;
          if (foe.stateTimer <= 0) {
            foe.state = 'dart';
            foe.stateTimer = 0.42;
            const a = Math.atan2(foe.aimY - foe.y, foe.aimX - foe.x);
            foe.vx = Math.cos(a) * foe.speed * 3.1;
            foe.vy = Math.sin(a) * foe.speed * 3.1;
          }
        } else if (foe.state === 'dart') {
          if (foe.stateTimer <= 0) { foe.state = 'rest'; foe.stateTimer = rng.range(0.5, 0.9); }
        }
      } else if (foe.kind === 'spitter') {
        const a = Math.atan2(p.y - foe.y, p.x - foe.x);
        const want = 285;
        const radial = distPlayer > want + 24 ? 1 : distPlayer < want - 24 ? -1 : 0;
        const strafe = Math.sin(foe.age * 1.4 + foe.phase) > 0 ? 1 : -1;
        foe.vx = Math.cos(a) * foe.speed * radial + Math.cos(a + Math.PI / 2) * foe.speed * 0.6 * strafe;
        foe.vy = Math.sin(a) * foe.speed * radial + Math.sin(a + Math.PI / 2) * foe.speed * 0.6 * strafe;
        foe.fireTimer -= dt;
        if (foe.fireTimer <= 0 && distPlayer < 430) {
          foe.fireTimer = rng.range(2.1, 2.9);
          const lead = 0.35;
          const ta = Math.atan2((p.y + p.vy * lead) - foe.y, (p.x + p.vx * lead) - foe.x);
          world.orbs.push({
            x: foe.x, y: foe.y, vx: Math.cos(ta) * 195, vy: Math.sin(ta) * 195,
            radius: 7, life: 3.4, grazed: false,
          });
          world.events.push('spit');
        }
      } else if (foe.kind === 'duskmaw') {
        stepBoss(foe, dt);
      }

      if (!foe.gnawing && foe.kind !== 'duskmaw') {
        foe.x += foe.vx * dt;
        foe.y += foe.vy * dt;
      }
      if (foe.gnawing) gnawers += foe.drain;

      // Touching the keeper?
      if (distPlayer < foe.radius + p.radius - 2) {
        if (p.dashTimer > 0) {
          damageFoe(foe, 2, Math.atan2(foe.y - p.y, foe.x - p.x));
        } else if (p.invincibleTimer <= 0) {
          hurtPlayer(foe.x, foe.y);
          if (!foe.dead && foe.kind !== 'duskmaw') killFoeSilent(foe);
        }
      }
    }
    world.foes = world.foes.filter((f) => !f.dead);
    L.gnawers = gnawers;
    if (gnawers > 0) {
      L.light -= LANTERN.drainPerSecond * gnawers * dt;
      if (rng.chance(dt * 6)) world.events.push('lanternHit');
      if (L.light <= 0) {
        L.light = 0;
        world.over = 'lantern';
        world.events.push('gameover');
      }
    }
  };

  const killFoeSilent = (foe) => {
    foe.dead = true;
    burst(foe.x, foe.y, 12, '#8b7bd8', 190, 3, 0.55);
    if (foe.kind === 'duskmaw') world.boss = null;
  };

  const stepBoss = (foe, dt) => {
    const p = world.player;
    const L = world.lantern;
    if (foe.chargeState === 'telegraph') {
      foe.stateTimer -= dt;
      foe.vx *= 0.8; foe.vy *= 0.8;
      if (foe.stateTimer <= 0) {
        foe.chargeState = 'charging';
        foe.stateTimer = BOSS.chargeTime;
        const a = Math.atan2(p.y - foe.y, p.x - foe.x);
        foe.chargeDirX = Math.cos(a);
        foe.chargeDirY = Math.sin(a);
      }
    } else if (foe.chargeState === 'charging') {
      foe.stateTimer -= dt;
      foe.vx = foe.chargeDirX * BOSS.chargeSpeed;
      foe.vy = foe.chargeDirY * BOSS.chargeSpeed;
      if (foe.stateTimer <= 0) foe.chargeState = '';
    } else {
      // Hover above the lantern, swaying like a terrible moon.
      const hx = L.x + Math.sin(foe.age * 0.5) * 210;
      const hy = 168 + Math.sin(foe.age * 0.83) * 34;
      const a = Math.atan2(hy - foe.y, hx - foe.x);
      foe.vx = Math.cos(a) * foe.speed * 2.2;
      foe.vy = Math.sin(a) * foe.speed * 2.2;
      foe.chargeTimer -= dt;
      if (foe.chargeTimer <= 0) {
        foe.chargeTimer = BOSS.chargeEvery * rng.range(0.85, 1.2);
        foe.chargeState = 'telegraph';
        foe.stateTimer = 0.55;
      }
    }
    foe.x += foe.vx * dt;
    foe.y += foe.vy * dt;
    foe.x = Math.min(FIELD.width - 40, Math.max(40, foe.x));
    foe.y = Math.min(FIELD.height - 60, Math.max(50, foe.y));

    foe.burstTimer -= dt;
    if (foe.burstTimer <= 0) {
      foe.burstTimer = BOSS.burstEvery * (foe.hp < foe.maxHp / 2 ? 0.72 : 1);
      const base = rng.range(0, TAU);
      const n = BOSS.burstOrbs + (foe.hp < foe.maxHp / 2 ? 4 : 0);
      for (let i = 0; i < n; i += 1) {
        const a = base + (i / n) * TAU;
        world.orbs.push({
          x: foe.x, y: foe.y, vx: Math.cos(a) * BOSS.orbSpeed, vy: Math.sin(a) * BOSS.orbSpeed,
          radius: 7, life: 5.5, grazed: false,
        });
      }
      world.events.push('burst');
    }
    foe.summonTimer -= dt;
    if (foe.summonTimer <= 0) {
      foe.summonTimer = BOSS.summonEvery;
      const minions = world.foes.filter((f) => f.kind === 'gloommoth').length;
      if (minions < 7) {
        for (let i = 0; i < BOSS.summonCount; i += 1) {
          const f = spawnFoe('gloommoth', foe.x + rng.range(-50, 50), foe.y + rng.range(10, 50));
          f.age = rng.range(0, 10);
        }
        world.events.push('summon');
      }
    }
  };

  const stepBolts = (dt) => {
    const p = world.player;
    for (const bolt of world.bolts) {
      bolt.x += bolt.vx * dt;
      bolt.y += bolt.vy * dt;
      bolt.life -= dt;
      for (const foe of world.foes) {
        if (foe.dead) continue;
        const d = Math.hypot(foe.x - bolt.x, foe.y - bolt.y);
        if (d < foe.radius + 4) {
          damageFoe(foe, bolt.damage, bolt.angle);
          burst(bolt.x, bolt.y, 3, '#ffd97a', 130, 2, 0.3);
          if (bolt.pierce > 0) bolt.pierce -= 1;
          else { bolt.life = 0; break; }
        }
      }
    }
    world.bolts = world.bolts.filter((b) => b.life > 0 && b.x > -30 && b.x < FIELD.width + 30 && b.y > -30 && b.y < FIELD.height + 30);
    world.foes = world.foes.filter((f) => !f.dead);
    void p;
  };

  const stepOrbs = (dt) => {
    const p = world.player;
    for (const orb of world.orbs) {
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      orb.life -= dt;
      const d = Math.hypot(p.x - orb.x, p.y - orb.y);
      if (d < orb.radius + p.radius - 2) {
        orb.life = 0;
        hurtPlayer(orb.x, orb.y);
      } else if (!orb.grazed && d < COMBO.grazeRadius + p.radius && p.dashTimer <= 0) {
        orb.grazed = true;
        world.score += COMBO.grazePoints;
        popup(p.x, p.y - 24, 'GRAZE +15', '#7ae7ff');
        world.events.push('graze');
      }
    }
    world.orbs = world.orbs.filter((o) => o.life > 0 && o.x > -40 && o.x < FIELD.width + 40 && o.y > -40 && o.y < FIELD.height + 40);
  };

  const stepSaps = (dt) => {
    const p = world.player;
    let chain = 0;
    for (const sap of world.saps) {
      sap.age += dt;
      const d = Math.hypot(p.x - sap.x, p.y - sap.y);
      if (d < world.stats.magnetRadius) {
        const a = Math.atan2(p.y - sap.y, p.x - sap.x);
        const pull = 560 * (1 - d / (world.stats.magnetRadius * 1.6));
        sap.vx += Math.cos(a) * pull * dt * 4;
        sap.vy += Math.sin(a) * pull * dt * 4;
      }
      sap.vx *= 0.92;
      sap.vy *= 0.92;
      sap.x += sap.vx * dt;
      sap.y += sap.vy * dt;
      if (d < SAP.collectRadius + 8) {
        sap.dead = true;
        world.sapCollected += SAP.value;
        chain += 1;
        burst(sap.x, sap.y, 4, '#7ae7ff', 90, 2, 0.3);
      }
    }
    if (chain > 0) world.events.push(`pickup:${Math.min(chain, 8)}`);
    world.saps = world.saps.filter((s) => !s.dead);
  };

  const stepNova = (dt) => {
    const s = world.stats;
    if (s.novaEvery <= 0) return;
    s.novaTimer -= dt;
    if (s.novaTimer <= 0) {
      s.novaTimer = s.novaEvery;
      const p = world.player;
      for (const foe of world.foes) {
        if (Math.hypot(foe.x - p.x, foe.y - p.y) < 165) damageFoe(foe, 3, Math.atan2(foe.y - p.y, foe.x - p.x));
      }
      for (let i = 0; i < 30; i += 1) {
        const a = (i / 30) * TAU;
        world.particles.push({
          x: p.x + Math.cos(a) * 150, y: p.y + Math.sin(a) * 150,
          vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, life: 0.3, maxLife: 0.3, size: 3, color: '#ffb43a',
        });
      }
      world.events.push('nova');
      world.foes = world.foes.filter((f) => !f.dead);
    }
  };

  const stepCosmetics = (dt) => {
    for (const pt of world.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
    }
    world.particles = world.particles.filter((pt) => pt.life > 0);
    for (const pp of world.popups) {
      pp.life -= dt;
      pp.y -= 34 * dt;
    }
    world.popups = world.popups.filter((pp) => pp.life > 0);
  };

  world.reset();
  return world;
}
