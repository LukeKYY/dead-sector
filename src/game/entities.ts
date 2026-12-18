import { TAU } from '../core/math';
import type { ZombieDef, ZombieKind } from './config';

export class Player {
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  radius = 13;
  hp = 100;
  maxHp = 100;
  infection = 0;
  maxInfection = 100;
  aim = 0;
  weaponIndex = 0;
  mags: number[];
  reloadTimer = 0;
  reloadTotal = 0;
  fireCd = 0;

  damageMul = 1;
  speedMul = 1;
  bulletSpeedMul = 1;
  rangeMul = 1;
  magMul = 1;
  reloadMul = 1;
  fireRateMul = 1;
  spreadMul = 1;
  damageTakenMul = 1;
  infectionGainMul = 1;
  infectionBonusMul = 1;
  dashCdMul = 1;
  pierce = 0;
  lifesteal = 0;
  explosive = 0;
  arc = 0;
  slowHit = 0;
  thorns = 0;
  dashBlast = 0;
  berserk = 0;
  scavenger = 0;

  hitFlash = 0;
  invuln = 0;
  stepPhase = 0;

  dashTimer = 0;
  dashCd = 0;
  dashDirX = 0;
  dashDirY = 0;

  constructor(x: number, y: number, mags: number[]) {
    this.x = x;
    this.y = y;
    this.mags = mags;
  }
}

export class Zombie {
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  hp: number;
  radius: number;
  def: ZombieDef;
  kind: ZombieKind;
  dead = false;
  attackCd = 0;
  windup = 0;
  hitFlash = 0;
  alert = false;
  elite = false;
  slowT = 0;
  facing = 0;
  /** >0 表示护盾被击破，处于易伤状态 */
  shieldT = 0;
  /** 召唤 / Boss 技能计时 */
  specialT = 0;
  /** 自爆者引信倒计时，>0 时开始闪烁 */
  fuse = 0;
  memoryX = 0;
  memoryY = 0;
  memoryT = 0;
  wanderX = 0;
  wanderY = 0;
  wanderT = 0;
  bob = Math.random() * TAU;

  constructor(kind: ZombieKind, def: ZombieDef, x: number, y: number) {
    this.kind = kind;
    this.def = def;
    this.x = x;
    this.y = y;
    this.hp = def.hp;
    this.radius = def.radius;
    this.memoryX = x;
    this.memoryY = y;
    this.wanderX = x;
    this.wanderY = y;
    this.attackCd = Math.random() * def.attackCd;
  }
}

export class Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
  maxLife: number;
  knockback: number;
  color: string;
  pierce: number;
  pierced: Zombie[] = [];
  dead = false;

  constructor(
    x: number,
    y: number,
    vx: number,
    vy: number,
    damage: number,
    life: number,
    knockback: number,
    color: string,
    pierce: number,
  ) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.damage = damage;
    this.life = life;
    this.maxLife = life;
    this.knockback = knockback;
    this.color = color;
    this.pierce = pierce;
  }
}

export class Acid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life = 2.6;
  dead = false;
  spin = Math.random() * TAU;

  constructor(x: number, y: number, vx: number, vy: number) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
  }
}

/** 房间词条制造的地面危险区（如腐蚀脓池） */
export class Hazard {
  x: number;
  y: number;
  r: number;
  pulse = Math.random() * TAU;

  constructor(x: number, y: number, r: number) {
    this.x = x;
    this.y = y;
    this.r = r;
  }
}

/** 可被打爆的油桶，连锁爆炸 */
export class Barrel {
  x: number;
  y: number;
  r = 15;
  hp: number;
  dead = false;
  flash = 0;

  constructor(x: number, y: number, hp: number) {
    this.x = x;
    this.y = y;
    this.hp = hp;
  }
}

/** 周期性通电的地面电网，踩上去双方都受伤 */
export class Grid {
  x: number;
  y: number;
  w: number;
  h: number;
  cycle = 3.6;
  timer: number;
  on = false;

  constructor(x: number, y: number, w: number, h: number) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.timer = 1.2;
  }
}

/** Boss 的扩散冲击环，只对玩家判定一次 */
export class Shockwave {
  x: number;
  y: number;
  r = 20;
  maxR = 420;
  speed = 460;
  damaged = false;
  dead = false;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
}

export type PickupKind = 'medkit' | 'purifier' | 'damage' | 'speed';

export class Pickup {
  x: number;
  y: number;
  kind: PickupKind;
  life = 26;
  bob = Math.random() * TAU;

  constructor(x: number, y: number, kind: PickupKind) {
    this.x = x;
    this.y = y;
    this.kind = kind;
  }
}

export type ParticleShape = 'spark' | 'blood' | 'smoke' | 'ring';

export class Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape: ParticleShape;
  drag: number;

  constructor(x: number, y: number, vx: number, vy: number, life: number, size: number, color: string, shape: ParticleShape, drag = 4) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.color = color;
    this.shape = shape;
    this.drag = drag;
  }
}

export class FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;

  constructor(x: number, y: number, text: string, color: string, size = 13) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 0.75;
    this.maxLife = 0.75;
    this.size = size;
  }
}
