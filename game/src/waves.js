// The night's waves: what comes out of the dark, and in what order. A wave is
// a list of spawn groups; the world works through them on a timer. Every
// fifth wave the Duskmaw comes instead — a boss with its own patterns, run
// by the world from the BOSS block below.

import { FOE } from './config.js';

/** True for the waves the Duskmaw owns: 5, 10, 15, ... */
export const isBossWave = (wave) => wave % 5 === 0;

/**
 * The spawn groups of a normal wave: an array of { kind, count, gap }, where
 * gap is the seconds between one moth of the group and the next. The mix
 * widens as the night deepens — wasps from wave 2, bats from wave 3,
 * spitters from wave 4 — and every kind grows a little quicker and tougher.
 */
export function waveGroups(wave) {
  const groups = [{ kind: 'gloommoth', count: 5 + wave * 2, gap: Math.max(0.5, 1.15 - wave * 0.05) }];
  if (wave >= 2) groups.push({ kind: 'cinderwasp', count: 2 + wave, gap: 0.9 });
  if (wave >= 3) groups.push({ kind: 'umbralbat', count: Math.floor(wave / 2), gap: 1.6 });
  if (wave >= 4) groups.push({ kind: 'spitter', count: Math.floor((wave - 1) / 2), gap: 2.2 });
  if (wave >= 6) groups.push({ kind: 'gloommoth', count: wave, gap: 0.45 }); // the late swarm
  return groups;
}

/** How a foe of this kind is scaled by the wave it arrives in. */
export function foeScaling(kind, wave) {
  const base = FOE[kind];
  const hpBonus = kind === 'duskmaw' ? (wave / 5 - 1) * 160 : Math.floor((wave - 1) / 3);
  return {
    hp: base.hp + hpBonus,
    speed: base.speed * (1 + Math.min(0.6, (wave - 1) * 0.045)),
  };
}

/** The Duskmaw's habits, read by the world's boss logic. */
export const BOSS = {
  burstEvery: 2.6, // seconds between radial gloom bursts
  burstOrbs: 10, // gloom orbs per burst
  orbSpeed: 148,
  summonEvery: 5.2, // seconds between gloommoth summons
  summonCount: 3,
  chargeEvery: 7.5, // seconds between charges at the keeper
  chargeSpeed: 265,
  chargeTime: 0.85,
};
