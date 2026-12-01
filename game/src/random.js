// random.js — a tiny seedable random source (mulberry32) plus the handful of
// helpers the game reaches for. Gameplay uses a seeded generator so that
// screenshot scenes and playtests are reproducible run after run.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The one generator the whole game shares; reseeded by main.js at boot.
let rng = mulberry32(1);

export function reseed(seed) {
  rng = mulberry32(seed >>> 0);
}

// Float in [0, 1).
export function rand() {
  return rng();
}

// Float in [min, max).
export function range(min, max) {
  return min + rng() * (max - min);
}

// Integer in [min, max] inclusive.
export function int(min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// True with probability p.
export function chance(p) {
  return rng() < p;
}

// A random element of a non-empty array.
export function pick(list) {
  return list[Math.floor(rng() * list.length)];
}

// A random point on the arena rim, kept a little inside the walls so newly
// spawned enemies are visible the moment they arrive.
export function rimPoint(w, h, margin) {
  const side = int(0, 3);
  if (side === 0) return { x: range(margin, w - margin), y: margin };
  if (side === 1) return { x: range(margin, w - margin), y: h - margin };
  if (side === 2) return { x: margin, y: range(margin, h - margin) };
  return { x: w - margin, y: range(margin, h - margin) };
}

// Fisher–Yates shuffle on a copy; the input array is left alone.
export function shuffled(list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
