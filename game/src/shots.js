// VOID HARVEST — staged scenes for the screenshots. One job: build a
// fixed, deterministic picture of the game for each shot name, using a
// seeded RNG and a fixed number of simulated steps, so the same seed
// always stages the same frame. The live game never calls this file.
import { makeRng } from './random.js';
import { ENEMIES, VIEW_H, VIEW_W } from './config.js';
import { World } from './world.js';
import { makeBullet, makeEnemy, makeShard, makePowerup, makePopup, burst, aimAt, makeEnemyOrb } from './entities.js';

// A fake input that holds no keys and never fires: staged scenes are posed,
// not played live.
const STILL_INPUT = {
  steer: () => ({ x: 0, y: 0 }),
  firing: false,
  mouse: { x: 0, y: 0, down: false, inside: false },
};

// Run the world a fixed number of 1/60 s steps with scripted steering.
function stepWorld(world, steps, steerFn) {
  const input = {
    steer: steerFn,
    firing: true,
    mouse: { x: 0, y: 0, down: false, inside: false },
  };
  for (let i = 0; i < steps; i += 1) world.update(1 / 60, input);
}

function posePlay(world, rng) {
  world.startGame();
  // Fight through the opening of wave 1 with the ship weaving and firing.
  stepWorld(world, 60, () => ({ x: Math.sin(world.time * 1.6) * 0.7, y: 0 }));
  stepWorld(world, 90, () => ({ x: Math.cos(world.time * 1.2) * 0.5, y: 0.2 }));
  // Pose a full mid-wave furball: every enemy kind on screen at once.
  const posed = [
    makeEnemy('weaver', 300, 170, 1, rng),
    makeEnemy('diver', 900, 150, 1, rng),
    makeEnemy('spinner', 700, 250, 1, rng),
    makeEnemy('grunt', 180, 320, 1, rng),
    makeEnemy('grunt', 1100, 300, 1, rng),
    makeEnemy('weaver', 520, 120, 1, rng),
  ];
  for (const e of posed) {
    e.age = rng.range(0.4, 2.2);
    world.enemies.push(e);
  }
  // A stream of the ship's own fire, mid-flight.
  for (let i = 0; i < 6; i += 1) {
    world.bullets.push(makeBullet(world.player.x - 4 + (i % 2) * 8, world.player.y - 60 - i * 62, 0, -820));
  }
  // Two enemy orbs closing in on the ship.
  world.enemyOrbs.push(makeEnemyOrb(world.player.x - 150, world.player.y - 190, 60, 170));
  world.enemyOrbs.push(makeEnemyOrb(world.player.x + 170, world.player.y - 240, -50, 180));
  // A shower of shards and a fresh kill's particles, posed mid-frame.
  for (let i = 0; i < 7; i += 1) {
    world.shards.push(makeShard(world.player.x + rng.range(-160, 160), world.player.y - rng.range(60, 260), rng));
  }
  world.powerups.push(makePowerup(world.player.x + 120, world.player.y - 150, 'spread'));
  burst(world.particles, world.player.x - 180, world.player.y - 220, '#ff5d8f', 18, 240, rng);
  world.combo = 21;
  world.comboTimer = 3.2;
  world.score = 2840;
  world.banner = '';
  world.bannerT = 0;
}

function poseWarden(world, rng) {
  world.startGame();
  world.wave = 5;
  world.score = 12450;
  world.combo = 33;
  world.comboTimer = 3.6;
  world.player.weapon = 3;
  world.player.shield = true;
  world.player.x = VIEW_W / 2 - 40;
  world.player.y = VIEW_H - 110;
  world.enemies = [];
  world.spawnQueue = [];
  const boss = makeEnemy('warden', VIEW_W / 2, 120, 5, rng);
  boss.hp = Math.floor(boss.maxHp * 0.62);
  boss.age = 2.4;
  world.boss = boss;
  world.enemies.push(boss);
  // A radial burst mid-flight and two escorts closing in.
  const n = ENEMIES.warden.orbsPerBurst;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + 0.6;
    world.enemyOrbs.push(makeEnemyOrb(boss.x, boss.y, Math.cos(a) * 165, Math.sin(a) * 165));
  }
  const e1 = makeEnemy('weaver', 260, 240, 5, rng);
  const e2 = makeEnemy('diver', 1020, 200, 5, rng);
  world.enemies.push(e1, e2);
  for (let i = 0; i < 4; i += 1) world.shards.push(makeShard(420 + i * 60, 420, rng));
  burst(world.particles, boss.x - 60, boss.y + 40, '#ff3d6e', 20, 260, rng);
  world.banner = 'WAVE 05 — THE WARDEN';
  world.bannerT = 1.4;
  // Let the radial burst travel so the ring of orbs reads as mid-flight.
  for (let i = 0; i < 24; i += 1) world.update(1 / 60, STILL_INPUT);
  world.bannerT = 1.4;
  world.time = 5.1;
}

function poseOver(world, rng) {
  world.startGame();
  // Play a short, doomed run, then let the last life go.
  stepWorld(world, 240, () => ({ x: Math.sin(world.time * 2.1) * 0.8, y: 0 }));
  world.score = 12450;
  world.kills = 87;
  world.shardsCaught = 132;
  world.grazeCount = 19;
  world.lives = 1;
  world.player.x = VIEW_W / 2;
  world.player.y = VIEW_H - 90;
  // A fatal orb, placed to arrive this frame.
  const orb = makeEnemyOrb(world.player.x, world.player.y - 90, 0, 320);
  world.enemyOrbs.push(orb);
  world.player.invulnUntil = 0;
  world.update(0.32, STILL_INPUT);
  // The world is now over; freeze the death burst mid-bloom.
  world.state = 'over';
  world.gameOverT = 0.6;
  burst(world.particles, world.player.x, world.player.y, '#37f4d8', 30, 320, rng);
  world.score = 12450;
  world.best = 12450;
  world.wave = 7;
  // Freeze the clock where the "fly again" prompt blinks brightest.
  world.time = 5.1;
}

export function stageShot(name, seed) {
  const rng = makeRng(seed);
  const sfx = { shoot() {}, kill() {}, bigBoom() {}, pickup() {}, graze() {}, hurt() {}, powerup() {}, waveHorn() {}, gameOver() {}, click() {}, enemyShoot() {} };
  const world = new World(rng, sfx);
  if (name === 'start') {
    // Title over a drifting starfield with a few grunts sailing past.
    stepWorld(world, 150, () => ({ x: 0, y: 0 }));
    world.state = 'title';
    // Freeze the clock where the launch prompt blinks brightest.
    world.time = 1.96;
  } else if (name === 'play') {
    posePlay(world, rng);
  } else if (name === 'warden') {
    poseWarden(world, rng);
  } else if (name === 'over') {
    poseOver(world, rng);
  } else {
    throw new Error(`unknown shot: ${name}`);
  }
  return world;
}
