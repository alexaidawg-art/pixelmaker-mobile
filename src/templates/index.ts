import { createBlankProject } from "./blank";
import { createDungeonQuest } from "./dungeonQuest";
import { createOutpostDefense } from "./outpostDefense";
import { createSkyHopper } from "./skyHopper";
import type { Project } from "../types";

export const TEMPLATES: Array<{ id: string; name: string; blurb: string; create: () => Project }> = [
  {
    id: "sky-hopper",
    name: "Sky Hopper",
    blurb: "2D platformer with coins, slimes, hazards, and a goal flag.",
    create: createSkyHopper,
  },
  {
    id: "dungeon-quest",
    name: "Dungeon Quest",
    blurb: "Top-down RPG with walls, chests, bats, signs, and doors.",
    create: createDungeonQuest,
  },
  {
    id: "outpost-defense",
    name: "Outpost Defense",
    blurb: "Mini RTS: tap to command marines against raider waves.",
    create: createOutpostDefense,
  },
];

export { createBlankProject, createSkyHopper, createDungeonQuest, createOutpostDefense };
