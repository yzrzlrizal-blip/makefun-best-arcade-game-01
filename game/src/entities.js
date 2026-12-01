// VOID HARVEST — the things that fly. One job: create each entity and
// describe how it moves. The world owns the lists and the collisions;
// this file owns shapes, stats and per-kind steering.
import { ENEMIES, PLAYER, VIEW_W, VIEW_H } from './config.js';

export function makePlayer() {
  return {
    x: VIEW_W / 2,
    y: VIEW_H - 90,
    vx: 0,
    vy: 0,
    radius: PLAYER.radius,
    lives: PLAYER.lives,
    weapon: 1, // 1 single, 2 twin, 3 spread
    rapidUntil: 0,
    shield: false,
    invulnUntil: 0,
    fireTimer: 0,
    tilt: 0,
    alive: true,
  };
}

export function makeEnemy(kind, x, y, wave, rng) {
  const stats = ENEMIES[kind];
  const e = {
    kind,
    x,
    y,
    baseX: x,
    hp: stats.hp + (kind === 'warden' ? Math.floor(wave / 2) * 10 : wave >= 6 ? 1 : 0),
    maxHp: stats.hp + (kind === 'warden' ? Math.floor(wave / 2) * 10 : wave >= 6 ? 1 : 0),
    radius: stats.radius,
    score: stats.score,
    speed: stats.speed + wave * 3,
    age: 0,
    phase: rng.range(0, Math.PI * 2),
    state: 'enter',
    stateT: 0,
    fireTimer: rng.range(0.6, stats.fireEvery ?? 2),
    grazed: false,
    flash: 0,
    seed: rng.range(0, 1000),
  };
  return e;
}

export function makeBullet(x, y, vx, vy) {
  return { x, y, vx, vy, radius: PLAYER.bulletRadius, damage: 1 };
}

export function makeEnemyOrb(x, y, vx, vy) {
  return { x, y, vx, vy, radius: 6, grazed: false };
}

export function makeShard(x, y, rng) {
  return {
    x,
    y,
    vx: rng.range(-26, 26),
    vy: rng.range(70, 110),
    radius: 7,
    value: 25,
    phase: rng.range(0, Math.PI * 2),
    collected: false,
  };
}

export function makePowerup(x, y, kind) {
  return { x, y, vy: 62, radius: 13, kind, phase: 0 };
}

export function makeParticle(x, y, vx, vy, life, color, size) {
  return { x, y, vx, vy, life, maxLife: life, color, size };
}

export function burst(particles, x, y, color, count, speed, rng) {
  for (let i = 0; i < count; i += 1) {
    const angle = rng.range(0, Math.PI * 2);
    const v = rng.range(speed * 0.25, speed);
    particles.push(
      makeParticle(x, y, Math.cos(angle) * v, Math.sin(angle) * v, rng.range(0.3, 0.8), color, rng.range(2, 5)),
    );
  }
}

export function makePopup(x, y, text, color) {
  return { x, y, text, color, life: 0.9, maxLife: 0.9 };
}

// Steer one enemy for dt seconds. Returns 'fire' when a spinner/warden
// should loose a shot, 'burst' for a warden radial, or null. The world
// passes itself so divers can aim at the player.
export function steerEnemy(e, dt, world) {
  const stats = ENEMIES[e.kind];
  e.age += dt;
  e.stateT += dt;
  if (e.flash > 0) e.flash -= dt;

  if (e.kind === 'grunt') {
    e.y += e.speed * dt;
    e.x = e.baseX + Math.sin(e.age * stats.swayFreq + e.phase) * stats.swayAmp;
  } else if (e.kind === 'weaver') {
    e.y += e.speed * dt;
    e.x = e.baseX + Math.sin(e.age * stats.swayFreq + e.phase) * stats.swayAmp;
    if (e.x < 24) e.baseX += 48;
    if (e.x > VIEW_W - 24) e.baseX -= 48;
  } else if (e.kind === 'diver') {
    if (e.state === 'enter') {
      e.y += e.speed * dt;
      if (e.stateT > stats.hoverSeconds) {
        e.state = 'aim';
        e.stateT = 0;
      }
    } else if (e.state === 'aim') {
      e.y += e.speed * 0.25 * dt;
      if (e.stateT > 0.45) {
        e.state = 'dive';
        e.stateT = 0;
        const dx = world.player.x - e.x;
        const dy = world.player.y - e.y;
        const len = Math.hypot(dx, dy) || 1;
        e.vx = (dx / len) * stats.diveSpeed;
        e.vy = (dy / len) * stats.diveSpeed;
      }
    } else {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
    }
  } else if (e.kind === 'spinner') {
    e.y += e.speed * dt;
    e.x = e.baseX + Math.sin(e.age * stats.swayFreq + e.phase) * stats.swayAmp;
    e.fireTimer -= dt;
    if (e.fireTimer <= 0 && e.y > 40 && e.y < VIEW_H - 200) {
      e.fireTimer = stats.fireEvery;
      return 'fire';
    }
  } else if (e.kind === 'warden') {
    // The Warden parks near the top and strafes, loosing radial bursts.
    const targetY = 120;
    e.y += (targetY - e.y) * Math.min(1, dt * 2);
    e.x = VIEW_W / 2 + Math.sin(e.age * stats.swayFreq) * stats.swayAmp;
    e.fireTimer -= dt;
    if (e.fireTimer <= 0) {
      e.fireTimer = stats.fireEvery;
      return 'burst';
    }
  }
  return null;
}

// Where an enemy's aimed shot should go: straight at the player.
export function aimAt(e, target, speed) {
  const dx = target.x - e.x;
  const dy = target.y - e.y;
  const len = Math.hypot(dx, dy) || 1;
  return { vx: (dx / len) * speed, vy: (dy / len) * speed };
}
