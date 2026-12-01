// VOID HARVEST — everything the eye sees. One job: draw the world onto
// the canvas. It reads state, never changes it, so the same world always
// draws the same picture (the staged screenshots rely on that).
import { ENEMIES, PALETTE, VIEW_H, VIEW_W } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawShip(ctx, x, y, size, color, core, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(size / 14, size / 14);
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(11, 10);
  ctx.lineTo(5, 6);
  ctx.lineTo(0, 11);
  ctx.lineTo(-5, 6);
  ctx.lineTo(-11, 10);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -3, 4, 0, Math.PI * 2);
  ctx.fillStyle = core;
  ctx.fill();
  ctx.restore();
}

function drawGrunt(ctx, e, color) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(Math.sin(e.age * 2 + e.phase) * 0.15);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(13, -8);
  ctx.lineTo(6, -12);
  ctx.lineTo(0, -6);
  ctx.lineTo(-6, -12);
  ctx.lineTo(-13, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-4, 0, 2.4, 0, Math.PI * 2);
  ctx.arc(4, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWeaver(ctx, e, color) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.age * 1.4);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const px = Math.cos(a) * 15;
    const py = Math.sin(a) * 15;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDiver(ctx, e, color) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const angle = e.state === 'dive' ? Math.atan2(e.vy, e.vx) + Math.PI / 2 : 0;
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(12, 8);
  ctx.lineTo(0, 3);
  ctx.lineTo(-12, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(0, -4, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSpinner(ctx, e, color) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.age * 2.4);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -17);
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b1026';
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWarden(ctx, e, color) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.shadowColor = color;
  ctx.shadowBlur = 22;
  // Long spiked star: eight blades around a dark eye.
  ctx.fillStyle = color;
  ctx.beginPath();
  const spikes = 8;
  for (let i = 0; i < spikes * 2; i += 1) {
    const a = (i / (spikes * 2)) * Math.PI * 2 + e.age * 0.25;
    const r = i % 2 === 0 ? 58 : 20;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // A broken rotating ring around the eye.
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 34, e.age * 0.8, e.age * 0.8 + Math.PI * 1.3);
  ctx.stroke();
  ctx.fillStyle = '#1a0512';
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(0, 0, 8 + Math.sin(e.age * 5) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const ENEMY_DRAW = {
  grunt: drawGrunt,
  weaver: drawWeaver,
  diver: drawDiver,
  spinner: drawSpinner,
  warden: drawWarden,
};

const ENEMY_COLOR = {
  grunt: PALETTE.grunt,
  weaver: PALETTE.weaver,
  diver: PALETTE.diver,
  spinner: PALETTE.spinner,
  warden: PALETTE.warden,
};

function drawBackground(ctx, world, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, PALETTE.spaceTop);
  grad.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Nebula washes, soft-edged so the backdrop never reads as flat discs.
  const nebula = (x, y, r, color) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  nebula(240, 170, 210, PALETTE.nebulaA);
  nebula(1020, 420, 250, PALETTE.nebulaB);
  nebula(760, 90, 160, PALETTE.nebulaC);

  for (const s of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(t * 2 + s.twinkle);
    ctx.globalAlpha = tw * (0.35 + s.layer * 0.25);
    ctx.fillStyle = PALETTE.star;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText(`WAVE ${String(world.wave).padStart(2, '0')}`, 24, 18);

  ctx.textAlign = 'center';
  ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hud;
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW_W / 2, 12);
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('SCORE', VIEW_W / 2, 50);

  // Combo meter under the score.
  if (world.multiplier > 1 || world.combo > 0) {
    const w = 130;
    const frac = world.comboTimer > 0 ? world.comboTimer / 4 : 0;
    ctx.fillStyle = 'rgba(255, 211, 77, 0.25)';
    roundRect(ctx, VIEW_W / 2 - w / 2, 70, w, 7, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.shard;
    roundRect(ctx, VIEW_W / 2 - w / 2, 70, w * frac, 7, 3);
    ctx.fill();
    ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.shard;
    ctx.fillText(`COMBO x${world.multiplier}`, VIEW_W / 2, 82);
  }

  // Lives, top right: one little ship per credit left.
  ctx.textAlign = 'right';
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('LIVES', VIEW_W - 24, 18);
  for (let i = 0; i < world.lives; i += 1) {
    drawShip(ctx, VIEW_W - 36 - i * 30, 52, 11, PALETTE.player, PALETTE.playerCore, 0);
  }

  // The Warden's health bar, under the score.
  if (world.boss && world.boss.hp > 0) {
    const w = 420;
    const frac = Math.max(0, world.boss.hp / world.boss.maxHp);
    ctx.textAlign = 'center';
    ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.warden;
    ctx.fillText('THE WARDEN', VIEW_W / 2, 104);
    ctx.fillStyle = 'rgba(255, 61, 110, 0.25)';
    roundRect(ctx, VIEW_W / 2 - w / 2, 124, w, 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.warden;
    roundRect(ctx, VIEW_W / 2 - w / 2, 124, w * frac, 10, 5);
    ctx.fill();
  }
}

function drawBanner(ctx, world) {
  if (world.bannerT <= 0 || !world.banner) return;
  const alpha = Math.min(1, world.bannerT / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.banner;
  ctx.shadowColor = PALETTE.banner;
  ctx.shadowBlur = 18;
  ctx.fillText(world.banner, VIEW_W / 2, VIEW_H / 2 - 90);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(4, 6, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.font = '800 84px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.player;
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 30;
  ctx.fillText('VOID HARVEST', VIEW_W / 2, 218);
  ctx.shadowBlur = 0;
  ctx.font = '600 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hud;
  ctx.fillText('Harvest the shards. Dodge the drift. Survive the Warden.', VIEW_W / 2, 288);
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.shard;
  const blink = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW_W / 2, 372);
  ctx.globalAlpha = 1;
  ctx.font = '600 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('ARROWS / WASD or MOUSE to fly   •   SPACE or CLICK to fire', VIEW_W / 2, 440);
  ctx.fillText('Grab shards to raise your combo — graze bullets for bonus points', VIEW_W / 2, 470);
  ctx.fillText('P pause   •   M mute   •   R restart', VIEW_W / 2, 500);
  if (world.best > 0) {
    ctx.font = '700 19px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.shard;
    ctx.fillText(`BEST  ${String(world.best).padStart(6, '0')}`, VIEW_W / 2, 556);
  }
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(10, 2, 10, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 72px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.danger;
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 26;
  ctx.fillText('SIGNAL LOST', VIEW_W / 2, 200);
  ctx.shadowBlur = 0;
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('GAME OVER', VIEW_W / 2, 262);
  ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hud;
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 330);
  ctx.font = '800 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.shard;
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW_W / 2, 392);
  ctx.font = '600 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hud;
  ctx.fillText(
    `WAVE ${world.wave}  •  ${world.kills} DRIFTERS DOWN  •  ${world.shardsCaught} SHARDS  •  ${world.grazeCount} GRAZES`,
    VIEW_W / 2,
    470,
  );
  if (world.score >= world.best && world.score > 0) {
    ctx.fillStyle = PALETTE.shard;
    ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('NEW BEST!', VIEW_W / 2, 512);
  }
  const blink = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hud;
  ctx.fillText('PRESS ENTER TO FLY AGAIN', VIEW_W / 2, 570);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx, world) {
  ctx.fillStyle = 'rgba(4, 6, 18, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 56px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hud;
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 20);
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('Press P to resume', VIEW_W / 2, VIEW_H / 2 + 34);
}

export function render(ctx, world, t) {
  ctx.save();
  // Screen shake: a small random offset that dies with the trauma value.
  if (world.shake > 0.01) {
    const s = world.shake * 9;
    ctx.translate((Math.random() * 2 - 1) * s, (Math.random() * 2 - 1) * s);
  }
  drawBackground(ctx, world, t);

  // Shards, low and glinting.
  for (const s of world.shards) {
    const pulse = 0.75 + 0.25 * Math.sin(s.phase * 2);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.translate(s.x, s.y);
    ctx.rotate(s.phase * 0.4);
    ctx.fillStyle = PALETTE.shard;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.shardCore;
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Power-ups: a ringed letter in its colour.
  for (const u of world.powerups) {
    const bob = Math.sin(u.phase) * 3;
    ctx.save();
    ctx.translate(u.x, u.y + bob);
    const color = u.kind === 'spread' ? PALETTE.powerSpread : u.kind === 'rapid' ? PALETTE.powerRapid : PALETTE.powerShield;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, u.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(u.kind === 'spread' ? 'S' : u.kind === 'rapid' ? 'R' : 'O', 0, 1);
    ctx.restore();
  }

  // Enemies, flashing white on a fresh hit.
  for (const e of world.enemies) {
    if (e.hp <= 0) continue;
    const color = e.flash > 0 ? '#ffffff' : ENEMY_COLOR[e.kind];
    ENEMY_DRAW[e.kind](ctx, e, color);
  }

  // Enemy orbs.
  for (const o of world.enemyOrbs) {
    ctx.save();
    ctx.shadowColor = PALETTE.enemyBullet;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.enemyBullet;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(o.x, o.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Player bullets: bright streaks.
  ctx.save();
  ctx.shadowColor = PALETTE.bullet;
  ctx.shadowBlur = 8;
  for (const b of world.bullets) {
    ctx.strokeStyle = PALETTE.bullet;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y + 10);
    ctx.lineTo(b.x, b.y - 8);
    ctx.stroke();
  }
  ctx.restore();

  // The player, blinking while invulnerable, ringed while shielded.
  const p = world.player;
  if (p.alive && world.state !== 'title') {
    const blink = world.time < p.invulnUntil && Math.floor(world.time * 14) % 2 === 0;
    if (!blink) {
      ctx.save();
      ctx.shadowColor = PALETTE.player;
      ctx.shadowBlur = 16;
      drawShip(ctx, p.x, p.y, 15, PALETTE.player, PALETTE.playerCore, p.tilt);
      ctx.restore();
      // Engine flame.
      ctx.fillStyle = '#ff9a3d';
      const flame = 10 + Math.sin(t * 22) * 4;
      ctx.beginPath();
      ctx.moveTo(p.x - 5, p.y + 12);
      ctx.lineTo(p.x, p.y + 12 + flame);
      ctx.lineTo(p.x + 5, p.y + 12);
      ctx.closePath();
      ctx.fill();
      if (p.shield) {
        ctx.strokeStyle = PALETTE.powerShield;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 6);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }

  // Particles and floating score popups.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pop of world.popups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;

  // HUD over everything while a run is live or ending.
  if (world.state !== 'title') drawHud(ctx, world);
  drawBanner(ctx, world);

  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'paused') drawPaused(ctx, world);
  if (world.state === 'over') drawGameOver(ctx, world);

  // A quiet footer hint during play.
  if (world.state === 'playing') {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(143, 168, 200, 0.7)';
    ctx.fillText('P pause · M mute', VIEW_W - 14, VIEW_H - 12);
  }
  ctx.restore();
}
