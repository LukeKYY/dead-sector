export const TILE = 48;
export const LEVEL_COLS = 34;
export const LEVEL_ROWS = 27;

export const PLAYER_CFG = {
  radius: 13,
  speed: 228,
  maxHp: 100,
  maxInfection: 100,
  infectionDecay: 0.5,
  invulnTime: 0.4,
  pickupRadius: 36,
  dashSpeed: 940,
  dashTime: 0.15,
  dashCd: 1.05,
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
    damage: 16,
    pellets: 1,
    spread: 0.035,
    fireInterval: 0.17,
    bulletSpeed: 1080,
    range: 780,
    noiseRadius: 240,
    magSize: 14,
    reloadTime: 1.05,
    knockback: 55,
    color: '#79f6ff',
    shake: 3,
    pierce: 0,
  },
  {
    id: 'shotgun',
    name: '战术霰弹',
    code: 'BRD-12',
    damage: 10,
    pellets: 7,
    spread: 0.15,
    fireInterval: 0.68,
    bulletSpeed: 900,
    range: 420,
    noiseRadius: 560,
    magSize: 6,
    reloadTime: 1.8,
    knockback: 160,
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
    spread: 0.08,
    fireInterval: 0.07,
    bulletSpeed: 1150,
    range: 600,
    noiseRadius: 80,
    magSize: 34,
    reloadTime: 1.5,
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
    hp: 36,
    speed: 78,
    radius: 13,
    damage: 9,
    infection: 6,
    color: '#5ef0b0',
    sight: 520,
    attackRange: 26,
    attackCd: 0.75,
    windup: 0.36,
    knockResist: 0,
    ranged: false,
  },
  runner: {
    name: '疾行者',
    hp: 22,
    speed: 168,
    radius: 11,
    damage: 6,
    infection: 4,
    color: '#ffd166',
    sight: 620,
    attackRange: 22,
    attackCd: 0.55,
    windup: 0.22,
    knockResist: 0.15,
    ranged: false,
  },
  brute: {
    name: '重装体',
    hp: 180,
    speed: 56,
    radius: 21,
    damage: 24,
    infection: 14,
    color: '#ff4d7d',
    sight: 480,
    attackRange: 34,
    attackCd: 1.2,
    windup: 0.5,
    knockResist: 0.75,
    ranged: false,
  },
  spitter: {
    name: '喷酸者',
    hp: 32,
    speed: 62,
    radius: 13,
    damage: 7,
    infection: 9,
    color: '#b28bff',
    sight: 560,
    attackRange: 360,
    attackCd: 1.8,
    windup: 0.5,
    knockResist: 0,
    ranged: true,
  },
  bloater: {
    name: '膨胀体',
    hp: 58,
    speed: 52,
    radius: 17,
    damage: 20,
    infection: 18,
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
  waves: [
    [8, 11],
    [10, 13],
    [12, 16],
    [15, 20],
  ],
  maxAlive: 15,
  spawnInterval: 0.13,
  waveGap: 1.3,
  choiceDelay: 0.9,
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
  | 'lifesteal';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  desc: string;
  rarity: UpgradeRarity;
}

export const UPGRADES: UpgradeDef[] = [
  { id: 'damage', name: '枪管强化', desc: '所有武器伤害 +22%', rarity: 'common' },
  { id: 'firerate', name: '扳机组', desc: '射速 +18%，散射 -25%', rarity: 'common' },
  { id: 'mobility', name: '轻量化', desc: '移动速度 +12%', rarity: 'common' },
  { id: 'reload', name: '快速换弹', desc: '换弹速度 +35%', rarity: 'common' },
  { id: 'magazine', name: '扩容弹匣', desc: '弹匣容量 +40%', rarity: 'common' },
  { id: 'pierce', name: '穿甲弹', desc: '子弹穿透 +1', rarity: 'rare' },
  { id: 'velocity', name: '高速弹', desc: '弹速 +25%，射程 +25%', rarity: 'rare' },
  { id: 'armor', name: '防弹插板', desc: '最大生命 +25，受伤 -12%', rarity: 'rare' },
  { id: 'dash', name: '闪避模块', desc: '冲刺冷却 -30%', rarity: 'rare' },
  { id: 'purity', name: '净化血清', desc: '感染获取 -45%', rarity: 'rare' },
  { id: 'infectionCap', name: '病毒适应', desc: '感染上限 +40，感染增伤 +40%', rarity: 'epic' },
  { id: 'lifesteal', name: '嗜血', desc: '每次击杀回复 3 点生命', rarity: 'epic' },
];

export const RARITY_COLOR: Record<UpgradeRarity, string> = {
  common: '#79f6ff',
  rare: '#ff6bd6',
  epic: '#ffd166',
};

export const RARITY_WEIGHT: Record<UpgradeRarity, number> = {
  common: 55,
  rare: 32,
  epic: 13,
};
