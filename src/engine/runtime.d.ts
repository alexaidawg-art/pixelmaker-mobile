import type { Project, SoundDef } from "../types";

export interface HudState {
  score: number;
  hp: number;
  gold: number;
  room: string;
  won: boolean;
  message: string;
}

export interface RuntimeOptions {
  onHud?: (hud: HudState) => void;
  onMessage?: (message: string) => void;
  onWin?: () => void;
  headless?: boolean;
  playSound?: (sound: SoundDef) => void;
}

export interface RuntimeInstance {
  id: string;
  objectId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  grounded: boolean;
  facing: number;
  patrolDir: number;
  selected: boolean;
  targetX: number | null;
  targetY: number | null;
  alive: boolean;
  w: number;
  h: number;
}

export interface GameRuntime {
  start(): void;
  stop(): void;
  restart(): void;
  step(dt: number): void;
  resize(): void;
  setInput(partial: Record<string, unknown>): void;
  tapCanvas(x: number, y: number): void;
  getState(): {
    roomId: string;
    instances: RuntimeInstance[];
    vars: Record<string, number>;
    cameraX: number;
    cameraY: number;
    message: string;
    won: boolean;
    selectedId: string | null;
  };
  loadRoom(id: string): void;
}

export function createGameRuntime(
  project: Project,
  canvas: HTMLCanvasElement | null,
  options?: RuntimeOptions,
): GameRuntime;

export function runtimeSourceForExport(): string;
