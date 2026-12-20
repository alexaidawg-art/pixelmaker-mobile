import { useEffect, useRef, useState } from "react";
import { createGameRuntime, type GameRuntime, type HudState } from "../engine/runtime.js";
import type { Project } from "../types";

export function PlayMode({ project, onExit }: { project: Project; onExit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runtimeRef = useRef<GameRuntime | null>(null);
  const [hud, setHud] = useState<HudState>({ score: 0, hp: 0, gold: 0, room: "", won: false, message: "" });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const runtime = createGameRuntime(project, canvas, { onHud: setHud });
    runtimeRef.current = runtime;
    runtime.start();
    const onResize = () => runtime.resize();
    window.addEventListener("resize", onResize);
    const onKeyDown = (e: KeyboardEvent) => {
      const map: Record<string, string> = {
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowUp: "up",
        ArrowDown: "down",
        KeyZ: "a",
        Space: "a",
        KeyX: "b",
      };
      const key = map[e.code];
      if (!key) return;
      e.preventDefault();
      runtime.setInput({ [key]: true });
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const map: Record<string, string> = {
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowUp: "up",
        ArrowDown: "down",
        KeyZ: "a",
        Space: "a",
        KeyX: "b",
      };
      const key = map[e.code];
      if (!key) return;
      runtime.setInput({ [key]: false });
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      runtime.stop();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [project]);

  function hold(key: string, value: boolean) {
    runtimeRef.current?.setInput({ [key]: value });
  }

  return (
    <div className="play-shell" data-testid="play-mode">
      <div className="hud">
        <span data-testid="hud-score">Score {hud.score}</span>
        <span data-testid="hud-hp">HP {hud.hp}</span>
        <span data-testid="hud-gold">Gold {hud.gold}</span>
        <span className="grow">{hud.room}{hud.won ? " — WIN" : ""}</span>
        <button
          data-testid="play-restart"
          onClick={() => {
            runtimeRef.current?.restart();
            runtimeRef.current?.start();
          }}
        >
          Restart
        </button>
        <button data-testid="play-back" onClick={onExit}>
          Editor
        </button>
      </div>
      <div className="play-stage">
        <canvas ref={canvasRef} data-testid="play-canvas" />
      </div>
      <div className="touch-pad">
        <div className="dpad">
          <span />
          <HoldButton testId="btn-up" label="▲" onHold={(v) => hold("up", v)} />
          <span />
          <HoldButton testId="btn-left" label="◀" onHold={(v) => hold("left", v)} />
          <span />
          <HoldButton testId="btn-right" label="▶" onHold={(v) => hold("right", v)} />
          <span />
          <HoldButton testId="btn-down" label="▼" onHold={(v) => hold("down", v)} />
          <span />
        </div>
        <div className="ab">
          <HoldButton testId="btn-b" label="B" onHold={(v) => hold("b", v)} />
          <HoldButton testId="btn-a" label="A" onHold={(v) => hold("a", v)} />
        </div>
      </div>
    </div>
  );
}

function HoldButton({ testId, label, onHold }: { testId: string; label: string; onHold: (v: boolean) => void }) {
  return (
    <button
      data-testid={testId}
      onPointerDown={(e) => {
        e.preventDefault();
        onHold(true);
      }}
      onPointerUp={() => onHold(false)}
      onPointerLeave={() => onHold(false)}
      onPointerCancel={() => onHold(false)}
    >
      {label}
    </button>
  );
}
