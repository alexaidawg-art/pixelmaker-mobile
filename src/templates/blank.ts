import { defaultSounds } from "../lib/audio";
import { uid } from "../lib/ids";
import { createRoom } from "../lib/roomOps";
import { createSprite } from "../lib/spriteOps";
import type { GameObjectDef, Project } from "../types";

export function createBlankProject(name = "Untitled Game"): Project {
  const sprite = createSprite("Hero", 16);
  const room = createRoom("Room 1", 20, 12, 16);
  const hero: GameObjectDef = {
    id: uid("obj"),
    name: "Hero",
    spriteId: sprite.id,
    solid: false,
    behavior: "Custom",
    speed: 80,
    gravity: 0,
    jumpForce: 220,
    hp: 3,
    rules: [],
  };
  return {
    id: uid("proj"),
    name,
    version: 1,
    sprites: [sprite],
    objects: [hero],
    rooms: [room],
    sounds: defaultSounds(),
    startRoomId: room.id,
    variables: { score: 0, hp: 3, gold: 0 },
  };
}
