import { createFrame, pixelsFromRows } from "../lib/spriteOps";
import { uid } from "../lib/ids";
import type { PixelSize, Sprite } from "../types";

export function makeSprite(name: string, rows: string[], colors: Record<string, string>, fps = 6): Sprite {
  const height = rows.length as PixelSize;
  const width = (rows[0]?.length ?? 16) as PixelSize;
  const size = (width === 32 || height === 32 ? 32 : 16) as PixelSize;
  return {
    id: uid("spr"),
    name,
    width: size,
    height: size,
    frames: [createFrame(size, size, pixelsFromRows(rows, colors))],
    fps,
  };
}

export function makeSpriteFrames(
  name: string,
  frames: string[][],
  colors: Record<string, string>,
  fps = 6,
): Sprite {
  const sprite = makeSprite(name, frames[0], colors, fps);
  sprite.frames = frames.map((rows) => {
    const size = sprite.width;
    return createFrame(size, size, pixelsFromRows(rows, colors));
  });
  return sprite;
}
