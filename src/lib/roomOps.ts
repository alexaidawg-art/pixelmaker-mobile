import { uid } from "./ids";
import type { Room, RoomInstance } from "../types";

export function createRoom(name: string, cols = 20, rows = 12, gridSize = 16): Room {
  return {
    id: uid("room"),
    name,
    cols,
    rows,
    gridSize,
    bgColor: "#1d2b53",
    cameraFollow: true,
    showGrid: true,
    instances: [],
  };
}

export function placeInstance(room: Room, objectId: string, gx: number, gy: number): Room {
  if (gx < 0 || gy < 0 || gx >= room.cols || gy >= room.rows) return room;
  const exists = room.instances.some((inst) => inst.x === gx && inst.y === gy);
  const filtered = room.instances.filter((inst) => !(inst.x === gx && inst.y === gy));
  const inst: RoomInstance = { id: uid("inst"), objectId, x: gx, y: gy };
  return { ...room, instances: exists ? [...filtered, inst] : [...room.instances, inst] };
}

export function eraseAt(room: Room, gx: number, gy: number): Room {
  return { ...room, instances: room.instances.filter((inst) => !(inst.x === gx && inst.y === gy)) };
}

export function clearRoom(room: Room): Room {
  return { ...room, instances: [] };
}

export function renameRoom(room: Room, name: string): Room {
  return { ...room, name };
}
