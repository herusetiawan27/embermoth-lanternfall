// Between waves, the sap the keeper gathered buys one of three gifts. Each
// upgrade is a small record: a name, a line of flavour, the most stacks it
// allows, and what it does to the keeper's stats when taken. The world rolls
// three the keeper does not already hold in full.

export const UPGRADES = [
  {
    id: 'rapid', name: 'Rapid Embers', max: 5, icon: 'rapid',
    blurb: 'The lantern spits fire a fifth faster.',
    apply: (s) => { s.fireInterval *= 0.82; },
  },
  {
    id: 'twin', name: 'Twin Flames', max: 3, icon: 'twin',
    blurb: 'One more ember bolt flies with every shot.',
    apply: (s) => { s.streams += 1; },
  },
  {
    id: 'heavy', name: 'Heavy Embers', max: 4, icon: 'heavy',
    blurb: 'Bolts burn twice as deep.',
    apply: (s) => { s.boltDamage += 1; },
  },
  {
    id: 'swift', name: 'Swift Wings', max: 3, icon: 'swift',
    blurb: 'The keeper darts a tenth quicker.',
    apply: (s) => { s.speed *= 1.11; },
  },
  {
    id: 'pierce', name: 'Piercing Sparks', max: 2, icon: 'pierce',
    blurb: 'Bolts pass through one extra moth.',
    apply: (s) => { s.pierce += 1; },
  },
  {
    id: 'magnet', name: 'Sap Magnet', max: 3, icon: 'magnet',
    blurb: 'Starlight sap drifts in from farther away.',
    apply: (s) => { s.magnetRadius *= 1.55; },
  },
  {
    id: 'rekindle', name: 'Rekindle the Lantern', max: 99, icon: 'rekindle',
    blurb: 'Pour light back into the Great Lantern.',
    apply: (s, world) => { world.lantern.light = Math.min(world.lantern.max, world.lantern.light + 34); },
  },
  {
    id: 'heart', name: 'Emberheart', max: 99, icon: 'heart',
    blurb: 'A spare life, banked in brass and hope.',
    apply: (s, world) => { world.lives = Math.min(s.maxLives, world.lives + 1); },
  },
  {
    id: 'nova', name: 'Nova Charm', max: 3, icon: 'nova',
    blurb: 'Every few seconds a ring of fire sweeps the garden.',
    apply: (s) => { s.novaEvery = s.novaEvery === 0 ? 6.5 : s.novaEvery * 0.78; },
  },
  {
    id: 'dash', name: 'Quickstep Charm', max: 3, icon: 'dash',
    blurb: 'The dash returns a third sooner.',
    apply: (s) => { s.dashCooldown *= 0.68; },
  },
];

/** Roll `count` distinct upgrades the keeper can still take, using rng. */
export function rollChoices(stats, rng, count = 3) {
  const open = UPGRADES.filter((u) => (stats.taken[u.id] || 0) < u.max);
  const picks = [];
  const pool = [...open];
  while (picks.length < count && pool.length > 0) {
    const index = Math.floor(rng.next() * pool.length);
    picks.push(pool.splice(index, 1)[0]);
  }
  // Rekindle and Emberheart are only worth offering when they can help.
  return picks;
}

/** Take an upgrade: record the stack and apply it to the stats and world. */
export function takeUpgrade(stats, world, upgrade) {
  stats.taken[upgrade.id] = (stats.taken[upgrade.id] || 0) + 1;
  upgrade.apply(stats, world);
}
