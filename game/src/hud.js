// Astral Foundry — forge HUD and screens: the score bar, the lives corner, the
// wave corner, the blessing timers, the title screen, the pause veil and the game
// over screen with its final score and run statistics.
import { FOUNDRY_WIDTH, FOUNDRY_HEIGHT, FOUNDRY_PALETTE, foundryRankTitle } from './config.js';
import { foundryAccuracy } from './foundry.js';

export function renderHud(ctx, run) {
  ctx.fillStyle = 'rgba(4, 2, 12, 0.62)';
  ctx.fillRect(0, 0, FOUNDRY_WIDTH, 58);
  ctx.fillStyle = FOUNDRY_PALETTE.gold;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${run.score.toLocaleString('en-US')}`, FOUNDRY_WIDTH / 2, 38);
  ctx.fillStyle = FOUNDRY_PALETTE.smoke;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('SCORE', FOUNDRY_WIDTH / 2, 14);
  ctx.textAlign = 'left';
  ctx.fillStyle = FOUNDRY_PALETTE.bone;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('LIVES', 20, 20);
  for (let i = 0; i < 3; i += 1) {
    const lit = i < run.lives;
    ctx.fillStyle = lit ? '#ff5d8f' : 'rgba(154, 163, 178, 0.35)';
    const shipX = 30 + i * 30;
    ctx.beginPath();
    ctx.moveTo(shipX, 28);
    ctx.lineTo(shipX + 9, 44);
    ctx.lineTo(shipX - 9, 44);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = FOUNDRY_PALETTE.bone;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`WAVE ${run.wave}`, FOUNDRY_WIDTH - 20, 20);
  const comboOn = run.combo >= 4;
  if (comboOn) {
    const mult = 1 + Math.floor(run.combo / 4);
    ctx.fillStyle = FOUNDRY_PALETTE.cyan;
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(`COMBO x${run.combo}  (${mult}x SCORE)`, FOUNDRY_WIDTH - 20, 46);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = FOUNDRY_PALETTE.smoke;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`BOMBS ${run.bombs}  [B]`, 20, 56);
  const timers = [];
  const spreadOn = run.player.spreadMs > 0;
  const shieldOn = run.player.shieldMs > 0;
  const magnetOn = run.player.magnetMs > 0;
  const overdriveOn = run.player.overdriveMs > 0;
  if (spreadOn) {
    timers.push(`TRIPLE ${Math.ceil(run.player.spreadMs / 1000)}s`);
  }
  if (shieldOn) {
    timers.push(`AEGIS ${Math.ceil(run.player.shieldMs / 1000)}s`);
  }
  if (magnetOn) {
    timers.push(`MAGNET ${Math.ceil(run.player.magnetMs / 1000)}s`);
  }
  if (overdriveOn) {
    timers.push(`OVERDRIVE ${Math.ceil(run.player.overdriveMs / 1000)}s`);
  }
  const anyTimer = timers.length > 0;
  if (anyTimer) {
    ctx.fillStyle = FOUNDRY_PALETTE.jade;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(timers.join('   '), 170, 56);
  }
}

export function renderProjectiles(ctx, run) {
  for (const shot of run.shots) {
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, shot.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, shot.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const shot of run.foeShots) {
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, shot.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, shot.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function renderBlessings(ctx, run, timeMs) {
  for (const blessing of run.blessings) {
    const bob = Math.sin(timeMs / 220 + blessing.x) * 3;
    ctx.save();
    ctx.translate(blessing.x, blessing.y + bob);
    ctx.fillStyle = blessing.color;
    ctx.beginPath();
    ctx.arc(0, 0, blessing.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 241, 230, 0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#120826';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const mark = blessing.kind === 'spread' ? '3' : blessing.kind === 'shield' ? 'S' : blessing.kind === 'magnet' ? 'M' : blessing.kind === 'overdrive' ? 'O' : 'B';
    ctx.fillText(mark, 0, 1);
    ctx.restore();
    ctx.fillStyle = blessing.color;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(blessing.label, blessing.x, blessing.y + bob + 30);
  }
}

export function renderSparks(ctx, run) {
  for (const spark of run.sparks) {
    const alpha = Math.max(0, spark.lifeMs / spark.maxLifeMs);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = spark.color;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const floater of run.floaters) {
    const alpha = Math.max(0, floater.lifeMs / floater.maxLifeMs);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = floater.color;
    ctx.font = `bold ${floater.size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

export function renderBanner(ctx, run) {
  const showing = run.waveBannerMs > 0 && run.bannerText !== '';
  if (showing === false) {
    return;
  }
  const alpha = Math.min(1, run.waveBannerMs / 500);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = FOUNDRY_PALETTE.gold;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(run.bannerText, FOUNDRY_WIDTH / 2, 150);
  ctx.globalAlpha = 1;
}

export function renderTitleScreen(ctx, run, timeMs) {
  ctx.fillStyle = 'rgba(4, 2, 12, 0.55)';
  ctx.fillRect(0, 0, FOUNDRY_WIDTH, FOUNDRY_HEIGHT);
  const glowPulse = 0.75 + Math.sin(timeMs / 420) * 0.25;
  ctx.globalAlpha = glowPulse;
  ctx.fillStyle = FOUNDRY_PALETTE.ember;
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ASTRAL FOUNDRY', FOUNDRY_WIDTH / 2, 210);
  ctx.globalAlpha = 1;
  ctx.fillStyle = FOUNDRY_PALETTE.gold;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('FORGE YOUR SHIP IN THE HEART OF A DYING STAR', FOUNDRY_WIDTH / 2, 252);
  ctx.fillStyle = FOUNDRY_PALETTE.bone;
  ctx.font = '18px system-ui, sans-serif';
  const lines = [
    'WASD / ARROWS to fly  —  SPACE or CLICK to fire  —  B for crucible bomb',
    '8 enemy kinds rise in waves. The Slag Titan comes every 5th wave.',
    'Catch blessings: TRIPLE FORGE, AEGIS SHIELD, ORE MAGNET, OVERDRIVE, BOMB.',
    'Chain kills to grow your combo multiplier. One hit breaks the chain.',
  ];
  lines.forEach((line, index) => {
    ctx.fillText(line, FOUNDRY_WIDTH / 2, 320 + index * 32);
  });
  const blinkOn = Math.floor(timeMs / 600) % 2 === 0;
  if (blinkOn) {
    ctx.fillStyle = FOUNDRY_PALETTE.cyan;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO IGNITE THE FORGE', FOUNDRY_WIDTH / 2, 520);
  }
  ctx.fillStyle = FOUNDRY_PALETTE.smoke;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('P pause   ·   M mute   ·   an original arcade game, sounds synthesized live', FOUNDRY_WIDTH / 2, 580);
}

export function renderPauseVeil(ctx) {
  ctx.fillStyle = 'rgba(4, 2, 12, 0.6)';
  ctx.fillRect(0, 0, FOUNDRY_WIDTH, FOUNDRY_HEIGHT);
  ctx.fillStyle = FOUNDRY_PALETTE.bone;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED — THE FURNACE WAITS', FOUNDRY_WIDTH / 2, 340);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press P or Escape to keep forging', FOUNDRY_WIDTH / 2, 386);
}

export function renderGameOverScreen(ctx, run) {
  ctx.fillStyle = 'rgba(4, 2, 12, 0.72)';
  ctx.fillRect(0, 0, FOUNDRY_WIDTH, FOUNDRY_HEIGHT);
  ctx.fillStyle = FOUNDRY_PALETTE.rose;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE FORGE GOES DARK', FOUNDRY_WIDTH / 2, 170);
  ctx.fillStyle = FOUNDRY_PALETTE.gold;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', FOUNDRY_WIDTH / 2, 232);
  ctx.fillStyle = FOUNDRY_PALETTE.bone;
  ctx.font = 'bold 62px system-ui, sans-serif';
  ctx.fillText(`${run.score.toLocaleString('en-US')}`, FOUNDRY_WIDTH / 2, 302);
  const stats = [
    `WAVES CLEARED  ${Math.max(0, run.wave - 1)}`,
    `FOES SHATTERED  ${run.kills}`,
    `ACCURACY  ${foundryAccuracy(run)}%`,
    `BEST COMBO  x${run.bestCombo}`,
    `RANK  ${foundryRankTitle(run.wave, run.kills)}`,
  ];
  ctx.font = 'bold 21px system-ui, sans-serif';
  stats.forEach((line, index) => {
    ctx.fillStyle = index % 2 === 0 ? FOUNDRY_PALETTE.bone : FOUNDRY_PALETTE.cyan;
    ctx.fillText(line, FOUNDRY_WIDTH / 2, 362 + index * 36);
  });
  const blinkOn = Math.floor(performance.now() / 600) % 2 === 0;
  if (blinkOn) {
    ctx.fillStyle = FOUNDRY_PALETTE.cyan;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('PRESS SPACE TO FORGE AGAIN', FOUNDRY_WIDTH / 2, 580);
  }
}
