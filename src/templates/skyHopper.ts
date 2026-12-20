import { defaultSounds } from "../lib/audio";
import { uid } from "../lib/ids";
import { makeAction, makeRule } from "../lib/rules";
import { createRoom, placeInstance } from "../lib/roomOps";
import type { GameObjectDef, Project, Room } from "../types";
import { makeSprite, makeSpriteFrames } from "./pixel";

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
  p: "#ff77a8",
  m: "#7e2553",
};

export function createSkyHopper(): Project {
  const sounds = defaultSounds();
  const jump = sounds.find((s) => s.name === "Jump")!;
  const coinSfx = sounds.find((s) => s.name === "Coin")!;
  const hit = sounds.find((s) => s.name === "Hit")!;
  const power = sounds.find((s) => s.name === "Powerup")!;

  const hero = makeSpriteFrames(
    "Hopper",
    [
      [
        "................",
        ".....kkkk.......",
        "....kwwwwk......",
        "....kwkkwk......",
        "....kwwwwk......",
        ".....krrk.......",
        "....kbbbbk......",
        "...kb.bb.bk.....",
        "...k.bbbb.k.....",
        ".....kbbk.......",
        ".....k..k.......",
        "....kk..kk......",
        "................",
        "................",
        "................",
        "................",
      ],
      [
        "................",
        ".....kkkk.......",
        "....kwwwwk......",
        "....kwkkwk......",
        "....kwwwwk......",
        ".....krrk.......",
        "....kbbbbk......",
        "...kb.bb.bk.....",
        "...k.bbbb.k.....",
        ".....kbbk.......",
        "....k....k......",
        "...kk....kk.....",
        "................",
        "................",
        "................",
        "................",
      ],
    ],
    C,
    8,
  );

  const platform = makeSprite(
    "Platform",
    [
      "nnnnnnnnnnnnnnnn",
      "noooooooooooooon",
      "nnnnnnnnnnnnnnnn",
      "n.n.n.n.n.n.n.n.",
      "nnnnnnnnnnnnnnnn",
      "n.n.n.n.n.n.n.n.",
      "nnnnnnnnnnnnnnnn",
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

  const coin = makeSpriteFrames(
    "Coin",
    [
      [
        "................",
        "................",
        "......yyyy......",
        ".....yyyyyy.....",
        "....yyywyyyy....",
        "....yyywyyyy....",
        "....yyyyyyyy....",
        ".....yyyyyy.....",
        "......yyyy......",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
      ],
      [
        "................",
        "................",
        ".......yy.......",
        "......yyyy......",
        "......ywyy......",
        "......ywyy......",
        "......yyyy......",
        "......yyyy......",
        ".......yy.......",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
      ],
    ],
    C,
    6,
  );

  const slime = makeSprite(
    "Slime",
    [
      "................",
      "................",
      "................",
      ".....gggggg.....",
      "....gggggggg....",
      "...ggkggggkgg...",
      "...gggggggggg...",
      "...gg.gggg.gg...",
      "....gggggggg....",
      ".....g.gg.g.....",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
    ],
    C,
  );

  const spike = makeSprite(
    "Spikes",
    [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "..d..d..d..d..d.",
      ".d.dd.dd.dd.dd.d",
      "dddddddddddddddd",
      "dddddddddddddddd",
      "................",
      "................",
      "................",
      "................",
      "................",
    ],
    C,
  );

  const flag = makeSprite(
    "Goal Flag",
    [
      "....k...........",
      "....krrrrrr.....",
      "....krwwrrrr....",
      "....krrrrrr.....",
      "....krrr........",
      "....k...........",
      "....k...........",
      "....k...........",
      "....k...........",
      "....k...........",
      "....k...........",
      "...kkk..........",
      "................",
      "................",
      "................",
      "................",
    ],
    C,
  );

  const heroObj: GameObjectDef = {
    id: uid("obj"),
    name: "Hopper",
    spriteId: hero.id,
    solid: false,
    behavior: "Platformer Hero",
    speed: 95,
    gravity: 780,
    jumpForce: 250,
    hp: 3,
    rules: [],
  };
  const platObj: GameObjectDef = {
    id: uid("obj"),
    name: "Platform",
    spriteId: platform.id,
    solid: true,
    behavior: "Solid Wall",
    speed: 0,
    gravity: 0,
    jumpForce: 0,
    hp: 1,
    rules: [],
  };
  const coinObj: GameObjectDef = {
    id: uid("obj"),
    name: "Coin",
    spriteId: coin.id,
    solid: false,
    behavior: "Collectible",
    speed: 0,
    gravity: 0,
    jumpForce: 0,
    hp: 1,
    rules: [],
  };
  const slimeObj: GameObjectDef = {
    id: uid("obj"),
    name: "Slime",
    spriteId: slime.id,
    solid: false,
    behavior: "Patrol Enemy",
    speed: 36,
    gravity: 780,
    jumpForce: 0,
    hp: 1,
    rules: [],
  };
  const spikeObj: GameObjectDef = {
    id: uid("obj"),
    name: "Spikes",
    spriteId: spike.id,
    solid: false,
    behavior: "Custom",
    speed: 0,
    gravity: 0,
    jumpForce: 0,
    hp: 1,
    rules: [],
  };
  const flagObj: GameObjectDef = {
    id: uid("obj"),
    name: "Goal Flag",
    spriteId: flag.id,
    solid: false,
    behavior: "Goal/Portal",
    speed: 0,
    gravity: 0,
    jumpForce: 0,
    hp: 1,
    rules: [],
  };

  heroObj.rules = [
    makeRule("On D-Pad / Move", [makeAction("Move / Set Velocity")]),
    makeRule("On Action A", [makeAction("Jump"), makeAction("Play SFX", { soundId: jump.id })]),
    makeRule("On Collide With", [makeAction("Change/Set Variable", { variable: "hp", value: -1, mode: "change" }), makeAction("Play SFX", { soundId: hit.id }), makeAction("Restart Room")], {
      targetObjectId: slimeObj.id,
    }),
    makeRule("On Collide With", [makeAction("Change/Set Variable", { variable: "hp", value: -1, mode: "change" }), makeAction("Restart Room")], {
      targetObjectId: spikeObj.id,
    }),
    makeRule("When Variable >= Value", [makeAction("Restart Room")], { variable: "hp", value: 0 }),
  ];
  // When hp decreases to 0, restart. The condition is >= so use a dedicated lose check differently.
  heroObj.rules = heroObj.rules.filter((r) => r.event !== "When Variable >= Value");

  coinObj.rules = [
    makeRule(
      "On Collide With",
      [
        makeAction("Destroy Self"),
        makeAction("Change/Set Variable", { variable: "score", value: 10, mode: "change" }),
        makeAction("Play SFX", { soundId: coinSfx.id }),
      ],
      { targetObjectId: heroObj.id },
    ),
  ];
  flagObj.rules = [
    makeRule("On Collide With", [makeAction("Play SFX", { soundId: power.id }), makeAction("Next Room")], {
      targetObjectId: heroObj.id,
    }),
  ];

  const room1 = paintPlatformerRoom(createRoom("Sky 1", 28, 16, 16), platObj.id, {
    hero: heroObj.id,
    coin: coinObj.id,
    slime: slimeObj.id,
    spike: spikeObj.id,
    flag: flagObj.id,
    layout: 1,
  });
  const room2 = paintPlatformerRoom(createRoom("Sky 2", 28, 16, 16), platObj.id, {
    hero: heroObj.id,
    coin: coinObj.id,
    slime: slimeObj.id,
    spike: spikeObj.id,
    flag: flagObj.id,
    layout: 2,
  });
  room1.bgColor = "#29adff";
  room2.bgColor = "#1d2b53";

  return {
    id: uid("proj"),
    name: "Sky Hopper",
    version: 1,
    sprites: [hero, platform, coin, slime, spike, flag],
    objects: [heroObj, platObj, coinObj, slimeObj, spikeObj, flagObj],
    rooms: [room1, room2],
    sounds,
    startRoomId: room1.id,
    variables: { score: 0, hp: 3, gold: 0 },
  };
}

function paintPlatformerRoom(
  room: Room,
  platId: string,
  ids: { hero: string; coin: string; slime: string; spike: string; flag: string; layout: number },
): Room {
  let next = room;
  for (let x = 0; x < room.cols; x++) {
    next = placeInstance(next, platId, x, room.rows - 1);
    next = placeInstance(next, platId, x, room.rows - 2);
  }
  const plats =
    ids.layout === 1
      ? [
          [5, 11],
          [6, 11],
          [7, 11],
          [11, 9],
          [12, 9],
          [13, 9],
          [17, 11],
          [18, 11],
          [21, 8],
          [22, 8],
          [23, 8],
        ]
      : [
          [4, 12],
          [5, 12],
          [8, 10],
          [9, 10],
          [10, 10],
          [14, 8],
          [15, 8],
          [18, 11],
          [19, 11],
          [22, 9],
          [23, 9],
        ];
  for (const [x, y] of plats) next = placeInstance(next, platId, x, y);
  next = placeInstance(next, ids.hero, 2, room.rows - 4);
  const coins =
    ids.layout === 1
      ? [
          [6, 10],
          [12, 8],
          [18, 10],
          [22, 7],
        ]
      : [
          [5, 11],
          [9, 9],
          [15, 7],
          [23, 8],
        ];
  for (const [x, y] of coins) next = placeInstance(next, ids.coin, x, y);
  next = placeInstance(next, ids.slime, ids.layout === 1 ? 10 : 12, room.rows - 3);
  next = placeInstance(next, ids.spike, ids.layout === 1 ? 15 : 16, room.rows - 3);
  next = placeInstance(next, ids.flag, room.cols - 3, room.rows - 3);
  return next;
}
