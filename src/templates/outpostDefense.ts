import { defaultSounds } from "../lib/audio";
import { uid } from "../lib/ids";
import { makeAction, makeRule } from "../lib/rules";
import { createRoom, placeInstance } from "../lib/roomOps";
import type { GameObjectDef, Project } from "../types";
import { makeSprite } from "./pixel";

const C = {
  k: "#1d2b53",
  w: "#fff1e8",
  s: "#ffccaa",
  r: "#ff004d",
  b: "#29adff",
  g: "#00e436",
  y: "#ffec27",
  o: "#ffa300",
  n: "#ab5236",
  d: "#5f574f",
  p: "#83769c",
  m: "#7e2553",
  t: "#008751",
};

export function createOutpostDefense(): Project {
  const sounds = defaultSounds();
  const select = sounds.find((s) => s.name === "Select")!;
  const laser = sounds.find((s) => s.name === "Laser")!;
  const hit = sounds.find((s) => s.name === "Hit")!;
  const boom = sounds.find((s) => s.name === "Explosion")!;
  const coinSfx = sounds.find((s) => s.name === "Coin")!;

  const unit = makeSprite(
    "Marine",
    [
      "................",
      ".....kkkk.......",
      "....kttttk......",
      "....ktkktk......",
      "....kttttk......",
      ".....kbbk.......",
      "....kbbbbk......",
      "...kb.bb.bk.....",
      ".....kbbk.......",
      ".....k..k.......",
      "....kk..kk......",
      "................",
      "................",
      "................",
      "................",
      "................",
    ],
    C,
  );
  const foe = makeSprite(
    "Raider",
    [
      "................",
      ".....rrrr.......",
      "....rwwwwr......",
      "....rwkkwr......",
      "....rwwwwr......",
      ".....rmmr.......",
      "....rmmmmr......",
      "...rm.mm.mr.....",
      ".....rmmr.......",
      ".....r..r.......",
      "....rr..rr......",
      "................",
      "................",
      "................",
      "................",
      "................",
    ],
    C,
  );
  const rock = makeSprite(
    "Rock",
    [
      "................",
      "................",
      ".....dddd.......",
      "....ddppddd.....",
      "...ddppppddd....",
      "...dppppppdd....",
      "...ddppppddd....",
      "....ddddddd.....",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
    ],
    C,
  );
  const spawner = makeSprite(
    "Beacon",
    [
      "................",
      ".......yy.......",
      "......yyyy......",
      ".......yy.......",
      ".......dd.......",
      "......dddd......",
      ".....dddddd.....",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
    ],
    C,
  );

  const unitObj: GameObjectDef = {
    id: uid("obj"),
    name: "Marine",
    spriteId: unit.id,
    solid: false,
    behavior: "RTS Unit",
    speed: 64,
    gravity: 0,
    jumpForce: 0,
    hp: 4,
    rules: [],
  };
  const foeObj: GameObjectDef = {
    id: uid("obj"),
    name: "Raider",
    spriteId: foe.id,
    solid: false,
    behavior: "Custom",
    speed: 38,
    gravity: 0,
    jumpForce: 0,
    hp: 2,
    rules: [],
  };
  const rockObj: GameObjectDef = {
    id: uid("obj"),
    name: "Rock",
    spriteId: rock.id,
    solid: true,
    behavior: "Solid Wall",
    speed: 0,
    gravity: 0,
    jumpForce: 0,
    hp: 1,
    rules: [],
  };
  const beaconObj: GameObjectDef = {
    id: uid("obj"),
    name: "Wave Beacon",
    spriteId: spawner.id,
    solid: false,
    behavior: "Custom",
    speed: 0,
    gravity: 0,
    jumpForce: 0,
    hp: 1,
    rules: [],
  };

  unitObj.rules = [
    makeRule("On Tap Object", [makeAction("Play SFX", { soundId: select.id })]),
    makeRule("On Tap Canvas", [makeAction("Move Toward Tap")]),
    makeRule("On Action B", [makeAction("Spawn", { objectId: unitObj.id }), makeAction("Change/Set Variable", { variable: "gold", value: -3, mode: "change" })]),
    makeRule(
      "On Collide With",
      [makeAction("Play SFX", { soundId: laser.id }), makeAction("Destroy Other"), makeAction("Change/Set Variable", { variable: "gold", value: 2, mode: "change" }), makeAction("Change/Set Variable", { variable: "score", value: 15, mode: "change" })],
      { targetObjectId: foeObj.id },
    ),
  ];
  foeObj.rules = [
    makeRule("On Step", [makeAction("Move / Set Velocity", { vx: 0, vy: 28 })]),
    makeRule(
      "On Collide With",
      [makeAction("Play SFX", { soundId: hit.id }), makeAction("Change/Set Variable", { variable: "hp", value: -1, mode: "change" })],
      { targetObjectId: unitObj.id },
    ),
  ];
  beaconObj.rules = [
    makeRule("Every N Seconds", [makeAction("Spawn", { objectId: foeObj.id }), makeAction("Play SFX", { soundId: boom.id })], {
      seconds: 3.5,
    }),
  ];

  let room = createRoom("Outpost", 16, 12, 16);
  room.bgColor = "#125359";
  room.cameraFollow = false;
  room = placeInstance(room, unitObj.id, 4, 9);
  room = placeInstance(room, unitObj.id, 7, 9);
  room = placeInstance(room, unitObj.id, 10, 9);
  room = placeInstance(room, beaconObj.id, 8, 1);
  room = placeInstance(room, rockObj.id, 3, 5);
  room = placeInstance(room, rockObj.id, 12, 6);
  room = placeInstance(room, rockObj.id, 6, 6);

  return {
    id: uid("proj"),
    name: "Outpost Defense",
    version: 1,
    sprites: [unit, foe, rock, spawner],
    objects: [unitObj, foeObj, rockObj, beaconObj],
    rooms: [room],
    sounds,
    startRoomId: room.id,
    variables: { score: 0, hp: 8, gold: 6 },
  };
}
