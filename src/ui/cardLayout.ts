export const CARD_W = 236;
export const CARD_H = 178;
export const CARD_GAP = 22;

export interface CardRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 窄窗口下整体等比缩小，避免三张卡溢出屏幕 */
export function cardScale(screenW: number): number {
  const total = CARD_W * 3 + CARD_GAP * 2;
  return Math.min(1, (screenW - 40) / total);
}

/** 三选一卡片的屏幕布局，世界层做点击判定、UI 层做绘制，必须共用 */
export function cardRect(index: number, screenW: number, screenH: number): CardRect {
  const s = cardScale(screenW);
  const w = CARD_W * s;
  const h = CARD_H * s;
  const gap = CARD_GAP * s;
  const total = w * 3 + gap * 2;
  const x0 = (screenW - total) / 2;
  return {
    x: x0 + index * (w + gap),
    y: screenH * 0.5 - h / 2 + 26 * s,
    w,
    h,
  };
}

export function pointInCard(px: number, py: number, r: CardRect): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}
