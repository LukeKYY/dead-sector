export const TILE = 48;
export const LEVEL_COLS = 42;
export const LEVEL_ROWS = 34;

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

export type ZombieKind = 'walker' | 'runner' | 'brute' | 'spitter' | 'bloater';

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
};

export const RUN_CFG = {
  rooms: 4,
  wavesPerRoom: 3,
  /** 每间房的三波数量 */
  waves: [
    [10, 13, 16],
    [13, 16, 19],
    [16, 19, 23],
    [19, 23, 27],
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
  | 'scavenger';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  desc: string;
  rarity: UpgradeRarity;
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
