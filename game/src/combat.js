// Astral Foundry — forge combat: firing, bullet flight, collisions, blessings,
// explosions and the screen shake. Every hit, pickup and burst passes through
// this module so the score, the combo and the particles always agree.
import { FOUNDRY_WIDTH, FOUNDRY_HEIGHT, FOUNDRY_FLOOR_Y, FOUNDRY_TUNING, FOUNDRY_BLESSINGS } from './config.js';
import { foundryAddKill, foundryDropBlessing, foundryPlayerHit, foundryBreakCombo } from './foundry.js';

export function combatFirePlayerShot(run, audio) {
  const player = run.player;
  const spreadOn = player.spreadMs > 0;
  const angles = spreadOn ? [-0.16, 0, 0.16] : [0];
  for (const angle of angles) {
    run.shots.push({
      x: player.x,
      y: player.y - 22,
      vx: Math.sin(angle) * FOUNDRY_TUNING.bulletSpeed,
      vy: -Math.cos(angle) * FOUNDRY_TUNING.bulletSpeed,
      radius: FOUNDRY_TUNING.bulletRadius,
      damage: 1,
      kind: 'player',
    });
  }
  run.shotsFired += angles.length;
  audio.playShot();
}

export function combatFireFoeShot(run, foe, audio) {
  const player = run.player;
  const dx = player.x - foe.x;
  const dy = player.y - foe.y;
  const dist = Math.hypot(dx, dy);
  const safeDist = dist < 1 ? 1 : dist;
  run.foeShots.push({
    x: foe.x,
    y: foe.y + foe.radius * 0.6,
    vx: (dx / safeDist) * FOUNDRY_TUNING.enemyBulletSpeed,
    vy: (dy / safeDist) * FOUNDRY_TUNING.enemyBulletSpeed,
    radius: 6,
    damage: 1,
    kind: 'foe',
  });
  audio.playEnemyShot();
}

export function combatTitanBurst(run, audio) {
  const titan = run.titan;
  const missing = titan === null;
  if (missing) {
    return;
  }
  const spokes = 12 + Math.floor(run.wave / 2);
  for (let i = 0; i < spokes; i += 1) {
    const angle = (i / spokes) * Math.PI * 2 + titan.ageMs / 900;
    run.foeShots.push({
      x: titan.x + Math.cos(angle) * titan.radius * 0.7,
      y: titan.y + Math.sin(angle) * titan.radius * 0.7,
      vx: Math.cos(angle) * (FOUNDRY_TUNING.enemyBulletSpeed - 40),
      vy: Math.sin(angle) * (FOUNDRY_TUNING.enemyBulletSpeed - 40),
      radius: 7,
      damage: 1,
      kind: 'foe',
    });
  }
  audio.playBossRoar();
}

export function combatSpawnSparks(run, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = run.rng.next() * Math.PI * 2;
    const velocity = speed * (0.3 + run.rng.next() * 0.9);
    run.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      lifeMs: 320 + run.rng.next() * 420,
      maxLifeMs: 740,
      size: 1.5 + run.rng.next() * 3.2,
      color,
    });
  }
}

export function combatExplodeFoe(run, foe, audio) {
  combatSpawnSparks(run, foe.x, foe.y, foe.hue, 22, 260);
  combatSpawnSparks(run, foe.x, foe.y, '#ffd166', 10, 170);
  run.shakeMs = Math.max(run.shakeMs, 130);
  run.shakePower = Math.max(run.shakePower, 5);
  audio.playExplosion(false);
  const dropRoll = run.rng.next();
  const drops = dropRoll < 0.09;
  if (drops) {
    foundryDropBlessing(run, foe.x, foe.y, undefined);
  }
  const shardFoe = foe.kind === 'shard' && foe.splitDone === false;
  if (shardFoe) {
    for (const offset of [-1, 1]) {
      run.foes.push({
        kind: 'mote',
        label: 'Ember Mote',
        x: foe.x + offset * 26,
        y: foe.y,
        vx: offset * 70,
        vy: 90,
        radius: 11,
        hp: 1,
        maxHp: 1,
        score: 50,
        fireMs: 0,
        fireTimerMs: 0,
        hue: '#ffb347',
        glyph: 'dot',
        ageMs: 0,
        seedPhase: run.rng.next() * Math.PI * 2,
        drift: offset * 60,
        splitDone: true,
      });
    }
  }
}

export function combatDetonateBomb(run, audio) {
  const empty = run.bombs <= 0;
  if (empty) {
    return false;
  }
  run.bombs -= 1;
  run.flashMs = 320;
  run.shakeMs = 520;
  run.shakePower = FOUNDRY_TUNING.shakeMax;
  const clearedFoes = run.foes.slice();
  for (const foe of clearedFoes) {
    combatSpawnSparks(run, foe.x, foe.y, foe.hue, 12, 220);
    foundryAddKill(run, foe);
  }
  run.foes = [];
  run.foeShots = [];
  const titanPresent = run.titan !== null;
  if (titanPresent) {
    run.titan.hp -= 24;
    combatSpawnSparks(run, run.titan.x, run.titan.y, '#ff3d00', 30, 300);
  }
  audio.playExplosion(true);
  run.floaters.push({
    x: FOUNDRY_WIDTH / 2,
    y: 300,
    text: 'CRUCIBLE BOMB',
    color: '#ff5d8f',
    lifeMs: 1200,
    maxLifeMs: 1200,
    size: 30,
  });
  return true;
}

export function combatApplyBlessing(run, blessing, audio) {
  const player = run.player;
  const spreadBlessing = blessing.kind === 'spread';
  const shieldBlessing = blessing.kind === 'shield';
  const magnetBlessing = blessing.kind === 'magnet';
  const overdriveBlessing = blessing.kind === 'overdrive';
  const bombBlessing = blessing.kind === 'bomb';
  if (spreadBlessing) {
    player.spreadMs = FOUNDRY_TUNING.spreadMs;
  }
  if (shieldBlessing) {
    player.shieldMs = FOUNDRY_TUNING.shieldMs;
  }
  if (magnetBlessing) {
    player.magnetMs = 10000;
  }
  if (overdriveBlessing) {
    player.overdriveMs = FOUNDRY_TUNING.overdriveMs;
  }
  if (bombBlessing) {
    run.bombs += 1;
  }
  run.score += 100;
  run.floaters.push({
    x: blessing.x,
    y: blessing.y - 22,
    text: blessing.label,
    color: blessing.color,
    lifeMs: 1200,
    maxLifeMs: 1200,
    size: 18,
  });
  audio.playPowerup();
}

export function combatDistance(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  const dist = Math.hypot(dx, dy);
  return dist;
}

export function combatResolveHits(run, audio) {
  const deadFoes = new Set();
  const spentShots = new Set();
  for (let s = 0; s < run.shots.length; s += 1) {
    const shot = run.shots[s];
    for (let f = 0; f < run.foes.length; f += 1) {
      const foe = run.foes[f];
      const hit = combatDistance(shot.x, shot.y, foe.x, foe.y) < shot.radius + foe.radius;
      const fresh = hit && deadFoes.has(foe) === false;
      if (fresh) {
        foe.hp -= shot.damage;
        run.shotsHit += 1;
        spentShots.add(shot);
        combatSpawnSparks(run, shot.x, shot.y, foe.hue, 4, 140);
        const slain = foe.hp <= 0;
        if (slain) {
          deadFoes.add(foe);
        }
      }
    }
    const titan = run.titan;
    const titanThere = titan !== null;
    if (titanThere) {
      const hitTitan = combatDistance(shot.x, shot.y, titan.x, titan.y) < shot.radius + titan.radius;
      if (hitTitan) {
        titan.hp -= shot.damage;
        run.shotsHit += 1;
        spentShots.add(shot);
        combatSpawnSparks(run, shot.x, shot.y, '#ff3d00', 5, 160);
      }
    }
  }
  const survivors = [];
  for (const foe of run.foes) {
    const slain = deadFoes.has(foe);
    if (slain) {
      foundryAddKill(run, foe);
      combatExplodeFoe(run, foe, audio);
      const titanDrop = foe.kind === 'crab' && run.rng.next() < 0.22;
      if (titanDrop) {
        foundryDropBlessing(run, foe.x, foe.y, undefined);
      }
    }
    if (slain === false) {
      survivors.push(foe);
    }
  }
  run.foes = survivors;
  run.shots = run.shots.filter((shot) => spentShots.has(shot) === false);
  const titanSlain = run.titan !== null && run.titan.hp <= 0;
  if (titanSlain) {
    const titan = run.titan;
    combatSpawnSparks(run, titan.x, titan.y, '#ff3d00', 60, 380);
    combatSpawnSparks(run, titan.x, titan.y, '#ffd166', 30, 260);
    foundryAddKill(run, titan);
    foundryDropBlessing(run, titan.x, titan.y, 'bomb');
    audio.playExplosion(true);
    run.shakeMs = 620;
    run.shakePower = FOUNDRY_TUNING.shakeMax;
    run.titan = null;
    run.bossDefeated = true;
  }
}

export function combatResolvePlayerHits(run, audio) {
  const player = run.player;
  const alive = player.alive && run.phase === 'playing';
  if (alive === false) {
    return;
  }
  for (const foeShot of run.foeShots) {
    const hit = combatDistance(foeShot.x, foeShot.y, player.x, player.y) < foeShot.radius + player.radius - 3;
    if (hit) {
      foeShot.spent = true;
      combatSpawnSparks(run, player.x, player.y, '#37e6ff', 18, 240);
      foundryPlayerHit(run);
      audio.playHit();
      break;
    }
  }
  run.foeShots = run.foeShots.filter((shot) => shot.spent !== true);
  const crashed = run.foes.find((foe) => combatDistance(foe.x, foe.y, player.x, player.y) < foe.radius + player.radius - 2);
  const crashFound = crashed !== undefined;
  if (crashFound) {
    crashed.hp = 0;
    combatSpawnSparks(run, crashed.x, crashed.y, crashed.hue, 20, 260);
    foundryAddKill(run, crashed);
    combatExplodeFoe(run, crashed, audio);
    run.foes = run.foes.filter((foe) => foe !== crashed);
    foundryPlayerHit(run);
    audio.playHit();
  }
  const titan = run.titan;
  const titanCrash = titan !== null && combatDistance(titan.x, titan.y, player.x, player.y) < titan.radius + player.radius - 4;
  if (titanCrash) {
    foundryPlayerHit(run);
    audio.playHit();
  }
}

export function combatResolvePickups(run, audio) {
  const player = run.player;
  const alive = player.alive && run.phase === 'playing';
  if (alive === false) {
    return;
  }
  const magnetOn = player.magnetMs > 0;
  for (const blessing of run.blessings) {
    const dist = combatDistance(blessing.x, blessing.y, player.x, player.y);
    const pulled = magnetOn && dist < FOUNDRY_TUNING.magnetRadius;
    if (pulled) {
      const dx = player.x - blessing.x;
      const dy = player.y - blessing.y;
      const safe = dist < 1 ? 1 : dist;
      blessing.x += (dx / safe) * 260 * 0.016;
      blessing.y += (dy / safe) * 260 * 0.016;
    }
  }
  const kept = [];
  for (const blessing of run.blessings) {
    const dist = combatDistance(blessing.x, blessing.y, player.x, player.y);
    const caught = dist < blessing.radius + player.radius + 6;
    if (caught) {
      combatApplyBlessing(run, blessing, audio);
    }
    if (caught === false) {
      kept.push(blessing);
    }
  }
  run.blessings = kept;
}

export function combatTickProjectiles(run, deltaMs) {
  const dt = deltaMs / 1000;
  for (const shot of run.shots) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
  }
  run.shots = run.shots.filter((shot) => shot.y > -30 && shot.x > -30 && shot.x < FOUNDRY_WIDTH + 30);
  for (const shot of run.foeShots) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
  }
  run.foeShots = run.foeShots.filter((shot) => shot.y < FOUNDRY_HEIGHT + 30 && shot.y > -40 && shot.x > -40 && shot.x < FOUNDRY_WIDTH + 40);
  for (const blessing of run.blessings) {
    blessing.y += blessing.vy * dt;
    blessing.ageMs += deltaMs;
  }
  run.blessings = run.blessings.filter((blessing) => blessing.y < FOUNDRY_FLOOR_Y + 40);
  for (const spark of run.sparks) {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vx *= 0.985;
    spark.vy *= 0.985;
    spark.lifeMs -= deltaMs;
  }
  run.sparks = run.sparks.filter((spark) => spark.lifeMs > 0);
  for (const floater of run.floaters) {
    floater.y -= 34 * dt;
    floater.lifeMs -= deltaMs;
  }
  run.floaters = run.floaters.filter((floater) => floater.lifeMs > 0);
}
