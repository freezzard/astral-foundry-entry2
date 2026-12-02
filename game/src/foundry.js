// Astral Foundry — forge state: waves, spawning, the Slag Titan, scoring and the
// combo chain. This module owns every number the HUD reads and every rule that
// decides when a wave is won, when the boss arrives and when the run ends.
import {
  FOUNDRY_WIDTH,
  FOUNDRY_HEIGHT,
  FOUNDRY_FLOOR_Y,
  FOUNDRY_TUNING,
  FOUNDRY_TITAN,
  FOUNDRY_BLESSINGS,
  foundryRosterForWave,
  foundryWaveBudget,
  foundryWaveIsBoss,
  foundrySpawnGapMs,
  foundryEnemyHpScale,
  foundryScoreForKill,
  foundryRankTitle,
} from './config.js';

export function makeFoundrySeed(seedValue) {
  let seedState = seedValue >>> 0;
  const next = () => {
    seedState = (seedState * 1664525 + 1013904223) >>> 0;
    const rolled = seedState / 4294967296;
    return rolled;
  };
  const range = (low, high) => low + next() * (high - low);
  const pick = (list) => {
    const index = Math.floor(next() * list.length);
    const chosen = list[index];
    return chosen;
  };
  const api = { next, range, pick };
  return api;
}

export function freshFoundryRun(seedValue) {
  const run = {
    seed: seedValue,
    rng: makeFoundrySeed(seedValue),
    phase: 'title',
    stagedHold: false,
    wave: 1,
    score: 0,
    lives: FOUNDRY_TUNING.livesStart,
    kills: 0,
    shotsFired: 0,
    shotsHit: 0,
    bombs: FOUNDRY_TUNING.bombStart,
    combo: 0,
    bestCombo: 0,
    comboTimerMs: 0,
    waveSpawned: 0,
    waveBudget: foundryWaveBudget(1),
    spawnTimerMs: 900,
    bossSpawned: false,
    bossDefeated: false,
    waveBannerMs: 0,
    bannerText: '',
    elapsedMs: 0,
    shakeMs: 0,
    shakePower: 0,
    flashMs: 0,
    player: {
      x: FOUNDRY_WIDTH / 2,
      y: FOUNDRY_FLOOR_Y - 60,
      vx: 0,
      vy: 0,
      radius: FOUNDRY_TUNING.playerRadius,
      fireTimerMs: 0,
      invulnerableMs: 0,
      spreadMs: 0,
      shieldMs: 0,
      magnetMs: 0,
      overdriveMs: 0,
      alive: true,
      respawnMs: 0,
    },
    foes: [],
    shots: [],
    foeShots: [],
    blessings: [],
    sparks: [],
    floaters: [],
    stars: [],
    titan: null,
  };
  for (let layer = 0; layer < 3; layer += 1) {
    for (let i = 0; i < 42; i += 1) {
      run.stars.push({
        x: run.rng.next() * FOUNDRY_WIDTH,
        y: run.rng.next() * FOUNDRY_HEIGHT,
        size: 0.6 + layer * 0.7 + run.rng.next() * 0.8,
        speed: 9 + layer * 16 + run.rng.next() * 8,
        twinkle: run.rng.next() * Math.PI * 2,
      });
    }
  }
  return run;
}

export function foundryStartRun(run) {
  run.phase = 'playing';
  run.stagedHold = false;
  run.wave = 1;
  run.score = 0;
  run.lives = FOUNDRY_TUNING.livesStart;
  run.kills = 0;
  run.shotsFired = 0;
  run.shotsHit = 0;
  run.bombs = FOUNDRY_TUNING.bombStart;
  run.combo = 0;
  run.bestCombo = 0;
  run.comboTimerMs = 0;
  run.waveSpawned = 0;
  run.waveBudget = foundryWaveBudget(1);
  run.spawnTimerMs = 900;
  run.bossSpawned = false;
  run.bossDefeated = false;
  run.foes = [];
  run.shots = [];
  run.foeShots = [];
  run.blessings = [];
  run.sparks = [];
  run.floaters = [];
  run.titan = null;
  run.player.x = FOUNDRY_WIDTH / 2;
  run.player.y = FOUNDRY_FLOOR_Y - 60;
  run.player.alive = true;
  run.player.invulnerableMs = 1800;
  run.bannerText = 'WAVE 1 — THE FURNACE WAKES';
  run.waveBannerMs = 2400;
  run.elapsedMs = 0;
}

export function foundrySpawnFoe(run) {
  const roster = foundryRosterForWave(run.wave);
  const picked = run.rng.pick(roster);
  const hpScale = foundryEnemyHpScale(run.wave);
  const foe = {
    kind: picked.kind,
    label: picked.label,
    x: 50 + run.rng.next() * (FOUNDRY_WIDTH - 100),
    y: -30 - run.rng.next() * 60,
    vx: 0,
    vy: picked.speed * (0.85 + run.rng.next() * 0.4),
    radius: picked.radius,
    hp: picked.hp * hpScale,
    maxHp: picked.hp * hpScale,
    score: picked.score,
    fireMs: picked.fireMs,
    fireTimerMs: picked.fireMs > 0 ? 900 + run.rng.next() * 1600 : 0,
    hue: picked.hue,
    glyph: picked.glyph,
    ageMs: 0,
    seedPhase: run.rng.next() * Math.PI * 2,
    drift: (run.rng.next() - 0.5) * 90,
    splitDone: false,
  };
  run.foes.push(foe);
  run.waveSpawned += 1;
  return foe;
}

export function foundrySpawnTitan(run) {
  const titan = {
    kind: FOUNDRY_TITAN.kind,
    label: FOUNDRY_TITAN.label,
    x: FOUNDRY_WIDTH / 2,
    y: 150,
    vx: FOUNDRY_TITAN.speed,
    vy: 0,
    radius: FOUNDRY_TITAN.radius,
    hp: FOUNDRY_TITAN.hp + run.wave * 12,
    maxHp: FOUNDRY_TITAN.hp + run.wave * 12,
    score: FOUNDRY_TITAN.score,
    fireMs: FOUNDRY_TITAN.burstMs,
    fireTimerMs: 1400,
    hue: FOUNDRY_TITAN.hue,
    glyph: 'titan',
    ageMs: 0,
    seedPhase: 0,
    drift: 0,
    summonTimerMs: FOUNDRY_TITAN.summonMs,
    splitDone: true,
  };
  run.titan = titan;
  run.bossSpawned = true;
  run.bannerText = `WAVE ${run.wave} — THE SLAG TITAN RISES`;
  run.waveBannerMs = 2800;
  return titan;
}

export function foundryMaybeSpawn(run, deltaMs) {
  const bossWave = foundryWaveIsBoss(run.wave);
  const titanDue = bossWave && run.bossSpawned === false;
  if (titanDue) {
    foundrySpawnTitan(run);
    return;
  }
  const budgetLeft = run.waveSpawned < run.waveBudget;
  const waiting = budgetLeft && run.titan === null;
  if (waiting === false) {
    return;
  }
  run.spawnTimerMs -= deltaMs;
  const due = run.spawnTimerMs <= 0;
  if (due) {
    foundrySpawnFoe(run);
    run.spawnTimerMs = foundrySpawnGapMs(run.wave);
  }
}

export function foundryWaveCleared(run) {
  const spawnedAll = run.waveSpawned >= run.waveBudget;
  const foesGone = run.foes.length === 0;
  const titanGone = run.titan === null;
  const cleared = spawnedAll && foesGone && titanGone;
  return cleared;
}

export function foundryAdvanceWave(run) {
  run.wave += 1;
  run.waveSpawned = 0;
  run.waveBudget = foundryWaveBudget(run.wave);
  run.spawnTimerMs = 800;
  run.bossSpawned = false;
  run.bossDefeated = false;
  const bossWave = foundryWaveIsBoss(run.wave);
  const bonus = FOUNDRY_TUNING.waveClearBonus * run.wave;
  run.score += bonus;
  const banner = bossWave ? `WAVE ${run.wave} — THE SLAG TITAN RISES` : `WAVE ${run.wave} — STOKE THE FURNACE  +${bonus}`;
  run.bannerText = banner;
  run.waveBannerMs = 2400;
  run.comboTimerMs = Math.max(run.comboTimerMs, 1500);
}

export function foundryAddKill(run, foe) {
  run.kills += 1;
  run.combo += 1;
  run.comboTimerMs = FOUNDRY_TUNING.comboWindowMs;
  const bested = run.combo > run.bestCombo;
  if (bested) {
    run.bestCombo = run.combo;
  }
  const gained = foundryScoreForKill(foe.score, run.combo);
  run.score += gained;
  run.floaters.push({
    x: foe.x,
    y: foe.y,
    text: `+${gained}`,
    color: '#ffd166',
    lifeMs: 900,
    maxLifeMs: 900,
    size: 17,
  });
  const milestone = run.combo > 0 && run.combo % 12 === 0;
  const milestoneText = milestone ? `COMBO x${run.combo}` : '';
  if (milestone) {
    run.floaters.push({
      x: FOUNDRY_WIDTH / 2,
      y: 210,
      text: milestoneText,
      color: '#37e6ff',
      lifeMs: 1400,
      maxLifeMs: 1400,
      size: 26,
    });
  }
  return gained;
}

export function foundryBreakCombo(run) {
  run.combo = 0;
  run.comboTimerMs = 0;
}

export function foundryDropBlessing(run, x, y, forcedKind) {
  const blessingDef = forcedKind !== undefined
    ? FOUNDRY_BLESSINGS.find((entry) => entry.kind === forcedKind)
    : run.rng.pick(FOUNDRY_BLESSINGS);
  const defined = blessingDef !== undefined;
  if (defined === false) {
    const noBlessing = null;
    return noBlessing;
  }
  const blessing = {
    kind: blessingDef.kind,
    label: blessingDef.label,
    color: blessingDef.color,
    ms: blessingDef.ms,
    x,
    y,
    vy: 72,
    radius: 16,
    ageMs: 0,
  };
  run.blessings.push(blessing);
  return blessing;
}

export function foundryAccuracy(run) {
  const fired = run.shotsFired;
  const neverFired = fired === 0;
  if (neverFired) {
    return 0;
  }
  const pct = Math.round((run.shotsHit / fired) * 100);
  return pct;
}

export function foundryEndRun(run) {
  run.phase = 'gameover';
  run.bannerText = '';
  run.waveBannerMs = 0;
  const stats = {
    score: run.score,
    wave: run.wave,
    kills: run.kills,
    accuracy: foundryAccuracy(run),
    bestCombo: run.bestCombo,
    rank: foundryRankTitle(run.wave, run.kills),
  };
  return stats;
}

export function foundryPlayerHit(run) {
  const shielded = run.player.shieldMs > 0;
  if (shielded) {
    run.player.shieldMs = 0;
    run.floaters.push({
      x: run.player.x,
      y: run.player.y - 34,
      text: 'AEGIS ABSORBED IT',
      color: '#37e6ff',
      lifeMs: 1100,
      maxLifeMs: 1100,
      size: 16,
    });
    return false;
  }
  const invulnerable = run.player.invulnerableMs > 0;
  if (invulnerable) {
    return false;
  }
  run.lives -= 1;
  run.player.alive = false;
  run.player.respawnMs = 1400;
  foundryBreakCombo(run);
  run.shakeMs = 420;
  run.shakePower = FOUNDRY_TUNING.shakeMax;
  run.flashMs = 260;
  const dead = run.lives < 0;
  if (dead) {
    foundryEndRun(run);
  }
  return true;
}

export function foundryRespawnPlayer(run) {
  run.player.x = FOUNDRY_WIDTH / 2;
  run.player.y = FOUNDRY_FLOOR_Y - 60;
  run.player.alive = true;
  run.player.invulnerableMs = 2200;
  run.player.spreadMs = 0;
  run.player.overdriveMs = 0;
  run.player.shieldMs = 0;
  run.player.magnetMs = 0;
}
