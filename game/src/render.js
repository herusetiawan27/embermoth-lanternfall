// render.js — paints every frame: the night garden, the lantern and its
// defenders and attackers, the HUD, and the full-screen states (title,
// gift choice, pause, game over). Nothing here changes game state.

import {
  VIEW_W, VIEW_H, COLORS, LANTERN_HIT_RADIUS,
} from './config.js';
import { mulberry32 } from './random.js';
import {
  drawLantern, drawPlayer, drawMoth, drawWasp, drawBat, drawSpitter,
  drawBoss, drawSap, drawHeart, drawGlyph,
} from './sprites.js';
import { waveTagline } from './waves.js';

// Static scenery, generated once from a fixed seed so it never flickers.
const starRnd = mulberry32(20261202);
const STARS = Array.from({ length: 170 }, () => ({
  x: starRnd() * VIEW_W, y: starRnd() * VIEW_H * 0.72,
  r: 0.6 + starRnd() * 1.5, tw: starRnd() * Math.PI * 2,
}));
const FIREFLIES = Array.from({ length: 26 }, () => ({
  x: starRnd() * VIEW_W, y: VIEW_H - 30 - starRnd() * 90,
  r: 1 + starRnd() * 1.8, hue: starRnd(),
}));
const GRASS = Array.from({ length: 210 }, () => ({
  x: starRnd() * VIEW_W, h: 9 + starRnd() * 17, lean: (starRnd() - 0.5) * 7,
}));

// The three gift cards share their geometry between the painter (here) and
// the click picker (main.js).
export function giftCardRects() {
  const w = 300;
  const h = 224;
  const gap = 26;
  const total = w * 3 + gap * 2;
  const x0 = (VIEW_W - total) / 2;
  const y = 318;
  return [0, 1, 2].map((i) => ({ x: x0 + i * (w + gap), y, w, h }));
}

function text(ctx, str, x, y, { font = '16px sans-serif', fill = '#fff', align = 'left', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font;
  ctx.fillStyle = fill;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

function drawBackground(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(0.7, COLORS.skyBottom);
  sky.addColorStop(1, '#0a1230');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Stars, gently twinkling.
  for (const s of STARS) {
    const a = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(time * 0.9 + s.tw));
    ctx.fillStyle = `rgba(220, 230, 255, ${a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Drifting motes of gloom.
  for (let i = 0; i < 7; i++) {
    const x = ((i * 173 + time * 9) % (VIEW_W + 60)) - 30;
    const y = 90 + (i * 97) % 480 + Math.sin(time * 0.6 + i) * 14;
    ctx.fillStyle = 'rgba(139, 92, 246, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // The moon, top right, with two sleepy craters.
  ctx.fillStyle = COLORS.moon;
  ctx.beginPath();
  ctx.arc(1158, 104, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(140, 155, 185, 0.5)';
  ctx.beginPath();
  ctx.arc(1144, 92, 8, 0, Math.PI * 2);
  ctx.arc(1168, 116, 6, 0, Math.PI * 2);
  ctx.arc(1152, 122, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Rolling hills and the meadow floor.
  ctx.fillStyle = COLORS.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 668);
  ctx.bezierCurveTo(320, 628, 620, 690, 900, 652);
  ctx.bezierCurveTo(1080, 634, 1200, 656, 1280, 644);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 712);
  ctx.bezierCurveTo(360, 684, 760, 724, 1280, 700);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();

  // Grass blades and the garden's tiny night flowers.
  ctx.strokeStyle = 'rgba(38, 92, 84, 0.9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const g of GRASS) {
    ctx.moveTo(g.x, VIEW_H);
    ctx.quadraticCurveTo(g.x + g.lean * 0.4, VIEW_H - g.h * 0.6, g.x + g.lean, VIEW_H - g.h);
  }
  ctx.stroke();
  for (const f of FIREFLIES) {
    const bob = Math.sin(time * 1.4 + f.hue * 9) * 3;
    ctx.fillStyle = f.hue > 0.6 ? 'rgba(123, 227, 255, 0.8)' : 'rgba(255, 191, 94, 0.8)';
    ctx.beginPath();
    ctx.arc(f.x, f.y + bob, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEntities(ctx, state) {
  const time = state.time;
  // Sap lies under everything that flies.
  for (const s of state.saps) drawSap(ctx, s);

  // The lantern, with any gnawing moths clamped around its rim.
  ctx.save();
  ctx.translate(state.lantern.x, state.lantern.y);
  drawLantern(ctx, state.lantern.light / state.lantern.maxLight, time, state.lantern.gnawFlash);
  ctx.restore();

  for (const e of state.enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.kind === 'gloommoth') drawMoth(ctx, e, time);
    else if (e.kind === 'cinderwasp') {
      ctx.rotate(Math.atan2(e.vy, e.vx));
      drawWasp(ctx, e, time);
    } else if (e.kind === 'umbralbat') drawBat(ctx, e, time);
    else if (e.kind === 'spitter') drawSpitter(ctx, e, time);
    ctx.restore();
    // A whisper of a health bar on anything tougher than a moth.
    if (e.maxHp > 3 && e.hp < e.maxHp) {
      ctx.fillStyle = 'rgba(10, 10, 30, 0.6)';
      ctx.fillRect(e.x - 16, e.y - e.radius - 11, 32, 4);
      ctx.fillStyle = '#c4b5fd';
      ctx.fillRect(e.x - 16, e.y - e.radius - 11, 32 * (e.hp / e.maxHp), 4);
    }
  }

  if (state.boss) {
    const b = state.boss;
    ctx.save();
    ctx.translate(b.x, b.y);
    drawBoss(ctx, b, time);
    ctx.restore();
    if (b.mode === 'telegraph') {
      ctx.strokeStyle = 'rgba(255, 68, 87, 0.4)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.chargeX, b.chargeY);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Gloom orbs.
  for (const o of state.orbs) {
    const g = ctx.createRadialGradient(o.x, o.y, 0.5, o.x, o.y, 9);
    g.addColorStop(0, '#d8b4fe');
    g.addColorStop(0.55, '#8b5cf6');
    g.addColorStop(1, 'rgba(109, 40, 217, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(o.x, o.y, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ember bolts.
  for (const b of state.bolts) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy, b.vx));
    const g = ctx.createLinearGradient(-9, 0, 6, 0);
    g.addColorStop(0, 'rgba(255, 150, 40, 0)');
    g.addColorStop(1, '#ffd98f');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 3.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // The keeper, tilted toward his aim.
  const p = state.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin(state.time * 2.2) * 0.06 + Math.max(-0.3, Math.min(0.3, p.vx * 0.0006)));
  drawPlayer(ctx, p, time);
  ctx.restore();

  // Particles and score floaters on top.
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    text(ctx, f.text, f.x, f.y, {
      font: '700 15px system-ui, sans-serif', fill: f.color, align: 'center',
      alpha: Math.max(0, f.life / f.maxLife),
    });
  }
}

function drawHud(ctx, state) {
  const p = state.player;
  text(ctx, `WAVE ${Math.max(1, state.wave)}`, 22, 30, { font: '800 25px system-ui, sans-serif', fill: '#f2f5ff' });
  text(ctx, waveTagline(Math.max(1, state.wave)), 22, 56, { font: '600 12px system-ui, sans-serif', fill: COLORS.textDim });
  const remaining = state.spawnQueue.length + state.enemies.length + (state.boss ? 1 : 0);
  text(ctx, `${remaining} IN THE DARK`, 22, 76, { font: '600 11px system-ui, sans-serif', fill: 'rgba(159, 180, 216, 0.75)' });

  // Score, padded like a cabinet counter.
  const scoreStr = String(Math.floor(state.score)).padStart(6, '0');
  text(ctx, scoreStr, VIEW_W / 2, 34, { font: '800 34px system-ui, sans-serif', fill: '#ffd98f', align: 'center' });
  if (state.combo.mult > 1) {
    const frac = Math.max(0, state.combo.timer / 3);
    text(ctx, `COMBO x${state.combo.mult}`, VIEW_W / 2, 62, { font: '700 14px system-ui, sans-serif', fill: '#7be3ff', align: 'center' });
    ctx.fillStyle = 'rgba(123, 227, 255, 0.25)';
    ctx.fillRect(VIEW_W / 2 - 42, 74, 84, 3);
    ctx.fillStyle = '#7be3ff';
    ctx.fillRect(VIEW_W / 2 - 42, 74, 84 * frac, 3);
  }

  text(ctx, `BEST ${Math.max(state.best, state.score)}`, VIEW_W - 22, 26, { font: '700 14px system-ui, sans-serif', fill: '#e6ecfa', align: 'right' });
  text(ctx, `◆ ${state.sapCollected} SAP`, VIEW_W - 22, 50, { font: '700 14px system-ui, sans-serif', fill: COLORS.sap, align: 'right' });

  // Hearts, bottom left.
  text(ctx, 'LIVES', 22, VIEW_H - 52, { font: '700 11px system-ui, sans-serif', fill: COLORS.textDim });
  for (let i = 0; i < p.maxHearts; i++) {
    drawHeart(ctx, 30 + i * 30, VIEW_H - 26, 21, i < p.hearts);
  }

  // The lantern's light, bottom centre.
  const barW = 300;
  const frac = state.lantern.light / state.lantern.maxLight;
  text(ctx, 'THE GREAT LANTERN', VIEW_W / 2, VIEW_H - 46, { font: '700 11px system-ui, sans-serif', fill: COLORS.textDim, align: 'center' });
  ctx.fillStyle = 'rgba(12, 16, 38, 0.75)';
  ctx.fillRect(VIEW_W / 2 - barW / 2, VIEW_H - 34, barW, 9);
  const grad = ctx.createLinearGradient(VIEW_W / 2 - barW / 2, 0, VIEW_W / 2 + barW / 2, 0);
  grad.addColorStop(0, '#ff7847');
  grad.addColorStop(1, '#ffd98f');
  ctx.fillStyle = grad;
  ctx.fillRect(VIEW_W / 2 - barW / 2, VIEW_H - 34, barW * frac, 9);

  // Boss health, when the Duskmaw is in the garden.
  if (state.boss) {
    const b = state.boss;
    text(ctx, '✦ THE DUSKMAW ✦', VIEW_W / 2, 96, { font: '700 14px Georgia, serif', fill: '#d9ccff', align: 'center' });
    ctx.fillStyle = 'rgba(12, 10, 34, 0.7)';
    ctx.fillRect(VIEW_W / 2 - 215, 108, 430, 8);
    ctx.fillStyle = '#8b5cf6';
    ctx.fillRect(VIEW_W / 2 - 215, 108, 430 * Math.max(0, b.hp / b.maxHp), 8);
  }
}

function veil(ctx, alpha) {
  ctx.fillStyle = `rgba(5, 7, 20, ${alpha})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawTitle(ctx, state) {
  veil(ctx, 0.34);
  // The lantern and keeper, posed at centre stage.
  ctx.save();
  ctx.translate(VIEW_W / 2, 330);
  ctx.scale(1.5, 1.5);
  drawLantern(ctx, 1, state.time, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(VIEW_W / 2 + 52, 356);
  drawPlayer(ctx, state.player, state.time);
  ctx.restore();

  text(ctx, 'EMBERMOTH', VIEW_W / 2, 128, { font: '700 84px Georgia, serif', fill: '#ffe9c4', align: 'center' });
  text(ctx, '✦  L A N T E R N F A L L  ✦', VIEW_W / 2, 178, { font: '600 21px Georgia, serif', fill: '#ffd98f', align: 'center' });
  text(ctx, 'The gloommoths are coming for the last light in the garden.', VIEW_W / 2, 486, { font: 'italic 19px Georgia, serif', fill: '#c9d6f2', align: 'center' });
  text(ctx, 'You are Pip, its keeper. Hold the night back.', VIEW_W / 2, 514, { font: 'italic 19px Georgia, serif', fill: '#c9d6f2', align: 'center' });

  const pulse = 0.65 + 0.35 * Math.sin(state.time * 3);
  text(ctx, 'CLICK OR PRESS ENTER TO BEGIN', VIEW_W / 2, 580, { font: '800 21px system-ui, sans-serif', fill: '#7be3ff', align: 'center', alpha: pulse });
  text(ctx, 'WASD / arrows — fly      mouse — aim      hold click / space — ember bolts', VIEW_W / 2, 640, { font: '15px system-ui, sans-serif', fill: COLORS.textDim, align: 'center' });
  text(ctx, 'shift / right-click — dash      P — pause      M — mute', VIEW_W / 2, 666, { font: '15px system-ui, sans-serif', fill: COLORS.textDim, align: 'center' });
  text(ctx, 'Guard the lantern: if its light dies, or your three hearts do, the garden falls.', VIEW_W / 2, 712, { font: 'italic 14px Georgia, serif', fill: 'rgba(201, 214, 242, 0.75)', align: 'center' });
}

function drawGiftScreen(ctx, state) {
  veil(ctx, 0.55);
  text(ctx, 'THE NIGHT PAUSES', VIEW_W / 2, 158, { font: '700 44px Georgia, serif', fill: '#ffe9c4', align: 'center' });
  text(ctx, `Wave ${state.wave} held. The lantern offers a gift — choose one.`, VIEW_W / 2, 202, { font: '600 18px system-ui, sans-serif', fill: '#7be3ff', align: 'center' });
  text(ctx, `Starlight sap gathered: ${state.sapCollected}    ·    Score ${Math.floor(state.score)}`, VIEW_W / 2, 234, { font: '15px system-ui, sans-serif', fill: '#c9d6f2', align: 'center' });

  const rects = giftCardRects();
  state.offers.forEach((gift, i) => {
    const r = rects[i];
    ctx.fillStyle = 'rgba(21, 25, 58, 0.92)';
    ctx.strokeStyle = 'rgba(123, 140, 220, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 14);
    ctx.fill();
    ctx.stroke();
    drawGlyph(ctx, gift.glyph, r.x + r.w / 2, r.y + 52, '#ffd98f');
    text(ctx, gift.name, r.x + r.w / 2, r.y + 108, { font: '700 21px system-ui, sans-serif', fill: '#f2f5ff', align: 'center' });
    // Blurb, wrapped by hand into two short lines when needed.
    const words = gift.blurb.split(' ');
    let line1 = '';
    let line2 = '';
    for (const w of words) {
      if ((line1 + ' ' + w).trim().length <= 30 && !line2) line1 = (line1 + ' ' + w).trim();
      else line2 = (line2 + ' ' + w).trim();
    }
    text(ctx, line1, r.x + r.w / 2, r.y + 140, { font: '14.5px system-ui, sans-serif', fill: '#b9c6e4', align: 'center' });
    if (line2) text(ctx, line2, r.x + r.w / 2, r.y + 162, { font: '14.5px system-ui, sans-serif', fill: '#b9c6e4', align: 'center' });
    text(ctx, 'new gift', r.x + r.w / 2, r.y + 192, { font: '700 12.5px system-ui, sans-serif', fill: '#7be3ff', align: 'center' });
    text(ctx, `press ${i + 1} or click`, r.x + r.w / 2, r.y + 210, { font: '12px system-ui, sans-serif', fill: COLORS.textDim, align: 'center' });
  });
}

function drawPause(ctx) {
  veil(ctx, 0.5);
  text(ctx, 'PAUSED', VIEW_W / 2, 380, { font: '700 52px Georgia, serif', fill: '#ffe9c4', align: 'center' });
  text(ctx, 'The garden holds its breath. Press P to fly again.', VIEW_W / 2, 428, { font: 'italic 17px Georgia, serif', fill: '#c9d6f2', align: 'center' });
}

function drawGameOver(ctx, state) {
  veil(ctx, 0.62);
  const headline = state.overReason === 'lantern' ? 'THE LIGHT GOES OUT' : 'THE KEEPER FALLS';
  text(ctx, headline, VIEW_W / 2, 268, { font: '700 56px Georgia, serif', fill: '#ffe9c4', align: 'center' });
  const sub = state.overReason === 'lantern'
    ? 'The last ember fades and the gloommoths settle in the dark.'
    : 'Pip flutters down among the flowers, wings spent.';
  text(ctx, sub, VIEW_W / 2, 312, { font: 'italic 18px Georgia, serif', fill: '#c9d6f2', align: 'center' });
  text(ctx, 'FINAL SCORE', VIEW_W / 2, 384, { font: '700 14px system-ui, sans-serif', fill: COLORS.textDim, align: 'center' });
  text(ctx, String(Math.floor(state.score)).padStart(6, '0'), VIEW_W / 2, 424, { font: '800 52px system-ui, sans-serif', fill: '#ffd98f', align: 'center' });
  text(ctx, `Wave reached ${state.wave}    ·    Foes felled ${state.kills}    ·    Sap gathered ${state.sapCollected}`, VIEW_W / 2, 478, { font: '16px system-ui, sans-serif', fill: '#c9d6f2', align: 'center' });
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 3);
  text(ctx, 'PRESS R OR CLICK TO KEEP THE LIGHT AGAIN', VIEW_W / 2, 548, { font: '800 19px system-ui, sans-serif', fill: '#7be3ff', align: 'center', alpha: pulse });
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    ctx,
    draw(state, paused) {
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);
      drawBackground(ctx, state.time);
      drawEntities(ctx, state);
      drawHud(ctx, state);
      if (state.phase === 'title') drawTitle(ctx, state);
      else if (state.phase === 'gift') drawGiftScreen(ctx, state);
      else if (state.phase === 'over') drawGameOver(ctx, state);
      else if (paused) drawPause(ctx);
    },
  };
}
