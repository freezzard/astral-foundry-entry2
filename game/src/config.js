// Astral Foundry — forge tuning: every number that shapes the arena lives here.
// The foundry floor is 1280 by 720 logical pixels; the canvas scales to the window.
export const FOUNDRY_WIDTH = 1280;
export const FOUNDRY_HEIGHT = 720;
export const FOUNDRY_FLOOR_Y = 648;
export const FOUNDRY_TOP_Y = 96;

export const FOUNDRY_PALETTE = {
  voidDeep: '#070312',
  voidMid: '#120826',
  voidGlow: '#1d0f38',
  ember: '#ff7a1a',
  emberBright: '#ffb347',
  magma: '#ff3d00',
  slag: '#8a93a6',
  slagDark: '#3c4356',
  gold: '#ffd166',
  cyan: '#37e6ff',
  violet: '#b388ff',
  jade: '#3dff9e',
  rose: '#ff5d8f',
  bone: '#f4f1e6',
  smoke: '#9aa3b2',
};

export const FOUNDRY_TUNING = {
  playerSpeed: 342,
  playerRadius: 15,
  playerFireMs: 132,
  overdriveFireMs: 66,
  bulletSpeed: 640,
  bulletRadius: 5,
  enemyBulletSpeed: 236,
  comboWindowMs: 5200,
  comboStep: 4,
  maxCombo: 24,
  bombStart: 1,
  livesStart: 3,
  waveClearBonus: 250,
  bossWaveEvery: 5,
  spawnGapMs: 620,
  spawnGapFloorMs: 260,
  magnetRadius: 190,
  shieldMs: 9000,
  overdriveMs: 8000,
  spreadMs: 12000,
  shakeMax: 14,
};

// Eight forge-born enemy kinds. Each kind carries its own shape, motion, health,
// score value and the wave it first appears on, so later waves read as new threats.
export const FOUNDRY_ROSTER = [
  { kind: 'mote', label: 'Ember Mote', hp: 1, speed: 66, radius: 13, score: 50, firstWave: 1, fireMs: 0, hue: '#ffb347', glyph: 'dot' },
  { kind: 'wasp', label: 'Cinder Wasp', hp: 1, speed: 128, radius: 14, score: 80, firstWave: 1, fireMs: 2600, hue: '#ff7a1a', glyph: 'wasp' },
  { kind: 'hound', label: 'Slag Hound', hp: 2, speed: 196, radius: 16, score: 120, firstWave: 2, fireMs: 0, hue: '#ff5d8f', glyph: 'hound' },
  { kind: 'bat', label: 'Forge Bat', hp: 1, speed: 152, radius: 15, score: 100, firstWave: 2, fireMs: 3200, hue: '#b388ff', glyph: 'bat' },
  { kind: 'crab', label: 'Anvil Crab', hp: 6, speed: 44, radius: 24, score: 200, firstWave: 3, fireMs: 2100, hue: '#8a93a6', glyph: 'crab' },
  { kind: 'serpent', label: 'Spark Serpent', hp: 3, speed: 118, radius: 17, score: 160, firstWave: 4, fireMs: 2900, hue: '#3dff9e', glyph: 'serpent' },
  { kind: 'mine', label: 'Molten Mine', hp: 2, speed: 34, radius: 15, score: 140, firstWave: 4, fireMs: 1700, hue: '#ff3d00', glyph: 'mine' },
  { kind: 'shard', label: 'Star Shard', hp: 2, speed: 142, radius: 14, score: 180, firstWave: 5, fireMs: 0, hue: '#37e6ff', glyph: 'shard' },
];

// The boss of the foundry: the Slag Titan walks the top of the arena every fifth
// wave, throws radial bursts, sheds minions and drops a power-up when it breaks.
export const FOUNDRY_TITAN = {
  kind: 'titan',
  label: 'Slag Titan',
  hp: 120,
  speed: 52,
  radius: 64,
  score: 2500,
  burstMs: 1500,
  summonMs: 6000,
  hue: '#ff3d00',
};

// Five forge blessings the player can catch: spread shot, aegis shield, magnet,
// overdrive and the screen-clearing crucible bomb.
export const FOUNDRY_BLESSINGS = [
  { kind: 'spread', label: 'TRIPLE FORGE', color: '#ffd166', ms: 12000 },
  { kind: 'shield', label: 'AEGIS SHIELD', color: '#37e6ff', ms: 9000 },
  { kind: 'magnet', label: 'ORE MAGNET', color: '#b388ff', ms: 10000 },
  { kind: 'overdrive', label: 'OVERDRIVE', color: '#ff7a1a', ms: 8000 },
  { kind: 'bomb', label: 'CRUCIBLE BOMB', color: '#ff5d8f', ms: 0 },
];

export function foundryRosterForWave(waveNumber) {
  const unlocked = [];
  for (const rosterEntry of FOUNDRY_ROSTER) {
    if (rosterEntry.firstWave <= waveNumber) {
      unlocked.push(rosterEntry);
    }
  }
  return unlocked;
}

export function foundryWaveBudget(waveNumber) {
  const budget = 6 + waveNumber * 3;
  const capped = budget > 42 ? 42 : budget;
  return capped;
}

export function foundryWaveIsBoss(waveNumber) {
  const bossWave = waveNumber % FOUNDRY_TUNING.bossWaveEvery === 0;
  return bossWave;
}

export function foundrySpawnGapMs(waveNumber) {
  const gap = FOUNDRY_TUNING.spawnGapMs - waveNumber * 34;
  const floored = gap < FOUNDRY_TUNING.spawnGapFloorMs ? FOUNDRY_TUNING.spawnGapFloorMs : gap;
  return floored;
}

export function foundryEnemyHpScale(waveNumber) {
  const scaled = 1 + Math.floor((waveNumber - 1) / 4);
  return scaled;
}

export function foundryScoreForKill(baseScore, comboCount) {
  const steps = Math.floor(comboCount / FOUNDRY_TUNING.comboStep);
  const cappedSteps = steps > FOUNDRY_TUNING.maxCombo ? FOUNDRY_TUNING.maxCombo : steps;
  const multiplier = 1 + cappedSteps;
  const scored = baseScore * multiplier;
  return scored;
}

export function foundryRankTitle(waveNumber, killCount) {
  const forged = waveNumber >= 8 && killCount >= 120 ? 'MASTER SMITH' : 'none';
  const seasoned = forged === 'none' && waveNumber >= 5 ? 'JOURNEYMAN SMITH' : 'none';
  const started = seasoned === 'none' && killCount >= 25 ? 'APPRENTICE SMITH' : 'none';
  const picked = forged !== 'none' ? forged : seasoned;
  const titled = picked !== 'none' ? picked : started;
  const fallback = titled !== 'none' ? titled : 'NOVICE SMITH';
  return fallback;
}
