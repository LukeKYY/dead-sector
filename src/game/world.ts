import {
  PLAYER_CFG,
  RARITY_WEIGHT,
  ROOM_MODIFIERS,
  RUN_CFG,
  TILE,
  UPGRADES,
  WEAPONS,
  ZOMBIE_TYPES,
  type RoomModifier,
  type UpgradeDef,
  type ZombieKind,
} from './config';
import { Level, type Room } from './level';
import { Player, Zombie, Bullet, Acid, Pickup, Particle, FloatText, Hazard, type PickupKind } from './entities';
import type { Input } from '../core/input';
import { clamp, damp, dist, rand, TAU } from '../core/math';
import { cardRect, pauseButtonRect, pointInCard, pointInRect } from '../ui/cardLayout';

export type Phase = 'title' | 'play' | 'choice' | 'paused' | 'dead' | 'victory';

/** 自动开火只在这个锥形范围内锁定目标，枪口方向完全由鼠标决定 */
const AIM_TOLERANCE = 0.3;

type RoomState = 'active' | 'cleared';

interface NoiseEvent {
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
}

export interface Bolt {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
}

export class World {
  level: Level;
  player: Player;
  zombies: Zombie[] = [];
  bullets: Bullet[] = [];
  acids: Acid[] = [];
  pickups: Pickup[] = [];
  particles: Particle[] = [];
  texts: FloatText[] = [];
  noises: NoiseEvent[] = [];
  bolts: Bolt[] = [];
  hazards: Hazard[] = [];

  phase: Phase = 'title';
  endReason = '';
  autoFire = true;
  time = 0;
  kills = 0;

  roomIndex = 0;
  roomState: RoomState = 'active';
  waveIndex = 0;
  waveQueue = 0;
  spawnTimer = 0;
  waveGapTimer = 0;
  wavesWoken = false;
  pendingAfterChoice: 'wave' | 'room' = 'wave';

  modifier: RoomModifier | null = null;
  private modifierPool: RoomModifier[] = [];
  zombieSpeedMul = 1;
  zombieHpMul = 1;
  noiseMul = 1;
  lightMul = 1;
  eliteChance = 0;
  dropMul = 1;

  offered: UpgradeDef[] = [];
  upgrades: UpgradeDef[] = [];

  viewW = 1280;
  viewH = 720;
  camX = 0;
  camY = 0;
  shake = 0;
  flash = 0;

  message = '';
  msgTimer = 0;

  constructor() {
    this.level = new Level();
    this.player = new Player(this.level.spawn.x, this.level.spawn.y, WEAPONS.map((w) => w.magSize));
    this.setupRun();
  }

  setViewport(w: number, h: number): void {
    this.viewW = w;
    this.viewH = h;
  }

  get room(): Room | undefined {
    return this.level.rooms[this.roomIndex];
  }

  get remaining(): number {
    return this.zombies.length + this.waveQueue;
  }

  maxMag(index: number): number {
    return Math.round(WEAPONS[index].magSize * this.player.magMul);
  }

  maxAlive(): number {
    return RUN_CFG.maxAlive[Math.min(this.roomIndex, RUN_CFG.maxAlive.length - 1)];
  }

  startRun(): void {
    this.level = new Level();
    this.setupRun();
    this.phase = 'play';
    this.enterRoom();
  }

  private setupRun(): void {
    const p = this.player;
    p.x = this.level.spawn.x;
    p.y = this.level.spawn.y;
    p.vx = 0;
    p.vy = 0;
    p.hp = PLAYER_CFG.maxHp;
    p.maxHp = PLAYER_CFG.maxHp;
    p.infection = 0;
    p.maxInfection = PLAYER_CFG.maxInfection;
    p.weaponIndex = 0;
    p.mags = WEAPONS.map((w) => w.magSize);
    p.reloadTimer = 0;
    p.reloadTotal = 0;
    p.fireCd = 0;
    p.damageMul = 1;
    p.speedMul = 1;
    p.bulletSpeedMul = 1;
    p.rangeMul = 1;
    p.magMul = 1;
    p.reloadMul = 1;
    p.fireRateMul = 1;
    p.spreadMul = 1;
    p.damageTakenMul = 1;
    p.infectionGainMul = 1;
    p.infectionBonusMul = 1;
    p.dashCdMul = 1;
    p.pierce = 0;
    p.lifesteal = 0;
    p.explosive = 0;
    p.arc = 0;
    p.slowHit = 0;
    p.thorns = 0;
    p.dashBlast = 0;
    p.berserk = 0;
    p.scavenger = 0;
    p.hitFlash = 0;
    p.invuln = 0;
    p.dashTimer = 0;
    p.dashCd = 0;

    this.zombies = [];
    this.bullets = [];
    this.acids = [];
    this.pickups = [];
    this.particles = [];
    this.texts = [];
    this.noises = [];
    this.bolts = [];
    this.hazards = [];

    this.time = 0;
    this.kills = 0;
    this.roomIndex = 0;
    this.roomState = 'active';
    this.waveIndex = 0;
    this.waveQueue = 0;
    this.spawnTimer = 0;
    this.waveGapTimer = 0;
    this.wavesWoken = false;
    this.pendingAfterChoice = 'wave';
    this.offered = [];
    this.upgrades = [];
    this.shake = 0;
    this.flash = 0;
    this.endReason = '';
    this.message = '';
    this.msgTimer = 0;

    this.modifier = null;
    this.modifierPool = [...ROOM_MODIFIERS].sort(() => Math.random() - 0.5);
    this.zombieSpeedMul = 1;
    this.zombieHpMul = 1;
    this.noiseMul = 1;
    this.lightMul = 1;
    this.eliteChance = 0;
    this.dropMul = 1;

    this.camX = clamp(p.x - this.viewW / 2, 0, Math.max(0, this.level.pixelWidth - this.viewW));
    this.camY = clamp(p.y - this.viewH / 2, 0, Math.max(0, this.level.pixelHeight - this.viewH));
  }

  update(dt: number, input: Input): void {
    if (this.phase === 'title') {
      this.updateParticles(dt);
      this.updateCamera(dt);
      if (input.justPressed('Space') || input.mouseJustPressed) this.startRun();
      return;
    }

    if (this.phase === 'choice') {
      this.handleChoice(input);
      return;
    }

    if (this.phase === 'paused') {
      this.handlePause(input);
      return;
    }

    if (this.phase !== 'play') {
      this.updateParticles(dt);
      this.flash = Math.max(0, this.flash - dt * 2);
      if (input.justPressed('KeyR') || input.justPressed('Space')) this.startRun();
      return;
    }

    if (input.justPressed('Escape')) {
      this.phase = 'paused';
      return;
    }

    this.time += dt;
    this.msgTimer = Math.max(0, this.msgTimer - dt);
    this.flash = Math.max(0, this.flash - dt * 3);
    this.shake = Math.max(0, this.shake - dt * 55);

    this.updatePlayer(dt, input);
    if (this.phase !== 'play') return;

    this.updateBullets(dt);
    this.updateAcids(dt);
    this.updateZombies(dt);
    this.updateHazards(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);
    this.updateNoises(dt);
    this.updateRoom(dt);
    this.updateCamera(dt);
  }

  private updateRoom(dt: number): void {
    const room = this.room;
    if (!room || this.roomState !== 'active') return;

    if (this.waveQueue > 0) {
      if (this.zombies.length < this.maxAlive()) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnBatch(room);
          this.spawnTimer = RUN_CFG.spawnInterval;
        }
      }
      return;
    }

    if (!this.wavesWoken) {
      this.wavesWoken = true;
      for (const z of this.zombies) {
        if (z.dead || z.alert) continue;
        z.alert = true;
        z.memoryX = this.player.x;
        z.memoryY = this.player.y;
        z.memoryT = 6;
      }
    }

    if (this.zombies.length > 0) return;

    this.waveGapTimer -= dt;
    if (this.waveGapTimer <= 0) this.finishWave();
  }

  private enterRoom(): void {
    const room = this.room;
    if (!room) return;

    this.waveIndex = 0;
    this.level.closeGates(room);
    this.applyModifier();
    this.seedAmbient(room);
    this.startWave(0);
    this.talk(`房间 ${this.roomIndex + 1} / ${this.level.rooms.length} — 封锁`, 1.4);
    this.shake += 6;
    this.flash = Math.min(0.5, this.flash + 0.18);
  }

  private advanceRoom(): void {
    this.roomIndex++;
    this.pickups = [];
    this.hazards = [];
    this.acids = [];
    this.bolts = [];
    this.noises = [];
    this.bullets = [];

    if (this.roomIndex >= this.level.rooms.length) {
      this.phase = 'victory';
      this.endReason = '';
      this.shake = 8;
      return;
    }

    const room = this.room;
    if (room) {
      const p = this.player;
      p.x = room.cx * TILE + TILE / 2;
      p.y = room.cy * TILE + TILE / 2;
      p.vx = 0;
      p.vy = 0;
      p.dashTimer = 0;
      p.invuln = Math.max(p.invuln, 0.6);
      this.camX = clamp(p.x - this.viewW / 2, 0, Math.max(0, this.level.pixelWidth - this.viewW));
      this.camY = clamp(p.y - this.viewH / 2, 0, Math.max(0, this.level.pixelHeight - this.viewH));
    }
    this.enterRoom();
  }

  private startWave(index: number): void {
    this.waveIndex = index;
    this.roomState = 'active';
    this.wavesWoken = false;

    const counts = RUN_CFG.waves[Math.min(this.roomIndex, RUN_CFG.waves.length - 1)];
    let count = counts[Math.min(index, counts.length - 1)];
    if (this.modifier?.id === 'horde') count = Math.round(count * 1.4);

    this.waveQueue = count;
    this.spawnTimer = RUN_CFG.prepTime;
    this.waveGapTimer = RUN_CFG.waveGap;
  }

  private finishWave(): void {
    const lastWave = this.waveIndex + 1 >= RUN_CFG.wavesPerRoom;
    const lastRoom = this.roomIndex >= this.level.rooms.length - 1;

    if (lastWave && lastRoom) {
      this.phase = 'victory';
      this.endReason = '';
      this.shake = 8;
      this.flash = Math.min(0.6, this.flash + 0.25);
      return;
    }

    this.roomState = 'cleared';
    this.pendingAfterChoice = lastWave ? 'room' : 'wave';
    this.talk(lastWave ? '房间清空' : `第 ${this.waveIndex + 1} 波清空`, 1.0);
    this.offerUpgrades();
  }

  private offerUpgrades(): void {
    const pool = [...UPGRADES];
    const picks: UpgradeDef[] = [];
    while (picks.length < 3 && pool.length > 0) {
      const total = pool.reduce((sum, u) => sum + RARITY_WEIGHT[u.rarity], 0);
      let roll = Math.random() * total;
      let index = pool.length - 1;
      for (let i = 0; i < pool.length; i++) {
        roll -= RARITY_WEIGHT[pool[i].rarity];
        if (roll <= 0) {
          index = i;
          break;
        }
      }
      picks.push(pool.splice(index, 1)[0]);
    }
    this.offered = picks;
    this.phase = 'choice';
  }

  private handleChoice(input: Input): void {
    if (input.justPressed('Digit1')) return this.chooseUpgrade(0);
    if (input.justPressed('Digit2')) return this.chooseUpgrade(1);
    if (input.justPressed('Digit3')) return this.chooseUpgrade(2);
    if (!input.mouseJustPressed) return;
    for (let i = 0; i < this.offered.length; i++) {
      const rect = cardRect(i, this.viewW, this.viewH);
      if (pointInCard(input.mouseX, input.mouseY, rect)) {
        this.chooseUpgrade(i);
        return;
      }
    }
  }

  private chooseUpgrade(index: number): void {
    const upgrade = this.offered[index];
    if (!upgrade) return;
    this.applyUpgrade(upgrade);
    this.upgrades.push(upgrade);
    this.offered = [];
    this.phase = 'play';

    if (this.pendingAfterChoice === 'wave') {
      this.startWave(this.waveIndex + 1);
      this.talk(`第 ${this.waveIndex + 1} 波`, 1.0);
    } else {
      this.advanceRoom();
    }
  }

  private handlePause(input: Input): void {
    if (input.justPressed('Escape')) {
      this.phase = 'play';
      return;
    }
    if (!input.mouseJustPressed) return;

    if (pointInRect(input.mouseX, input.mouseY, pauseButtonRect(0, this.viewW, this.viewH))) {
      this.phase = 'play';
      return;
    }
    if (pointInRect(input.mouseX, input.mouseY, pauseButtonRect(1, this.viewW, this.viewH))) {
      this.returnToTitle();
    }
  }

  private returnToTitle(): void {
    this.level = new Level();
    this.setupRun();
    this.phase = 'title';
  }

  private applyUpgrade(upgrade: UpgradeDef): void {
    const p = this.player;
    switch (upgrade.id) {
      case 'damage':
        p.damageMul *= 1.25;
        break;
      case 'firerate':
        p.fireRateMul *= 0.82;
        p.spreadMul *= 0.75;
        break;
      case 'mobility':
        p.speedMul *= 1.12;
        break;
      case 'reload':
        p.reloadMul *= 0.65;
        break;
      case 'magazine':
        p.magMul *= 1.4;
        for (let i = 0; i < p.mags.length; i++) p.mags[i] = Math.min(p.mags[i], this.maxMag(i));
        break;
      case 'pierce':
        p.pierce += 1;
        break;
      case 'velocity':
        p.bulletSpeedMul *= 1.25;
        p.rangeMul *= 1.25;
        break;
      case 'armor':
        p.maxHp += 25;
        p.hp = Math.min(p.maxHp, p.hp + 25);
        p.damageTakenMul *= 0.88;
        break;
      case 'dash':
        p.dashCdMul *= 0.7;
        break;
      case 'purity':
        p.infectionGainMul *= 0.55;
        break;
      case 'scavenger':
        p.scavenger += 0.18;
        break;
      case 'slow':
        p.slowHit += 1;
        break;
      case 'arc':
        p.arc += 2;
        break;
      case 'thorns':
        p.thorns += 30;
        break;
      case 'dashBlast':
        p.dashBlast += 1;
        break;
      case 'explosive':
        p.explosive += 1;
        break;
      case 'berserk':
        p.berserk += 1;
        break;
      case 'infectionCap':
        p.maxInfection += 40;
        p.infectionBonusMul *= 1.4;
        break;
      case 'lifesteal':
        p.lifesteal += 3;
        break;
    }
  }

  private updatePlayer(dt: number, input: Input): void {
    const p = this.player;

    p.fireCd = Math.max(0, p.fireCd - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt * 4);
    p.invuln = Math.max(0, p.invuln - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.infection = Math.max(0, p.infection - PLAYER_CFG.infectionDecay * dt);

    let mx = 0;
    let my = 0;
    if (input.isDown('KeyW') || input.isDown('ArrowUp')) my -= 1;
    if (input.isDown('KeyS') || input.isDown('ArrowDown')) my += 1;
    if (input.isDown('KeyA') || input.isDown('ArrowLeft')) mx -= 1;
    if (input.isDown('KeyD') || input.isDown('ArrowRight')) mx += 1;
    const len = Math.hypot(mx, my);
    if (len > 0) {
      mx /= len;
      my /= len;
    }

    if (input.justPressed('KeyF')) {
      this.autoFire = !this.autoFire;
      this.talk(this.autoFire ? '自动开火：开' : '自动开火：关', 1.2);
    }

    if ((input.justPressed('ShiftLeft') || input.justPressed('ShiftRight') || input.justPressed('Space')) && p.dashCd <= 0) {
      let dx = mx;
      let dy = my;
      if (dx === 0 && dy === 0) {
        dx = Math.cos(p.aim);
        dy = Math.sin(p.aim);
      }
      p.dashTimer = PLAYER_CFG.dashTime;
      p.dashCd = PLAYER_CFG.dashCd * p.dashCdMul;
      p.dashDirX = dx;
      p.dashDirY = dy;
      p.invuln = Math.max(p.invuln, PLAYER_CFG.dashInvuln);
      this.particles.push(new Particle(p.x, p.y, 0, 0, 0.3, 46, '#79f6ff', 'ring', 0));

      if (p.dashBlast > 0) {
        this.blast(p.x, p.y, 86 + p.dashBlast * 16, 18 * p.dashBlast, 300, '#79f6ff');
        this.shake += 5;
      }
    }

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = p.dashDirX * PLAYER_CFG.dashSpeed;
      p.vy = p.dashDirY * PLAYER_CFG.dashSpeed;
      this.particles.push(new Particle(p.x, p.y, 0, 0, 0.24, 10, '#3ad4ff', 'smoke', 0));
    } else {
      const speed = PLAYER_CFG.speed * p.speedMul * (1 + (p.infection / p.maxInfection) * 0.25);
      p.vx = damp(p.vx, mx * speed, 0.0001, dt);
      p.vy = damp(p.vy, my * speed, 0.0001, dt);
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const fixed = this.level.collideCircle(p.x, p.y, p.radius);
    p.x = fixed.x;
    p.y = fixed.y;

    if (len > 0) {
      p.stepPhase += dt * 9;
      if (p.stepPhase > TAU) {
        p.stepPhase -= TAU;
        this.particles.push(new Particle(p.x + rand(-4, 4), p.y + rand(-4, 4), rand(-12, 12), rand(-12, 12), 0.4, 3, '#1d3a44', 'smoke', 3));
      }
    }

    if (input.justPressed('Digit1')) this.switchWeapon(0);
    if (input.justPressed('Digit2')) this.switchWeapon(1);
    if (input.justPressed('Digit3')) this.switchWeapon(2);

    if (p.reloadTimer > 0) {
      p.reloadTimer -= dt;
      if (p.reloadTimer <= 0) {
        p.reloadTimer = 0;
        p.mags[p.weaponIndex] = this.maxMag(p.weaponIndex);
      }
    }

    if (input.justPressed('KeyR')) this.startReload();

    const weapon = WEAPONS[p.weaponIndex];
    if (input.mouseMoved) p.aim = Math.atan2(input.mouseY + this.camY - p.y, input.mouseX + this.camX - p.x);

    const canShoot = p.reloadTimer <= 0 && p.fireCd <= 0;
    const locked = this.autoFire && this.findTarget(weapon.range * p.rangeMul, p.aim, AIM_TOLERANCE) !== null;

    if (canShoot && (input.mouseDown || locked)) {
      if (p.mags[p.weaponIndex] <= 0) this.startReload();
      else this.shoot();
    } else if (canShoot && this.autoFire && !input.mouseDown && p.mags[p.weaponIndex] <= 0) {
      this.startReload();
    }
  }

  /** 自动开火只在准星锥形范围内找目标，射击方向始终是鼠标方向 */
  private findTarget(maxRange: number, aim: number, tolerance: number): Zombie | null {
    const p = this.player;
    let best: Zombie | null = null;
    let bestDist = maxRange;
    for (const z of this.zombies) {
      if (z.dead) continue;
      const d = dist(p.x, p.y, z.x, z.y);
      if (d >= bestDist) continue;
      const angle = Math.atan2(z.y - p.y, z.x - p.x);
      let diff = Math.abs(angle - aim);
      if (diff > Math.PI) diff = TAU - diff;
      if (diff > tolerance) continue;
      if (!this.level.hasLineOfSight(p.x, p.y, z.x, z.y)) continue;
      bestDist = d;
      best = z;
    }
    return best;
  }

  private switchWeapon(index: number): void {
    const p = this.player;
    if (p.weaponIndex === index) return;
    p.weaponIndex = index;
    p.reloadTimer = 0;
    p.reloadTotal = 0;
    p.fireCd = Math.max(p.fireCd, 0.18);
  }

  private startReload(): void {
    const p = this.player;
    if (p.reloadTimer > 0) return;
    if (p.mags[p.weaponIndex] >= this.maxMag(p.weaponIndex)) return;
    const time = WEAPONS[p.weaponIndex].reloadTime * p.reloadMul;
    p.reloadTimer = time;
    p.reloadTotal = time;
  }

  private shoot(): void {
    const p = this.player;
    const weapon = WEAPONS[p.weaponIndex];
    const angle = p.aim;
    const muzzleX = p.x + Math.cos(angle) * (p.radius + 10);
    const muzzleY = p.y + Math.sin(angle) * (p.radius + 10);

    const infectionRatio = p.infection / p.maxInfection;
    let damage = weapon.damage * p.damageMul * (1 + infectionRatio * 0.8 * p.infectionBonusMul);
    if (p.berserk > 0 && p.hp / p.maxHp <= 0.4) damage *= 1.6;

    const bulletSpeed = weapon.bulletSpeed * p.bulletSpeedMul;
    const life = (weapon.range * p.rangeMul) / bulletSpeed;
    const spread = weapon.spread * p.spreadMul;
    const pierce = weapon.pierce + p.pierce;

    for (let i = 0; i < weapon.pellets; i++) {
      const offset =
        weapon.pellets > 1 ? (i / (weapon.pellets - 1) - 0.5) * spread * 2 + rand(-0.035, 0.035) : rand(-spread, spread);
      const a = angle + offset;
      const speed = bulletSpeed * rand(0.94, 1.06);
      this.bullets.push(new Bullet(muzzleX, muzzleY, Math.cos(a) * speed, Math.sin(a) * speed, damage, life, weapon.knockback, weapon.color, pierce));
    }

    for (let i = 0; i < 6; i++) {
      const a = angle + rand(-0.5, 0.5);
      this.particles.push(
        new Particle(muzzleX, muzzleY, Math.cos(a) * rand(80, 320), Math.sin(a) * rand(80, 320), rand(0.08, 0.2), rand(1.5, 3.5), weapon.color, 'spark', 8),
      );
    }

    p.mags[p.weaponIndex] -= 1;
    p.fireCd = weapon.fireInterval * p.fireRateMul;
    p.vx -= Math.cos(angle) * weapon.knockback * 0.45;
    p.vy -= Math.sin(angle) * weapon.knockback * 0.45;
    this.shake += weapon.shake;
    this.flash = Math.min(0.35, this.flash + weapon.shake * 0.012);
    this.addNoise(muzzleX, muzzleY, weapon.noiseRadius * this.noiseMul);
  }

  private addNoise(x: number, y: number, r: number): void {
    this.noises.push({ x, y, r, life: 0.9, maxLife: 0.9 });
    if (this.noises.length > 14) this.noises.shift();
  }

  private updateBullets(dt: number): void {
    for (const b of this.bullets) {
      b.life -= dt;
      if (b.life <= 0) {
        b.dead = true;
        continue;
      }
      const travel = Math.hypot(b.vx, b.vy) * dt;
      const steps = Math.max(1, Math.ceil(travel / 9));
      for (let s = 0; s < steps && !b.dead; s++) {
        b.x += (b.vx * dt) / steps;
        b.y += (b.vy * dt) / steps;

        if (this.level.isSolidAt(b.x, b.y)) {
          b.dead = true;
          this.spawnSparks(b.x, b.y, b.color, 4);
          break;
        }

        for (const z of this.zombies) {
          if (z.dead || b.pierced.includes(z)) continue;
          if (dist(b.x, b.y, z.x, z.y) < z.radius + 2) {
            this.hitZombie(z, b);
            b.pierced.push(z);
            if (b.pierced.length > b.pierce) b.dead = true;
            break;
          }
        }
      }
    }
    this.bullets = this.bullets.filter((b) => !b.dead && b.life > 0);
  }

  private hitZombie(z: Zombie, b: Bullet): void {
    z.hp -= b.damage;
    z.hitFlash = 0.14;
    const a = Math.atan2(b.vy, b.vx);
    const k = b.knockback * (1 - z.def.knockResist);
    z.vx += Math.cos(a) * k;
    z.vy += Math.sin(a) * k;
    if (this.player.slowHit > 0) z.slowT = Math.max(z.slowT, 1.5);
    this.spawnSparks(b.x, b.y, z.def.color, 5);
    this.spawnBlood(b.x, b.y, 3, z.def.color);
    if (z.hp <= 0) this.killZombie(z);

    if (this.player.arc > 0) this.arcZap(z, b.damage * 0.3);
    if (this.player.explosive > 0) {
      this.blast(b.x, b.y, 58 + this.player.explosive * 10, b.damage * 0.5, 90, '#ffb347', z);
    }
  }

  private arcZap(from: Zombie, damage: number): void {
    const targets = this.zombies
      .filter((o) => o !== from && !o.dead && dist(o.x, o.y, from.x, from.y) < 210)
      .sort((a, b) => dist(a.x, a.y, from.x, from.y) - dist(b.x, b.y, from.x, from.y))
      .slice(0, Math.max(1, Math.round(this.player.arc)));

    for (const t of targets) {
      this.bolts.push({ x1: from.x, y1: from.y, x2: t.x, y2: t.y, life: 0.14, maxLife: 0.14 });
      t.hp -= damage;
      t.hitFlash = 0.14;
      if (t.hp <= 0) this.killZombie(t);
    }
  }

  private blast(x: number, y: number, radius: number, damage: number, knock: number, color: string, exclude?: Zombie): void {
    this.particles.push(new Particle(x, y, 0, 0, 0.32, radius * 0.8, color, 'ring', 0));
    for (let i = 0; i < 8; i++) {
      const a = rand(0, TAU);
      const sp = rand(60, 240);
      this.particles.push(new Particle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.15, 0.3), rand(2, 4), color, 'spark', 6));
    }

    for (const z of this.zombies) {
      if (z.dead || z === exclude) continue;
      const d = dist(x, y, z.x, z.y);
      if (d > radius + z.radius) continue;
      const falloff = 1 - d / (radius + z.radius);
      z.hp -= damage * falloff;
      z.hitFlash = 0.16;
      const a = Math.atan2(z.y - y, z.x - x);
      const k = knock * (1 - z.def.knockResist);
      z.vx += Math.cos(a) * k;
      z.vy += Math.sin(a) * k;
      if (z.hp <= 0) this.killZombie(z);
    }
  }

  private killZombie(z: Zombie): void {
    if (z.dead) return;
    z.dead = true;
    this.kills++;
    this.spawnBlood(z.x, z.y, 12, z.def.color);
    this.particles.push(new Particle(z.x, z.y, 0, 0, 0.45, z.radius * 1.4, z.def.color, 'ring', 0));

    const p = this.player;
    if (p.lifesteal > 0) p.hp = Math.min(p.maxHp, p.hp + p.lifesteal);

    const cap = p.maxInfection * PLAYER_CFG.infectionKillCap;
    if (p.infection < cap) p.infection = Math.min(cap, p.infection + PLAYER_CFG.infectionPerKill);

    if (z.kind === 'bloater') this.explode(z.x, z.y, 150, 22, 20);

    const chance = Math.min(0.6, 0.12 * this.dropMul + p.scavenger);
    if (z.elite) {
      const kind: PickupKind = p.infection > p.maxInfection * 0.5 ? 'purifier' : 'medkit';
      this.pickups.push(new Pickup(z.x, z.y, kind));
      this.texts.push(new FloatText(z.x, z.y - 26, '精英击破', '#ffd166', 13));
      this.shake += 5;
    } else if (Math.random() < chance) {
      const pool: PickupKind[] = ['medkit', 'purifier', 'damage', 'speed'];
      this.pickups.push(new Pickup(z.x, z.y, pool[Math.floor(Math.random() * pool.length)]));
    }
  }

  private explode(x: number, y: number, radius: number, damage: number, infection: number): void {
    this.particles.push(new Particle(x, y, 0, 0, 0.5, radius, '#ff9b3d', 'ring', 0));
    for (let i = 0; i < 22; i++) {
      const a = rand(0, TAU);
      const sp = rand(60, 380);
      this.particles.push(new Particle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.25, 0.6), rand(2, 5), '#ffb347', 'spark', 5));
    }
    this.shake += 16;
    this.flash = Math.min(0.8, this.flash + 0.4);

    const pd = dist(x, y, this.player.x, this.player.y);
    if (pd < radius) {
      const f = 1 - pd / radius;
      this.damagePlayer(damage * f, infection * f, x, y);
    }

    const victims = [...this.zombies];
    for (const z of victims) {
      if (z.dead) continue;
      const d = dist(x, y, z.x, z.y);
      if (d >= radius) continue;
      z.hp -= damage * 1.6 * (1 - d / radius);
      z.hitFlash = 0.2;
      if (z.hp <= 0) this.killZombie(z);
    }
  }

  private damagePlayer(amount: number, infection: number, fromX: number, fromY: number): void {
    const p = this.player;
    if (p.invuln > 0 || this.phase !== 'play') return;
    const real = amount * p.damageTakenMul;
    p.hp -= real;
    p.infection = Math.min(p.maxInfection, p.infection + infection * p.infectionGainMul);
    p.invuln = PLAYER_CFG.invulnTime;
    p.hitFlash = 1;
    this.flash = Math.min(1, this.flash + real / 55);
    this.shake += 9;

    const a = Math.atan2(p.y - fromY, p.x - fromX);
    p.vx += Math.cos(a) * 190;
    p.vy += Math.sin(a) * 190;
    this.spawnBlood(p.x, p.y, 8, '#ff4d6d');
    this.texts.push(new FloatText(p.x, p.y - 22, `-${Math.round(real)}`, '#ff6b81', 15));

    if (p.hp <= 0) {
      p.hp = 0;
      this.endRun('dead', '你被撕碎了。');
    } else if (p.infection >= p.maxInfection) {
      this.endRun('dead', '感染达到临界 — 你变异了。');
    }
  }

  private updateZombies(dt: number): void {
    const p = this.player;

    for (const z of this.zombies) {
      if (z.dead) continue;
      const def = z.def;
      z.attackCd = Math.max(0, z.attackCd - dt);
      z.hitFlash = Math.max(0, z.hitFlash - dt * 5);
      z.slowT = Math.max(0, z.slowT - dt);
      z.bob += dt * (2 + def.speed * 0.02);

      const dp = dist(z.x, z.y, p.x, p.y);

      if (z.kind === 'bloater' && dp < z.radius + p.radius + 6) {
        this.killZombie(z);
        continue;
      }

      const sees = dp < def.sight && this.level.hasLineOfSight(z.x, z.y, p.x, p.y);
      if (sees) {
        z.alert = true;
        z.memoryX = p.x;
        z.memoryY = p.y;
        z.memoryT = 4;
      } else {
        if (!z.alert) {
          for (const n of this.noises) {
            if (dist(z.x, z.y, n.x, n.y) < n.r) {
              z.alert = true;
              z.memoryX = n.x;
              z.memoryY = n.y;
              z.memoryT = 3;
              break;
            }
          }
        }
        z.memoryT -= dt;
        if (z.memoryT <= 0) z.alert = false;
      }

      let moveX = 0;
      let moveY = 0;
      let speed = 0;

      if (z.windup > 0) {
        z.windup -= dt;
        if (z.windup <= 0) {
          const reach = def.attackRange + p.radius + 8;
          if (dist(z.x, z.y, p.x, p.y) <= reach) {
            const vulnerable = p.invuln <= 0 && this.phase === 'play';
            this.damagePlayer(def.damage, def.infection, z.x, z.y);
            if (vulnerable && p.thorns > 0) {
              z.hp -= p.thorns;
              z.hitFlash = 0.16;
              this.spawnSparks(z.x, z.y, '#ffd166', 4);
              if (z.hp <= 0) this.killZombie(z);
            }
          }
          this.particles.push(new Particle(z.x, z.y, 0, 0, 0.24, z.radius * 1.8, def.color, 'ring', 0));
        }
      } else {
        let targetX: number;
        let targetY: number;
        if (z.alert) {
          targetX = z.memoryX;
          targetY = z.memoryY;
        } else {
          z.wanderT -= dt;
          if (z.wanderT <= 0) {
            z.wanderT = rand(1.6, 3.8);
            const a =
              Math.random() < 0.6 ? Math.atan2(p.y - z.y, p.x - z.x) + rand(-0.7, 0.7) : rand(0, TAU);
            const r = rand(120, 280);
            z.wanderX = z.x + Math.cos(a) * r;
            z.wanderY = z.y + Math.sin(a) * r;
          }
          targetX = z.wanderX;
          targetY = z.wanderY;
        }

        let dirX = targetX - z.x;
        let dirY = targetY - z.y;
        const dirLen = Math.hypot(dirX, dirY) || 1;
        dirX /= dirLen;
        dirY /= dirLen;

        const slow = z.slowT > 0 ? 0.6 : 1;

        if (def.ranged && sees) {
          if (dp < 210) {
            dirX = -dirX;
            dirY = -dirY;
          } else if (dp < 300) {
            dirX = 0;
            dirY = 0;
          }
          speed = def.speed * this.zombieSpeedMul * slow;
          if (z.attackCd <= 0 && dp < def.attackRange) {
            const a = Math.atan2(p.y - z.y, p.x - z.x);
            this.acids.push(new Acid(z.x + Math.cos(a) * 16, z.y + Math.sin(a) * 16, Math.cos(a) * 300, Math.sin(a) * 300));
            z.attackCd = def.attackCd;
            this.spawnSparks(z.x + Math.cos(a) * 16, z.y + Math.sin(a) * 16, def.color, 4);
          }
        } else if (!def.ranged && dp < def.attackRange + p.radius) {
          speed = 0;
          if (z.attackCd <= 0) {
            z.windup = def.windup;
            z.attackCd = def.attackCd + def.windup;
          }
        } else {
          speed = def.speed * this.zombieSpeedMul * slow * (z.alert ? 1 : 0.5);
        }

        moveX = dirX * speed;
        moveY = dirY * speed;
      }

      let sepX = 0;
      let sepY = 0;
      for (const other of this.zombies) {
        if (other === z || other.dead) continue;
        const dx = z.x - other.x;
        const dy = z.y - other.y;
        const minDist = z.radius + other.radius;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0.001 && d2 < minDist * minDist) {
          const d = Math.sqrt(d2);
          sepX += (dx / d) * (minDist - d) * 0.6;
          sepY += (dy / d) * (minDist - d) * 0.6;
        }
      }

      z.vx = damp(z.vx, moveX + sepX * 6, 0.0001, dt);
      z.vy = damp(z.vy, moveY + sepY * 6, 0.0001, dt);
      z.x += z.vx * dt;
      z.y += z.vy * dt;

      const fixed = this.level.collideCircle(z.x, z.y, z.radius);
      z.x = fixed.x;
      z.y = fixed.y;
    }

    this.zombies = this.zombies.filter((z) => !z.dead);
  }

  private updateAcids(dt: number): void {
    const p = this.player;
    for (const a of this.acids) {
      a.life -= dt;
      a.spin += dt * 8;
      if (a.life <= 0) {
        a.dead = true;
        continue;
      }
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      if (this.level.isSolidAt(a.x, a.y)) {
        a.dead = true;
        this.spawnSparks(a.x, a.y, '#b28bff', 5);
        continue;
      }
      if (dist(a.x, a.y, p.x, p.y) < p.radius + 7) {
        a.dead = true;
        this.damagePlayer(7, 9, a.x, a.y);
        this.spawnSparks(a.x, a.y, '#b28bff', 6);
      }
    }
    this.acids = this.acids.filter((a) => !a.dead);
  }

  private updateHazards(dt: number): void {
    if (this.hazards.length === 0) return;
    const p = this.player;
    for (const h of this.hazards) {
      h.pulse += dt * 2.2;
      if (dist(h.x, h.y, p.x, p.y) > h.r * 0.82) continue;
      p.infection = Math.min(p.maxInfection * 0.995, p.infection + 15 * p.infectionGainMul * dt);
    }
  }

  private updatePickups(dt: number): void {
    const p = this.player;
    for (const item of this.pickups) {
      item.life -= dt;
      item.bob += dt * 3;
      if (item.life <= 0) continue;
      if (dist(item.x, item.y, p.x, p.y) > PLAYER_CFG.pickupRadius) continue;

      item.life = 0;
      switch (item.kind) {
        case 'medkit':
          p.hp = Math.min(p.maxHp, p.hp + 26);
          this.texts.push(new FloatText(p.x, p.y - 24, '+26 HP', '#5eff9b', 14));
          break;
        case 'purifier':
          p.infection = Math.max(0, p.infection - 34);
          this.texts.push(new FloatText(p.x, p.y - 24, '-34 感染', '#79f6ff', 14));
          break;
        case 'damage':
          p.damageMul = Math.min(3, p.damageMul + 0.12);
          this.texts.push(new FloatText(p.x, p.y - 24, '伤害 +12%', '#ff6bd6', 14));
          break;
        case 'speed':
          p.speedMul = Math.min(1.6, p.speedMul + 0.07);
          this.texts.push(new FloatText(p.x, p.y - 24, '移速 +7%', '#b6ff5c', 14));
          break;
      }
      this.spawnSparks(item.x, item.y, '#ffffff', 6);
    }
    this.pickups = this.pickups.filter((item) => item.life > 0);
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      const damping = Math.exp(-pt.drag * dt);
      pt.vx *= damping;
      pt.vy *= damping;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    if (this.particles.length > 700) this.particles.splice(0, this.particles.length - 700);

    for (const t of this.texts) {
      t.life -= dt;
      t.y -= dt * 26;
    }
    this.texts = this.texts.filter((t) => t.life > 0);

    for (const b of this.bolts) b.life -= dt;
    this.bolts = this.bolts.filter((b) => b.life > 0);
  }

  private updateNoises(dt: number): void {
    for (const n of this.noises) n.life -= dt;
    this.noises = this.noises.filter((n) => n.life > 0);
  }

  private spawnBatch(room: Room): void {
    const batch = RUN_CFG.spawnBatch[Math.min(this.roomIndex, RUN_CFG.spawnBatch.length - 1)];
    const n = Math.max(1, Math.min(batch, this.waveQueue, this.maxAlive() - this.zombies.length));
    for (let i = 0; i < n; i++) this.spawnZombie(room, true);
    this.waveQueue -= n;
  }

  private spawnZombie(room: Room, alerted: boolean): void {
    const kind = this.pickKind();
    const point = this.spawnPoint(room);
    const z = new Zombie(kind, ZOMBIE_TYPES[kind], point.x, point.y);

    if (alerted) {
      z.alert = true;
      z.memoryX = this.player.x;
      z.memoryY = this.player.y;
      z.memoryT = 6;
    }
    if (this.zombieHpMul !== 1) z.hp = Math.max(1, Math.round(z.hp * this.zombieHpMul));
    if (alerted && this.eliteChance > 0 && kind !== 'bloater' && Math.random() < this.eliteChance) this.makeElite(z);

    this.zombies.push(z);
    this.particles.push(new Particle(z.x, z.y, 0, 0, 0.5, z.radius * 2.2, z.def.color, 'ring', 0));
  }

  private makeElite(z: Zombie): void {
    z.elite = true;
    z.radius *= 1.45;
    z.hp = Math.round(z.hp * 3.4);
    z.def = {
      ...z.def,
      damage: Math.round(z.def.damage * 1.35),
      infection: Math.round(z.def.infection * 1.6),
      speed: z.def.speed * 0.9,
    };
  }

  /** 从玩家周围环形方位刷出，形成合围而不是远处零散点 */
  private spawnPoint(room: Room): { x: number; y: number } {
    const rect = this.level.roomRect(room);
    for (let i = 0; i < 26; i++) {
      const a = rand(0, TAU);
      const r = rand(300, 520);
      const x = this.player.x + Math.cos(a) * r;
      const y = this.player.y + Math.sin(a) * r;
      if (x < rect.x + 26 || x > rect.x + rect.w - 26 || y < rect.y + 26 || y > rect.y + rect.h - 26) continue;
      if (this.level.isSolidAt(x, y)) continue;
      return { x, y };
    }
    return this.level.randomPointInRoom(room, 1);
  }

  private seedAmbient(room: Room): void {
    const counts = RUN_CFG.waves[Math.min(this.roomIndex, RUN_CFG.waves.length - 1)];
    let n = Math.round(counts[0] * RUN_CFG.ambientRatio);
    if (this.modifier?.id === 'horde') n = Math.round(n * 1.4);

    for (let i = 0; i < n; i++) {
      let point = this.level.randomPointInRoom(room, 1);
      for (let t = 0; t < 12; t++) {
        const candidate = this.level.randomPointInRoom(room, 1);
        if (dist(candidate.x, candidate.y, this.player.x, this.player.y) > 220) {
          point = candidate;
          break;
        }
      }
      const kind = this.pickKind();
      const z = new Zombie(kind, ZOMBIE_TYPES[kind], point.x, point.y);
      if (this.zombieHpMul !== 1) z.hp = Math.max(1, Math.round(z.hp * this.zombieHpMul));
      this.zombies.push(z);
    }
  }

  private applyModifier(): void {
    const room = this.room;
    this.modifier = this.modifierPool[this.roomIndex % this.modifierPool.length] ?? null;
    this.zombieSpeedMul = 1;
    this.zombieHpMul = 1;
    this.noiseMul = 1;
    this.lightMul = 1;
    this.eliteChance = 0;
    this.dropMul = 1;
    this.hazards = [];

    const m = this.modifier;
    if (!m || !room) return;

    switch (m.id) {
      case 'frenzy':
        this.zombieSpeedMul = 1.2;
        break;
      case 'elite':
        this.eliteChance = 0.22;
        break;
      case 'blackout':
        this.lightMul = 0.55;
        break;
      case 'hollow':
        this.zombieHpMul = 0.65;
        this.zombieSpeedMul = 1.15;
        break;
      case 'armory':
        this.player.mags = this.player.mags.map((_, i) => this.maxMag(i));
        this.dropMul = 1.6;
        this.seedArmoryCrates(room);
        break;
      case 'quiet':
        this.noiseMul = 0.5;
        break;
      case 'leak':
        this.seedHazards(room);
        break;
    }
  }

  private seedHazards(room: Room): void {
    for (let i = 0; i < 4; i++) {
      let point = this.level.randomPointInRoom(room, 1);
      for (let t = 0; t < 10; t++) {
        const candidate = this.level.randomPointInRoom(room, 1);
        if (dist(candidate.x, candidate.y, this.player.x, this.player.y) > 160) {
          point = candidate;
          break;
        }
      }
      this.hazards.push(new Hazard(point.x, point.y, rand(54, 86)));
    }
  }

  private seedArmoryCrates(room: Room): void {
    const kinds: PickupKind[] = ['medkit', 'purifier', 'damage'];
    for (let i = 0; i < 3; i++) {
      const point = this.level.randomPointInRoom(room, 1);
      this.pickups.push(new Pickup(point.x, point.y, kinds[i % kinds.length]));
    }
  }

  private pickKind(): ZombieKind {
    const r = Math.random();
    if (this.roomIndex === 0) return r < 0.78 ? 'walker' : 'runner';
    if (this.roomIndex === 1) {
      if (r < 0.55) return 'walker';
      if (r < 0.88) return 'runner';
      return 'spitter';
    }
    if (this.roomIndex === 2) {
      if (r < 0.4) return 'walker';
      if (r < 0.68) return 'runner';
      if (r < 0.86) return 'spitter';
      return 'brute';
    }
    if (r < 0.28) return 'walker';
    if (r < 0.56) return 'runner';
    if (r < 0.74) return 'spitter';
    if (r < 0.9) return 'brute';
    return 'bloater';
  }

  private updateCamera(dt: number): void {
    const targetX = clamp(this.player.x - this.viewW / 2, 0, Math.max(0, this.level.pixelWidth - this.viewW));
    const targetY = clamp(this.player.y - this.viewH / 2, 0, Math.max(0, this.level.pixelHeight - this.viewH));
    this.camX = damp(this.camX, targetX, 0.00005, dt);
    this.camY = damp(this.camY, targetY, 0.00005, dt);
  }

  private endRun(phase: Phase, reason: string): void {
    this.phase = phase;
    this.endReason = reason;
    this.shake = phase === 'dead' ? 22 : 6;
  }

  private talk(text: string, duration: number): void {
    this.message = text;
    this.msgTimer = duration;
  }

  private spawnSparks(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU);
      const sp = rand(50, 260);
      this.particles.push(new Particle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.12, 0.34), rand(1.5, 3.5), color, 'spark', 7));
    }
  }

  private spawnBlood(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU);
      const sp = rand(30, 180);
      this.particles.push(new Particle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.3, 0.7), rand(2, 5), color, 'blood', 4));
    }
  }
}
