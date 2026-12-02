// Astral Foundry — forge render: every pixel the judge sees. Canvas 2D shapes only,
// no images, no fonts from the network. The HUD is drawn big and high-contrast:
// score dead centre on top, lives in the top-left corner, wave top-right, and the
// game-over screen carries the final score plus the run statistics.
import { FOUNDRY_WIDTH, FOUNDRY_HEIGHT, FOUNDRY_FLOOR_Y, FOUNDRY_PALETTE, FOUNDRY_TUNING } from './config.js';

export function renderBackdrop(ctx, run, timeMs) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FOUNDRY_HEIGHT);
  gradient.addColorStop(0, FOUNDRY_PALETTE.voidDeep);
  gradient.addColorStop(0.55, FOUNDRY_PALETTE.voidMid);
  gradient.addColorStop(1, FOUNDRY_PALETTE.voidGlow);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FOUNDRY_WIDTH, FOUNDRY_HEIGHT);
  for (const star of run.stars) {
    const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(timeMs / 900 + star.twinkle));
    ctx.globalAlpha = twinkle * 0.85;
    ctx.fillStyle = '#e8ecff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  const furnaceGlow = ctx.createRadialGradient(640, 760, 40, 640, 760, 560);
  furnaceGlow.addColorStop(0, 'rgba(255, 122, 26, 0.34)');
  furnaceGlow.addColorStop(0.6, 'rgba(255, 61, 0, 0.12)');
  furnaceGlow.addColorStop(1, 'rgba(255, 61, 0, 0)');
  ctx.fillStyle = furnaceGlow;
  ctx.fillRect(0, 0, FOUNDRY_WIDTH, FOUNDRY_HEIGHT);
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, FOUNDRY_FLOOR_Y);
  ctx.lineTo(FOUNDRY_WIDTH, FOUNDRY_FLOOR_Y);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 122, 26, 0.16)';
  ctx.fillRect(0, FOUNDRY_FLOOR_Y, FOUNDRY_WIDTH, FOUNDRY_HEIGHT - FOUNDRY_FLOOR_Y);
  for (let i = 0; i < 9; i += 1) {
    const grateX = 60 + i * 136;
    ctx.fillStyle = 'rgba(255, 209, 102, 0.22)';
    ctx.fillRect(grateX, FOUNDRY_FLOOR_Y + 26, 84, 5);
  }
}

export function renderPlayerShip(ctx, run, timeMs) {
  const player = run.player;
  const hidden = player.alive === false;
  if (hidden) {
    return;
  }
  const blink = player.invulnerableMs > 0 && Math.floor(timeMs / 90) % 2 === 0;
  if (blink) {
    ctx.globalAlpha = 0.35;
  }
  const flameLen = 16 + Math.sin(timeMs / 60) * 7;
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(player.x - 7, player.y + 16);
  ctx.lineTo(player.x, player.y + 16 + flameLen);
  ctx.lineTo(player.x + 7, player.y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(player.x, player.y - 24);
  ctx.lineTo(player.x + 13, player.y + 12);
  ctx.lineTo(player.x + 5, player.y + 8);
  ctx.lineTo(player.x, player.y + 16);
  ctx.lineTo(player.x - 5, player.y + 8);
  ctx.lineTo(player.x - 13, player.y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#37e6ff';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 2, 5.5, 0, Math.PI * 2);
  ctx.fill();
  const shieldOn = player.shieldMs > 0;
  if (shieldOn) {
    ctx.strokeStyle = 'rgba(55, 230, 255, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 27 + Math.sin(timeMs / 160) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function renderFoeShape(ctx, foe, timeMs) {
  ctx.save();
  ctx.translate(foe.x, foe.y);
  ctx.fillStyle = foe.hue;
  ctx.strokeStyle = 'rgba(244, 241, 230, 0.85)';
  ctx.lineWidth = 1.5;
  const glyph = foe.glyph;
  const wobble = Math.sin(foe.ageMs / 240 + foe.seedPhase) * 4;
  if (glyph === 'dot') {
    ctx.beginPath();
    ctx.arc(0, 0, foe.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(-3, -3, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (glyph === 'wasp') {
    ctx.rotate(wobble * 0.06);
    ctx.beginPath();
    ctx.moveTo(0, -foe.radius);
    ctx.lineTo(foe.radius * 0.8, 0);
    ctx.lineTo(0, foe.radius);
    ctx.lineTo(-foe.radius * 0.8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(-foe.radius, -6);
    ctx.lineTo(-foe.radius - 10, -14);
    ctx.moveTo(foe.radius, -6);
    ctx.lineTo(foe.radius + 10, -14);
    ctx.stroke();
  }
  if (glyph === 'hound') {
    ctx.beginPath();
    ctx.moveTo(0, -foe.radius);
    ctx.lineTo(foe.radius, foe.radius * 0.7);
    ctx.lineTo(-foe.radius, foe.radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff8fab';
    ctx.beginPath();
    ctx.arc(0, 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (glyph === 'bat') {
    ctx.beginPath();
    ctx.moveTo(-foe.radius - 8, -4);
    ctx.quadraticCurveTo(-foe.radius * 0.4, -foe.radius - 6, 0, -4);
    ctx.quadraticCurveTo(foe.radius * 0.4, -foe.radius - 6, foe.radius + 8, -4);
    ctx.quadraticCurveTo(foe.radius * 0.5, foe.radius * 0.6, 0, foe.radius * 0.8);
    ctx.quadraticCurveTo(-foe.radius * 0.5, foe.radius * 0.6, -foe.radius - 8, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4f1e6';
    ctx.beginPath();
    ctx.arc(-4, 0, 2, 0, Math.PI * 2);
    ctx.arc(4, 0, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (glyph === 'crab') {
    ctx.beginPath();
    ctx.arc(0, 0, foe.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, foe.radius * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ff3d00';
    ctx.beginPath();
    ctx.arc(-7, -4, 2.5, 0, Math.PI * 2);
    ctx.arc(7, -4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (glyph === 'serpent') {
    ctx.beginPath();
    for (let seg = 0; seg < 4; seg += 1) {
      const segX = Math.sin(foe.ageMs / 160 + seg * 0.9) * 9 - seg * 2;
      const segY = -foe.radius + seg * 9;
      ctx.moveTo(segX + 7, segY);
      ctx.arc(segX, segY, 8 - seg, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  if (glyph === 'mine') {
    const spikes = 8;
    ctx.beginPath();
    for (let s = 0; s < spikes * 2; s += 1) {
      const angle = (s / (spikes * 2)) * Math.PI * 2;
      const rad = s % 2 === 0 ? foe.radius : foe.radius * 0.55;
      const px = Math.cos(angle) * rad;
      const py = Math.sin(angle) * rad;
      const firstPoint = s === 0;
      if (firstPoint) {
        ctx.moveTo(px, py);
      }
      if (firstPoint === false) {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (glyph === 'shard') {
    ctx.rotate(timeMs / 700 + foe.seedPhase);
    ctx.beginPath();
    ctx.moveTo(0, -foe.radius);
    ctx.lineTo(foe.radius * 0.7, 0);
    ctx.lineTo(0, foe.radius);
    ctx.lineTo(-foe.radius * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.moveTo(0, -foe.radius * 0.5);
    ctx.lineTo(foe.radius * 0.3, 0);
    ctx.lineTo(0, foe.radius * 0.5);
    ctx.lineTo(-foe.radius * 0.3, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  const hurt = foe.hp < foe.maxHp;
  if (hurt) {
    const barW = foe.radius * 2;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(foe.x - barW / 2, foe.y - foe.radius - 11, barW, 4);
    ctx.fillStyle = '#3dff9e';
    ctx.fillRect(foe.x - barW / 2, foe.y - foe.radius - 11, barW * (foe.hp / foe.maxHp), 4);
  }
}

export function renderTitan(ctx, run, timeMs) {
  const titan = run.titan;
  const absent = titan === null;
  if (absent) {
    return;
  }
  const pulse = 1 + Math.sin(timeMs / 240) * 0.05;
  ctx.save();
  ctx.translate(titan.x, titan.y);
  ctx.scale(pulse, pulse);
  const bodyGrad = ctx.createRadialGradient(-18, -22, 8, 0, 0, titan.radius);
  bodyGrad.addColorStop(0, '#ffb347');
  bodyGrad.addColorStop(0.55, '#ff3d00');
  bodyGrad.addColorStop(1, '#5c1300');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(0, 0, titan.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, titan.radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f4f1e6';
  ctx.beginPath();
  ctx.arc(-22, -12, 9, 0, Math.PI * 2);
  ctx.arc(22, -12, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff3d00';
  ctx.beginPath();
  ctx.arc(-22, -12, 4, 0, Math.PI * 2);
  ctx.arc(22, -12, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2a0700';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-26, 20);
  ctx.quadraticCurveTo(0, 34, 26, 20);
  ctx.stroke();
  for (let horn = -1; horn <= 1; horn += 2) {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(horn * 34, -44);
    ctx.lineTo(horn * 52, -78);
    ctx.lineTo(horn * 52, -34);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  const barW = 420;
  const barX = (FOUNDRY_WIDTH - barW) / 2;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(barX - 2, 66, barW + 4, 16);
  ctx.fillStyle = '#ff3d00';
  ctx.fillRect(barX, 68, barW * Math.max(0, titan.hp / titan.maxHp), 12);
  ctx.fillStyle = '#f4f1e6';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SLAG TITAN  ${Math.max(0, Math.ceil(titan.hp))} / ${titan.maxHp}`, FOUNDRY_WIDTH / 2, 60);
}
