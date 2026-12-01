// Every actor in Embermoth is drawn with canvas paths — no image files. This
// module holds one drawing function per creature, each centred on (0, 0) and
// facing angle 0 (the caller translates and rotates). The look is deliberate:
// warm amber and clean shapes for everything that is yours, dark violet
// silhouettes with magenta eyes for everything that is not.

import { INK } from './config.js';

const TAU = Math.PI * 2;

/** A soft radial glow, the cheapest light in the garden. */
export function glow(ctx, x, y, radius, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** The Great Lantern: a brass cage around a breathing flame. */
export function drawLantern(ctx, x, y, lightFrac, t) {
  const flicker = 0.92 + Math.sin(t * 7.3) * 0.05 + Math.sin(t * 13.7) * 0.03;
  const glowR = (90 + lightFrac * 130) * flicker;
  glow(ctx, x, y, glowR, 'rgba(255,164,44,0.55)', 0.5 + lightFrac * 0.4);
  glow(ctx, x, y, glowR * 0.45, 'rgba(255,205,110,0.8)', 0.65);
  ctx.save();
  ctx.translate(x, y);
  // Hanging ring and cap.
  ctx.strokeStyle = '#c8922e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -34, 7, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = '#8a5f1c';
  ctx.beginPath();
  ctx.moveTo(-20, -26);
  ctx.lineTo(20, -26);
  ctx.lineTo(12, -36);
  ctx.lineTo(-12, -36);
  ctx.closePath();
  ctx.fill();
  // Glass body.
  ctx.fillStyle = 'rgba(255,190,80,0.22)';
  ctx.strokeStyle = '#d99b32';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-17, -26);
  ctx.lineTo(17, -26);
  ctx.lineTo(13, 22);
  ctx.lineTo(-13, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(0, 22);
  ctx.stroke();
  // The flame itself, sized by the light that is left.
  const fh = (10 + lightFrac * 16) * flicker;
  const fg = ctx.createRadialGradient(0, 4, 0, 0, 4, fh * 1.7);
  fg.addColorStop(0, '#fff3c4');
  fg.addColorStop(0.45, INK.amberHot);
  fg.addColorStop(1, 'rgba(255,122,38,0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.ellipse(0, 4, fh * 0.62, fh, 0, 0, TAU);
  ctx.fill();
  // Base.
  ctx.fillStyle = '#8a5f1c';
  ctx.fillRect(-15, 22, 30, 6);
  ctx.restore();
}

/** Pip the Emberkeeper: a brass firefly with two quick wings. */
export function drawKeeper(ctx, p, t) {
  const wing = Math.sin(p.wingPhase) * 0.55;
  ctx.save();
  ctx.translate(p.x, p.y);
  glow(ctx, 0, 0, 46, 'rgba(255,180,58,0.6)', 0.55);
  // Wings, behind the body, tilted by the wing beat.
  ctx.fillStyle = 'rgba(190,240,255,0.75)';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.7 + wing * 0.4));
    ctx.beginPath();
    ctx.ellipse(side * 10, -6, 13, 5.5, side * 0.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  // Brass body.
  const body = ctx.createLinearGradient(0, -12, 0, 14);
  body.addColorStop(0, '#ffd97a');
  body.addColorStop(0.55, INK.amber);
  body.addColorStop(1, '#c47b16');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 2, 10.5, 13, 0, 0, TAU);
  ctx.fill();
  // Head, turned toward the aim.
  ctx.save();
  ctx.rotate(p.aim + Math.PI / 2);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(0, -12, 6.4, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#20304a';
  ctx.beginPath();
  ctx.arc(-2.4, -13.4, 1.5, 0, TAU);
  ctx.arc(2.4, -13.4, 1.5, 0, TAU);
  ctx.fill();
  ctx.restore();
  // Tail lantern: the keeper's own little light.
  const pulse = 0.7 + Math.sin(t * 6) * 0.3;
  ctx.fillStyle = `rgba(255,217,122,${pulse})`;
  ctx.beginPath();
  ctx.arc(0, 13, 3.6, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Shared moth wings: two scalloped ellipses flapping around a dark body. */
function mothWings(ctx, r, flap, color) {
  ctx.fillStyle = color;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * flap);
    ctx.beginPath();
    ctx.ellipse(side * r * 0.85, -r * 0.15, r * 0.95, r * 0.55, side * 0.6, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(side * r * 0.7, r * 0.42, r * 0.62, r * 0.38, side * 0.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function eyes(ctx, spread, y, r, color = '#ff4d6d') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-spread, y, r, 0, TAU);
  ctx.arc(spread, y, r, 0, TAU);
  ctx.fill();
}

/** A gloommoth: the night's basic hunger, all wings and appetite. */
export function drawGloommoth(ctx, foe) {
  const flap = Math.sin(foe.age * 10 + foe.phase) * 0.5;
  ctx.save();
  ctx.translate(foe.x, foe.y);
  ctx.rotate(Math.atan2(foe.vy, foe.vx) + Math.PI / 2);
  mothWings(ctx, foe.radius, flap, foe.gnawing ? '#57489c' : INK.gloomDark);
  ctx.fillStyle = '#241c47';
  ctx.beginPath();
  ctx.ellipse(0, 0, 6.5, 11, 0, 0, TAU);
  ctx.fill();
  eyes(ctx, 3.4, -5, 1.9);
  ctx.restore();
  foeFlash(ctx, foe);
}

/** A cinderwasp: lean, pink and much too fast. */
export function drawCinderwasp(ctx, foe) {
  const flap = Math.sin(foe.age * 30 + foe.phase) * 0.7;
  ctx.save();
  ctx.translate(foe.x, foe.y);
  ctx.rotate(Math.atan2(foe.vy, foe.vx) + Math.PI / 2);
  ctx.fillStyle = 'rgba(255,180,220,0.5)';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * flap * 0.5);
    ctx.beginPath();
    ctx.ellipse(side * 9, -4, 10, 3.6, side * 0.7, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  const body = ctx.createLinearGradient(0, -12, 0, 14);
  body.addColorStop(0, '#ff8fb5');
  body.addColorStop(1, '#c22a5c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 5.6, 13, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#7c1038';
  ctx.fillRect(-5.6, -1.5, 11.2, 3);
  ctx.fillRect(-4.6, 5, 9.2, 2.6);
  eyes(ctx, 3, -8, 1.8, '#ffe08a');
  // Sting.
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.moveTo(-2.4, 12);
  ctx.lineTo(2.4, 12);
  ctx.lineTo(0, 19);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  foeFlash(ctx, foe);
}

/** An umbral bat: broad wings, slow beats, hard to burn down. */
export function drawUmbralbat(ctx, foe) {
  const flap = Math.sin(foe.age * 6.4 + foe.phase) * 0.42;
  ctx.save();
  ctx.translate(foe.x, foe.y);
  ctx.rotate(Math.sin(foe.age * 1.7 + foe.phase) * 0.24);
  ctx.fillStyle = '#4a3577';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * flap);
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(side * 22, -16 - flap * 8, side * 34, -2);
    ctx.quadraticCurveTo(side * 26, 2, side * 24, 8);
    ctx.quadraticCurveTo(side * 16, 2, side * 12, 9);
    ctx.quadraticCurveTo(side * 6, 3, 0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#2e2152';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 12, 0, 0, TAU);
  ctx.fill();
  // Ears.
  ctx.fillStyle = '#2e2152';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 4, -9);
    ctx.lineTo(side * 8.5, -17);
    ctx.lineTo(side * 1, -13);
    ctx.closePath();
    ctx.fill();
  }
  eyes(ctx, 3.6, -4, 2, '#ff4d6d');
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath();
  ctx.moveTo(-3.4, 1);
  ctx.lineTo(-1.6, 1);
  ctx.lineTo(-2.5, 4.4);
  ctx.closePath();
  ctx.moveTo(3.4, 1);
  ctx.lineTo(1.6, 1);
  ctx.lineTo(2.5, 4.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  foeFlash(ctx, foe);
}

/** A spitter: a round moth that keeps its distance and lobs gloom. */
export function drawSpitter(ctx, foe) {
  const flap = Math.sin(foe.age * 8 + foe.phase) * 0.45;
  const swell = 1 + Math.max(0, 2.2 - foe.fireTimer) * 0.06;
  ctx.save();
  ctx.translate(foe.x, foe.y);
  mothWings(ctx, foe.radius, flap, '#4b2f63');
  ctx.fillStyle = '#33204d';
  ctx.beginPath();
  ctx.arc(0, 0, 12.5 * swell, 0, TAU);
  ctx.fill();
  ctx.fillStyle = INK.spit;
  ctx.beginPath();
  ctx.arc(0, 2, 6.4 * swell, 0, TAU);
  ctx.fill();
  eyes(ctx, 4.4, -6, 2.1, '#ffd97a');
  ctx.restore();
  foeFlash(ctx, foe);
}

/** The Duskmaw: a moth the size of a harvest moon, drawn to end nights. */
export function drawDuskmaw(ctx, foe, t) {
  const flap = Math.sin(foe.age * 3.4 + foe.phase) * 0.3;
  ctx.save();
  ctx.translate(foe.x, foe.y);
  glow(ctx, 0, 0, 150, 'rgba(139,90,240,0.5)', 0.5);
  if (foe.chargeState === 'telegraph' && Math.sin(t * 26) > 0) {
    ctx.strokeStyle = 'rgba(255,77,109,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, foe.radius + 12, 0, TAU);
    ctx.stroke();
  }
  mothWings(ctx, foe.radius * 1.5, flap, '#2c1e56');
  // Wing moons: pale crescents that mark the boss from any crowd.
  ctx.fillStyle = 'rgba(244,234,210,0.8)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * foe.radius * 1.02, -foe.radius * 0.2, 7, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#2c1e56';
    ctx.beginPath();
    ctx.arc(side * foe.radius * 1.02 + 3.4, -foe.radius * 0.26, 6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(244,234,210,0.8)';
  }
  const body = ctx.createLinearGradient(0, -40, 0, 44);
  body.addColorStop(0, '#3a2a6b');
  body.addColorStop(1, '#1c1338');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 21, 40, 0, 0, TAU);
  ctx.fill();
  // Antennae like a crown.
  ctx.strokeStyle = '#57489c';
  ctx.lineWidth = 3.4;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 7, -34);
    ctx.quadraticCurveTo(side * 22, -52, side * 34, -44);
    ctx.stroke();
  }
  eyes(ctx, 8.6, -18, 4.6, '#ff4d6d');
  ctx.fillStyle = '#ff8fa5';
  ctx.beginPath();
  ctx.arc(0, -6, 3.4, 0, TAU);
  ctx.fill();
  ctx.restore();
  foeFlash(ctx, foe);
}

/** A white flash over a foe that has just been hit, fading with foe.flash.
 *  Great foes only catch a sheen — a full white disc the size of the
 *  Duskmaw would read as a second moon, not a hit. */
function foeFlash(ctx, foe) {
  if (foe.flash <= 0) return;
  const great = foe.radius > 40;
  ctx.save();
  ctx.globalAlpha = Math.min(great ? 0.28 : 0.6, foe.flash * (great ? 3 : 6));
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(foe.x, foe.y, foe.radius * (great ? 0.62 : 1.02), 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** A starlight sap orb: a drop of bottled starlight. */
export function drawSap(ctx, x, y, age) {
  const pulse = 0.8 + Math.sin(age * 5) * 0.2;
  glow(ctx, x, y, 17 * pulse, 'rgba(122,231,255,0.7)', 0.7);
  ctx.fillStyle = '#cdf6ff';
  ctx.beginPath();
  ctx.arc(x, y, 4.6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#7ae7ff';
  ctx.beginPath();
  ctx.arc(x, y + 1.4, 3.1, 0, TAU);
  ctx.fill();
}

/** An upgrade icon, drawn on the choice cards: one small emblem per gift. */
export function drawUpgradeIcon(ctx, x, y, icon, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.6;
  if (icon === 'rapid') {
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 9 - 3, 8);
      ctx.lineTo(i * 9 + 3, -8);
      ctx.stroke();
    }
  } else if (icon === 'twin') {
    ctx.beginPath(); ctx.arc(-7, 0, 5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(7, 0, 5, 0, TAU); ctx.fill();
  } else if (icon === 'heavy') {
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = '#141033';
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.fill();
  } else if (icon === 'swift') {
    ctx.beginPath();
    ctx.moveTo(-11, 4);
    ctx.quadraticCurveTo(0, -12, 12, -6);
    ctx.quadraticCurveTo(2, 0, 6, 8);
    ctx.quadraticCurveTo(-4, 6, -11, 4);
    ctx.fill();
  } else if (icon === 'pierce') {
    ctx.beginPath();
    ctx.moveTo(-12, 0); ctx.lineTo(8, 0); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -5); ctx.lineTo(13, 0); ctx.lineTo(4, 5); ctx.closePath(); ctx.fill();
  } else if (icon === 'magnet') {
    ctx.beginPath();
    ctx.arc(0, -1, 8, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, -1); ctx.lineTo(-8, 7); ctx.moveTo(8, -1); ctx.lineTo(8, 7); ctx.stroke();
  } else if (icon === 'rekindle') {
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.quadraticCurveTo(8, -2, 6, 4);
    ctx.quadraticCurveTo(4, 10, 0, 10);
    ctx.quadraticCurveTo(-4, 10, -6, 4);
    ctx.quadraticCurveTo(-8, -2, 0, -11);
    ctx.fill();
  } else if (icon === 'heart') {
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(-13, -1, -8, -11, 0, -5);
    ctx.bezierCurveTo(8, -11, 13, -1, 0, 9);
    ctx.fill();
  } else if (icon === 'nova') {
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
      ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, TAU); ctx.fill();
  } else if (icon === 'dash') {
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-10 + i * 8, -6);
      ctx.lineTo(-3 + i * 8, 0);
      ctx.lineTo(-10 + i * 8, 6);
      ctx.stroke();
    }
  }
  ctx.restore();
}
