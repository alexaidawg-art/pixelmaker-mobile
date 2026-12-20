import { defaultSounds } from "../lib/audio";
import { uid } from "../lib/ids";
import { makeAction, makeRule } from "../lib/rules";
import { createRoom, placeInstance } from "../lib/roomOps";
import type { GameObjectDef, Project, Room } from "../types";
import { makeSprite } from "./pixel";

const C = {
  k: "#111d35",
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
  t: "#125359",
};

export function createDungeonQuest(): Project {
  const sounds = defaultSounds();
  const coinSfx = sounds.find((s) => s.name === "Coin")!;
  const hit = sounds.find((s) => s.name === "Hit")!;
  const select = sounds.find((s) => s.name === "Select")!;
  const power = sounds.find((s) => s.name === "Powerup")!;
  const laser = sounds.find((s) => s.name === "Laser")!;

  const hero = makeSprite(
    "Adventurer",
    [
      "................",
      ".....kkkk.......",
      "....kssssk......",
      "....kskksk......",
      "....kssssk......",
      ".....kmmk.......",
      "....kbbbbk......",
      "...kbwbbwbk.....",
      "...k.bbbb.k.....",
      ".....kbbk.......",
      ".....k..k.......",
      "....kk..kk......",
      "................",
      "................",
      "................",
      "................",
    ],
    C,
  );
  const wall = makeSprite(
    "Dungeon Wall",
    [
      "pppppppppppppppp",
      "pddddddddddddddp",
      "pd.dd.dd.dd.dd.p",
      "pddddddddddddddp",
      "pppppppppppppppp",
      "pddddddddddddddp",
      "pd.dd.dd.dd.dd.p",
      "pddddddddddddddp",
      "pppppppppppppppp",
      "pddddddddddddddp",
      "pd.dd.dd.dd.dd.p",
      "pddddddddddddddp",
      "pppppppppppppppp",
      "pddddddddddddddp",
      "pd.dd.dd.dd.dd.p",
      "pppppppppppppppp",
    ],
    C,
  );
  const chest = makeSprite(
    "Treasure",
    [
      "................",
      "................",
      "...oooooooooo...",
      "..oyyyyyyyyyyo..",
      "..oyywwwwwwyyo..",
      "..oooooooooooo..",
      "..onnnnnnnnnno..",
      "..onnnyyyynnno..",
      "..onnnnnnnnnno..",
      "..oooooooooooo..",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
    ],
    C,
  );
  const enemy = makeSprite(
    "Bat",
    [
      "................",
      "................",
      ".m..........m...",
      "mm.m......m.mm..",
      ".mmmmmmmmmmmm...",
      "..mmkmmmmkmm....",
      "...mmmmmmmm.....",
      "....m.mm.m......",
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
  const sign = makeSprite(
    "Sign",
    [
      "................",
      "...nnnnnnnnnn...",
      "...nwwwwwwwwn...",
      "...nwkkkkkkwwn..",
      "...nwwwwwwwwn...",
      "...nnnnnnnnnn...",
      "......nnn.......",
      "......nnn.......",
      "......nnn.......",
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
  const door = makeSprite(
    "Door",
    [
      "................",
      "....nnnnnnnn....",
      "...noooooooon...",
      "...no......on...",
      "...no......on...",
      "...no...y..on...",
      "...no......on...",
      "...no......on...",
      "...no......on...",
      "...noooooooon...",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
    ],
    C,
  );
  const slash = makeSprite(
    "Slash",
    [
      "................",
      "..........ww....",
      ".........ww.....",
      "........ww......",
      ".......ww.......",
      "......ww........",
      ".....ww.........",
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

  const heroObj: GameObjectDef = {
    id: uid("obj"),
    name: "Adventurer",
    spriteId: hero.id,
    solid: false,
    behavior: "Top-Down Hero",
    speed: 78,
    gravity: 0,
    jumpForce: 0,
    hp: 5,
    rules: [],
  };
  const wallObj: GameObjectDef = {
    id: uid("obj"),
    name: "Wall",
    spriteId: wall.id,
    solid: true,
    behavior: "Solid Wall",
    speed: 0,
    gravity: 0,
    jumpForce: 0,
    hp: 1,
    rules: [],
  };
  const chestObj: GameObjectDef = {
    id: uid("obj"),
    name: "Chest",
    spriteId: chest.id,
    solid: false,
    behavior: "Collectible",
    speed: 0,
    gravity: 0,
    jumpForce: 0,
    hp: 1,
    rules: [],
  };
  const batObj: GameObjectDef = {
    id: uid("obj"),
    name: "Bat",
    spriteId: enemy.id,
    solid: false,
    behavior: "Patrol Enemy",
    speed: 42,
    gravity: 0,
    jumpForce: 0,
    hp: 2,
    rules: [],
  };
  const signObj: GameObjectDef = {
    id: uid("obj"),
    name: "Sign",
    spriteId: sign.id,
    solid: true,
    behavior: "Custom",
    speed: 0,
    gravity: 0,
    jumpForce: 0,
    hp: 1,
    rules: [],
  };
  const doorObj: GameObjectDef = {
    id: uid("obj"),
    name: "Door",
    spriteId: door.id,
    solid: false,
    behavior: "Goal/Portal",
    speed: 0,
    gravity: 0,
    jumpForce: 0,
    hp: 1,
    rules: [],
  };
  const slashObj: GameObjectDef = {
    id: uid("obj"),
    name: "Slash",
    spriteId: slash.id,
    solid: false,
    behavior: "Custom",
    speed: 0,
    gravity: 0,
    jumpForce: 0,
    hp: 1,
    rules: [],
  };

  heroObj.rules = [
    makeRule("On D-Pad / Move", [makeAction("Move / Set Velocity")]),
    makeRule("On Action A", [makeAction("Spawn", { objectId: slashObj.id }), makeAction("Play SFX", { soundId: laser.id })]),
    makeRule(
      "On Collide With",
      [makeAction("Change/Set Variable", { variable: "hp", value: -1, mode: "change" }), makeAction("Play SFX", { soundId: hit.id })],
      { targetObjectId: batObj.id },
    ),
  ];
  chestObj.rules = [
    makeRule(
      "On Collide With",
      [
        makeAction("Destroy Self"),
        makeAction("Change/Set Variable", { variable: "gold", value: 5, mode: "change" }),
        makeAction("Play SFX", { soundId: coinSfx.id }),
      ],
      { targetObjectId: heroObj.id },
    ),
  ];
  signObj.rules = [
    makeRule("On Tap Object", [
      makeAction("Show Message", { message: "The east door leads deeper." }),
      makeAction("Play SFX", { soundId: select.id }),
    ]),
  ];
  doorObj.rules = [
    makeRule("On Collide With", [makeAction("Play SFX", { soundId: power.id }), makeAction("Next Room")], {
      targetObjectId: heroObj.id,
    }),
  ];
  slashObj.rules = [
    makeRule("On Create", [makeAction("Destroy Self")]),
    makeRule("On Collide With", [makeAction("Destroy Other"), makeAction("Change/Set Variable", { variable: "score", value: 20, mode: "change" })], {
      targetObjectId: batObj.id,
    }),
  ];
  // Slash should live a moment; On Create destroy is too fast. Use Every N instead.
  slashObj.rules = [
    makeRule("Every N Seconds", [makeAction("Destroy Self")], { seconds: 0.25 }),
    makeRule(
      "On Collide With",
      [makeAction("Destroy Other"), makeAction("Change/Set Variable", { variable: "score", value: 20, mode: "change" })],
      { targetObjectId: batObj.id },
    ),
  ];

  const room1 = paintDungeon(createRoom("Hall", 18, 12, 16), wallObj.id, {
    hero: heroObj.id,
    chest: chestObj.id,
    bat: batObj.id,
    sign: signObj.id,
    door: doorObj.id,
    last: false,
  });
  const room2 = paintDungeon(createRoom("Vault", 18, 12, 16), wallObj.id, {
    hero: heroObj.id,
    chest: chestObj.id,
    bat: batObj.id,
    sign: signObj.id,
    door: doorObj.id,
    last: true,
  });
  room1.bgColor = "#111d35";
  room2.bgColor = "#1d2b53";
  doorObj.rules = [
    makeRule("On Collide With", [makeAction("Play SFX", { soundId: power.id }), makeAction("Next Room")], {
      targetObjectId: heroObj.id,
    }),
  ];

  return {
    id: uid("proj"),
    name: "Dungeon Quest",
    version: 1,
    sprites: [hero, wall, chest, enemy, sign, door, slash],
    objects: [heroObj, wallObj, chestObj, batObj, signObj, doorObj, slashObj],
    rooms: [room1, room2],
    sounds,
    startRoomId: room1.id,
    variables: { score: 0, hp: 5, gold: 0 },
  };
}

function paintDungeon(
  room: Room,
  wallId: string,
  ids: { hero: string; chest: string; bat: string; sign: string; door: string; last: boolean },
): Room {
  let next = room;
  for (let x = 0; x < room.cols; x++) {
    next = placeInstance(next, wallId, x, 0);
    next = placeInstance(next, wallId, x, room.rows - 1);
  }
  for (let y = 0; y < room.rows; y++) {
    next = placeInstance(next, wallId, 0, y);
    next = placeInstance(next, wallId, room.cols - 1, y);
  }
  for (let x = 4; x < 8; x++) next = placeInstance(next, wallId, x, 4);
  for (let y = 6; y < 9; y++) next = placeInstance(next, wallId, 10, y);
  next = placeInstance(next, ids.hero, 2, 2);
  next = placeInstance(next, ids.chest, 3, 9);
  next = placeInstance(next, ids.bat, 12, 3);
  next = placeInstance(next, ids.sign, 2, 6);
  next = placeInstance(next, ids.door, room.cols - 2, room.rows - 3);
  if (ids.last) next = placeInstance(next, ids.chest, 14, 8);
  return next;
}
