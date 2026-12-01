// VOID HARVEST — tuning and palette. One job: every number the game
// balances on lives here, so a tweak never means hunting through logic.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// Palette: deep-space indigo, neon shard-cyan, harvest-amber, danger-magenta.
export const PALETTE = {
  spaceTop: '#070a1d',
  spaceBottom: '#12082e',
  nebulaA: 'rgba(88, 60, 220, 0.20)',
  nebulaB: 'rgba(0, 190, 200, 0.12)',
  nebulaC: 'rgba(255, 60, 160, 0.10)',
  star: '#cfe8ff',
  player: '#37f4d8',
  playerCore: '#eafffb',
  bullet: '#8ff7ff',
  shard: '#ffd34d',
  shardCore: '#fff3c4',
  grunt: '#ff5d8f',
  weaver: '#c86bff',
  diver: '#ff9a3d',
  spinner: '#7dff6b',
  warden: '#ff3d6e',
  enemyBullet: '#ff7ab8',
  powerSpread: '#4dc3ff',
  powerRapid: '#ffe14d',
  powerShield: '#7dffb0',
  hud: '#eaf6ff',
  hudDim: '#8fa8c8',
  danger: '#ff4d6d',
  banner: '#ffd34d',
};

export const PLAYER = {
  radius: 14,
  speed: 540,
  fireCooldown: 0.14,
  rapidCooldown: 0.085,
  bulletSpeed: 820,
  bulletRadius: 4,
  lives: 3,
  invulnSeconds: 2.5,
  rapidSeconds: 12,
  magnetRadius: 110,
  collectRadius: 26,
  grazeRadius: 34,
};

export const SCORING = {
  shardValue: 25,
  grazeValue: 15,
  waveClearBonus: 500,
  comboPerShard: 1,
  comboSteps: 8, // every 8 combo steps the multiplier grows by 1
  comboMax: 8,
  comboWindowSeconds: 4,
};

// Enemy kinds: hp, radius, score, base fall speed and behaviour knobs.
export const ENEMIES = {
  grunt: { hp: 1, radius: 16, score: 100, speed: 62, swayAmp: 22, swayFreq: 1.1 },
  weaver: { hp: 2, radius: 16, score: 150, speed: 84, swayAmp: 95, swayFreq: 2.3 },
  diver: { hp: 2, radius: 15, score: 200, speed: 70, hoverSeconds: 0.9, diveSpeed: 330 },
  spinner: { hp: 3, radius: 18, score: 250, speed: 46, swayAmp: 40, swayFreq: 0.8, fireEvery: 1.7, orbSpeed: 185 },
  warden: { hp: 70, radius: 48, score: 5000, speed: 0, swayAmp: 330, swayFreq: 0.55, fireEvery: 2.3, orbSpeed: 165, orbsPerBurst: 11 },
};

export const WAVES = {
  baseCount: 8,
  perWave: 3,
  spawnIntervalStart: 0.95,
  spawnIntervalMin: 0.34,
  spawnIntervalStep: 0.045,
  bossEvery: 5,
  powerupDropChance: 0.12,
  shardDropMin: 1,
  shardDropMax: 3,
};

export const FX = {
  shakeOnHit: 0.55,
  shakeOnKill: 0.12,
  shakeOnBossDeath: 1.0,
  maxParticles: 420,
};
