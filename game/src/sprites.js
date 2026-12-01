// sprites.js — every character in the game is drawn procedurally on the
// canvas: there are no image files. Each function paints one entity centred
// on (0, 0); the renderer translates and rotates before calling.

import { COLORS } from './config.js';

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, rot, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

// The Great Lantern: a brass frame holding a warm egg of light. `lightFrac`
// (0..1) drives the glow radius, the flame size and the colour temperature.
export function drawLantern(ctx, lightFrac, time, gnawFlash) {
  const glowR = 60 + lightFrac * 130 + Math.sin(time * 2.1) * 6;
  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, glowR);
  glow.addColorStop(0, 'rgba(255, 191, 94, 0.5)');
  glow.addColorStop(0.55, 'rgba(255, 170, 60, 0.16)');
  glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
  circle(ctx, 0, 0, glowR, glow);

  // Hanging loop and cap.
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -34, 9, Math.PI * 0.95, Math.PI * 2.05);
  ctx.stroke();
  ctx.fillStyle = '#a87c2e';
  ctx.fillRect(-17, -30, 34, 8);

  // Glass body.
  const bodyGrad = ctx.createLinearGradient(0, -26, 0, 30);
  bodyGrad.addColorStop(0, 'rgba(255, 220, 150, 0.28)');
  bodyGrad.addColorStop(1, 'rgba(255, 180, 80, 0.12)');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-15, -26);
  ctx.lineTo(15, -26);
  ctx.lineTo(20, 26);
  ctx.lineTo(-20, 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = gnawFlash > 0 ? '#ff8f6b' : '#c9973f';
  ctx.lineWidth = 3;
  ctx.stroke();

  // The flame egg inside, shrinking as the light is eaten.
  const flameH = 10 + lightFrac * 15 + Math.sin(time * 5.3) * 1.6;
  const flame = ctx.createRadialGradient(0, 6, 1, 0, 4, flameH + 8);
  flame.addColorStop(0, '#fff3cf');
  flame.addColorStop(0.5, COLORS.amberHot);
  flame.addColorStop(1, 'rgba(255, 150, 40, 0)');
  ellipse(ctx, 0, 4, flameH * 0.62, flameH, 0, flame);

  // Base.
  ctx.fillStyle = '#a87c2e';
  ctx.fillRect(-18, 26, 36, 7);
}

// Pip, the Emberkeeper: a round brass-and-amber firefly with pale wings.
// Faces its aim direction; the renderer rotates the context beforehand.
export function drawPlayer(ctx, player, time) {
  const flap = Math.sin(player.wingPhase) * 0.55;
  const blink = player.invuln > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;

  // Wings behind the body, beating.
  ctx.fillStyle = 'rgba(190, 225, 255, 0.75)';
  ellipse(ctx, -8, -8, 11, 5.5, -0.7 - flap * 0.4, ctx.fillStyle);
  ellipse(ctx, 8, -8, 11, 5.5, 0.7 + flap * 0.4, ctx.fillStyle);
  ellipse(ctx, -8, 8, 9, 4.5, 0.7 + flap * 0.4, 'rgba(170, 210, 250, 0.55)');
  ellipse(ctx, 8, 8, 9, 4.5, -0.7 - flap * 0.4, 'rgba(170, 210, 250, 0.55)');

  // Abdomen glow.
  const glow = ctx.createRadialGradient(0, 5, 1, 0, 5, 17);
  glow.addColorStop(0, 'rgba(255, 205, 110, 0.85)');
  glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
  circle(ctx, 0, 5, 17, glow);

  // Body and head.
  circle(ctx, 0, 3, 10, '#e8a33d');
  circle(ctx, 0, -5, 8, '#f7c873');
  // Antennae.
  ctx.strokeStyle = '#8a5f1d';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-3, -11);
  ctx.quadraticCurveTo(-7, -17, -11, -16);
  ctx.moveTo(3, -11);
  ctx.quadraticCurveTo(7, -17, 11, -16);
  ctx.stroke();
  circle(ctx, -11, -16, 2.1, COLORS.amberHot);
  circle(ctx, 11, -16, 2.1, COLORS.amberHot);
  // Eyes, looking along the facing direction.
  circle(ctx, -3.2, -5, 1.9, '#2a1c08');
  circle(ctx, 3.2, -5, 1.9, '#2a1c08');
  ctx.restore();
}

// Gloommoth: a soft violet moth with drooping wings and hungry eyes.
export function drawMoth(ctx, e, time) {
  const flap = Math.sin(e.t * 9 + e.seed) * 0.35;
  ctx.save();
  if (e.flash > 0) ctx.globalAlpha = 0.85;
  ctx.fillStyle = e.flash > 0 ? '#d9ccff' : '#5b439e';
  ellipse(ctx, -11, -3, 13, 8, -0.5 - flap, ctx.fillStyle);
  ellipse(ctx, 11, -3, 13, 8, 0.5 + flap, ctx.fillStyle);
  ellipse(ctx, -9, 7, 10, 6, 0.5, e.flash > 0 ? '#cbbcff' : '#4a3585');
  ellipse(ctx, 9, 7, 10, 6, -0.5, e.flash > 0 ? '#cbbcff' : '#4a3585');
  circle(ctx, 0, 0, 8, e.flash > 0 ? '#efeaff' : '#6d54b8');
  circle(ctx, -3, -2, 1.8, '#ff5d73');
  circle(ctx, 3, -2, 1.8, '#ff5d73');
  ctx.restore();
}

// Cinderwasp: a lean amber dart with a hot stinger; flashes while aiming.
export function drawWasp(ctx, e, time) {
  const aiming = e.mode === 'aim';
  ctx.save();
  const body = e.flash > 0 ? '#ffe9a8' : COLORS.wasp;
  ellipse(ctx, 0, 0, 13, 7, 0, body);
  ellipse(ctx, -4, 0, 7, 6, 0, '#8a5f1d');
  // Stinger at the rear.
  ctx.fillStyle = aiming ? '#ff5d43' : '#5c4312';
  ctx.beginPath();
  ctx.moveTo(-12, -3);
  ctx.lineTo(-20, 0);
  ctx.lineTo(-12, 3);
  ctx.closePath();
  ctx.fill();
  // Wings.
  const flap = Math.sin(e.t * 26) * 0.5;
  ctx.fillStyle = 'rgba(220, 235, 255, 0.65)';
  ellipse(ctx, 2, -8, 9, 3.6, -0.5 - flap * 0.3, ctx.fillStyle);
  ellipse(ctx, 2, 8, 9, 3.6, 0.5 + flap * 0.3, ctx.fillStyle);
  circle(ctx, 9, -2, 1.7, '#201503');
  circle(ctx, 9, 2, 1.7, '#201503');
  if (aiming) {
    circle(ctx, 0, 0, 19 + Math.sin(time * 30) * 2, 'rgba(255, 93, 67, 0.14)');
  }
  ctx.restore();
}

// Umbralbat: a broad-winged tank of a bat with a heavy brow.
export function drawBat(ctx, e, time) {
  const flap = Math.sin(e.t * 6 + e.seed) * 0.45;
  ctx.save();
  const body = e.flash > 0 ? '#9d8ce8' : COLORS.bat;
  ctx.fillStyle = body;
  // Scalloped wings.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 4, -2);
    ctx.quadraticCurveTo(side * 22, -14 - flap * 8, side * 30, -2 - flap * 10);
    ctx.quadraticCurveTo(side * 24, 2, side * 19, -1);
    ctx.quadraticCurveTo(side * 15, 5, side * 10, 2);
    ctx.quadraticCurveTo(side * 6, 7, side * 4, 4);
    ctx.closePath();
    ctx.fill();
  }
  ellipse(ctx, 0, 1, 11, 9, 0, e.flash > 0 ? '#b3a4f2' : '#5d49a8');
  // Ears and brow.
  ctx.beginPath();
  ctx.moveTo(-7, -6); ctx.lineTo(-5, -14); ctx.lineTo(-2, -7);
  ctx.moveTo(7, -6); ctx.lineTo(5, -14); ctx.lineTo(2, -7);
  ctx.closePath();
  ctx.fill();
  circle(ctx, -3.5, -1, 1.8, '#ffb3c0');
  circle(ctx, 3.5, -1, 1.8, '#ffb3c0');
  ctx.restore();
}

// Spitter: a bulbous violet lurker with a glowing gullet.
export function drawSpitter(ctx, e, time) {
  ctx.save();
  const pulse = 1 + Math.sin(e.t * 4) * 0.06;
  const body = e.flash > 0 ? '#c4aef5' : COLORS.spitter;
  circle(ctx, 0, 0, 14 * pulse, body);
  circle(ctx, 0, 3, 8.5 * pulse, e.flash > 0 ? '#e2d6ff' : '#967fe0');
  // The gullet brightens just before it spits.
  const charge = Math.max(0, 1 - e.modeTimer / 2.2);
  const gullet = ctx.createRadialGradient(0, 3, 0.5, 0, 3, 6);
  gullet.addColorStop(0, `rgba(216, 180, 254, ${0.35 + charge * 0.6})`);
  gullet.addColorStop(1, 'rgba(150, 90, 240, 0)');
  circle(ctx, 0, 3, 6, gullet);
  circle(ctx, -5, -6, 2, '#e9d5ff');
  circle(ctx, 5, -6, 2, '#e9d5ff');
  ctx.restore();
}

// Duskmaw: a vast violet moth, wings like torn curtains, crescent-moon
// markings and a cluster of red eyes. Drawn at double scale by the renderer.
export function drawBoss(ctx, b, time) {
  const flap = Math.sin(b.t * 2.6) * 0.1;
  const telegraphing = b.mode === 'telegraph';
  ctx.save();
  const wing = b.flash > 0 || telegraphing ? '#7a5fd0' : '#4b3685';
  const wingInner = b.flash > 0 ? '#937fe0' : '#5d479e';
  for (const side of [-1, 1]) {
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.moveTo(side * 10, -18);
    ctx.bezierCurveTo(side * 70, -58 - flap * 30, side * 118, -34, side * 116, 8);
    ctx.bezierCurveTo(side * 114, 44, side * 66, 52, side * 40, 34);
    ctx.bezierCurveTo(side * 30, 52, side * 14, 40, side * 10, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = wingInner;
    ctx.beginPath();
    ctx.moveTo(side * 12, -8);
    ctx.bezierCurveTo(side * 52, -34, side * 84, -24, side * 84, 6);
    ctx.bezierCurveTo(side * 82, 30, side * 48, 34, side * 30, 20);
    ctx.bezierCurveTo(side * 20, 30, side * 12, 20, side * 12, 6);
    ctx.closePath();
    ctx.fill();
    // Crescent-moon marking on each wing.
    ctx.save();
    ctx.translate(side * 66, -6);
    ctx.rotate(side * 0.5);
    ctx.fillStyle = '#e8e2f5';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = wingInner;
    ctx.beginPath();
    ctx.arc(4, -2, 7.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Furry thorax and head.
  ellipse(ctx, 0, 6, 21, 27, 0, b.flash > 0 ? '#a58fe8' : '#6850ad');
  circle(ctx, 0, -22, 14, b.flash > 0 ? '#b3a0ee' : '#755cbd');
  // Antennae like broken branches.
  ctx.strokeStyle = '#37265e';
  ctx.lineWidth = 3.5;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 6, -32);
    ctx.quadraticCurveTo(side * 20, -48, side * 34, -44 - flap * 10);
    ctx.stroke();
  }
  // The eye cluster.
  circle(ctx, -6, -24, 3.4, '#ff4457');
  circle(ctx, 6, -24, 3.4, '#ff4457');
  circle(ctx, 0, -18, 2.6, '#ff7787');
  // Dropping embers of gloom from the mouth.
  ctx.fillStyle = '#ffd98f';
  for (let i = 0; i < 3; i++) {
    const yy = 2 + ((time * 40 + i * 14) % 30);
    circle(ctx, -6 + i * 6, yy, 2.2, `rgba(255, 217, 143, ${1 - yy / 34})`);
  }
  ctx.restore();
}

// One mote of Starlight Sap: a small cyan diamond that breathes.
export function drawSap(ctx, s) {
  const r = 5 + Math.sin(s.t * 3) * 1.1;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = COLORS.sap;
  ctx.fillRect(-r / 1.6, -r / 1.6, r * 1.25, r * 1.25);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.fillRect(-r / 3.2, -r / 3.2, r * 0.62, r * 0.62);
  ctx.restore();
}

// A HUD heart, full or spent.
export function drawHeart(ctx, x, y, size, full) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.bezierCurveTo(-13, -3, -9, -13, 0, -6);
  ctx.bezierCurveTo(9, -13, 13, -3, 0, 7);
  ctx.closePath();
  ctx.fillStyle = full ? COLORS.heart : 'rgba(255, 107, 129, 0.22)';
  ctx.fill();
  ctx.restore();
}

// The small pictogram shown on a gift card. Drawn inside a 48x48 box
// centred on (x, y) in the accent colour.
export function drawGlyph(ctx, glyph, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (glyph === 'twin') {
    circle(ctx, -7, 0, 5, color);
    circle(ctx, 7, 0, 5, color);
  } else if (glyph === 'pierce') {
    ctx.beginPath();
    ctx.moveTo(-16, 0); ctx.lineTo(10, 0);
    ctx.moveTo(4, -6); ctx.lineTo(14, 0); ctx.lineTo(4, 6);
    ctx.stroke();
    circle(ctx, -12, 0, 3.4, color);
  } else if (glyph === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.bezierCurveTo(-11, 4, -6, -6, 0, -15);
    ctx.bezierCurveTo(6, -6, 11, 4, 0, 14);
    ctx.fill();
  } else if (glyph === 'nova') {
    circle(ctx, 0, 0, 4.5, color);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 9, Math.sin(a) * 9);
      ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
      ctx.stroke();
    }
  } else if (glyph === 'wing') {
    ctx.beginPath();
    ctx.moveTo(-14, 10);
    ctx.bezierCurveTo(-12, -8, 2, -14, 15, -12);
    ctx.bezierCurveTo(6, -4, 2, 4, -2, 10);
    ctx.closePath();
    ctx.fill();
  } else if (glyph === 'rapid') {
    for (const off of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(-12, off);
      ctx.lineTo(6, off);
      ctx.stroke();
      circle(ctx, 11, off, 3, color);
    }
  } else if (glyph === 'magnet') {
    ctx.beginPath();
    ctx.arc(0, -2, 10, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10, -2); ctx.lineTo(-10, 8);
    ctx.moveTo(10, -2); ctx.lineTo(10, 8);
    ctx.stroke();
    ctx.fillRect(-13, 8, 6, 6);
    ctx.fillRect(7, 8, 6, 6);
  } else if (glyph === 'heart') {
    drawHeart(ctx, 0, 2, 30, true);
  } else if (glyph === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(11, -9);
    ctx.lineTo(11, 2);
    ctx.quadraticCurveTo(11, 11, 0, 15);
    ctx.quadraticCurveTo(-11, 11, -11, 2);
    ctx.lineTo(-11, -9);
    ctx.closePath();
    ctx.stroke();
  } else if (glyph === 'trail') {
    ctx.beginPath();
    ctx.moveTo(-15, 8);
    ctx.bezierCurveTo(-4, -10, 6, 10, 15, -8);
    ctx.stroke();
    circle(ctx, -13, 6, 3, color);
    circle(ctx, 0, 0, 2.4, color);
    circle(ctx, 13, -6, 2, color);
  }
  ctx.restore();
}
