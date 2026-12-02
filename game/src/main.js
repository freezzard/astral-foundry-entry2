// Astral Foundry — forge main: the loop, the update rules and the screenshot poses.
// The game runs on one canvas with requestAnimationFrame. URL query ?shot= picks
// a staged pose (cover, boss, tension, gameover) so the screenshots are real
// renders of this code; ?shot= is never part of normal play. A staged pose holds
// its frame frozen (stagedHold) so the capture shows exactly the designed moment.
import { FOUNDRY_WIDTH, FOUNDRY_HEIGHT, FOUNDRY_FLOOR_Y, FOUNDRY_TOP_Y, FOUNDRY_TUNING } from './config.js';
import { FoundryAudio } from './audio.js';
import { FoundryInput } from './input.js';
import {
  freshFoundryRun,
  foundryStartRun,
  foundryMaybeSpawn,
  foundryWaveCleared,
  foundryAdvanceWave,
  foundryRespawnPlayer,
  foundryEndRun,
} from './foundry.js';
import {
  combatFirePlayerShot,
  combatFireFoeShot,
  combatTitanBurst,
  combatSpawnSparks,
  combatDetonateBomb,
  combatResolveHits,
  combatResolvePlayerHits,
  combatResolvePickups,
  combatTickProjectiles,
} from './combat.js';
import { renderBackdrop, renderPlayerShip, renderFoeShape, renderTitan } from './render.js';
import { renderHud, renderProjectiles, renderBlessings, renderSparks, renderBanner, renderTitleScreen, renderPauseVeil, renderGameOverScreen } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot') || '';
const seedParam = Number(params.get('seed') || '20261202');
const audio = new FoundryAudio();
const input = new FoundryInput(canvas);
const run = freshFoundryRun(seedParam);
let paused = false;
let lastFrameAt = performance.now();
let shotReady = false;

function sizeCanvasToWindow() {
  const scale = Math.min(window.innerWidth / FOUNDRY_WIDTH, window.innerHeight / FOUNDRY_HEIGHT);
  const fitted = Math.max(0.2, scale);
  canvas.width = Math.floor(FOUNDRY_WIDTH * fitted);
  canvas.height = Math.floor(FOUNDRY_HEIGHT * fitted);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}
window.addEventListener('resize', sizeCanvasToWindow);
sizeCanvasToWindow();

function updateFoeMotion(foe, deltaMs, audioHandle) {
  const dt = deltaMs / 1000;
  foe.ageMs += deltaMs;
  const sineDrift = Math.sin(foe.ageMs / 500 + foe.seedPhase) * foe.drift;
  const glyph = foe.glyph;
  if (glyph === 'wasp') {
    foe.x += sineDrift * dt * 1.6;
    foe.y += foe.vy * dt;
  }
  if (glyph === 'hound') {
    const playerDx = run.player.x - foe.x;
    foe.x += Math.sign(playerDx) * 46 * dt;
    foe.y += foe.vy * dt * 1.15;
  }
  if (glyph === 'bat') {
    foe.x += Math.sin(foe.ageMs / 260 + foe.seedPhase) * 150 * dt;
    foe.y += foe.vy * dt;
  }
  if (glyph === 'serpent') {
    foe.x += Math.sin(foe.ageMs / 300 + foe.seedPhase) * 190 * dt;
    foe.y += foe.vy * dt * 0.9;
  }
  if (glyph === 'mine') {
    foe.y += foe.vy * dt;
    const parked = foe.y > 210 && foe.y < 420;
    if (parked) {
      foe.y -= foe.vy * dt * 0.82;
    }
  }
  if (glyph === 'shard') {
    foe.x += Math.cos(foe.ageMs / 420 + foe.seedPhase) * 120 * dt;
    foe.y += foe.vy * dt;
  }
  const plainGlyph = glyph === 'dot' || glyph === 'crab';
  if (plainGlyph) {
    foe.y += foe.vy * dt;
  }
  const clampedX = Math.max(foe.radius, Math.min(FOUNDRY_WIDTH - foe.radius, foe.x));
  foe.x = clampedX;
  const firingFoe = foe.fireMs > 0 && run.player.alive;
  if (firingFoe) {
    foe.fireTimerMs -= deltaMs;
    const due = foe.fireTimerMs <= 0;
    if (due) {
      combatFireFoeShot(run, foe, audioHandle);
      foe.fireTimerMs = foe.fireMs * (0.8 + run.rng.next() * 0.5);
    }
  }
  const escaped = foe.y > FOUNDRY_HEIGHT + 60;
  if (escaped) {
    foe.y = -30;
    foe.x = 50 + run.rng.next() * (FOUNDRY_WIDTH - 100);
  }
}

function updateTitanMotion(deltaMs, audioHandle) {
  const titan = run.titan;
  const absent = titan === null;
  if (absent) {
    return;
  }
  const dt = deltaMs / 1000;
  titan.ageMs += deltaMs;
  titan.x += titan.vx * dt;
  const hitWall = titan.x < titan.radius + 20 || titan.x > FOUNDRY_WIDTH - titan.radius - 20;
  if (hitWall) {
    titan.vx *= -1;
  }
  titan.y = 150 + Math.sin(titan.ageMs / 900) * 26;
  titan.fireTimerMs -= deltaMs;
  const burstDue = titan.fireTimerMs <= 0;
  if (burstDue) {
    combatTitanBurst(run, audioHandle);
    titan.fireTimerMs = Math.max(900, titan.fireMs - run.wave * 40);
  }
  titan.summonTimerMs -= deltaMs;
  const summonDue = titan.summonTimerMs <= 0;
  if (summonDue) {
    titan.summonTimerMs = 6000;
    const minionKinds = ['wasp', 'mote', 'bat'];
    const picked = run.rng.pick(minionKinds);
    const rosterEntry = { kind: picked, label: picked, hue: '#ff7a1a', glyph: picked, radius: 14, hp: 1, score: 50, fireMs: 0 };
    run.foes.push({
      kind: rosterEntry.kind,
      label: rosterEntry.label,
      x: titan.x,
      y: titan.y + 60,
      vx: 0,
      vy: 110,
      radius: rosterEntry.radius,
      hp: rosterEntry.hp,
      maxHp: rosterEntry.hp,
      score: rosterEntry.score,
      fireMs: 0,
      fireTimerMs: 0,
      hue: rosterEntry.hue,
      glyph: rosterEntry.glyph,
      ageMs: 0,
      seedPhase: run.rng.next() * Math.PI * 2,
      drift: 60,
      splitDone: true,
    });
  }
}

function updatePlayerMotion(deltaMs, audioHandle) {
  const player = run.player;
  const dead = player.alive === false;
  if (dead) {
    player.respawnMs -= deltaMs;
    const due = player.respawnMs <= 0 && run.lives >= 0 && run.phase === 'playing';
    if (due) {
      foundryRespawnPlayer(run);
    }
    return;
  }
  const dt = deltaMs / 1000;
  const vector = input.moveVector();
  const speed = FOUNDRY_TUNING.playerSpeed;
  player.x += vector.x * speed * dt;
  player.y += vector.y * speed * dt;
  const mouseAiming = input.mouseSeen && input.mouseDown === false;
  if (mouseAiming) {
    const aim = input.aimPoint();
    const dx = aim.x - player.x;
    const dy = aim.y - player.y;
    const far = Math.abs(dx) > 4 || Math.abs(dy) > 4;
    if (far) {
      player.x += dx * 0.12;
      player.y += dy * 0.12;
    }
  }
  player.x = Math.max(player.radius, Math.min(FOUNDRY_WIDTH - player.radius, player.x));
  player.y = Math.max(FOUNDRY_TOP_Y, Math.min(FOUNDRY_FLOOR_Y - 20, player.y));
  const fireRate = player.overdriveMs > 0 ? FOUNDRY_TUNING.overdriveFireMs : FOUNDRY_TUNING.playerFireMs;
  player.fireTimerMs -= deltaMs;
  const firing = input.firingHeld();
  const ready = player.fireTimerMs <= 0 && firing;
  if (ready) {
    combatFirePlayerShot(run, audioHandle);
    player.fireTimerMs = fireRate;
  }
  const timers = ['spreadMs', 'shieldMs', 'magnetMs', 'overdriveMs', 'invulnerableMs'];
  for (const timerName of timers) {
    const remaining = player[timerName];
    const active = remaining > 0;
    if (active) {
      player[timerName] = remaining - deltaMs;
    }
  }
}

function updatePlaying(deltaMs) {
  run.elapsedMs += deltaMs;
  const comboTicking = run.comboTimerMs > 0;
  if (comboTicking) {
    run.comboTimerMs -= deltaMs;
    const expired = run.comboTimerMs <= 0 && run.combo > 0;
    if (expired) {
      run.combo = 0;
    }
  }
  if (run.waveBannerMs > 0) {
    run.waveBannerMs -= deltaMs;
  }
  if (run.shakeMs > 0) {
    run.shakeMs -= deltaMs;
  }
  if (run.flashMs > 0) {
    run.flashMs -= deltaMs;
  }
  if (input.consumeBomb()) {
    combatDetonateBomb(run, audio);
  }
  foundryMaybeSpawn(run, deltaMs);
  updatePlayerMotion(deltaMs, audio);
  for (const foe of run.foes.slice()) {
    updateFoeMotion(foe, deltaMs, audio);
  }
  updateTitanMotion(deltaMs, audio);
  combatTickProjectiles(run, deltaMs);
  combatResolveHits(run, audio);
  combatResolvePlayerHits(run, audio);
  combatResolvePickups(run, audio);
  const cleared = foundryWaveCleared(run) && run.phase === 'playing';
  if (cleared) {
    audio.playWaveClear();
    foundryAdvanceWave(run);
  }
  for (const star of run.stars) {
    star.y += star.speed * (deltaMs / 1000);
    const passed = star.y > FOUNDRY_HEIGHT;
    if (passed) {
      star.y = -4;
      star.x = run.rng.next() * FOUNDRY_WIDTH;
    }
  }
}

function drawFrame(timeMs) {
  const scaleX = canvas.width / FOUNDRY_WIDTH;
  const scaleY = canvas.height / FOUNDRY_HEIGHT;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  const shaking = run.shakeMs > 0;
  if (shaking) {
    const power = run.shakePower * (run.shakeMs / 520);
    ctx.translate((Math.random() - 0.5) * power * 2, (Math.random() - 0.5) * power * 2);
  }
  renderBackdrop(ctx, run, timeMs);
  for (const foe of run.foes) {
    renderFoeShape(ctx, foe, timeMs);
  }
  renderTitan(ctx, run, timeMs);
  renderProjectiles(ctx, run);
  renderBlessings(ctx, run, timeMs);
  renderPlayerShip(ctx, run, timeMs);
  renderSparks(ctx, run);
  renderHud(ctx, run);
  renderBanner(ctx, run);
  const flashing = run.flashMs > 0;
  if (flashing) {
    ctx.fillStyle = `rgba(255, 240, 200, ${Math.min(0.35, run.flashMs / 900)})`;
    ctx.fillRect(-20, -20, FOUNDRY_WIDTH + 40, FOUNDRY_HEIGHT + 40);
  }
  const titlePhase = run.phase === 'title';
  if (titlePhase) {
    renderTitleScreen(ctx, run, timeMs);
  }
  const overPhase = run.phase === 'gameover';
  if (overPhase) {
    renderGameOverScreen(ctx, run);
  }
  if (paused) {
    renderPauseVeil(ctx);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function frameLoop(nowMs) {
  const deltaMs = Math.min(50, nowMs - lastFrameAt);
  lastFrameAt = nowMs;
  if (input.consumeMute()) {
    audio.toggleMute();
  }
  const pauseHit = input.consumePause();
  const playingPhase = run.phase === 'playing';
  if (pauseHit && playingPhase) {
    paused = paused === false;
  }
  const titlePhase = run.phase === 'title';
  const overPhase = run.phase === 'gameover';
  const startHit = input.consumeAny();
  if (titlePhase && startHit) {
    audio.unlockOnGesture();
    foundryStartRun(run);
  }
  if (overPhase && startHit) {
    audio.unlockOnGesture();
    foundryStartRun(run);
  }
  const stepping = playingPhase && paused === false && run.stagedHold === false;
  if (stepping) {
    updatePlaying(deltaMs);
  }
  const idleDrift = titlePhase || overPhase;
  if (idleDrift) {
    for (const star of run.stars) {
      star.y += star.speed * (deltaMs / 1000) * 0.4;
      const passed = star.y > FOUNDRY_HEIGHT;
      if (passed) {
        star.y = -4;
      }
    }
  }
  drawFrame(nowMs);
  window.__shotReady = shotReady;
  requestAnimationFrame(frameLoop);
}

// ---- staged screenshot poses: real play states, driven by the same code ----
function stageShotCover() {
  foundryStartRun(run);
  run.stagedHold = true;
  run.wave = 6;
  run.score = 48250;
  run.combo = 24;
  run.bestCombo = 24;
  run.comboTimerMs = 5200;
  run.kills = 96;
  run.bombs = 2;
  run.player.spreadMs = 12000;
  run.player.overdriveMs = 8000;
  run.player.invulnerableMs = 0;
  run.player.x = 640;
  run.player.y = 600;
  const kinds = ['mote', 'wasp', 'hound', 'bat', 'crab', 'serpent', 'mine', 'shard'];
  const hues = { mote: '#ffb347', wasp: '#ff7a1a', hound: '#ff5d8f', bat: '#b388ff', crab: '#8a93a6', serpent: '#3dff9e', mine: '#ff3d00', shard: '#37e6ff' };
  for (let i = 0; i < 18; i += 1) {
    const kind = kinds[i % kinds.length];
    run.foes.push({
      kind, label: kind, x: 80 + (i % 9) * 140 + run.rng.next() * 40, y: 110 + Math.floor(i / 9) * 120 + run.rng.next() * 30,
      vx: 0, vy: 60, radius: 15, hp: 2, maxHp: 2, score: 100, fireMs: 0, fireTimerMs: 0,
      hue: hues[kind], glyph: kind === 'mote' ? 'dot' : kind, ageMs: i * 300, seedPhase: i, drift: 40, splitDone: true,
    });
  }
  for (let i = 0; i < 26; i += 1) {
    run.shots.push({ x: 280 + i * 30, y: 420 + (i % 6) * 28, vx: 0, vy: -640, radius: 5, damage: 1, kind: 'player' });
  }
  for (let i = 0; i < 10; i += 1) {
    run.foeShots.push({ x: 200 + i * 100, y: 230 + (i % 3) * 60, vx: 0, vy: 236, radius: 6, damage: 1, kind: 'foe' });
  }
  combatSpawnSparks(run, 420, 260, '#ff7a1a', 26, 300);
  combatSpawnSparks(run, 860, 200, '#37e6ff', 22, 280);
  combatSpawnSparks(run, 640, 340, '#ffd166', 18, 240);
  run.floaters.push({ x: 640, y: 480, text: '+700', color: '#ffd166', lifeMs: 900, maxLifeMs: 900, size: 18 });
  run.bannerText = '';
  run.waveBannerMs = 0;
  shotReady = true;
}

function stageShotBoss() {
  foundryStartRun(run);
  run.stagedHold = true;
  run.wave = 5;
  run.score = 31800;
  run.combo = 9;
  run.comboTimerMs = 5200;
  run.kills = 58;
  run.bossSpawned = true;
  run.waveSpawned = 24;
  run.waveBudget = 24;
  run.player.x = 640;
  run.player.y = 580;
  run.player.shieldMs = 6000;
  run.player.invulnerableMs = 0;
  const titan = {
    kind: 'titan', label: 'Slag Titan', x: 640, y: 170, vx: 52, vy: 0, radius: 64,
    hp: 88, maxHp: 132, score: 2500, fireMs: 1500, fireTimerMs: 900, hue: '#ff3d00',
    glyph: 'titan', ageMs: 2400, seedPhase: 0, drift: 0, summonTimerMs: 4000, splitDone: true,
  };
  run.titan = titan;
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    run.foeShots.push({ x: 640 + Math.cos(angle) * 90, y: 170 + Math.sin(angle) * 90, vx: Math.cos(angle) * 196, vy: Math.sin(angle) * 196, radius: 7, damage: 1, kind: 'foe' });
  }
  for (let i = 0; i < 10; i += 1) {
    run.shots.push({ x: 520 + i * 26, y: 420 - (i % 3) * 40, vx: 0, vy: -640, radius: 5, damage: 1, kind: 'player' });
  }
  run.foes.push({
    kind: 'wasp', label: 'Cinder Wasp', x: 300, y: 300, vx: 0, vy: 128, radius: 14, hp: 1, maxHp: 1,
    score: 80, fireMs: 2600, fireTimerMs: 1200, hue: '#ff7a1a', glyph: 'wasp', ageMs: 900, seedPhase: 1, drift: 60, splitDone: true,
  });
  run.foes.push({
    kind: 'bat', label: 'Forge Bat', x: 980, y: 280, vx: 0, vy: 152, radius: 15, hp: 1, maxHp: 1,
    score: 100, fireMs: 3200, fireTimerMs: 1500, hue: '#b388ff', glyph: 'bat', ageMs: 600, seedPhase: 2, drift: 70, splitDone: true,
  });
  run.bannerText = 'WAVE 5 — THE SLAG TITAN RISES';
  run.waveBannerMs = 900000;
  shotReady = true;
}

function stageShotTension() {
  foundryStartRun(run);
  run.stagedHold = true;
  run.wave = 8;
  run.score = 87400;
  run.combo = 31;
  run.bestCombo = 31;
  run.comboTimerMs = 5200;
  run.kills = 143;
  run.lives = 1;
  run.bombs = 0;
  run.player.x = 620;
  run.player.y = 590;
  run.player.overdriveMs = 8000;
  run.player.invulnerableMs = 900000;
  const kinds = ['hound', 'serpent', 'wasp', 'shard', 'mine', 'bat'];
  const hues = { hound: '#ff5d8f', serpent: '#3dff9e', wasp: '#ff7a1a', shard: '#37e6ff', mine: '#ff3d00', bat: '#b388ff' };
  for (let i = 0; i < 11; i += 1) {
    const kind = kinds[i % kinds.length];
    run.foes.push({
      kind, label: kind, x: 120 + (i % 6) * 200, y: 120 + Math.floor(i / 6) * 130, vx: 0, vy: 70,
      radius: 15, hp: 2, maxHp: 2, score: 140, fireMs: 2000, fireTimerMs: 800,
      hue: hues[kind], glyph: kind, ageMs: i * 400, seedPhase: i * 1.3, drift: 80, splitDone: true,
    });
  }
  for (let i = 0; i < 14; i += 1) {
    run.foeShots.push({ x: 180 + i * 82, y: 260 + (i % 4) * 55, vx: 0, vy: 236, radius: 6, damage: 1, kind: 'foe' });
  }
  for (let i = 0; i < 6; i += 1) {
    run.shots.push({ x: 560 + i * 24, y: 480 - (i % 2) * 44, vx: 0, vy: -640, radius: 5, damage: 1, kind: 'player' });
  }
  combatSpawnSparks(run, 700, 300, '#ff5d8f', 16, 260);
  run.bannerText = '';
  run.waveBannerMs = 0;
  shotReady = true;
}

function stageShotGameover() {
  foundryStartRun(run);
  run.stagedHold = true;
  run.wave = 7;
  run.score = 61240;
  run.kills = 118;
  run.shotsFired = 940;
  run.shotsHit = 611;
  run.bestCombo = 27;
  run.lives = 0;
  run.player.alive = false;
  foundryEndRun(run);
  shotReady = true;
}

const coverShot = shotMode === 'cover';
const bossShot = shotMode === 'boss';
const tensionShot = shotMode === 'tension';
const overShot = shotMode === 'gameover';
if (coverShot) {
  stageShotCover();
}
if (bossShot) {
  stageShotBoss();
}
if (tensionShot) {
  stageShotTension();
}
if (overShot) {
  stageShotGameover();
}
const stagedShot = coverShot || bossShot || tensionShot || overShot;
if (stagedShot) {
  drawFrame(performance.now());
  window.__shotReady = true;
  window.__foundryRun = run;
  window.__foundryAudio = audio;
  window.__foundryInput = input;
}
window.__foundryRun = run;
window.__foundryAudio = audio;
window.__foundryInput = input;
requestAnimationFrame(frameLoop);
