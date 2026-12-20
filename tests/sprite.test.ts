import { describe, expect, it } from "vitest";
import { UndoStack, drawPixel, emptyPixels, floodFill, mirrorX } from "../src/lib/spriteOps";

describe("sprite editing", () => {
  it("draws and erases pixels", () => {
    let pixels = emptyPixels(16, 16);
    pixels = drawPixel(pixels, 16, 16, 2, 3, "#ff004d");
    expect(pixels[3 * 16 + 2]).toBe("#ff004d");
    pixels = drawPixel(pixels, 16, 16, 2, 3, "");
    expect(pixels[3 * 16 + 2]).toBe("");
  });

  it("flood fills a region", () => {
    let pixels = emptyPixels(4, 4);
    pixels = drawPixel(pixels, 4, 4, 0, 0, "#fff");
    pixels = drawPixel(pixels, 4, 4, 1, 0, "#fff");
    pixels = floodFill(pixels, 4, 4, 3, 3, "#29adff");
    expect(pixels[3 * 4 + 3]).toBe("#29adff");
    expect(pixels[0]).toBe("#fff");
    expect(pixels[1]).toBe("#fff");
  });

  it("mirrors pixels on X", () => {
    let pixels = emptyPixels(4, 2);
    pixels = drawPixel(pixels, 4, 2, 0, 0, "#ffec27");
    const mirrored = mirrorX(pixels, 4, 2);
    expect(mirrored[3]).toBe("#ffec27");
    expect(mirrored[0]).toBe("");
  });

  it("undoes and redoes edits", () => {
    const stack = new UndoStack(emptyPixels(2, 2));
    const drawn = drawPixel(stack.current, 2, 2, 0, 0, "#00e436");
    stack.push(drawn);
    expect(stack.current[0]).toBe("#00e436");
    stack.undo();
    expect(stack.current[0]).toBe("");
    stack.redo();
    expect(stack.current[0]).toBe("#00e436");
  });
});
