import type { World } from '../game/world';
import type { Level } from '../game/level';
import type { Input } from '../core/input';
import type { PickupKind } from '../game/entities';
import { TILE } from '../game/config';
import { rand, TAU } from '../core/math';
import { drawHud } from '../ui/hud';

function toRgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

const PICKUP_COLORS: Record<PickupKind, string> = {
  medkit: '#5eff9b',
  purifier: '#79f6ff',
  damage: '#ff6bd6',
  speed: '#b6ff5c',
};

const PICKUP_LABEL: Record<PickupKind, string> = {
  medkit: 'M',
  purifier: 'P',
  damage: 'D',
  speed: 'S',
};

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  width = 0;
  height = 0;
  private dpr = 1;
  private levelCanvas: HTMLCanvasElement | null = null;
  private levelRef: Level | null = null;
  private glowCache = new Map<string, HTMLCanvasElement>();
  private scanPattern: CanvasPattern | null = null;
  private roomAccents: string[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D 不可用');
    this.ctx = ctx;
    this.resize();
    this.buildScanlines();
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    if (this.width === w && this.height === h && this.dpr === dpr) return;

    this.dpr = dpr;
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
  }

  render(world: World, input: Input): void {
    const { ctx, width, height } = this;

    if (this.levelRef !== world.level) {
      this.buildLevel(world.level);
      this.levelRef = world.level;
    }

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#04060a';
    ctx.fillRect(0, 0, width, height);

    const shakeX = world.shake > 0.2 ? rand(-world.shake, world.shake) : 0;
    const shakeY = world.shake > 0.2 ? rand(-world.shake, world.shake) : 0;

    ctx.save();
    ctx.translate(-Math.round(world.camX) + shakeX, -Math.round(world.camY) + shakeY);

    if (this.levelCanvas) ctx.drawImage(this.levelCanvas, 0, 0);

    this.drawRoom(world);
    this.drawGrids(world);
    this.drawHazards(world);
    this.drawPickups(world);
    this.drawBarrels(world);
    this.drawZombies(world);
    this.drawAcids(world);
    this.drawPlayer(world);
    this.drawBullets(world);
    this.drawBolts(world);
    this.drawShockwaves(world);
    this.drawShutters(world);
    this.drawNoises(world);
    this.drawParticles(world);
    this.drawTexts(world);

    ctx.restore();

    this.drawDarkness(world);
    this.drawScreenFx(world);
    drawHud(ctx, world, width, height, input.mouseX, input.mouseY);
  }

  private buildScanlines(): void {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 4;
    const g = c.getContext('2d');
    if (!g) return;
    g.fillStyle = 'rgba(0,0,0,0.20)';
    g.fillRect(0, 0, 1, 1);
    this.scanPattern = this.ctx.createPattern(c, 'repeat');
  }

  private buildLevel(level: Level): void {
    const c = document.createElement('canvas');
    c.width = level.pixelWidth;
    c.height = level.pixelHeight;
    const g = c.getContext('2d');
    if (!g) return;

    g.fillStyle = '#04060a';
    g.fillRect(0, 0, c.width, c.height);

    g.fillStyle = '#111c26';
    for (let ty = 0; ty < level.rows; ty++) {
      for (let tx = 0; tx < level.cols; tx++) {
        if (!level.isSolid(tx, ty)) g.fillRect(tx * TILE, ty * TILE, TILE, TILE);
      }
    }

    g.fillStyle = '#090f16';
    for (let ty = 0; ty < level.rows; ty++) {
      for (let tx = 0; tx < level.cols; tx++) {
        if (!level.isSolid(tx, ty)) continue;
        const nearFloor =
          !level.isSolid(tx + 1, ty) || !level.isSolid(tx - 1, ty) || !level.isSolid(tx, ty + 1) || !level.isSolid(tx, ty - 1);
        if (nearFloor) g.fillRect(tx * TILE, ty * TILE, TILE, TILE);
      }
    }

    const accents = ['#2f8fa8', '#3f6fa8', '#7a4f9a', '#2f8f72', '#9a6a3f', '#8f2f4f'];
    this.roomAccents = level.rooms.map((_, i) => accents[i % accents.length]);

    level.rooms.forEach((room, index) => {
      const rx = room.x * TILE;
      const ry = room.y * TILE;
      const rw = room.w * TILE;
      const rh = room.h * TILE;
      const accent = this.roomAccents[index];

      g.save();
      g.beginPath();
      g.rect(rx, ry, rw, rh);
      g.clip();

      g.strokeStyle = toRgba(accent, 0.14);
      g.lineWidth = 1;
      for (let x = rx; x <= rx + rw; x += TILE) {
        g.beginPath();
        g.moveTo(x, ry);
        g.lineTo(x, ry + rh);
        g.stroke();
      }
      for (let y = ry; y <= ry + rh; y += TILE) {
        g.beginPath();
        g.moveTo(rx, y);
        g.lineTo(rx + rw, y);
        g.stroke();
      }

      const grad = g.createRadialGradient(room.cx * TILE, room.cy * TILE, 12, room.cx * TILE, room.cy * TILE, Math.max(rw, rh) * 0.8);
      grad.addColorStop(0, toRgba(accent, 0.34));
      grad.addColorStop(1, toRgba(accent, 0));
      g.fillStyle = grad;
      g.fillRect(rx, ry, rw, rh);
      g.restore();
    });

    for (let i = 0; i < 110; i++) {
      const room = level.rooms[Math.floor(Math.random() * level.rooms.length)];
      const p = level.randomPointInRoom(room, 0);
      g.fillStyle = `rgba(122,18,28,${rand(0.05, 0.17).toFixed(3)})`;
      g.beginPath();
      g.ellipse(p.x, p.y, rand(7, 28), rand(4, 17), rand(0, Math.PI), 0, TAU);
      g.fill();
    }

    g.lineWidth = 2;
    g.strokeStyle = 'rgba(45,220,190,0.34)';
    for (let ty = 0; ty < level.rows; ty++) {
      for (let tx = 0; tx < level.cols; tx++) {
        if (!level.isSolid(tx, ty)) continue;
        const x = tx * TILE;
        const y = ty * TILE;
        g.beginPath();
        if (!level.isSolid(tx, ty + 1)) {
          g.moveTo(x, y + TILE);
          g.lineTo(x + TILE, y + TILE);
        }
        if (!level.isSolid(tx, ty - 1)) {
          g.moveTo(x, y);
          g.lineTo(x + TILE, y);
        }
        if (!level.isSolid(tx - 1, ty)) {
          g.moveTo(x, y);
          g.lineTo(x, y + TILE);
        }
        if (!level.isSolid(tx + 1, ty)) {
          g.moveTo(x + TILE, y);
          g.lineTo(x + TILE, y + TILE);
        }
        g.stroke();
      }
    }

    this.levelCanvas = c;
  }

  private glowSprite(color: string): HTMLCanvasElement {
    const cached = this.glowCache.get(color);
    if (cached) return cached;

    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    if (g) {
      const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, toRgba(color, 0.9));
      grad.addColorStop(0.35, toRgba(color, 0.32));
      grad.addColorStop(1, toRgba(color, 0));
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
    }
    this.glowCache.set(color, c);
    return c;
  }

  private glow(x: number, y: number, radius: number, color: string, alpha: number): void {
    const { ctx } = this;
    ctx.globalAlpha = alpha;
    ctx.drawImage(this.glowSprite(color), x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalAlpha = 1;
  }

  private drawRoom(world: World): void {
    const { ctx } = this;
    const room = world.level.rooms[world.roomIndex];
    if (!room) return;

    const t = performance.now() / 1000;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.6);
    const accent = this.roomAccents[world.roomIndex] ?? '#79f6ff';

    if (world.roomState === 'active') {
      const rect = world.level.roomRect(room);
      ctx.save();
      ctx.strokeStyle = toRgba(accent, 0.32 + pulse * 0.3);
      ctx.lineWidth = 2;
      ctx.setLineDash([16, 10]);
      ctx.lineDashOffset = -t * 30;
      ctx.strokeRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4);
      ctx.restore();
    }

    if (world.level.gates.length === 0) return;
    for (const gate of world.level.gates) {
      this.glow(gate.x + gate.w / 2, gate.y + gate.h / 2, 40, '#ff4d6d', 0.12 + pulse * 0.1);
      ctx.fillStyle = `rgba(255,77,109,${0.08 + pulse * 0.08})`;
      ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
      ctx.strokeStyle = `rgba(255,109,133,${0.45 + pulse * 0.35})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(gate.x + 1, gate.y + 1, gate.w - 2, gate.h - 2);
      ctx.beginPath();
      ctx.moveTo(gate.x + gate.w * 0.5, gate.y + 6);
      ctx.lineTo(gate.x + gate.w * 0.5, gate.y + gate.h - 6);
      ctx.strokeStyle = `rgba(255,140,160,${0.25 + pulse * 0.25})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  private drawGrids(world: World): void {
    const { ctx } = this;
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 110);

    for (const g of world.grids) {
      const on = g.on;
      ctx.fillStyle = on ? `rgba(120,220,255,${0.08 + pulse * 0.1})` : 'rgba(90,140,165,0.04)';
      ctx.fillRect(g.x, g.y, g.w, g.h);
      ctx.strokeStyle = on ? `rgba(150,240,255,${0.5 + pulse * 0.35})` : 'rgba(90,150,180,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(g.x + 1, g.y + 1, g.w - 2, g.h - 2);

      ctx.strokeStyle = on ? `rgba(150,240,255,${0.22 + pulse * 0.2})` : 'rgba(90,150,180,0.1)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(g.x + (g.w / 4) * i, g.y + 4);
        ctx.lineTo(g.x + (g.w / 4) * i, g.y + g.h - 4);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(g.x + 4, g.y + (g.h / 4) * i);
        ctx.lineTo(g.x + g.w - 4, g.y + (g.h / 4) * i);
        ctx.stroke();
      }
    }
  }

  private drawBarrels(world: World): void {
    const { ctx } = this;
    for (const b of world.barrels) {
      if (b.dead) continue;
      this.glow(b.x, b.y, b.r * 2.4, '#ff9b3d', 0.18 + b.flash);
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, TAU);
      ctx.fillStyle = b.flash > 0.02 ? '#ffd08a' : '#5a3a22';
      ctx.fill();
      ctx.strokeStyle = b.flash > 0.02 ? '#ffe6b0' : '#ff9b3d';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(b.x - b.r * 0.6, b.y);
      ctx.lineTo(b.x + b.r * 0.6, b.y);
      ctx.strokeStyle = 'rgba(255,155,61,0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  private drawShockwaves(world: World): void {
    const { ctx } = this;
    for (const s of world.shockwaves) {
      const alpha = Math.max(0, 1 - s.r / s.maxR);
      ctx.strokeStyle = `rgba(255,45,85,${alpha * 0.75})`;
      ctx.lineWidth = 10 * alpha + 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.stroke();
    }
  }

  private drawShutters(world: World): void {
    const { ctx } = this;
    for (const b of world.level.blockers) {
      ctx.fillStyle = 'rgba(121,246,255,0.14)';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = 'rgba(121,246,255,0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
    }
  }

  private drawHazards(world: World): void {
    const { ctx } = this;
    for (const h of world.hazards) {
      const pulse = 0.5 + 0.5 * Math.sin(h.pulse);
      this.glow(h.x, h.y, h.r * 1.1, '#b28bff', 0.16 + pulse * 0.08);
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r * (0.86 + pulse * 0.06), 0, TAU);
      ctx.fillStyle = `rgba(150,90,220,${0.12 + pulse * 0.06})`;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = `rgba(200,150,255,${0.28 + pulse * 0.22})`;
      ctx.stroke();

      for (let i = 0; i < 3; i++) {
        const a = h.pulse * (0.6 + i * 0.2) + i * 2.1;
        const rr = h.r * (0.35 + i * 0.2);
        ctx.beginPath();
        ctx.arc(h.x + Math.cos(a) * rr, h.y + Math.sin(a) * rr, 4 + pulse * 3, 0, TAU);
        ctx.fillStyle = 'rgba(220,180,255,0.35)';
        ctx.fill();
      }
    }
  }

  private drawBolts(world: World): void {
    const { ctx } = this;
    for (const b of world.bolts) {
      const k = Math.max(0, b.life / b.maxLife);
      ctx.globalAlpha = k;
      ctx.strokeStyle = '#8fd7ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      const segs = 4;
      for (let i = 1; i <= segs; i++) {
        const t = i / segs;
        const jitter = i === segs ? 0 : rand(-9, 9);
        ctx.lineTo(b.x1 + (b.x2 - b.x1) * t + jitter, b.y1 + (b.y2 - b.y1) * t + rand(-9, 9));
      }
      ctx.stroke();
      this.glow(b.x2, b.y2, 20, '#8fd7ff', 0.4 * k);
    }
    ctx.globalAlpha = 1;
  }

  private drawPickups(world: World): void {
    const { ctx } = this;
    const t = performance.now() / 1000;

    for (const item of world.pickups) {
      const color = PICKUP_COLORS[item.kind];
      const bobY = Math.sin(item.bob) * 3;
      this.glow(item.x, item.y + bobY, 32, color, 0.34);

      ctx.save();
      ctx.translate(item.x, item.y + bobY);
      ctx.rotate(t * 1.3);
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fillStyle = 'rgba(6,12,16,0.92)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.rotate(-t * 1.3);
      ctx.fillStyle = color;
      ctx.font = '700 9px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(PICKUP_LABEL[item.kind], 0, 0.5);
      ctx.restore();
    }
  }

  private drawZombies(world: World): void {
    const { ctx } = this;

    for (const z of world.zombies) {
      const def = z.def;
      const pulse = 0.5 + 0.5 * Math.sin(z.bob);
      this.glow(z.x, z.y, z.radius * 3.6, def.color, 0.1 + pulse * 0.06);

      ctx.save();
      ctx.translate(z.x, z.y);
      ctx.rotate(Math.sin(z.bob) * 0.14);

      ctx.beginPath();
      ctx.arc(0, 0, z.radius, 0, TAU);
      ctx.fillStyle = z.hitFlash > 0 ? 'rgba(255,255,255,0.88)' : '#0b1116';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = def.color;
      ctx.globalAlpha = 0.85;
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(-z.radius * 0.32, -z.radius * 0.26, z.radius * 0.15 + 1.4, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(z.radius * 0.32, -z.radius * 0.26, z.radius * 0.15 + 1.4, 0, TAU);
      ctx.fill();

      if (z.windup > 0) {
        const total = Math.max(0.01, def.windup);
        const k = 1 - z.windup / total;
        ctx.globalAlpha = 0.25 + k * 0.6;
        ctx.strokeStyle = def.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius + 16 * (1 - k), 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius + 3, 0, TAU);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      if (z.kind === 'brute') {
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius + 5 + pulse * 2, 0, TAU);
        ctx.stroke();
      }
      if (z.kind === 'bloater') {
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius * (1 + pulse * 0.12), 0, TAU);
        ctx.fillStyle = def.color;
        ctx.fill();
      }
      if (z.elite) {
        ctx.globalAlpha = 0.75;
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius + 7 + pulse * 3, 0, TAU);
        ctx.stroke();
      }
      if (z.slowT > 0) {
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = '#8fd7ff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius + 11, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();

      if (z.kind === 'shielder' && z.shieldT <= 0) {
        ctx.strokeStyle = 'rgba(150,195,255,0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius + 8, z.facing - 1.0, z.facing + 1.0);
        ctx.stroke();
      }
      if (z.kind === 'bomber' && z.fuse > 0) {
        const k = 1 - z.fuse / Math.max(0.01, def.windup);
        ctx.strokeStyle = `rgba(255,90,60,${0.45 + 0.45 * Math.sin(performance.now() / 60)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius + 30 * (1 - k), 0, TAU);
        ctx.stroke();
      }
      if (z.kind === 'summoner') {
        const spin = performance.now() / 500;
        ctx.strokeStyle = 'rgba(192,132,255,0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius + 9, spin, spin + 2.1);
        ctx.stroke();
      }
      if (z.kind === 'boss') {
        ctx.strokeStyle = 'rgba(255,45,85,0.6)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius + 12 + Math.sin(performance.now() / 240) * 4, 0, TAU);
        ctx.stroke();
      }
    }
  }

  private drawAcids(world: World): void {
    const { ctx } = this;
    for (const a of world.acids) {
      this.glow(a.x, a.y, 26, '#b28bff', 0.36);
      ctx.beginPath();
      ctx.arc(a.x, a.y, 7, 0, TAU);
      ctx.fillStyle = '#e2d4ff';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#b28bff';
      ctx.stroke();
    }
  }

  private drawPlayer(world: World): void {
    const { ctx } = this;
    const p = world.player;
    const aimX = Math.cos(p.aim);
    const aimY = Math.sin(p.aim);

    this.glow(p.x, p.y, 74, '#79f6ff', 0.17);

    const light = ctx.createRadialGradient(p.x, p.y, 14, p.x, p.y, 300);
    light.addColorStop(0, 'rgba(72,190,210,0.11)');
    light.addColorStop(1, 'rgba(72,190,210,0)');
    ctx.fillStyle = light;
    ctx.fillRect(p.x - 300, p.y - 300, 600, 600);

    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.strokeStyle = '#79f6ff';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 11]);
    ctx.beginPath();
    ctx.moveTo(p.x + aimX * 26, p.y + aimY * 26);
    ctx.lineTo(p.x + aimX * 280, p.y + aimY * 280);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, TAU);
    ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : '#08191e';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#79f6ff';
    ctx.globalAlpha = 0.95;
    ctx.stroke();

    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius - 5, 0, TAU);
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.rotate(p.aim);
    ctx.fillStyle = '#d8fdff';
    ctx.fillRect(p.radius - 3, -2.5, 15, 5);
    ctx.restore();

    if (p.infection > 55) {
      const intensity = (p.infection - 55) / 45;
      ctx.save();
      ctx.globalAlpha = 0.25 + intensity * 0.3;
      ctx.strokeStyle = '#ff2bd6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 6 + Math.sin(performance.now() / 160) * 2, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawBullets(world: World): void {
    const { ctx } = this;
    for (const b of world.bullets) {
      const tail = 0.026;
      ctx.beginPath();
      ctx.moveTo(b.x - b.vx * tail, b.y - b.vy * tail);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      this.glow(b.x, b.y, 12, b.color, 0.5);
    }
  }

  private drawNoises(world: World): void {
    const { ctx } = this;
    for (const n of world.noises) {
      const k = 1 - n.life / n.maxLife;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r * (0.15 + k * 0.85), 0, TAU);
      ctx.strokeStyle = toRgba('#ffb347', (1 - k) * 0.16);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  private drawParticles(world: World): void {
    const { ctx } = this;
    for (const pt of world.particles) {
      const k = pt.life / pt.maxLife;
      ctx.globalAlpha = Math.max(0, k);
      if (pt.shape === 'ring') {
        const grow = 1 - k;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.2 + grow * 0.9), 0, TAU);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3 * k + 0.6;
        ctx.stroke();
      } else if (pt.shape === 'spark') {
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      } else if (pt.shape === 'smoke') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.4 - k * 0.4), 0, TAU);
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * k, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawTexts(world: World): void {
    const { ctx } = this;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of world.texts) {
      ctx.globalAlpha = Math.min(1, t.life / t.maxLife);
      ctx.fillStyle = t.color;
      ctx.font = `700 ${t.size}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  private drawDarkness(world: World): void {
    const { ctx, width, height } = this;
    const px = world.player.x - world.camX;
    const py = world.player.y - world.camY;
    const radius = Math.max(width, height) * 0.68 * world.lightMul;
    const grad = ctx.createRadialGradient(px, py, 70, px, py, radius);
    grad.addColorStop(0, 'rgba(4,6,10,0)');
    grad.addColorStop(0.45, 'rgba(4,6,10,0.1)');
    grad.addColorStop(1, 'rgba(4,6,10,0.66)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  private drawScreenFx(world: World): void {
    const { ctx, width, height } = this;

    if (this.scanPattern) {
      ctx.fillStyle = this.scanPattern;
      ctx.fillRect(0, 0, width, height);
    }

    if (world.flash > 0.01) {
      ctx.fillStyle = `rgba(255,60,90,${Math.min(0.45, world.flash * 0.4)})`;
      ctx.fillRect(0, 0, width, height);
    }

    const infection = world.player.infection / 100;
    if (infection > 0.5) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 220);
      const grad = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.3, width / 2, height / 2, Math.max(width, height) * 0.72);
      grad.addColorStop(0, 'rgba(255,43,214,0)');
      grad.addColorStop(1, `rgba(255,43,214,${(infection - 0.5) * 0.55 * (0.6 + pulse * 0.4)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
  }
}
