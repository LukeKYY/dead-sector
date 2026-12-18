export const TILE = 48;
export const LEVEL_COLS = 48;
export const LEVEL_ROWS = 36;

export const PLAYER_CFG = {
  radius: 13,
  speed: 232,
  maxHp: 120,
  maxInfection: 100,
  infectionDecay: 1.3,
  infectionPerKill: 0.55,
  /** 击杀带来的感染最多推到上限的这个比例，避免“杀着杀着自己变异” */
  infectionKillCap: 0.9,
  invulnTime: 0.4,
  pickupRadius: 42,
  dashSpeed: 980,
  dashTime: 0.15,
  dashCd: 1.0,
  dashInvuln: 0.24,
};

export interface WeaponDef {
  id: string;
  name: string;
  code: string;
  damage: number;
  pellets: number;
  spread: number;
  fireInterval: number;
  bulletSpeed: number;
  range: number;
  noiseRadius: number;
  magSize: number;
  reloadTime: number;
  knockback: number;
  color: string;
  shake: number;
  pierce: number;
}

export const WEAPONS: WeaponDef[] = [
  {
    id: 'pistol',
    name: '制式手枪',
    code: 'PST-9',
    damage: 17,
    pellets: 1,
    spread: 0.05,
    fireInterval: 0.16,
    bulletSpeed: 1120,
    range: 800,
    noiseRadius: 240,
    magSize: 14,
    reloadTime: 1.0,
    knockback: 58,
    color: '#79f6ff',
    shake: 3,
    pierce: 0,
  },
  {
    id: 'shotgun',
    name: '战术霰弹',
    code: 'BRD-12',
    damage: 11,
    pellets: 7,
    spread: 0.17,
    fireInterval: 0.7,
    bulletSpeed: 940,
    range: 400,
    noiseRadius: 620,
    magSize: 6,
    reloadTime: 1.9,
    knockback: 170,
    color: '#ffb347',
    shake: 11,
    pierce: 0,
  },
  {
    id: 'smg',
    name: '消音冲锋',
    code: 'SIL-45',
    damage: 7,
    pellets: 1,
    spread: 0.09,
    fireInterval: 0.07,
    bulletSpeed: 1180,
    range: 560,
    noiseRadius: 90,
    magSize: 40,
    reloadTime: 1.25,
    knockback: 22,
    color: '#b6ff5c',
    shake: 2,
    pierce: 0,
  },
];

export type ZombieKind = 'walker' | 'runner' | 'brute' | 'spitter' | 'bloater' | 'summoner' | 'shielder' | 'bomber' | 'boss';

export interface ZombieDef {
  name: string;
  hp: number;
  speed: number;
  radius: number;
  damage: number;
  infection: number;
  color: string;
  sight: number;
  attackRange: number;
  attackCd: number;
  windup: number;
  knockResist: number;
  ranged: boolean;
}

export const ZOMBIE_TYPES: Record<ZombieKind, ZombieDef> = {
  walker: {
    name: '游荡者',
    hp: 42,
    speed: 108,
    radius: 13,
    damage: 9,
    infection: 4,
    color: '#5ef0b0',
    sight: 520,
    attackRange: 26,
    attackCd: 0.9,
    windup: 0.4,
    knockResist: 0,
    ranged: false,
  },
  runner: {
    name: '疾行者',
    hp: 26,
    speed: 185,
    radius: 11,
    damage: 7,
    infection: 3,
    color: '#ffd166',
    sight: 640,
    attackRange: 22,
    attackCd: 0.6,
    windup: 0.26,
    knockResist: 0.1,
    ranged: false,
  },
  brute: {
    name: '重装体',
    hp: 240,
    speed: 80,
    radius: 21,
    damage: 26,
    infection: 10,
    color: '#ff4d7d',
    sight: 480,
    attackRange: 34,
    attackCd: 1.3,
    windup: 0.55,
    knockResist: 0.8,
    ranged: false,
  },
  spitter: {
    name: '喷酸者',
    hp: 38,
    speed: 92,
    radius: 13,
    damage: 8,
    infection: 7,
    color: '#b28bff',
    sight: 560,
    attackRange: 380,
    attackCd: 1.7,
    windup: 0.45,
    knockResist: 0,
    ranged: true,
  },
  bloater: {
    name: '膨胀体',
    hp: 70,
    speed: 74,
    radius: 17,
    damage: 24,
    infection: 16,
    color: '#ff9b3d',
    sight: 420,
    attackRange: 0,
    attackCd: 0,
    windup: 0,
    knockResist: 0.3,
    ranged: false,
  },
  summoner: {
    name: '召唤者',
    hp: 66,
    speed: 76,
    radius: 14,
    damage: 6,
    infection: 5,
    color: '#c084ff',
    sight: 760,
    attackRange: 320,
    attackCd: 4.6,
    windup: 0.55,
    knockResist: 0,
    ranged: true,
  },
  shielder: {
    name: '护盾者',
    hp: 120,
    speed: 96,
    radius: 16,
    damage: 14,
    infection: 6,
    color: '#6fa8ff',
    sight: 540,
    attackRange: 28,
    attackCd: 1.0,
    windup: 0.42,
    knockResist: 0.35,
    ranged: false,
  },
  bomber: {
    name: '自爆者',
    hp: 44,
    speed: 172,
    radius: 12,
    damage: 34,
    infection: 12,
    color: '#ff6b3d',
    sight: 720,
    attackRange: 40,
    attackCd: 0,
    windup: 0.9,
    knockResist: 0,
    ranged: false,
  },
  boss: {
    name: '屠夫',
    hp: 2400,
    speed: 106,
    radius: 34,
    damage: 32,
    infection: 16,
    color: '#ff2d55',
    sight: 1400,
    attackRange: 62,
    attackCd: 1.4,
    windup: 0.5,
    knockResist: 0.95,
    ranged: false,
  },
};

export const RUN_CFG = {
  rooms: 4,
  wavesPerRoom: 4,
  /** 每间房的波次数量 */
  waves: [
    [10, 12, 14, 16],
    [13, 15, 17, 19],
    [16, 18, 21, 23],
    [19, 22, 25, 27],
  ],
  /** 同屏上限，按房间递进 */
  maxAlive: [16, 20, 24, 28],
  /** 每次成批刷新的数量 */
  spawnBatch: [3, 3, 4, 4],
  spawnInterval: 0.55,
  waveGap: 1.1,
  /** 进房后第一波压上来前的准备时间 */
  prepTime: 1.5,
  /** 房间初始沉睡丧尸占首波数量的比例 */
  ambientRatio: 0.3,
};

export type UpgradeRarity = 'common' | 'rare' | 'epic';

export type UpgradeId =
  | 'damage'
  | 'firerate'
  | 'mobility'
  | 'reload'
  | 'magazine'
  | 'pierce'
  | 'velocity'
  | 'armor'
  | 'dash'
  | 'purity'
  | 'infectionCap'
  | 'lifesteal'
  | 'explosive'
  | 'arc'
  | 'slow'
  | 'thorns'
  | 'dashBlast'
  | 'berserk'
  | 'scavenger'
  | 'glassCannon'
  | 'frenzyRounds'
  | 'heavyMag'
  | 'silentHunt';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  desc: string;
  rarity: UpgradeRarity;
  /** 带负面代价的高风险强化 */
  risk?: boolean;
}

export const UPGRADES: UpgradeDef[] = [
  { id: 'damage', name: '枪管强化', desc: '所有武器伤害 +25%', rarity: 'common' },
  { id: 'firerate', name: '扳机组', desc: '射速 +18%，散射 -25%', rarity: 'common' },
  { id: 'mobility', name: '轻量化', desc: '移动速度 +12%', rarity: 'common' },
  { id: 'reload', name: '快速换弹', desc: '换弹速度 +35%', rarity: 'common' },
  { id: 'magazine', name: '扩容弹匣', desc: '弹匣容量 +40%', rarity: 'common' },
  { id: 'scavenger', name: '拾荒者', desc: '补给掉落率 +18%', rarity: 'common' },
  { id: 'pierce', name: '穿甲弹', desc: '子弹穿透 +1', rarity: 'rare' },
  { id: 'velocity', name: '高速弹', desc: '弹速 +25%，射程 +25%', rarity: 'rare' },
  { id: 'armor', name: '防弹插板', desc: '最大生命 +25，受伤 -12%', rarity: 'rare' },
  { id: 'dash', name: '闪避模块', desc: '冲刺冷却 -30%', rarity: 'rare' },
  { id: 'purity', name: '净化血清', desc: '感染获取 -45%', rarity: 'rare' },
  { id: 'slow', name: '低温弹', desc: '命中减速 40%，持续 1.5 秒', rarity: 'rare' },
  { id: 'arc', name: '电弧线圈', desc: '命中向附近 2 个目标放电', rarity: 'rare' },
  { id: 'thorns', name: '尖刺护甲', desc: '近战丧尸攻击你时受到 30 伤害', rarity: 'rare' },
  { id: 'dashBlast', name: '冲击核心', desc: '冲刺时冲击周围敌人', rarity: 'rare' },
  { id: 'explosive', name: '爆裂弹', desc: '子弹命中时小范围爆炸', rarity: 'epic' },
  { id: 'berserk', name: '濒死狂暴', desc: '生命低于 40% 时伤害 +60%', rarity: 'epic' },
  { id: 'infectionCap', name: '病毒适应', desc: '感染上限 +40，感染增伤 +40%', rarity: 'epic' },
  { id: 'lifesteal', name: '嗜血', desc: '每次击杀回复 3 点生命', rarity: 'epic' },
  { id: 'glassCannon', name: '玻璃炮', desc: '伤害 +50%，最大生命 -40', rarity: 'epic', risk: true },
  { id: 'frenzyRounds', name: '狂血弹', desc: '伤害 +40%，移速 -25%', rarity: 'rare', risk: true },
  { id: 'heavyMag', name: '重型弹匣', desc: '弹匣 +100%，换弹速度 -45%', rarity: 'rare', risk: true },
  { id: 'silentHunt', name: '静默猎杀', desc: '噪音 -70%，伤害 -25%', rarity: 'rare', risk: true },
];

export const RARITY_COLOR: Record<UpgradeRarity, string> = {
  common: '#79f6ff',
  rare: '#ff6bd6',
  epic: '#ffd166',
};

export const RARITY_WEIGHT: Record<UpgradeRarity, number> = {
  common: 52,
  rare: 33,
  epic: 15,
};

export interface RoomModifier {
  id: string;
  name: string;
  desc: string;
  tone: 'danger' | 'boon';
}

/** 两张卡同时持有时触发的协同效果 */
export interface SynergyDef {
  id: string;
  name: string;
  desc: string;
  requires: UpgradeId[];
}

export const SYNERGIES: SynergyDef[] = [
  { id: 'cryoArc', name: '冰雷风暴', desc: '电弧同时冻结目标', requires: ['slow', 'arc'] },
  { id: 'shatter', name: '碎裂弹', desc: '爆炸范围附带减速', requires: ['explosive', 'slow'] },
  { id: 'thornCharge', name: '荆棘冲锋', desc: '冲刺冲击波伤害翻倍', requires: ['thorns', 'dashBlast'] },
  { id: 'bloodRage', name: '血怒', desc: '残血击杀额外回复 4 生命', requires: ['lifesteal', 'berserk'] },
  { id: 'overload', name: '过载弹幕', desc: '换弹速度额外 +50%', requires: ['firerate', 'magazine'] },
  { id: 'hollowPoint', name: '空尖弹', desc: '对精英与护盾者伤害 +60%', requires: ['pierce', 'damage'] },
];

export type RouteId = 'armory' | 'clinic' | 'elite' | 'cursed';

export interface RouteDef {
  id: RouteId;
  name: string;
  desc: string;
  tone: 'boon' | 'danger';
}

export const ROUTES: RouteDef[] = [
  { id: 'armory', name: '军械库', desc: '进入时补满弹药，房间内额外掉落 3 份补给', tone: 'boon' },
  { id: 'clinic', name: '医疗站', desc: '进入时回复 40% 最大生命', tone: 'boon' },
  { id: 'elite', name: '精英房', desc: '敌人数量 +25%，但补给掉落率 +80%', tone: 'danger' },
  { id: 'cursed', name: '诅咒房', desc: '词条必定为危险词条，换一张免费强化', tone: 'danger' },
];

/** 感染值主动技能 */
export const SKILL_CFG = {
  shockwave: { cost: 30, cd: 2.6, radius: 200, damage: 80, knock: 460 },
  heal: { cost: 22, cd: 3.4, heal: 36 },
};

/** 房间内可交互的战场道具 */
export const ENV_CFG = {
  barrelsPerRoom: [2, 3, 3, 4],
  barrelHp: 30,
  barrelRadius: 15,
  barrelBlastRadius: 155,
  barrelDamage: 62,
  gridsPerRoom: 1,
  gridDamage: 18,
  shutterTtl: 5,
  shutterCd: 22,
};

/** 每间房抽一条改造词条，让每局的房间规则不同 */
export const ROOM_MODIFIERS: RoomModifier[] = [
  { id: 'frenzy', name: '肾上腺素泄漏', desc: '本房丧尸移速 +20%', tone: 'danger' },
  { id: 'horde', name: '尸群聚集', desc: '本房丧尸数量 +40%', tone: 'danger' },
  { id: 'elite', name: '精锐混入', desc: '每波可能出现精英巨尸', tone: 'danger' },
  { id: 'blackout', name: '断电', desc: '能见度大幅下降', tone: 'danger' },
  { id: 'leak', name: '腐蚀泄漏', desc: '地面脓池会持续推高感染', tone: 'danger' },
  { id: 'hollow', name: '骨骼脆化', desc: '丧尸生命 -35%，但更敏捷', tone: 'boon' },
  { id: 'armory', name: '军械库', desc: '进房补满弹药，补给掉落更多', tone: 'boon' },
  { id: 'quiet', name: '隔音层', desc: '枪声噪音 -50%，沉睡尸群更难被惊动', tone: 'boon' },
];
