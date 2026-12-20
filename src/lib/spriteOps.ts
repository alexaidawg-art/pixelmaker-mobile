import { uid } from "./ids";
import type { Sprite, SpriteFrame } from "../types";

export function emptyPixels(width: number, height: number): string[] {
  return Array.from({ length: width * height }, () => "");
}

export function clonePixels(pixels: string[]): string[] {
  return pixels.slice();
}

export function idx(x: number, y: number, width: number): number {
  return y * width + x;
}

export function inBounds(x: number, y: number, width: number, height: number): boolean {
  return x >= 0 && y >= 0 && x < width && y < height;
}

export function drawPixel(
  pixels: string[],
  width: number,
  height: number,
  x: number,
  y: number,
  color: string,
): string[] {
  if (!inBounds(x, y, width, height)) return pixels;
  const next = clonePixels(pixels);
  next[idx(x, y, width)] = color;
  return next;
}

export function floodFill(
  pixels: string[],
  width: number,
  height: number,
  x: number,
  y: number,
  color: string,
): string[] {
  if (!inBounds(x, y, width, height)) return pixels;
  const target = pixels[idx(x, y, width)];
  if (target === color) return pixels;
  const next = clonePixels(pixels);
  const stack: Array<[number, number]> = [[x, y]];
  while (stack.length) {
    const [cx, cy] = stack.pop()!;
    if (!inBounds(cx, cy, width, height)) continue;
    const i = idx(cx, cy, width);
    if (next[i] !== target) continue;
    next[i] = color;
    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }
  return next;
}

export function mirrorX(pixels: string[], width: number, height: number): string[] {
  const next = emptyPixels(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      next[idx(width - 1 - x, y, width)] = pixels[idx(x, y, width)];
    }
  }
  return next;
}

export function clearPixels(width: number, height: number): string[] {
  return emptyPixels(width, height);
}

export function createFrame(width: number, height: number, pixels?: string[]): SpriteFrame {
  return { id: uid("frm"), pixels: pixels ? clonePixels(pixels) : emptyPixels(width, height) };
}

export function createSprite(name: string, size: 16 | 32 = 16): Sprite {
  return {
    id: uid("spr"),
    name,
    width: size,
    height: size,
    frames: [createFrame(size, size)],
    fps: 6,
  };
}

export class UndoStack<T> {
  private past: T[] = [];
  private future: T[] = [];
  constructor(private present: T) {}

  get current(): T {
    return this.present;
  }

  push(next: T): T {
    this.past.push(this.present);
    this.present = next;
    this.future = [];
    return this.present;
  }

  undo(): T {
    if (!this.past.length) return this.present;
    this.future.push(this.present);
    this.present = this.past.pop()!;
    return this.present;
  }

  redo(): T {
    if (!this.future.length) return this.present;
    this.past.push(this.present);
    this.present = this.future.pop()!;
    return this.present;
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }
}

export function pixelsFromRows(rows: string[], colorMap: Record<string, string>): string[] {
  const height = rows.length;
  const width = rows[0]?.length ?? 0;
  const pixels = emptyPixels(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const ch = rows[y][x] ?? ".";
      pixels[idx(x, y, width)] = ch === "." ? "" : colorMap[ch] ?? "";
    }
  }
  return pixels;
}
