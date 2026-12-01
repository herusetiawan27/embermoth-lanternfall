// upgrades.js — the ten gifts the Great Lantern can offer between waves.
// Each gift knows its name, a one-line description, a small glyph the
// renderer draws on its card, whether it can be offered (some are capped or
// one-time), and how it changes the keeper's state when chosen.

import { PLAYER_MAX_HEARTS } from './config.js';

// state here is the world state; `p` is state.player, `mods` is
// state.modifiers — the bag of numbers the gifts accumulate into.
export const GIFTS = [
  {
    id: 'twin-flames',
    name: 'Twin Flames',
    glyph: 'twin',
    blurb: 'A second ember rides beside every bolt.',
    canOffer: (s) => s.modifiers.streams < 3,
    apply: (s) => { s.modifiers.streams += 1; },
  },
  {
    id: 'piercing-sparks',
    name: 'Piercing Sparks',
    glyph: 'pierce',
    blurb: 'Bolts burn through one extra foe.',
    canOffer: (s) => s.modifiers.pierce < 3,
    apply: (s) => { s.modifiers.pierce += 1; },
  },
  {
    id: 'rekindle',
    name: 'Rekindle the Lantern',
    glyph: 'flame',
    blurb: 'Pour light back into the Great Lantern.',
    canOffer: () => true,
    apply: (s) => { s.lantern.light = Math.min(s.lantern.maxLight, s.lantern.light + 35); },
  },
  {
    id: 'nova-charm',
    name: 'Nova Charm',
    glyph: 'nova',
    blurb: 'A ring of fire bursts out every few seconds.',
    canOffer: (s) => s.modifiers.novaLevel < 3,
    apply: (s) => {
      s.modifiers.novaLevel += 1;
      s.modifiers.novaTimer = Math.min(s.modifiers.novaTimer, 1.2);
    },
  },
  {
    id: 'swift-wings',
    name: 'Swift Wings',
    glyph: 'wing',
    blurb: 'The keeper darts a tenth quicker.',
    canOffer: (s) => s.modifiers.speedStacks < 4,
    apply: (s) => {
      s.modifiers.speedStacks += 1;
      s.modifiers.speedMult *= 1.1;
    },
  },
  {
    id: 'rapid-ember',
    name: 'Rapid Ember',
    glyph: 'rapid',
    blurb: 'Bolts leave the hand noticeably faster.',
    canOffer: (s) => s.modifiers.fireStacks < 5,
    apply: (s) => {
      s.modifiers.fireStacks += 1;
      s.modifiers.fireMult *= 0.84;
    },
  },
  {
    id: 'sap-magnet',
    name: 'Sap Magnet',
    glyph: 'magnet',
    blurb: 'Starlight sap drifts in from farther away.',
    canOffer: (s) => s.modifiers.magnetStacks < 3,
    apply: (s) => {
      s.modifiers.magnetStacks += 1;
      s.modifiers.magnetMult *= 1.7;
    },
  },
  {
    id: 'garden-heart',
    name: 'Heart of the Garden',
    glyph: 'heart',
    blurb: 'The keeper gains a heart, mended at once.',
    canOffer: (s) => s.player.maxHearts < PLAYER_MAX_HEARTS,
    apply: (s) => {
      s.player.maxHearts += 1;
      s.player.hearts = Math.min(s.player.maxHearts, s.player.hearts + 1);
    },
  },
  {
    id: 'thick-glass',
    name: 'Thick Glass',
    glyph: 'shield',
    blurb: 'Gnawing teeth drain the lantern a quarter slower.',
    canOffer: (s) => s.modifiers.glassStacks < 3,
    apply: (s) => {
      s.modifiers.glassStacks += 1;
      s.modifiers.drainMult *= 0.75;
    },
  },
  {
    id: 'ember-trail',
    name: 'Ember Trail',
    glyph: 'trail',
    blurb: 'Dashes come back sooner and scorch what they cross.',
    canOffer: (s) => s.modifiers.trailStacks < 3,
    apply: (s) => {
      s.modifiers.trailStacks += 1;
      s.modifiers.dashCooldownMult *= 0.72;
      s.modifiers.dashDamage += 1;
    },
  },
];

// The three gifts offered after a wave: a shuffled draw from whatever the
// lantern can still give. If everything is capped (very late game), the
// offer falls back to Rekindle, which is always useful.
export function drawOffers(state, pickFrom) {
  const pool = GIFTS.filter((g) => g.canOffer(state));
  const shuffledPool = pickFrom(pool.slice());
  const offers = shuffledPool.slice(0, 3);
  while (offers.length < 3) {
    const fallback = GIFTS.find((g) => g.id === 'rekindle');
    if (offers.includes(fallback)) break;
    offers.push(fallback);
  }
  return offers;
}
