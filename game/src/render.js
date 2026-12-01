// Everything the player sees: the night garden, the actors, the HUD and the
// screens between them. The renderer only reads the world — it never changes
// it — and it draws the HUD the bounty asks for on every play screen: the
// score across the top, the wave number, the keeper's lives in the corner,
// and a game over that shows the final score.

import { FIELD, INK, LANTERN } from './config.js';
import { makeRandom } from './random.js';
import {
  drawCinderwasp, drawDuskmaw, drawGloommoth, drawKeeper, drawLantern,
  drawSap, drawSpitter, drawUmbralbat, drawUpgradeIcon, glow,
} from './sprites.js';

const TAU = Math.PI * 2;
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_UPGRADE = 'upgrade';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSE = 'pause';

const DISPLAY = 'Georgia, "Times New Roman", serif';
const BODY = '"Trebuchet MS", Verdana, sans-serif';

// Fixed decoration, grown once from a seed of its own: stars, far hills,
// grass and flowers that never move between frames or machines.
const decor = (() => {
  const rng = makeRandom(20261202);
  const stars = [];
  for (let i = 0; i < 130; i += 1) stars.push({ x: rng.range(0, FIELD.width), y: rng.range(0, 430), r: rng.range(0.6, 1.9), tw: rng.range(0, TAU) });
  const grass = [];
  for (let i = 0; i < 210; i += 1) grass.push({ x: rng.range(0, FIELD.width), h: rng.range(9, 30), lean: rng.range(-4, 4) });
  const flowers = [];
  for (let i = 0; i < 46; i += 1) flowers.push({ x: rng.range(0, FIELD.width), y: rng.range(716, 786), c: ['#ff8fb5', '#7ae7ff', '#ffd97a', '#b48be8'][i % 4], r: rng.range(1.8, 3.4) });
  const fireflies = [];
  for (let i = 0; i < 22; i += 1) fireflies.push({ bx: rng.range(40, FIELD.width - 40), by: rng.range(120, 640), ph: rng.range(0, TAU), sp: rng.range(0.14, 0.4) });
  return { stars, grass, flowers, fireflies };
})();

function drawBackground(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, INK.nightDeep);
  sky.addColorStop(0.55, INK.night);
  sky.addColorStop(1, '#131c42');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Stars, twinkling gently.
  for (const s of decor.stars) {
    ctx.globalAlpha = 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.4 + s.tw));
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The moon, high and pale, watching the garden.
  glow(ctx, 1130, 104, 120, 'rgba(210,225,255,0.5)', 0.5);
  ctx.fillStyle = '#e9eefc';
  ctx.beginPath();
  ctx.arc(1130, 104, 40, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(160,175,220,0.5)';
  ctx.beginPath();
  ctx.arc(1116, 92, 8, 0, TAU);
  ctx.arc(1144, 118, 6, 0, TAU);
  ctx.arc(1138, 84, 4.6, 0, TAU);
  ctx.fill();

  // Far hills.
  ctx.fillStyle = INK.gardenFar;
  ctx.beginPath();
  ctx.moveTo(0, 660);
  for (let x = 0; x <= FIELD.width; x += 40) ctx.lineTo(x, 646 + Math.sin(x * 0.006 + 2) * 22);
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.lineTo(0, FIELD.height);
  ctx.closePath();
  ctx.fill();

  // The garden floor.
  const floor = ctx.createLinearGradient(0, 660, 0, FIELD.height);
  floor.addColorStop(0, '#16224c');
  floor.addColorStop(1, '#0a1030');
  ctx.fillStyle = floor;
  ctx.beginPath();
  ctx.moveTo(0, 706);
  for (let x = 0; x <= FIELD.width; x += 40) ctx.lineTo(x, 700 + Math.sin(x * 0.009) * 7);
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.lineTo(0, FIELD.height);
  ctx.closePath();
  ctx.fill();

  // Grass and flowers along the floor.
  ctx.strokeStyle = '#22335f';
  ctx.lineWidth = 2;
  for (const g of decor.grass) {
    ctx.beginPath();
    ctx.moveTo(g.x, 788);
    ctx.quadraticCurveTo(g.x + g.lean, 788 - g.h * 0.6, g.x + g.lean * 1.7, 788 - g.h);
    ctx.stroke();
  }
  for (const f of decor.flowers) {
    ctx.fillStyle = f.c;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Drifting fireflies, the lantern's small cousins.
  for (const f of decor.fireflies) {
    const x = f.bx + Math.sin(t * f.sp + f.ph) * 36;
    const y = f.by + Math.cos(t * f.sp * 0.8 + f.ph * 2) * 22;
    ctx.fillStyle = 'rgba(255,217,122,0.8)';
    ctx.beginPath();
    ctx.arc(x, y, 1.7, 0, TAU);
    ctx.fill();
  }
}

function drawWorld(ctx, world, t) {
  const L = world.lantern;
  drawLantern(ctx, L.x, L.y, L.light / L.max, t);

  for (const sap of world.saps) drawSap(ctx, sap.x, sap.y, sap.age);

  // Gloom orbs: the spitters' and the Duskmaw's shots.
  for (const orb of world.orbs) {
    glow(ctx, orb.x, orb.y, 20, 'rgba(198,93,240,0.55)', 0.6);
    ctx.fillStyle = '#e3a6ff';
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius * 0.55, 0, TAU);
    ctx.fill();
    ctx.fillStyle = INK.spit;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius, 0, TAU);
    ctx.globalAlpha = 0.55;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Foes, small ones first so the great ones loom over them. Each carries a
  // violet gloom-glow so the dark bodies read against the dark sky.
  const ordered = [...world.foes].sort((a, b) => a.radius - b.radius);
  for (const foe of ordered) {
    glow(ctx, foe.x, foe.y, foe.radius * 2.3, 'rgba(139,92,240,0.4)', 0.45);
    if (foe.kind === 'gloommoth') drawGloommoth(ctx, foe);
    else if (foe.kind === 'cinderwasp') drawCinderwasp(ctx, foe);
    else if (foe.kind === 'umbralbat') drawUmbralbat(ctx, foe);
    else if (foe.kind === 'spitter') drawSpitter(ctx, foe);
    else if (foe.kind === 'duskmaw') drawDuskmaw(ctx, foe, t);
    // A thin wound bar over anything tougher than a moth — except the
    // Duskmaw, which carries the great bar under the score instead.
    if (foe.maxHp >= 4 && foe.kind !== 'duskmaw' && foe.hp < foe.maxHp) {
      const w = foe.radius * 2;
      ctx.fillStyle = 'rgba(6,8,24,0.7)';
      ctx.fillRect(foe.x - foe.radius, foe.y - foe.radius - 12, w, 4.4);
      ctx.fillStyle = '#ff5d73';
      ctx.fillRect(foe.x - foe.radius, foe.y - foe.radius - 12, w * (foe.hp / foe.maxHp), 4.4);
    }
  }

  // Ember bolts.
  for (const bolt of world.bolts) {
    ctx.save();
    ctx.translate(bolt.x, bolt.y);
    ctx.rotate(bolt.angle);
    glow(ctx, 0, 0, 15, 'rgba(255,140,40,0.65)', 0.65);
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.5, 3.2, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(1.6, 0, 3.8, 1.8, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // The keeper, blinking while grace lasts.
  const p = world.player;
  const blinking = p.invincibleTimer > 0 && Math.sin(t * 30) > 0.2;
  if (!blinking) drawKeeper(ctx, p, t);
  if (p.dashTimer > 0) {
    glow(ctx, p.x, p.y, 60, 'rgba(122,231,255,0.5)', 0.5);
  }

  // Particles and score popups.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const pp of world.popups) {
    ctx.globalAlpha = Math.min(1, pp.life * 1.6);
    ctx.font = '700 15px ' + BODY;
    ctx.fillStyle = pp.color;
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.globalAlpha = 1;
}

function heart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 9);
  ctx.bezierCurveTo(-13, -1, -8, -11, 0, -5);
  ctx.bezierCurveTo(8, -11, 13, -1, 0, 9);
  ctx.closePath();
  ctx.fillStyle = filled ? INK.heart : 'rgba(244,234,210,0.18)';
  ctx.fill();
  ctx.strokeStyle = filled ? '#ff8fa5' : 'rgba(244,234,210,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, world, view) {
  const L = world.lantern;
  ctx.save();
  // A soft shade across the top so the numbers always read.
  const shade = ctx.createLinearGradient(0, 0, 0, 74);
  shade.addColorStop(0, 'rgba(4,6,18,0.66)');
  shade.addColorStop(1, 'rgba(4,6,18,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, FIELD.width, 74);

  ctx.fillStyle = INK.bone;
  ctx.textAlign = 'left';
  ctx.font = '700 21px ' + BODY;
  ctx.fillText(`WAVE ${world.wave}`, 22, 36);
  ctx.font = '600 12.5px ' + BODY;
  ctx.fillStyle = INK.boneDim;
  ctx.fillText(world.boss ? 'THE DUSKMAW STIRS' : `${world.foes.length + world.spawnQueue.length} IN THE DARK`, 22, 56);

  ctx.textAlign = 'center';
  ctx.fillStyle = INK.amberHot;
  ctx.font = '700 32px ' + BODY;
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 38);
  if (world.combo.multiplier > 1) {
    const frac = Math.max(0, world.combo.timer / 3);
    ctx.font = '700 14px ' + BODY;
    ctx.fillStyle = '#7ae7ff';
    ctx.fillText(`COMBO ×${world.combo.multiplier}`, FIELD.width / 2, 58);
    ctx.fillStyle = 'rgba(122,231,255,0.35)';
    ctx.fillRect(FIELD.width / 2 - 44, 62, 88 * frac, 3);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = INK.bone;
  ctx.font = '700 15px ' + BODY;
  ctx.fillText(`BEST ${Math.max(view.best, world.score)}`, FIELD.width - 22, 32);
  ctx.fillStyle = '#7ae7ff';
  ctx.font = '700 15px ' + BODY;
  ctx.fillText(`◆ ${world.sapCollected} SAP`, FIELD.width - 22, 54);

  // Lives, counted in the bottom-left corner as emberhearts.
  for (let i = 0; i < world.lives; i += 1) heart(ctx, 34 + i * 30, FIELD.height - 28, 1.05, true);
  ctx.textAlign = 'left';
  ctx.font = '600 11px ' + BODY;
  ctx.fillStyle = INK.boneDim;
  ctx.fillText('LIVES', 22, FIELD.height - 48);

  // The lantern's light, a bar along the bottom centre.
  const lw = 300;
  const lx = FIELD.width / 2 - lw / 2;
  const ly = FIELD.height - 30;
  const frac = L.light / L.max;
  ctx.fillStyle = 'rgba(6,8,24,0.65)';
  ctx.fillRect(lx - 2, ly - 2, lw + 4, 13);
  const lg = ctx.createLinearGradient(lx, 0, lx + lw, 0);
  lg.addColorStop(0, frac < 0.3 ? '#ff5d73' : INK.ember);
  lg.addColorStop(1, frac < 0.3 ? '#ff8fa5' : INK.amberHot);
  ctx.fillStyle = lg;
  ctx.fillRect(lx, ly, lw * frac, 9);
  ctx.textAlign = 'center';
  ctx.font = '600 11px ' + BODY;
  ctx.fillStyle = INK.boneDim;
  ctx.fillText('THE GREAT LANTERN', FIELD.width / 2, ly - 7);

  // The boss's own bar, under the score, while it lives.
  if (world.boss) {
    const bw = 430;
    const bx = FIELD.width / 2 - bw / 2;
    ctx.textAlign = 'center';
    ctx.font = '700 13px ' + DISPLAY;
    ctx.fillStyle = '#e3a6ff';
    ctx.fillText('✦  T H E   D U S K M A W  ✦', FIELD.width / 2, 84);
    ctx.fillStyle = 'rgba(6,8,24,0.7)';
    ctx.fillRect(bx - 2, 90, bw + 4, 10);
    ctx.fillStyle = '#8b5cf0';
    ctx.fillRect(bx, 92, bw * Math.max(0, world.boss.hp / world.boss.maxHp), 6);
  }

  // The wave banner.
  if (world.banner > 0 && view.screen === SCREEN_PLAY) {
    const a = Math.min(1, world.banner / 0.6, (2 - world.banner) / 0.4 + 0.4);
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.textAlign = 'center';
    ctx.font = '700 54px ' + DISPLAY;
    ctx.fillStyle = INK.bone;
    ctx.shadowColor = 'rgba(255,180,58,0.8)';
    ctx.shadowBlur = 26;
    ctx.fillText(world.boss ? 'THE DUSKMAW' : `WAVE ${world.wave}`, FIELD.width / 2, 190);
    ctx.shadowBlur = 0;
    ctx.font = '600 16px ' + BODY;
    ctx.fillStyle = INK.amberHot;
    ctx.fillText(world.boss ? 'burn it back into the dark' : 'the gloom comes for the light', FIELD.width / 2, 220);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(4,6,18,${alpha})`;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawTitle(ctx, world, view, t) {
  dim(ctx, 0.34);
  ctx.save();
  ctx.textAlign = 'center';
  glow(ctx, FIELD.width / 2, 252, 300, 'rgba(255,164,44,0.5)', 0.5);
  ctx.font = '700 96px ' + DISPLAY;
  ctx.fillStyle = INK.amberHot;
  ctx.shadowColor = 'rgba(255,140,40,0.9)';
  ctx.shadowBlur = 34;
  ctx.fillText('EMBERMOTH', FIELD.width / 2, 268);
  ctx.shadowBlur = 0;
  ctx.font = '600 25px ' + DISPLAY;
  ctx.fillStyle = INK.bone;
  ctx.fillText('—  L A N T E R N F A L L  —', FIELD.width / 2, 312);
  ctx.font = '16.5px ' + BODY;
  ctx.fillStyle = INK.boneDim;
  ctx.fillText('You are Pip, the Emberkeeper. The Great Lantern is the valley\u2019s last light,', FIELD.width / 2, 356);
  ctx.fillText('and every night the gloom sends its moths to snuff it. Burn them back.', FIELD.width / 2, 380);

  ctx.font = '600 15.5px ' + BODY;
  ctx.fillStyle = INK.bone;
  const lines = [
    'WASD / ARROWS — fly      MOUSE — aim      HOLD CLICK / SPACE — ember bolts',
    'SHIFT / RIGHT CLICK — dash through the dark      P — pause      M — sound',
    'Gather starlight sap, choose a gift after each wave, and beware the fifth.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 448 + i * 26));

  const pulse = 0.65 + Math.sin(t * 3.2) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.font = '700 21px ' + BODY;
  ctx.fillStyle = '#7ae7ff';
  ctx.fillText('CLICK OR PRESS ENTER TO BEGIN', FIELD.width / 2, 566);
  ctx.globalAlpha = 1;
  if (view.best > 0) {
    ctx.font = '600 15px ' + BODY;
    ctx.fillStyle = INK.boneDim;
    ctx.fillText(`Best night so far: ${view.best}`, FIELD.width / 2, 606);
  }
  ctx.font = '13px ' + BODY;
  ctx.fillStyle = 'rgba(168,156,131,0.75)';
  ctx.fillText('an original night-garden arcade — one keeper, one lantern, endless moths', FIELD.width / 2, 756);
  ctx.restore();
  void world;
}

/** The upgrade card rectangles, shared by drawing and by click handling. */
export function upgradeCardRects() {
  const w = 300;
  const h = 218;
  const gap = 34;
  const total = w * 3 + gap * 2;
  const x0 = (FIELD.width - total) / 2;
  return [0, 1, 2].map((i) => ({ x: x0 + i * (w + gap), y: 296, w, h }));
}

function drawUpgrade(ctx, world, view) {
  dim(ctx, 0.55);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 40px ' + DISPLAY;
  ctx.fillStyle = INK.bone;
  ctx.fillText('THE NIGHT PAUSES', FIELD.width / 2, 168);
  ctx.font = '600 17px ' + BODY;
  ctx.fillStyle = '#7ae7ff';
  ctx.fillText(`Wave ${world.wave} held. The lantern offers a gift — choose one.`, FIELD.width / 2, 202);
  ctx.fillStyle = INK.boneDim;
  ctx.font = '600 14.5px ' + BODY;
  ctx.fillText(`Starlight sap gathered: ${world.sapCollected}   ·   Score ${world.score}`, FIELD.width / 2, 230);

  const rects = upgradeCardRects();
  view.choices.forEach((choice, i) => {
    const r = rects[i];
    const hover = view.mouseX >= r.x && view.mouseX <= r.x + r.w && view.mouseY >= r.y && view.mouseY <= r.y + r.h;
    ctx.fillStyle = hover ? 'rgba(38,32,84,0.96)' : 'rgba(18,20,48,0.96)';
    ctx.strokeStyle = hover ? INK.amberHot : 'rgba(139,123,216,0.55)';
    ctx.lineWidth = hover ? 2.6 : 1.6;
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 14);
    ctx.fill();
    ctx.stroke();
    drawUpgradeIcon(ctx, r.x + r.w / 2, r.y + 52, choice.icon, INK.amberHot);
    ctx.fillStyle = INK.bone;
    ctx.font = '700 19.5px ' + BODY;
    ctx.fillText(choice.name, r.x + r.w / 2, r.y + 106);
    ctx.fillStyle = INK.boneDim;
    ctx.font = '14.5px ' + BODY;
    wrapText(ctx, choice.blurb, r.x + r.w / 2, r.y + 134, r.w - 44, 19);
    const taken = world.stats.taken[choice.id] || 0;
    ctx.fillStyle = '#7ae7ff';
    ctx.font = '700 13px ' + BODY;
    ctx.fillText(taken > 0 ? `stack ${taken} → ${taken + 1}` : 'new gift', r.x + r.w / 2, r.y + r.h - 38);
    ctx.fillStyle = INK.boneDim;
    ctx.font = '600 12.5px ' + BODY;
    ctx.fillText(`press ${i + 1} or click`, r.x + r.w / 2, r.y + r.h - 16);
  });
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, yy);
}

function drawOver(ctx, world, view) {
  dim(ctx, 0.62);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 62px ' + DISPLAY;
  ctx.fillStyle = world.over === 'lantern' ? '#c65df0' : '#ff5d73';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 18;
  ctx.fillText(world.over === 'lantern' ? 'THE LANTERN FALLS' : 'THE KEEPER FALLS', FIELD.width / 2, 240);
  ctx.shadowBlur = 0;
  ctx.font = '600 17px ' + BODY;
  ctx.fillStyle = INK.boneDim;
  ctx.fillText(world.over === 'lantern'
    ? 'The moths drank the last of the light. The valley sleeps in the dark.'
    : 'Three hearts spent against the gloom. The lantern dims without its keeper.', FIELD.width / 2, 276);
  ctx.font = '600 19px ' + BODY;
  ctx.fillStyle = INK.bone;
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 348);
  ctx.font = '700 74px ' + BODY;
  ctx.fillStyle = INK.amberHot;
  ctx.fillText(String(world.score), FIELD.width / 2, 424);
  ctx.font = '600 16.5px ' + BODY;
  ctx.fillStyle = INK.bone;
  ctx.fillText(`Waves held: ${world.wave}      Moths burned: ${world.burned}      Sap gathered: ${world.sapCollected}`, FIELD.width / 2, 472);
  if (world.score >= view.best && world.score > 0) {
    ctx.fillStyle = '#7ae7ff';
    ctx.font = '700 16px ' + BODY;
    ctx.fillText('✦ A NEW BEST NIGHT ✦', FIELD.width / 2, 504);
  }
  const pulse = 0.65 + Math.sin(view.t * 3.2) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.font = '700 19px ' + BODY;
  ctx.fillStyle = '#7ae7ff';
  ctx.fillText('PRESS R OR CLICK TO TRY THE NIGHT AGAIN', FIELD.width / 2, 566);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawPause(ctx) {
  dim(ctx, 0.5);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 46px ' + DISPLAY;
  ctx.fillStyle = INK.bone;
  ctx.fillText('PAUSED', FIELD.width / 2, 380);
  ctx.font = '600 16px ' + BODY;
  ctx.fillStyle = INK.boneDim;
  ctx.fillText('The moths wait, politely. Press P to return.', FIELD.width / 2, 418);
  ctx.restore();
}

function vignette(ctx) {
  const g = ctx.createRadialGradient(FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.42, FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(2,3,10,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

/** Draw one whole frame: the world, then the HUD, then the screen's overlay. */
export function renderGame(ctx, world, view) {
  const t = view.t;
  ctx.save();
  if (world.shake > 0.2) {
    const s = world.shake;
    ctx.translate(Math.sin(t * 91) * s * 0.5, Math.cos(t * 83) * s * 0.5);
  }
  drawBackground(ctx, t);
  drawWorld(ctx, world, t);
  ctx.restore();
  vignette(ctx);
  if (view.screen !== SCREEN_TITLE) drawHud(ctx, world, view);
  if (view.screen === SCREEN_TITLE) drawTitle(ctx, world, view, t);
  else if (view.screen === SCREEN_UPGRADE) drawUpgrade(ctx, world, view);
  else if (view.screen === SCREEN_OVER) drawOver(ctx, world, view);
  else if (view.screen === SCREEN_PAUSE) drawPause(ctx);
  if (view.muted) {
    ctx.save();
    ctx.textAlign = 'right';
    ctx.font = '600 12.5px ' + BODY;
    ctx.fillStyle = 'rgba(168,156,131,0.8)';
    ctx.fillText('SOUND OFF (M)', FIELD.width - 22, FIELD.height - 14);
    ctx.restore();
  }
  void LANTERN;
}
