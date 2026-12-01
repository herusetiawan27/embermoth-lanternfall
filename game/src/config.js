// EMBERMOTH: Lanternfall — tuning constants for the whole game.
// Every number the world, the waves and the renderer share lives here, so the
// balance of the game can be read (and changed) in one place.

/** The logical size of the garden arena; the canvas scales it to the window. */
export const FIELD = { width: 1280, height: 800 };

/** Fixed simulation step, in seconds: the world always advances by this much. */
export const STEP = 1 / 120;

/** The Emberkeeper (the player): a brass firefly guarding the lantern. */
export const PLAYER = {
  radius: 14,
  speed: 265, // px per second
  lives: 3,
  maxLives: 5,
  fireInterval: 0.21, // seconds between ember bolts
  boltSpeed: 640,
  boltDamage: 1,
  dashTime: 0.16, // seconds of dash
  dashCooldown: 1.6,
  dashSpeed: 980,
  hurtInvincible: 1.4, // seconds of grace after losing a life
};

/** The Great Lantern at the garden's heart: if its light dies, the night wins. */
export const LANTERN = {
  x: FIELD.width / 2,
  y: FIELD.height / 2 + 26,
  radius: 30,
  maxLight: 100,
  drainPerSecond: 0.9, // light per second per unit of gnawing weight on the lantern
};

/** Starlight Sap: the glow dropped by burned moths, spent on upgrades. */
export const SAP = { magnetRadius: 120, collectRadius: 26, value: 1 };

/** Combo: kills in quick succession raise the score multiplier. */
export const COMBO = { window: 3.0, maxMultiplier: 8, grazeRadius: 30, grazePoints: 15 };

/** Enemy kinds, by the name the wave table uses. */
export const FOE = {
  gloommoth: { radius: 16, hp: 2, speed: 52, score: 50, sap: 1, drain: 1 },
  cinderwasp: { radius: 12, hp: 2, speed: 118, score: 80, sap: 1, drain: 0 },
  umbralbat: { radius: 20, hp: 6, speed: 74, score: 150, sap: 3, drain: 1 },
  spitter: { radius: 17, hp: 4, speed: 44, score: 120, sap: 2, drain: 0 },
  duskmaw: { radius: 58, hp: 240, speed: 30, score: 2000, sap: 24, drain: 3 },
};

/** The palette: amber for everything that is yours, violet for the gloom. */
export const INK = {
  night: '#0a0e24',
  nightDeep: '#060818',
  garden: '#101a38',
  gardenFar: '#0c1330',
  amber: '#ffb43a',
  amberHot: '#ffd97a',
  ember: '#ff7a26',
  sap: '#7ae7ff',
  heart: '#ff5d73',
  gloom: '#8b7bd8',
  gloomDark: '#3a2f66',
  wasp: '#ff5d8f',
  bat: '#b48be8',
  spit: '#c65df0',
  bone: '#f4ead2',
  boneDim: '#a89c83',
};
