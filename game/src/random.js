// A small seeded random generator (mulberry32). The world draws every random
// number from one of these, so a seed always grows the same night: the
// screenshot scenes and any replay see exactly the game a player would.

export function makeRandom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    /** A float in [0, 1). */
    next,
    /** A float in [min, max). */
    range: (min, max) => min + next() * (max - min),
    /** An integer in [min, max], both ends included. */
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    /** True with probability p. */
    chance: (p) => next() < p,
    /** One element of a non-empty array. */
    pick: (list) => list[Math.floor(next() * list.length)],
    /** A point on the arena's edge, where the night's moths come in. */
    edgePoint: (width, height, margin) => {
      const side = Math.floor(next() * 4);
      if (side === 0) return { x: next() * width, y: -margin };
      if (side === 1) return { x: width + margin, y: next() * height };
      if (side === 2) return { x: next() * width, y: height + margin };
      return { x: -margin, y: next() * height };
    },
  };
}
