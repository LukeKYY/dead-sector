import { TILE, LEVEL_COLS, LEVEL_ROWS, RUN_CFG } from './config';
import { clamp, randInt, resolveCircleRect, type Rect } from '../core/math';

export interface Room extends Rect {
  cx: number;
  cy: number;
}

export class Level {
  readonly cols = LEVEL_COLS;
  readonly rows = LEVEL_ROWS;
  readonly pixelWidth = LEVEL_COLS * TILE;
  readonly pixelHeight = LEVEL_ROWS * TILE;
  readonly tiles: Uint8Array;
  rooms: Room[] = [];
  spawn = { x: 0, y: 0 };
  gates: Rect[] = [];
  /** 应急闸门等临时障碍 */
  blockers: Rect[] = [];

  constructor() {
    this.tiles = new Uint8Array(this.cols * this.rows);
    this.generate();
  }

  private generate(): void {
    this.rooms = [];

    /** 把地图切成 3×2 的格子，每格放一间房，保证 5 间房一定排得下 */
    const cols = 3;
    const rows = 2;
    const cells = Array.from({ length: cols * rows }, (_, i) => i);
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }

    const cellW = Math.floor((this.cols - 4) / cols);
    const cellH = Math.floor((this.rows - 4) / rows);
    const total = Math.min(RUN_CFG.rooms + 1, cells.length);

    for (let i = 0; i < total; i++) {
      const cell = cells[i];
      const cw = cell % cols;
      const ch = Math.floor(cell / cols);
      const maxW = Math.min(12, cellW - 2);
      const maxH = Math.min(13, cellH - 2);
      const w = randInt(10, Math.max(10, maxW));
      const h = randInt(9, Math.max(9, maxH));
      const x = 2 + cw * cellW + randInt(1, Math.max(1, cellW - w - 2));
      const y = 2 + ch * cellH + randInt(1, Math.max(1, cellH - h - 2));
      this.rooms.push({ x, y, w, h, cx: Math.floor(x + w / 2), cy: Math.floor(y + h / 2) });
    }

    if (this.rooms.length === 0) {
      this.rooms.push({ x: 4, y: 4, w: 12, h: 9, cx: 10, cy: 8 });
    }

    for (const room of this.rooms) {
      for (let y = room.y; y < room.y + room.h; y++) {
        for (let x = room.x; x < room.x + room.w; x++) this.carve(x, y);
      }
    }

    for (let i = 1; i < this.rooms.length; i++) {
      this.carveCorridor(this.rooms[i - 1], this.rooms[i]);
    }

    const start = this.rooms[0];
    this.spawn = { x: start.cx * TILE + TILE / 2, y: start.cy * TILE + TILE / 2 };
  }

  private carve(tx: number, ty: number): void {
    if (tx < 1 || ty < 1 || tx >= this.cols - 1 || ty >= this.rows - 1) return;
    this.tiles[ty * this.cols + tx] = 1;
  }

  private carveCorridor(a: Room, b: Room): void {
    const ax = clamp(a.cx, 1, this.cols - 2);
    const ay = clamp(a.cy, 1, this.rows - 2);
    const bx = clamp(b.cx, 1, this.cols - 2);
    const by = clamp(b.cy, 1, this.rows - 2);

    if (Math.random() < 0.5) {
      for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) {
        this.carve(x, ay);
        this.carve(x, ay + 1);
      }
      for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) {
        this.carve(bx, y);
        this.carve(bx + 1, y);
      }
    } else {
      for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) {
        this.carve(ax, y);
        this.carve(ax + 1, y);
      }
      for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) {
        this.carve(x, by);
        this.carve(x, by + 1);
      }
    }
  }

  isSolid(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0 || tx >= this.cols || ty >= this.rows) return true;
    return this.tiles[ty * this.cols + tx] === 0;
  }

  isSolidAt(x: number, y: number): boolean {
    if (this.isSolid(Math.floor(x / TILE), Math.floor(y / TILE))) return true;
    for (const g of this.gates) {
      if (x >= g.x && x < g.x + g.w && y >= g.y && y < g.y + g.h) return true;
    }
    for (const b of this.blockers) {
      if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return true;
    }
    return false;
  }

  /** 圆形实体与墙体、闸门碰撞修正 */
  collideCircle(x: number, y: number, r: number): { x: number; y: number } {
    let px = x;
    let py = y;
    for (let pass = 0; pass < 3; pass++) {
      const minX = Math.floor((px - r) / TILE);
      const maxX = Math.floor((px + r) / TILE);
      const minY = Math.floor((py - r) / TILE);
      const maxY = Math.floor((py + r) / TILE);
      for (let ty = minY; ty <= maxY; ty++) {
        for (let tx = minX; tx <= maxX; tx++) {
          if (!this.isSolid(tx, ty)) continue;
          const fixed = resolveCircleRect(px, py, r, tx * TILE, ty * TILE, TILE, TILE);
          if (fixed) {
            px = fixed.x;
            py = fixed.y;
          }
        }
      }
      for (const g of this.gates) {
        const fixed = resolveCircleRect(px, py, r, g.x, g.y, g.w, g.h);
        if (fixed) {
          px = fixed.x;
          py = fixed.y;
        }
      }
      for (const b of this.blockers) {
        const fixed = resolveCircleRect(px, py, r, b.x, b.y, b.w, b.h);
        if (fixed) {
          px = fixed.x;
          py = fixed.y;
        }
      }
    }
    return {
      x: clamp(px, r, this.pixelWidth - r),
      y: clamp(py, r, this.pixelHeight - r),
    };
  }

  hasLineOfSight(ax: number, ay: number, bx: number, by: number): boolean {
    const d = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(1, Math.ceil(d / (TILE * 0.45)));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.isSolidAt(ax + (bx - ax) * t, ay + (by - ay) * t)) return false;
    }
    return true;
  }

  roomRect(room: Room): Rect {
    return { x: room.x * TILE, y: room.y * TILE, w: room.w * TILE, h: room.h * TILE };
  }

  /** 房间四周的通道口变成临时闸门 */
  closeGates(room: Room): void {
    this.gates = [];
    const x0 = room.x - 1;
    const x1 = room.x + room.w;
    const y0 = room.y - 1;
    const y1 = room.y + room.h;

    const push = (tx: number, ty: number) => {
      if (this.isSolid(tx, ty)) return;
      this.gates.push({ x: tx * TILE, y: ty * TILE, w: TILE, h: TILE });
    };

    for (let tx = x0; tx <= x1; tx++) {
      push(tx, y0);
      push(tx, y1);
    }
    for (let ty = y0; ty <= y1; ty++) {
      push(x0, ty);
      push(x1, ty);
    }
  }

  clearGates(): void {
    this.gates = [];
  }

  randomPointInRoom(room: Room, inset = 1): { x: number; y: number } {
    for (let i = 0; i < 60; i++) {
      const tx = randInt(room.x + inset, room.x + room.w - 1 - inset);
      const ty = randInt(room.y + inset, room.y + room.h - 1 - inset);
      if (!this.isSolid(tx, ty)) return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
    }
    return { x: room.cx * TILE, y: room.cy * TILE };
  }
}
