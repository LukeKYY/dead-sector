import { TILE, LEVEL_COLS, LEVEL_ROWS, RUN_CFG } from './config';
import { clamp, randInt, rectsOverlap, resolveCircleRect, type Rect } from '../core/math';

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

  constructor() {
    this.tiles = new Uint8Array(this.cols * this.rows);
    this.generate();
  }

  private generate(): void {
    for (let attempt = 0; attempt < 16; attempt++) {
      this.rooms = [];
      for (let i = 0; i < 800 && this.rooms.length < RUN_CFG.rooms; i++) {
        const w = randInt(12, 15);
        const h = randInt(10, 13);
        const x = randInt(2, this.cols - w - 3);
        const y = randInt(2, this.rows - h - 3);
        const room: Room = { x, y, w, h, cx: Math.floor(x + w / 2), cy: Math.floor(y + h / 2) };
        if (this.rooms.some((r) => rectsOverlap(r, room, 2))) continue;
        this.rooms.push(room);
      }
      if (this.rooms.length >= RUN_CFG.rooms) break;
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
