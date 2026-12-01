// waves.js — what each wave sends into the garden. A wave is a queue of
// spawn entries handed out over time; every fifth wave is a Duskmaw wave
// with a boss and a lighter escort. Composition grows by simple formulas so
// late waves keep escalating without a hand-written table for each one.

import { int, chance, shuffled } from './random.js';

// One spawn entry: which enemy, and how long after the previous entry.
function entry(kind, delay) {
  return { kind, delay };
}

// The spawn queue for a normal (non-boss) wave.
export function buildWaveQueue(wave) {
  const queue = [];
  const moths = 4 + wave * 2;
  for (let i = 0; i < moths; i++) queue.push(entry('gloommoth', i === 0 ? 0.4 : 0.85));

  if (wave >= 2) {
    const wasps = 1 + Math.floor(wave * 0.8);
    for (let i = 0; i < wasps; i++) queue.push(entry('cinderwasp', 1.6 + i * 0.7));
  }
  if (wave >= 3) {
    const bats = Math.floor((wave - 1) / 2) + (chance(0.5) ? 1 : 0);
    for (let i = 0; i < bats; i++) queue.push(entry('umbralbat', 2.4 + i * 1.1));
  }
  if (wave >= 4) {
    const spitters = Math.floor((wave - 2) / 2);
    for (let i = 0; i < spitters; i++) queue.push(entry('spitter', 3.0 + i * 1.3));
  }

  // Interleave the late arrivals into the moth stream a little so the wave
  // does not arrive in tidy single-species blocks.
  const head = queue.slice(0, 3);
  const tail = shuffled(queue.slice(3));
  return head.concat(tail);
}

// A boss wave: the Duskmaw itself, then a modest escort that trickles in
// while it is fought. The boss entry is marked so world.js can raise it.
export function buildBossQueue(wave) {
  const queue = [entry('duskmaw', 1.2)];
  const moths = 4 + Math.floor(wave / 2);
  for (let i = 0; i < moths; i++) queue.push(entry('gloommoth', 3.5 + i * 1.6));
  if (wave >= 10) {
    const wasps = int(2, 3);
    for (let i = 0; i < wasps; i++) queue.push(entry('cinderwasp', 6 + i * 2.2));
  }
  return queue;
}

export function isBossWave(wave) {
  return wave % 5 === 0;
}

export function queueForWave(wave) {
  return isBossWave(wave) ? buildBossQueue(wave) : buildWaveQueue(wave);
}

// A short flavour line shown under the wave banner as each wave begins.
export function waveTagline(wave) {
  if (isBossWave(wave)) return 'THE DUSKMAW STIRS';
  const lines = [
    'THE GLOOM CREEP IN',
    'WINGS IN THE DARK',
    'THEY SMELL THE LIGHT',
    'HOLD THE CLEARING',
    'THE NIGHT DEEPENS',
    'MORE MOUTHS FOR THE FLAME',
  ];
  if (wave === 1) return '0 IN THE DARK';
  return lines[wave % lines.length];
}
