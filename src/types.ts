export type PixelSize = 16 | 32;

export type BehaviorPreset =
  | "Platformer Hero"
  | "Top-Down Hero"
  | "RTS Unit"
  | "Solid Wall"
  | "Patrol Enemy"
  | "Collectible"
  | "Goal/Portal"
  | "Custom";

export type EventType =
  | "On Create"
  | "On Step"
  | "On D-Pad / Move"
  | "On Action A"
  | "On Action B"
  | "On Tap Canvas"
  | "On Tap Object"
  | "On Collide With"
  | "Every N Seconds"
  | "When Variable >= Value";

export type ActionType =
  | "Move / Set Velocity"
  | "Jump"
  | "Move Toward Tap"
  | "Spawn"
  | "Destroy Self"
  | "Destroy Other"
  | "Change/Set Variable"
  | "Play SFX"
  | "Show Message"
  | "Patrol Reverse"
  | "Next Room"
  | "Restart Room"
  | "Win Game";

export type Waveform = "square" | "sawtooth" | "triangle" | "sine";

export interface SpriteFrame {
  id: string;
  pixels: string[];
}

export interface Sprite {
  id: string;
  name: string;
  width: PixelSize;
  height: PixelSize;
  frames: SpriteFrame[];
  fps: number;
}

export interface GameAction {
  id: string;
  type: ActionType;
  vx?: number;
  vy?: number;
  objectId?: string;
  variable?: string;
  value?: number;
  mode?: "set" | "change";
  soundId?: string;
  message?: string;
}

export interface EventRule {
  id: string;
  event: EventType;
  targetObjectId?: string;
  seconds?: number;
  variable?: string;
  value?: number;
  actions: GameAction[];
}

export interface GameObjectDef {
  id: string;
  name: string;
  spriteId: string | null;
  solid: boolean;
  behavior: BehaviorPreset;
  speed: number;
  gravity: number;
  jumpForce: number;
  hp: number;
  rules: EventRule[];
}

export interface RoomInstance {
  id: string;
  objectId: string;
  x: number;
  y: number;
}

export interface Room {
  id: string;
  name: string;
  cols: number;
  rows: number;
  gridSize: number;
  bgColor: string;
  cameraFollow: boolean;
  showGrid: boolean;
  instances: RoomInstance[];
}

export interface SoundDef {
  id: string;
  name: string;
  waveform: Waveform;
  frequency: number;
  pitchSlide: number;
  duration: number;
}

export interface Project {
  id: string;
  name: string;
  version: 1;
  sprites: Sprite[];
  objects: GameObjectDef[];
  rooms: Room[];
  sounds: SoundDef[];
  startRoomId: string;
  variables: Record<string, number>;
}

export interface ProjectIndex {
  currentId: string | null;
  projects: Record<string, Project>;
}

export const BEHAVIORS: BehaviorPreset[] = [
  "Platformer Hero",
  "Top-Down Hero",
  "RTS Unit",
  "Solid Wall",
  "Patrol Enemy",
  "Collectible",
  "Goal/Portal",
  "Custom",
];

export const EVENTS: EventType[] = [
  "On Create",
  "On Step",
  "On D-Pad / Move",
  "On Action A",
  "On Action B",
  "On Tap Canvas",
  "On Tap Object",
  "On Collide With",
  "Every N Seconds",
  "When Variable >= Value",
];

export const ACTIONS: ActionType[] = [
  "Move / Set Velocity",
  "Jump",
  "Move Toward Tap",
  "Spawn",
  "Destroy Self",
  "Destroy Other",
  "Change/Set Variable",
  "Play SFX",
  "Show Message",
  "Patrol Reverse",
  "Next Room",
  "Restart Room",
  "Win Game",
];
