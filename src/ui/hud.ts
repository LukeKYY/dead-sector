import type { World } from '../game/world';
import { ENV_CFG, RARITY_COLOR, RUN_CFG, SKILL_CFG, SYNERGIES, WEAPONS, type UpgradeDef } from '../game/config';
import { clamp } from '../core/math';
import { CARD_H, CARD_W, cardRect, pauseButtonRect, pointInCard, pointInRect, routeRect } from './cardLayout';

const FONT = '"JetBrains Mono", ui-monospace, Consolas, monospace';

function label(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = 'left',
  weight = 500,
): void {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

function bar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  ratio: number,
  color: string | CanvasGradient,
  border = 'rgba(121,246,255,0.18)',
): void {
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * clamp(ratio, 0, 1), h);
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, font: string): string[] {
  ctx.font = font;
  const lines: string[] = [];
  let line = '';
  for (const ch of text) {
    if (line && ctx.measureText(line + ch).width > maxWidth) {
      lines.push(line);
      line = ch;
    } else {
      line += ch;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawHud(ctx: CanvasRenderingContext2D, world: World, w: number, h: number, mx: number, my: number): void {
  if (world.phase === 'title') {
    drawTitle(ctx, world, w, h);
    return;
  }

  const scale = Math.max(0.62, Math.min(1, w / 1180));
  ctx.save();
  ctx.scale(scale, scale);
  drawHudInner(ctx, world, w / scale, h / scale);
  ctx.restore();

  if (world.phase === 'choice') drawCards(ctx, world, w, h, mx, my);
  else if (world.phase === 'route') drawRoutes(ctx, world, w, h, mx, my);
  else if (world.phase === 'paused') drawPause(ctx, world, w, h, mx, my);
  else if (world.phase === 'play') drawCrosshair(ctx, mx, my);
}

function drawHudInner(ctx: CanvasRenderingContext2D, world: World, w: number, h: number): void {
  drawVitals(ctx, world, 30, 34);
  drawWeapons(ctx, world, w);
  drawObjective(ctx, world, w);
  drawModifier(ctx, world, w);
  drawBossBar(ctx, world, w);
  drawSynergies(ctx, world, w);
  drawMessage(ctx, world, w, h);
  drawUpgradeChips(ctx, world, 30, h - 26);
  drawSkills(ctx, world, w, h);
  drawDash(ctx, world, w, h);
  if (world.phase === 'dead' || world.phase === 'victory') drawEnd(ctx, world, w, h);
}

function drawVitals(ctx: CanvasRenderingContext2D, world: World, x: number, y: number): void {
  const p = world.player;

  label(ctx, 'VITALS', x, y - 10, 10, 'rgba(121,246,255,0.5)', 'left', 700);
  bar(ctx, x, y, 250, 12, p.hp / p.maxHp, p.hp > 35 ? '#ff4d6d' : '#ff2038');
  label(ctx, `${Math.max(0, Math.ceil(p.hp))}`, x + 258, y + 11, 11, '#ff8ea3', 'left', 700);

  const infection = p.infection / p.maxInfection;
  const grad = ctx.createLinearGradient(x, 0, x + 250, 0);
  grad.addColorStop(0, '#5eff9b');
  grad.addColorStop(0.55, '#c7ff3c');
  grad.addColorStop(1, '#ff2bd6');
  bar(ctx, x, y + 26, 250, 10, infection, grad, infection > 0.7 ? 'rgba(255,43,214,0.6)' : 'rgba(121,246,255,0.18)');

  const critical = infection > 0.7;
  const pulse = 0.6 + 0.4 * Math.sin(performance.now() / 180);
  label(
    ctx,
    `感染 ${Math.round(p.infection)} / ${p.maxInfection}`,
    x + 258,
    y + 36,
    11,
    critical ? `rgba(255,43,214,${pulse.toFixed(2)})` : 'rgba(182,255,92,0.75)',
    'left',
    700,
  );

  if (p.damageMul > 1.001) label(ctx, `伤害 ${Math.round(p.damageMul * 100)}%`, x, y + 58, 10, 'rgba(255,107,214,0.8)', 'left', 600);
  if (p.speedMul > 1.001) label(ctx, `移速 ${Math.round(p.speedMul * 100)}%`, x + 96, y + 58, 10, 'rgba(182,255,92,0.8)', 'left', 600);

  if (world.mutationT > 0.01) {
    const left = Math.max(0, 2.5 - world.mutationT);
    const blink = 0.55 + 0.45 * Math.sin(performance.now() / 90);
    label(ctx, `变异临界 ${left.toFixed(1)}s — 按 E 消耗感染自救`, x, y + 96, 11, `rgba(255,43,214,${blink.toFixed(2)})`, 'left', 700);
  }
}

function drawWeapons(ctx: CanvasRenderingContext2D, world: World, w: number): void {
  const pw = 236;
  const x = w - pw - 30;
  const top = 34;
  const p = world.player;

  label(ctx, 'LOADOUT', x, top - 10, 10, 'rgba(121,246,255,0.5)', 'left', 700);

  for (let i = 0; i < WEAPONS.length; i++) {
    const weapon = WEAPONS[i];
    const active = i === p.weaponIndex;
    const y = top + i * 46;

    ctx.fillStyle = active ? 'rgba(121,246,255,0.10)' : 'rgba(255,255,255,0.028)';
    ctx.fillRect(x, y, pw, 40);
    ctx.strokeStyle = active ? 'rgba(121,246,255,0.75)' : 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, pw - 1, 39);

    label(ctx, `${i + 1}`, x + 10, y + 26, 11, active ? '#79f6ff' : 'rgba(255,255,255,0.3)', 'left', 700);
    label(ctx, weapon.name, x + 28, y + 18, 12, active ? '#d8fdff' : 'rgba(200,235,245,0.5)', 'left', 600);
    label(ctx, weapon.code, x + 28, y + 32, 9, 'rgba(121,246,255,0.38)', 'left', 500);

    label(ctx, `${p.mags[i]}`, x + pw - 46, y + 27, 16, active ? '#ffffff' : 'rgba(255,255,255,0.35)', 'right', 700);
    label(ctx, `/${world.maxMag(i)}`, x + pw - 14, y + 27, 10, 'rgba(255,255,255,0.28)', 'right', 500);

    if (active && p.reloadTimer > 0) {
      const ratio = 1 - p.reloadTimer / p.reloadTotal;
      ctx.fillStyle = '#ffb347';
      ctx.fillRect(x + 1, y + 37, (pw - 2) * clamp(ratio, 0, 1), 2);
    }
  }

  const fireY = top + WEAPONS.length * 46 + 4;
  label(ctx, world.autoFire ? 'AUTO 自动开火 ON' : 'AUTO 自动开火 OFF', x, fireY + 12, 10, world.autoFire ? 'rgba(121,255,176,0.75)' : 'rgba(255,141,163,0.6)', 'left', 600);
  label(ctx, '[F] 切换', x + pw, fireY + 12, 9, 'rgba(121,246,255,0.35)', 'right', 500);
}

function drawObjective(ctx: CanvasRenderingContext2D, world: World, w: number): void {
  const total = world.normalRooms;
  const waves = RUN_CFG.wavesPerRoom;
  const cx = w / 2;

  if (world.isBossRoom) {
    label(ctx, 'BOSS 区域 · 屠夫', cx, 44, 16, '#ff8a9c', 'center', 700);
    label(ctx, `清除 ${world.kills}  ·  ${formatTime(world.time)}`, cx, 64, 10, 'rgba(255,141,163,0.6)', 'center', 500);
    return;
  }

  const active = world.roomState === 'active';
  label(
    ctx,
    `房间 ${world.roomIndex + 1} / ${total}   波次 ${world.waveIndex + 1} / ${waves}`,
    cx,
    44,
    15,
    active ? '#cfeef5' : '#79ffb0',
    'center',
    700,
  );

  if (active) {
    label(ctx, `剩余 ${world.remaining}  ·  清除 ${world.kills}  ·  ${formatTime(world.time)}`, cx, 64, 10, 'rgba(121,246,255,0.5)', 'center', 500);
  } else {
    label(ctx, '本波已清空 · 选择强化', cx, 64, 10, 'rgba(121,255,176,0.7)', 'center', 500);
  }
}

function drawModifier(ctx: CanvasRenderingContext2D, world: World, w: number): void {
  const m = world.modifier;
  if (!m || world.phase === 'title') return;
  const color = m.tone === 'danger' ? '#ff8a5c' : '#79ffb0';
  label(ctx, `${m.tone === 'danger' ? '⚠' : '✦'} ${m.name} · ${m.desc}`, w / 2, 86, 10, color, 'center', 600);
}

function drawBossBar(ctx: CanvasRenderingContext2D, world: World, w: number): void {
  const boss = world.boss;
  if (!boss) return;

  const bw = Math.min(520, w * 0.5);
  const x = w / 2 - bw / 2;
  const y = 106;
  label(ctx, '屠夫 · 高威胁目标', w / 2, y - 8, 10, '#ff8ea3', 'center', 700);
  bar(ctx, x, y, bw, 10, Math.max(0, boss.hp / boss.def.hp), '#ff2d55', 'rgba(255,45,85,0.55)');
}

function drawSynergies(ctx: CanvasRenderingContext2D, world: World, w: number): void {
  const list = world.synergyList;
  if (list.length === 0) return;

  let y = 34 + WEAPONS.length * 46 + 56;
  for (const s of list) {
    label(ctx, `协同 · ${s.name}`, w - 30, y, 10, '#ffd166', 'right', 600);
    y += 14;
  }
}

function drawSkills(ctx: CanvasRenderingContext2D, world: World, w: number, h: number): void {
  const p = world.player;
  const items = [
    { key: 'Q', name: '感染冲击', cost: SKILL_CFG.shockwave.cost, cd: world.shockCd, max: SKILL_CFG.shockwave.cd, color: '#79f6ff' },
    { key: 'E', name: '突变愈合', cost: SKILL_CFG.heal.cost, cd: world.healCd, max: SKILL_CFG.heal.cd, color: '#5eff9b' },
    { key: 'G', name: '应急闸门', cost: 0, cd: world.shutterCd, max: ENV_CFG.shutterCd, color: '#ffd166' },
  ];

  let x = w / 2 - 135;
  const y = h - 118;
  for (const item of items) {
    const ready = item.cd <= 0 && p.infection >= item.cost;
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(x, y, 84, 34);
    ctx.strokeStyle = ready ? item.color : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, 83, 33);

    label(ctx, item.key, x + 9, y + 15, 11, ready ? item.color : 'rgba(255,255,255,0.35)', 'left', 700);
    label(ctx, item.name, x + 9, y + 29, 9, ready ? 'rgba(220,250,255,0.8)' : 'rgba(255,255,255,0.3)', 'left', 500);
    if (item.cost > 0) {
      label(ctx, `${item.cost}`, x + 75, y + 15, 9, p.infection >= item.cost ? 'rgba(182,255,92,0.8)' : 'rgba(255,141,163,0.6)', 'right', 700);
    }
    if (item.cd > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x + 1, y + 1, 82, 32 * clamp(item.cd / item.max, 0, 1));
    }
    x += 90;
  }
}

function drawMessage(ctx: CanvasRenderingContext2D, world: World, w: number, h: number): void {
  if (world.msgTimer <= 0 || !world.message) return;
  ctx.globalAlpha = Math.min(1, world.msgTimer);
  ctx.font = `600 16px ${FONT}`;
  const textW = ctx.measureText(world.message).width;
  ctx.fillStyle = 'rgba(4,6,10,0.55)';
  ctx.fillRect(w / 2 - textW / 2 - 18, h * 0.24 - 22, textW + 36, 34);
  label(ctx, world.message, w / 2, h * 0.24, 16, '#d8fdff', 'center', 600);
  ctx.globalAlpha = 1;
}

function drawUpgradeChips(ctx: CanvasRenderingContext2D, world: World, x: number, y: number): void {
  if (world.upgrades.length === 0) return;
  label(ctx, '强化', x, y - 18, 9, 'rgba(121,246,255,0.35)', 'left', 600);

  let cx = x;
  let cy = y;
  for (const upgrade of world.upgrades) {
    const color = RARITY_COLOR[upgrade.rarity];
    ctx.font = `600 10px ${FONT}`;
    const textW = ctx.measureText(upgrade.name).width;
    const chipW = textW + 16;
    if (cx + chipW > 30 + 420) {
      cx = x;
      cy -= 22;
    }
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(cx, cy - 11, chipW, 18);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;
    ctx.strokeRect(cx + 0.5, cy - 10.5, chipW - 1, 17);
    ctx.globalAlpha = 1;
    label(ctx, upgrade.name, cx + 8, cy + 2, 10, color, 'left', 600);
    cx += chipW + 6;
  }
}

function drawDash(ctx: CanvasRenderingContext2D, world: World, w: number, h: number): void {
  const p = world.player;
  const total = 1.05 * p.dashCdMul;
  const ready = p.dashCd <= 0;
  const x = w / 2 - 60;
  const y = h - 40;

  label(ctx, ready ? '冲刺 就绪' : '冲刺 充能', w / 2, y - 8, 9, ready ? 'rgba(121,246,255,0.7)' : 'rgba(121,246,255,0.4)', 'center', 600);
  bar(ctx, x, y, 120, 5, ready ? 1 : 1 - p.dashCd / total, ready ? '#79f6ff' : '#2f7f96', 'rgba(121,246,255,0.25)');
  label(ctx, 'SHIFT', w / 2, y + 20, 8, 'rgba(121,246,255,0.25)', 'center', 500);
}

function drawCrosshair(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(121,246,255,0.75)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 12, y);
  ctx.lineTo(x - 8, y);
  ctx.moveTo(x + 8, y);
  ctx.lineTo(x + 12, y);
  ctx.moveTo(x, y - 12);
  ctx.lineTo(x, y - 8);
  ctx.moveTo(x, y + 8);
  ctx.lineTo(x, y + 12);
  ctx.stroke();
  ctx.fillStyle = 'rgba(121,246,255,0.9)';
  ctx.fillRect(x - 1, y - 1, 2, 2);
  ctx.restore();
}

function drawRoutes(ctx: CanvasRenderingContext2D, world: World, w: number, h: number, mx: number, my: number): void {
  ctx.fillStyle = 'rgba(4,6,10,0.86)';
  ctx.fillRect(0, 0, w, h);

  const first = routeRect(0, w, h);
  const titleY = Math.max(78, first.y - 52);
  label(ctx, '选择下一间房', w / 2, titleY, 26, '#d8fdff', 'center', 700);
  label(ctx, '按 1 / 2 或点击', w / 2, titleY + 28, 11, 'rgba(121,246,255,0.55)', 'center', 500);

  for (let i = 0; i < world.routeOptions.length; i++) {
    const route = world.routeOptions[i];
    const rect = routeRect(i, w, h);
    const s = rect.w / CARD_W;
    const hover = pointInRect(mx, my, rect);
    const color = route.tone === 'danger' ? '#ff8a5c' : '#79ffb0';

    ctx.save();
    ctx.translate(rect.x, rect.y);
    ctx.scale(s, s);

    ctx.fillStyle = hover ? 'rgba(18,30,40,0.98)' : 'rgba(10,16,22,0.96)';
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    ctx.fillStyle = color;
    ctx.globalAlpha = hover ? 0.95 : 0.7;
    ctx.fillRect(0, 0, CARD_W, 3);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = hover ? color : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = hover ? 2 : 1;
    ctx.strokeRect(0.5, 0.5, CARD_W - 1, CARD_H - 1);

    label(ctx, route.tone === 'danger' ? '危险' : '安全', 18, 30, 10, color, 'left', 700);
    label(ctx, `${i + 1}`, CARD_W - 18, 30, 12, 'rgba(255,255,255,0.3)', 'right', 700);
    label(ctx, route.name, 18, 64, 19, '#eafcff', 'left', 700);

    const lines = wrapText(ctx, route.desc, CARD_W - 36, `400 11px ${FONT}`);
    for (let l = 0; l < lines.length; l++) {
      label(ctx, lines[l], 18, 94 + l * 18, 11, 'rgba(200,235,245,0.7)', 'left', 400);
    }

    label(ctx, hover ? '点击选择' : '按数字键', CARD_W / 2, CARD_H - 16, 9, 'rgba(121,246,255,0.35)', 'center', 500);
    ctx.restore();
  }
}

function drawPause(ctx: CanvasRenderingContext2D, world: World, w: number, h: number, mx: number, my: number): void {
  ctx.fillStyle = 'rgba(4,6,10,0.78)';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  label(ctx, '暂停', cx, h * 0.5 - 96, 34, '#d8fdff', 'center', 700);
  label(
    ctx,
    `房间 ${world.roomIndex + 1} / ${world.level.rooms.length}   波次 ${world.waveIndex + 1} / ${RUN_CFG.wavesPerRoom}   清除 ${world.kills}`,
    cx,
    h * 0.5 - 66,
    11,
    'rgba(121,246,255,0.55)',
    'center',
    500,
  );

  const texts = ['回到游戏', '回到主界面'];
  for (let i = 0; i < texts.length; i++) {
    const r = pauseButtonRect(i, w, h);
    const hover = pointInRect(mx, my, r);

    ctx.fillStyle = hover ? 'rgba(121,246,255,0.14)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = hover ? '#79f6ff' : 'rgba(121,246,255,0.28)';
    ctx.lineWidth = hover ? 2 : 1;
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    label(ctx, texts[i], r.x + r.w / 2, r.y + r.h / 2 + 6, 14, hover ? '#eafcff' : 'rgba(216,253,255,0.8)', 'center', 600);
  }

  label(ctx, 'ESC 继续', cx, h * 0.5 + 118, 10, 'rgba(121,246,255,0.4)', 'center', 500);
}

function drawCards(ctx: CanvasRenderingContext2D, world: World, w: number, h: number, mx: number, my: number): void {
  ctx.fillStyle = 'rgba(4,6,10,0.82)';
  ctx.fillRect(0, 0, w, h);

  const first = cardRect(0, w, h);
  const titleY = Math.max(78, first.y - 52);
  label(ctx, `第 ${world.waveIndex + 1} 波已清空 · 房间 ${world.roomIndex + 1} / ${world.normalRooms}`, w / 2, titleY, 26, '#d8fdff', 'center', 700);
  label(ctx, '选择一项强化（按 1 / 2 / 3 或点击）', w / 2, titleY + 28, 11, 'rgba(121,246,255,0.55)', 'center', 500);

  for (let i = 0; i < world.offered.length; i++) {
    const rect = cardRect(i, w, h);
    const s = rect.w / CARD_W;
    const hover = pointInCard(mx, my, rect);
    ctx.save();
    ctx.translate(rect.x, rect.y);
    ctx.scale(s, s);
    drawCardBody(ctx, world.offered[i], i, hover, synergyHint(world, world.offered[i]));
    ctx.restore();
  }

  label(ctx, `已获得 ${world.upgrades.length} 项强化`, w / 2, first.y + first.h + 34, 10, 'rgba(255,255,255,0.3)', 'center', 500);
}

function synergyHint(world: World, upgrade: UpgradeDef): string {
  const owned = new Set(world.upgrades.map((u) => u.id));
  for (const s of SYNERGIES) {
    if (!s.requires.includes(upgrade.id)) continue;
    const others = s.requires.filter((r) => r !== upgrade.id);
    if (others.length > 0 && others.every((r) => owned.has(r))) return `协同：${s.name}`;
  }
  return '';
}

function drawCardBody(ctx: CanvasRenderingContext2D, upgrade: UpgradeDef, index: number, hover: boolean, hint: string): void {
  const color = RARITY_COLOR[upgrade.rarity];

  ctx.fillStyle = hover ? 'rgba(18,30,40,0.98)' : 'rgba(10,16,22,0.96)';
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  ctx.fillStyle = color;
  ctx.globalAlpha = hover ? 0.95 : 0.7;
  ctx.fillRect(0, 0, CARD_W, 3);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = hover ? color : 'rgba(255,255,255,0.12)';
  ctx.lineWidth = hover ? 2 : 1;
  ctx.strokeRect(0.5, 0.5, CARD_W - 1, CARD_H - 1);

  const rarityText = upgrade.rarity === 'common' ? '常见' : upgrade.rarity === 'rare' ? '稀有' : '史诗';
  label(ctx, rarityText, 18, 30, 10, color, 'left', 700);
  if (upgrade.risk) label(ctx, '代价', 58, 30, 10, '#ff6b81', 'left', 700);
  label(ctx, `${index + 1}`, CARD_W - 18, 30, 12, 'rgba(255,255,255,0.3)', 'right', 700);
  label(ctx, upgrade.name, 18, 60, 17, '#eafcff', 'left', 700);

  const lines = wrapText(ctx, upgrade.desc, CARD_W - 36, `400 11px ${FONT}`);
  for (let l = 0; l < lines.length; l++) {
    label(ctx, lines[l], 18, 88 + l * 18, 11, 'rgba(200,235,245,0.7)', 'left', 400);
  }

  if (hint) label(ctx, hint, 18, CARD_H - 36, 10, '#ffd166', 'left', 700);

  label(ctx, hover ? '点击选择' : '按数字键', CARD_W / 2, CARD_H - 16, 9, 'rgba(121,246,255,0.35)', 'center', 500);
}

function drawTitle(ctx: CanvasRenderingContext2D, world: World, w: number, h: number): void {
  ctx.fillStyle = 'rgba(4,6,10,0.72)';
  ctx.fillRect(0, 0, w, h);

  const t = performance.now() / 1000;
  const cx = w / 2;

  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = `700 ${Math.min(64, w * 0.075)}px ${FONT}`;
  const title = 'DEAD SECTOR';
  const titleW = ctx.measureText(title).width;
  const ty = h * 0.32;
  ctx.fillStyle = 'rgba(121,246,255,0.14)';
  ctx.fillText(title, cx - titleW / 2 + 3, ty + 3);
  ctx.fillStyle = '#d8fdff';
  ctx.fillText(title, cx - titleW / 2, ty);
  ctx.restore();

  label(ctx, '清 道 夫 · 房间清理 v0.2', cx, ty + 34, 13, 'rgba(121,246,255,0.7)', 'center', 500);
  label(ctx, '进房 → 杀穿全部波次 → 每波选强化 → 选路线 → 打完 4 间挑战屠夫', cx, ty + 62, 11, 'rgba(200,235,245,0.45)', 'center', 400);

  const rows: Array<[string, string]> = [
    ['WASD', '移动'],
    ['SHIFT', '冲刺闪避'],
    ['鼠标', '枪口瞄准'],
    ['左键', '射击'],
    ['1/2/3', '切换武器'],
    ['R', '换弹'],
    ['F', '自动开火'],
    ['Q', '感染冲击'],
    ['E', '突变愈合'],
    ['G', '应急闸门'],
    ['ESC', '暂停'],
    ['空格', '冲刺'],
  ];
  const startX = cx - 285;
  const startY = h * 0.55;
  for (let i = 0; i < rows.length; i++) {
    const col = Math.floor(i / 4);
    const row = i % 4;
    const x = startX + col * 190;
    const y = startY + row * 24;
    label(ctx, rows[i][0], x, y, 11, '#79f6ff', 'left', 700);
    label(ctx, rows[i][1], x + 78, y, 11, 'rgba(200,235,245,0.55)', 'left', 400);
  }

  const blink = 0.55 + 0.45 * Math.sin(t * 3);
  ctx.globalAlpha = blink;
  label(ctx, '按 空格 / 点击 开始', cx, h * 0.82, 15, '#79ffb0', 'center', 700);
  ctx.globalAlpha = 1;

  label(ctx, `${world.level.rooms.length - 1} 个房间 + BOSS · 每波选强化 · 路线决定下一间`, cx, h - 26, 10, 'rgba(121,246,255,0.28)', 'center', 400);
}

function drawEnd(ctx: CanvasRenderingContext2D, world: World, w: number, h: number): void {
  const victory = world.phase === 'victory';
  ctx.fillStyle = 'rgba(4,6,10,0.82)';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h * 0.38;

  label(ctx, victory ? '本层已清空' : '任务失败', cx, cy, 40, victory ? '#79ffb0' : '#ff4d6d', 'center', 700);
  if (!victory && world.endReason) {
    label(ctx, world.endReason, cx, cy + 34, 13, 'rgba(255,141,163,0.85)', 'center', 400);
  } else if (victory) {
    label(ctx, '四个房间全部清零，你还能继续往下走。', cx, cy + 34, 13, 'rgba(121,255,176,0.7)', 'center', 400);
  }

  const stats: Array<[string, string]> = [
    ['推进房间', `${Math.min(world.roomIndex + 1, world.normalRooms)} / ${world.normalRooms}`],
    ['清除目标', `${world.kills}`],
    ['存活时间', formatTime(world.time)],
    ['强化数量', `${world.upgrades.length}`],
  ];

  const startY = cy + 76;
  for (let i = 0; i < stats.length; i++) {
    const y = startY + i * 24;
    label(ctx, stats[i][0], cx - 92, y, 11, 'rgba(121,246,255,0.5)', 'left', 400);
    label(ctx, stats[i][1], cx + 92, y, 11, '#d8fdff', 'right', 700);
  }

  if (world.upgrades.length > 0) {
    const names = world.upgrades.map((u) => u.name).join(' · ');
    const lines = wrapText(ctx, names, 420, `400 10px ${FONT}`);
    for (let i = 0; i < lines.length; i++) {
      label(ctx, lines[i], cx, startY + 108 + i * 16, 10, 'rgba(255,255,255,0.45)', 'center', 400);
    }
  }

  const blink = 0.55 + 0.45 * Math.sin(performance.now() / 300);
  ctx.globalAlpha = blink;
  label(ctx, '按 R 重新进入', cx, h * 0.84, 14, '#79f6ff', 'center', 700);
  ctx.globalAlpha = 1;
}
