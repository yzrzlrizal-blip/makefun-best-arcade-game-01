// VOID HARVEST — the game itself. One job: own the state (title,
// playing, paused, over), spawn the waves, move everything, resolve the
// collisions and keep the score. Rendering lives in render.js; this file
// never draws a pixel.
import { ENEMIES, FX, PALETTE, PLAYER, SCORING, VIEW_H, VIEW_W, WAVES } from './config.js';
import {
  aimAt,
  burst,
  makeBullet,
  makeEnemy,
  makeEnemyOrb,
  makePlayer,
  makePopup,
  makePowerup,
  makeShard,
  steerEnemy,
} from './entities.js';

const POWERUP_KINDS = ['spread', 'rapid', 'shield', 'spread', 'rapid'];

export class World {
  constructor(rng, sfx) {
    this.rng = rng;
    this.sfx = sfx;
    this.state = 'title'; // title | playing | paused | over
    this.time = 0;
    this.score = 0;
    this.best = 0;
    this.wave = 0;
    this.lives = PLAYER.lives;
    this.combo = 0;
    this.comboTimer = 0;
    this.grazeCount = 0;
    this.kills = 0;
    this.shardsCaught = 0;
    this.shake = 0;
    this.banner = '';
    this.bannerT = 0;
    this.player = makePlayer();
    this.bullets = [];
    this.enemies = [];
    this.enemyOrbs = [];
    this.shards = [];
    this.powerups = [];
    this.particles = [];
    this.popups = [];
    this.stars = [];
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.waveClearT = 0;
    this.boss = null;
    this.gameOverT = 0;
    this._buildStars();
  }

  get multiplier() {
    return Math.min(1 + Math.floor(this.combo / SCORING.comboSteps), SCORING.comboMax);
  }

  _buildStars() {
    this.stars = [];
    for (let layer = 0; layer < 3; layer += 1) {
      const count = 46 - layer * 12;
      for (let i = 0; i < count; i += 1) {
        this.stars.push({
          x: this.rng.range(0, VIEW_W),
          y: this.rng.range(0, VIEW_H),
          layer,
          size: 0.6 + layer * 0.6,
          twinkle: this.rng.range(0, Math.PI * 2),
        });
      }
    }
  }

  startGame() {
    this.score = 0;
    this.wave = 0;
    this.lives = PLAYER.lives;
    this.combo = 0;
    this.comboTimer = 0;
    this.grazeCount = 0;
    this.kills = 0;
    this.shardsCaught = 0;
    this.bullets = [];
    this.enemies = [];
    this.enemyOrbs = [];
    this.shards = [];
    this.powerups = [];
    this.particles = [];
    this.popups = [];
    this.boss = null;
    this.player = makePlayer();
    this.state = 'playing';
    this.nextWave();
    this.sfx.waveHorn();
  }

  nextWave() {
    this.wave += 1;
    const isBoss = this.wave % WAVES.bossEvery === 0;
    this.banner = isBoss ? `WAVE ${this.wave} — THE WARDEN` : `WAVE ${this.wave}`;
    this.bannerT = 2.2;
    const count = WAVES.baseCount + WAVES.perWave * this.wave;
    this.spawnQueue = [];
    for (let i = 0; i < count; i += 1) this.spawnQueue.push(this._pickKind(isBoss));
    if (isBoss) {
      this.boss = makeEnemy('warden', VIEW_W / 2, -60, this.wave, this.rng);
      this.enemies.push(this.boss);
    }
    this.spawnTimer = 0.6;
    this.waveClearT = 0;
  }

  _pickKind(isBossWave) {
    const w = this.wave;
    const table = [
      ['grunt', 10],
      ['weaver', w >= 2 ? 6 : 0],
      ['diver', w >= 3 ? 5 : 0],
      ['spinner', w >= 4 ? 4 : 0],
    ];
    if (isBossWave) table[0][1] = 6;
    let total = 0;
    for (const [, weight] of table) total += weight;
    let roll = this.rng.range(0, total);
    for (const [kind, weight] of table) {
      roll -= weight;
      if (roll <= 0) return kind;
    }
    return 'grunt';
  }

  _spawnOne() {
    const kind = this.spawnQueue.shift();
    if (!kind) return;
    const margin = 50;
    const x = this.rng.range(margin, VIEW_W - margin);
    this.enemies.push(makeEnemy(kind, x, -30, this.wave, this.rng));
  }

  update(dt, input) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 1.6);
    if (this.bannerT > 0) this.bannerT -= dt;
    this._updateStars(dt);
    this._updateParticles(dt);
    this._updatePopups(dt);

    if (this.state === 'title') {
      // The title screen drifts: a few harmless grunts sail past.
      if (this.enemies.length < 5 && this.rng.chance(dt * 0.7)) {
        this.enemies.push(makeEnemy('grunt', this.rng.range(60, VIEW_W - 60), -30, 1, this.rng));
      }
      for (const e of this.enemies) steerEnemy(e, dt, this);
      this.enemies = this.enemies.filter((e) => e.y < VIEW_H + 40);
      return;
    }
    if (this.state === 'paused' || this.state === 'over') {
      if (this.state === 'over') this.gameOverT += dt;
      return;
    }

    // --- playing ---
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    this._updatePlayer(dt, input);
    this._updateSpawning(dt);
    this._updateEnemies(dt);
    this._updateBullets(dt);
    this._updateOrbs(dt);
    this._updateShards(dt);
    this._updatePowerups(dt);
    this._checkWaveClear(dt);
  }

  _updateStars(dt) {
    for (const s of this.stars) {
      s.y += (6 + s.layer * 14) * dt;
      if (s.y > VIEW_H + 2) {
        s.y = -2;
        s.x = this.rng.range(0, VIEW_W);
      }
    }
  }

  _updateParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 1.8 * dt;
      p.vy *= 1 - 1.8 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.particles.length > FX.maxParticles) {
      this.particles.splice(0, this.particles.length - FX.maxParticles);
    }
  }

  _updatePopups(dt) {
    for (const p of this.popups) {
      p.y -= 34 * dt;
      p.life -= dt;
    }
    this.popups = this.popups.filter((p) => p.life > 0);
  }

  _updatePlayer(dt, input) {
    const p = this.player;
    if (!p.alive) return;
    const steer = input.steer();
    p.vx = steer.x * PLAYER.speed;
    p.vy = steer.y * PLAYER.speed;
    p.x = Math.max(20, Math.min(VIEW_W - 20, p.x + p.vx * dt));
    p.y = Math.max(VIEW_H * 0.42, Math.min(VIEW_H - 28, p.y + p.vy * dt));
    p.tilt = steer.x * 0.35;

    // Mouse steering: the ship eases toward the pointer while it moves.
    if (input.mouse.inside && Math.abs(steer.x) + Math.abs(steer.y) === 0) {
      const dx = input.mouse.x - p.x;
      const dy = input.mouse.y - p.y;
      if (Math.hypot(dx, dy) > 6) {
        p.x += dx * Math.min(1, dt * 9);
        p.y += dy * Math.min(1, dt * 9);
        p.tilt = Math.max(-0.4, Math.min(0.4, dx * 0.002));
      }
    }

    p.fireTimer -= dt;
    const cooldown = this.time < p.rapidUntil ? PLAYER.rapidCooldown : PLAYER.fireCooldown;
    if (input.firing && p.fireTimer <= 0) {
      p.fireTimer = cooldown;
      this._firePlayerBullets();
      this.sfx.shoot();
    }
  }

  _firePlayerBullets() {
    const p = this.player;
    const y = p.y - 18;
    if (p.weapon === 1) {
      this.bullets.push(makeBullet(p.x, y, 0, -PLAYER.bulletSpeed));
    } else if (p.weapon === 2) {
      this.bullets.push(makeBullet(p.x - 9, y, 0, -PLAYER.bulletSpeed));
      this.bullets.push(makeBullet(p.x + 9, y, 0, -PLAYER.bulletSpeed));
    } else {
      this.bullets.push(makeBullet(p.x, y, 0, -PLAYER.bulletSpeed));
      this.bullets.push(makeBullet(p.x - 10, y, -140, -PLAYER.bulletSpeed * 0.94));
      this.bullets.push(makeBullet(p.x + 10, y, 140, -PLAYER.bulletSpeed * 0.94));
    }
  }

  _updateSpawning(dt) {
    if (this.spawnQueue.length === 0) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this._spawnOne();
      const interval = Math.max(
        WAVES.spawnIntervalMin,
        WAVES.spawnIntervalStart - this.wave * WAVES.spawnIntervalStep,
      );
      this.spawnTimer = interval * this.rng.range(0.7, 1.3);
    }
  }

  _updateEnemies(dt) {
    for (const e of this.enemies) {
      const signal = steerEnemy(e, dt, this);
      if (signal === 'fire') {
        const v = aimAt(e, this.player, ENEMIES.spinner.orbSpeed);
        this.enemyOrbs.push(makeEnemyOrb(e.x, e.y + e.radius, v.vx, v.vy));
        this.sfx.enemyShoot();
      } else if (signal === 'burst') {
        const n = ENEMIES.warden.orbsPerBurst;
        for (let i = 0; i < n; i += 1) {
          const a = (i / n) * Math.PI * 2 + e.age * 0.3;
          this.enemyOrbs.push(
            makeEnemyOrb(e.x, e.y, Math.cos(a) * ENEMIES.warden.orbSpeed, Math.sin(a) * ENEMIES.warden.orbSpeed),
          );
        }
        this.sfx.enemyShoot();
      }
    }
    this.enemies = this.enemies.filter((e) => e.y < VIEW_H + 60 && e.x > -80 && e.x < VIEW_W + 80);
    if (this.boss && this.boss.hp <= 0) this.boss = null;
  }

  _updateBullets(dt) {
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    this.bullets = this.bullets.filter((b) => b.y > -20 && b.y < VIEW_H + 20 && b.x > -20 && b.x < VIEW_W + 20);

    // Bullets vs enemies.
    for (const b of this.bullets) {
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        const rr = b.radius + e.radius;
        if (dx * dx + dy * dy < rr * rr) {
          b.y = -9999; // spent
          e.hp -= b.damage;
          e.flash = 0.09;
          if (e.hp <= 0) this._killEnemy(e);
          break;
        }
      }
    }
    this.bullets = this.bullets.filter((b) => b.y > -100);
    // The dead leave the field at once, so the wave-clear check sees them gone.
    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }

  _killEnemy(e) {
    this.kills += 1;
    const gained = e.score * this.multiplier;
    this.score += gained;
    this.popups.push(makePopup(e.x, e.y, `+${gained}`, PALETTE.hud));
    burst(this.particles, e.x, e.y, this._enemyColor(e.kind), e.kind === 'warden' ? 60 : 16, 260, this.rng);
    this.shake = Math.max(this.shake, e.kind === 'warden' ? FX.shakeOnBossDeath : FX.shakeOnKill);
    this.sfx.kill();
    if (e.kind === 'warden') this.sfx.bigBoom();
    // Shards spill out; the Warden rains them.
    const shardCount = e.kind === 'warden' ? 8 : this.rng.int(WAVES.shardDropMin, WAVES.shardDropMax);
    for (let i = 0; i < shardCount; i += 1) {
      this.shards.push(makeShard(e.x + this.rng.range(-14, 14), e.y + this.rng.range(-10, 10), this.rng));
    }
    if (this.rng.chance(WAVES.powerupDropChance)) {
      this.powerups.push(makePowerup(e.x, e.y, this.rng.pick(POWERUP_KINDS)));
    }
  }

  _enemyColor(kind) {
    return {
      grunt: PALETTE.grunt,
      weaver: PALETTE.weaver,
      diver: PALETTE.diver,
      spinner: PALETTE.spinner,
      warden: PALETTE.warden,
    }[kind];
  }

  _updateOrbs(dt) {
    for (const o of this.enemyOrbs) {
      o.x += o.vx * dt;
      o.y += o.vy * dt;
    }
    this.enemyOrbs = this.enemyOrbs.filter((o) => o.y > -20 && o.y < VIEW_H + 20 && o.x > -20 && o.x < VIEW_W + 20);
    this._checkPlayerHits();
  }

  _checkPlayerHits() {
    const p = this.player;
    if (!p.alive || this.time < p.invulnUntil) return;
    // Enemy orbs.
    for (const o of this.enemyOrbs) {
      const dx = o.x - p.x;
      const dy = o.y - p.y;
      const rr = o.radius + p.radius - 4;
      if (dx * dx + dy * dy < rr * rr) {
        o.y = VIEW_H + 999;
        this._hurtPlayer();
        return;
      }
      // Graze: an orb that brushes past without touching pays for nerve.
      if (!o.grazed) {
        const gr = p.radius + PLAYER.grazeRadius;
        if (dx * dx + dy * dy < gr * gr) {
          o.grazed = true;
          this.grazeCount += 1;
          this.score += SCORING.grazeValue;
          this.popups.push(makePopup(p.x + 18, p.y - 22, `GRAZE +${SCORING.grazeValue}`, PALETTE.shard));
          this.sfx.graze();
        }
      }
    }
    // Enemies ramming the ship.
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const rr = e.radius + p.radius - 4;
      if (dx * dx + dy * dy < rr * rr) {
        e.hp = 0;
        this._killEnemy(e);
        this._hurtPlayer();
        return;
      }
      if (!e.grazed) {
        const gr = e.radius + p.radius + PLAYER.grazeRadius;
        if (dx * dx + dy * dy < gr * gr && e.y < p.y) {
          e.grazed = true;
          this.grazeCount += 1;
          this.score += SCORING.grazeValue;
          this.popups.push(makePopup(p.x + 18, p.y - 22, `GRAZE +${SCORING.grazeValue}`, PALETTE.shard));
          this.sfx.graze();
        }
      }
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }

  _hurtPlayer() {
    const p = this.player;
    if (p.shield) {
      p.shield = false;
      p.invulnUntil = this.time + 1.2;
      burst(this.particles, p.x, p.y, PALETTE.powerShield, 22, 300, this.rng);
      this.popups.push(makePopup(p.x, p.y - 30, 'SHIELD DOWN', PALETTE.powerShield));
      this.sfx.hurt();
      return;
    }
    this.lives -= 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.enemyOrbs = [];
    this.shake = Math.max(this.shake, FX.shakeOnHit);
    burst(this.particles, p.x, p.y, PALETTE.player, 40, 340, this.rng);
    burst(this.particles, p.x, p.y, PALETTE.danger, 24, 220, this.rng);
    this.sfx.hurt();
    if (this.lives <= 0) {
      p.alive = false;
      this.state = 'over';
      this.gameOverT = 0;
      this.best = Math.max(this.best, this.score);
      this.sfx.bigBoom();
      this.sfx.gameOver();
    } else {
      p.invulnUntil = this.time + PLAYER.invulnSeconds;
      p.x = VIEW_W / 2;
      p.y = VIEW_H - 90;
    }
  }

  _updateShards(dt) {
    const p = this.player;
    for (const s of this.shards) {
      s.phase += dt * 5;
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      const d = Math.hypot(dx, dy);
      if (p.alive && d < PLAYER.magnetRadius) {
        const pull = 620 * (1 - d / PLAYER.magnetRadius) + 160;
        s.vx += (dx / (d || 1)) * pull * dt * 3;
        s.vy += (dy / (d || 1)) * pull * dt * 3;
      } else {
        s.vy += 26 * dt;
        s.x += Math.sin(s.phase) * 14 * dt;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 1 - 2.2 * dt;
      if (p.alive && d < PLAYER.collectRadius) {
        s.collected = true;
        this.shardsCaught += 1;
        this.combo += SCORING.comboPerShard;
        this.comboTimer = SCORING.comboWindowSeconds;
        const gained = SCORING.shardValue * this.multiplier;
        this.score += gained;
        this.popups.push(makePopup(s.x, s.y - 10, `+${gained}`, PALETTE.shard));
        burst(this.particles, s.x, s.y, PALETTE.shard, 5, 120, this.rng);
        this.sfx.pickup(this.combo);
      }
    }
    this.shards = this.shards.filter((s) => !s.collected && s.y < VIEW_H + 20);
  }

  _updatePowerups(dt) {
    const p = this.player;
    for (const u of this.powerups) {
      u.phase += dt * 4;
      u.y += u.vy * dt;
      if (p.alive && Math.hypot(u.x - p.x, u.y - p.y) < u.radius + p.radius + 6) {
        u.y = VIEW_H + 999;
        this._applyPowerup(u.kind);
      }
    }
    this.powerups = this.powerups.filter((u) => u.y < VIEW_H + 20);
  }

  _applyPowerup(kind) {
    const p = this.player;
    if (kind === 'spread') {
      p.weapon = Math.min(3, p.weapon + 1);
      this.popups.push(makePopup(p.x, p.y - 30, 'SPREAD SHOT!', PALETTE.powerSpread));
    } else if (kind === 'rapid') {
      p.rapidUntil = this.time + PLAYER.rapidSeconds;
      this.popups.push(makePopup(p.x, p.y - 30, 'RAPID FIRE!', PALETTE.powerRapid));
    } else {
      p.shield = true;
      this.popups.push(makePopup(p.x, p.y - 30, 'SHIELD UP!', PALETTE.powerShield));
    }
    this.sfx.powerup();
  }

  _checkWaveClear(dt) {
    if (this.spawnQueue.length > 0 || this.enemies.length > 0) return;
    if (this.state !== 'playing') return;
    if (this.waveClearT === 0) {
      const bonus = SCORING.waveClearBonus * this.wave;
      this.score += bonus;
      this.banner = `WAVE ${this.wave} CLEAR  +${bonus}`;
      this.bannerT = 2.0;
      this.waveClearT = 0.001;
    }
    this.waveClearT += dt;
    if (this.waveClearT > 2.1) {
      this.waveClearT = 0;
      this.nextWave();
      this.sfx.waveHorn();
    }
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
    } else if (this.state === 'paused') {
      this.state = 'playing';
    }
  }
}
