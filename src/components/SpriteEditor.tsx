import { useEffect, useMemo, useRef, useState } from "react";
import { RETRO_PALETTE } from "../lib/palette";
import {
  UndoStack,
  clearPixels,
  createFrame,
  drawPixel,
  floodFill,
  mirrorX,
} from "../lib/spriteOps";
import type { Project, Sprite } from "../types";

type Tool = "pencil" | "eraser" | "fill" | "eyedropper";

export function SpriteEditor({
  project,
  onChange,
}: {
  project: Project;
  onChange: (next: Project) => void;
}) {
  const [spriteId, setSpriteId] = useState(project.sprites[0]?.id ?? "");
  const sprite = project.sprites.find((s) => s.id === spriteId) ?? project.sprites[0];
  const [frameIndex, setFrameIndex] = useState(0);
  const [tool, setTool] = useState<Tool>("pencil");
  const [color, setColor] = useState(RETRO_PALETTE[8]);
  const [onion, setOnion] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [previewFrame, setPreviewFrame] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const history = useRef(new UndoStack<string[]>(sprite?.frames[0]?.pixels ?? []));
  const drawing = useRef(false);

  useEffect(() => {
    if (!project.sprites.some((s) => s.id === spriteId) && project.sprites[0]) {
      setSpriteId(project.sprites[0].id);
    }
  }, [project.sprites, spriteId]);

  useEffect(() => {
    setFrameIndex(0);
  }, [sprite?.id]);

  const frame = sprite?.frames[Math.min(frameIndex, (sprite?.frames.length ?? 1) - 1)];

  useEffect(() => {
    if (frame) history.current = new UndoStack(frame.pixels.slice());
  }, [sprite?.id, frame?.id]);

  useEffect(() => {
    if (!playing || !sprite) return;
    const id = window.setInterval(() => {
      setPreviewFrame((f) => (f + 1) % sprite.frames.length);
    }, 1000 / Math.max(1, sprite.fps));
    return () => window.clearInterval(id);
  }, [playing, sprite]);

  const pixels = frame?.pixels ?? [];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sprite || !frame) return;
    const scale = sprite.width === 16 ? 16 : 10;
    canvas.width = sprite.width * scale;
    canvas.height = sprite.height * scale;
    canvas.style.width = `${sprite.width * scale}px`;
    canvas.style.height = `${sprite.height * scale}px`;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < sprite.height; y++) {
      for (let x = 0; x < sprite.width; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? "#2a2340" : "#1b1630";
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    if (onion && frameIndex > 0) {
      paintPixels(ctx, sprite.frames[frameIndex - 1].pixels, sprite.width, scale, 0.28);
    }
    paintPixels(ctx, pixels, sprite.width, scale, 1);
  }, [sprite, frame, pixels, onion, frameIndex]);

  const previewPixels = useMemo(() => {
    if (!sprite) return [];
    return sprite.frames[playing ? previewFrame : frameIndex]?.pixels ?? [];
  }, [sprite, playing, previewFrame, frameIndex]);

  if (!sprite || !frame) return <div className="panel">No sprites yet.</div>;

  function commit(nextPixels: string[]) {
    history.current.push(nextPixels);
    updateFrame(nextPixels);
  }

  function updateFrame(nextPixels: string[]) {
    const sprites = project.sprites.map((s) => {
      if (s.id !== sprite.id) return s;
      const frames = s.frames.map((f, i) => (i === frameIndex ? { ...f, pixels: nextPixels } : f));
      return { ...s, frames };
    });
    onChange({ ...project, sprites });
  }

  function paintAt(clientX: number, clientY: number, canvas: HTMLCanvasElement) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((clientX - rect.left) / rect.width) * sprite.width);
    const y = Math.floor(((clientY - rect.top) / rect.height) * sprite.height);
    if (tool === "eyedropper") {
      const picked = frame.pixels[y * sprite.width + x];
      if (picked) setColor(picked);
      return;
    }
    let next = history.current.current;
    if (tool === "pencil") next = drawPixel(next, sprite.width, sprite.height, x, y, color);
    if (tool === "eraser") next = drawPixel(next, sprite.width, sprite.height, x, y, "");
    if (tool === "fill") next = floodFill(next, sprite.width, sprite.height, x, y, color);
    history.current.push(next);
    updateFrame(next);
  }

  function addSprite(size: 16 | 32) {
    const next: Sprite = {
      id: `spr_${Math.random().toString(36).slice(2, 8)}`,
      name: `Sprite ${project.sprites.length + 1}`,
      width: size,
      height: size,
      frames: [createFrame(size, size)],
      fps: 6,
    };
    onChange({ ...project, sprites: [...project.sprites, next] });
    setSpriteId(next.id);
  }

  return (
    <div className="panel" data-testid="sprite-editor">
      <div className="row">
        <select data-testid="sprite-select" value={sprite.id} onChange={(e) => setSpriteId(e.target.value)}>
          {project.sprites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.width}x{s.height})
            </option>
          ))}
        </select>
        <button data-testid="add-sprite-16" onClick={() => addSprite(16)}>
          +16
        </button>
        <button data-testid="add-sprite-32" onClick={() => addSprite(32)}>
          +32
        </button>
      </div>
      <div className="row">
        {(["pencil", "eraser", "fill", "eyedropper"] as Tool[]).map((t) => (
          <button key={t} data-testid={`tool-${t}`} className={tool === t ? "active" : ""} onClick={() => setTool(t)}>
            {t}
          </button>
        ))}
        <button
          data-testid="tool-mirror"
          onClick={() => commit(mirrorX(frame.pixels, sprite.width, sprite.height))}
        >
          Mirror X
        </button>
        <button data-testid="tool-undo" onClick={() => updateFrame(history.current.undo())}>
          Undo
        </button>
        <button data-testid="tool-redo" onClick={() => updateFrame(history.current.redo())}>
          Redo
        </button>
        <button data-testid="tool-clear" onClick={() => commit(clearPixels(sprite.width, sprite.height))}>
          Clear
        </button>
      </div>
      <div className="canvas-wrap">
        <canvas
          ref={canvasRef}
          className="pixel"
          data-testid="sprite-canvas"
          onPointerDown={(e) => {
            drawing.current = true;
            (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
            paintAt(e.clientX, e.clientY, e.currentTarget);
          }}
          onPointerMove={(e) => {
            if (!drawing.current || tool === "fill" || tool === "eyedropper") return;
            paintAt(e.clientX, e.clientY, e.currentTarget);
          }}
          onPointerUp={() => {
            drawing.current = false;
          }}
        />
      </div>
      <div className="row">
        <button data-testid="add-frame" onClick={() => {
          const frames = [...sprite.frames, createFrame(sprite.width, sprite.height, frame.pixels)];
          onChange({
            ...project,
            sprites: project.sprites.map((s) => (s.id === sprite.id ? { ...s, frames } : s)),
          });
          setFrameIndex(frames.length - 1);
        }}>
          Add Frame
        </button>
        <button
          data-testid="dup-frame"
          onClick={() => {
            const frames = [...sprite.frames];
            frames.splice(frameIndex + 1, 0, createFrame(sprite.width, sprite.height, frame.pixels));
            onChange({
              ...project,
              sprites: project.sprites.map((s) => (s.id === sprite.id ? { ...s, frames } : s)),
            });
          }}
        >
          Duplicate
        </button>
        <button
          data-testid="del-frame"
          onClick={() => {
            if (sprite.frames.length <= 1) return;
            const frames = sprite.frames.filter((_, i) => i !== frameIndex);
            onChange({
              ...project,
              sprites: project.sprites.map((s) => (s.id === sprite.id ? { ...s, frames } : s)),
            });
            setFrameIndex(Math.max(0, frameIndex - 1));
          }}
        >
          Delete
        </button>
        <button data-testid="play-anim" onClick={() => setPlaying((p) => !p)}>
          {playing ? "Stop" : "Play"}
        </button>
        <label className="row">
          FPS
          <input
            data-testid="fps-control"
            type="range"
            min={1}
            max={16}
            value={sprite.fps}
            onChange={(e) =>
              onChange({
                ...project,
                sprites: project.sprites.map((s) => (s.id === sprite.id ? { ...s, fps: Number(e.target.value) } : s)),
              })
            }
          />
          {sprite.fps}
        </label>
        <button data-testid="onion-skin" className={onion ? "active" : ""} onClick={() => setOnion((v) => !v)}>
          Onion Skin
        </button>
        <Preview pixels={previewPixels} size={sprite.width} />
      </div>
      <div className="frames">
        {sprite.frames.map((f, i) => (
          <button key={f.id} className={`frame-thumb ${i === frameIndex ? "active" : ""}`} onClick={() => setFrameIndex(i)}>
            {i + 1}
          </button>
        ))}
      </div>
      <div className="palette">
        {RETRO_PALETTE.map((c) => (
          <button
            key={c}
            className={`swatch ${color === c ? "active" : ""}`}
            style={{ background: c }}
            data-testid={`swatch-${c}`}
            onClick={() => setColor(c)}
          />
        ))}
      </div>
      <label className="field">
        Custom color
        <input data-testid="custom-color" type="color" value={color} onChange={(e) => setColor(e.target.value)} />
      </label>
    </div>
  );
}

function paintPixels(
  ctx: CanvasRenderingContext2D,
  pixels: string[],
  width: number,
  scale: number,
  alpha: number,
) {
  ctx.globalAlpha = alpha;
  for (let i = 0; i < pixels.length; i++) {
    const color = pixels[i];
    if (!color) continue;
    const x = i % width;
    const y = Math.floor(i / width);
    ctx.fillStyle = color;
    ctx.fillRect(x * scale, y * scale, scale, scale);
  }
  ctx.globalAlpha = 1;
}

function Preview({ pixels, size }: { pixels: string[]; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, size, size);
    pixels.forEach((color, i) => {
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(i % size, Math.floor(i / size), 1, 1);
    });
  }, [pixels, size]);
  return <canvas ref={ref} className="pixel" width={size} height={size} style={{ width: 48, height: 48 }} />;
}
