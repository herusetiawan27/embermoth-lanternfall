// config.js — every shared constant for Embermoth: Lanternfall lives here so
// the tuning of the game can be read (and nudged) in one place. The arena is
// a fixed logical stage of 1280x800; the renderer scales it to the window.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// The Great Lantern stands at the centre of the garden and never moves.
export const LANTERN_X = VIEW_W / 2;
export const LANTERN_Y = VIEW_H / 2 + 6;
export const LANTERN_MAX_LIGHT = 100;
export const LANTERN_HIT_RADIUS = 30;

// Pip, the Emberkeeper.
export const PLAYER_START_HEARTS = 3;
export const PLAYER_MAX_HEARTS = 5;
export const PLAYER_RADIUS = 11;
export const PLAYER_SPEED = 262;
export const PLAYER_ACCEL = 2400;
export const PLAYER_DRAG = 6.5;
export const BOLT_SPEED = 580;
export const BOLT_RADIUS = 4;
export const BASE_FIRE_INTERVAL = 0.16; // seconds between ember bolts
export const DASH_TIME = 0.16;
export const DASH_SPEED = 940;
export const DASH_COOLDOWN = 1.15;
export const HURT_INVULN_TIME = 1.4;

// Scoring.
export const COMBO_WINDOW = 3.0; // seconds to chain a kill before combo fades
export const COMBO_MAX = 8;
export const GRAZE_POINTS = 15;
export const GRAZE_DISTANCE = 30;
export const WAVE_CLEAR_BONUS = 100; // multiplied by the wave just cleared
export const SAP_PER_KILL_MIN = 1;
export const SAP_PER_KILL_MAX = 3;
export const SAP_MAGNET_RADIUS = 90;
export const SAP_PICKUP_RADIUS = 20;
export const SAP_FLY_SPEED = 460;

// Enemy tuning. hp is in ember-bolt hits; speed in px/s; score is the base
// value before the combo multiplier is applied.
export const ENEMY_TYPES = {
  gloommoth: { hp: 3, speed: 74, radius: 15, score: 50, lightDrain: 0.9 },
  cinderwasp: { hp: 2, speed: 118, radius: 12, score: 80 },
  umbralbat: { hp: 9, speed: 96, radius: 19, score: 150 },
  spitter: { hp: 4, speed: 62, radius: 14, score: 120 },
};

export const ORB_SPEED = 215;
export const ORB_RADIUS = 6;

// Duskmaw, the boss that stirs on every fifth wave.
export const BOSS_BASE_HP = 130;
export const BOSS_HP_PER_CYCLE = 55; // extra hp on waves 10, 15, ...
export const BOSS_RADIUS = 64;
export const BOSS_SCORE = 1500;

// Palette — deep night blues lit by warm lantern amber and violet gloom.
export const COLORS = {
  skyTop: '#070b1e',
  skyBottom: '#131c3f',
  hillFar: '#0d1531',
  hillNear: '#101a3d',
  grass: '#0a2e2a',
  moon: '#cdd8ea',
  amber: '#ffbf5e',
  amberHot: '#ffd98f',
  ember: '#ffb347',
  cream: '#ffe9c4',
  violet: '#8b5cf6',
  gloom: '#6d28d9',
  wasp: '#e8b13a',
  bat: '#4c3a8f',
  spitter: '#7c5cd6',
  sap: '#7be3ff',
  heart: '#ff6b81',
  textDim: '#9fb4d8',
};
