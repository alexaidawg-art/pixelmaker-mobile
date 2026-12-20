import { describe, expect, it } from "vitest";
import { createGameRuntime } from "../src/engine/runtime.js";
import { createDungeonQuest } from "../src/templates/dungeonQuest";
import { createOutpostDefense } from "../src/templates/outpostDefense";
import { createSkyHopper } from "../src/templates/skyHopper";

function boot(project: ReturnType<typeof createSkyHopper>) {
  const runtime = createGameRuntime(project, null, { headless: true, playSound: () => {} });
  runtime.start();
  return runtime;
}

describe("event-action runtime", () => {
  it("runs platformer gravity, movement, and jumping", () => {
    const project = createSkyHopper();
    const runtime = boot(project);
    const heroId = project.objects.find((o) => o.behavior === "Platformer Hero")!.id;
    for (let i = 0; i < 20; i++) runtime.step(1 / 60);
    const start = runtime.getState().instances.find((i) => i.objectId === heroId)!;
    runtime.setInput({ right: true });
    for (let i = 0; i < 12; i++) runtime.step(1 / 60);
    const moved = runtime.getState().instances.find((i) => i.objectId === heroId)!;
    expect(moved.x).toBeGreaterThan(start.x);
    runtime.setInput({ right: false, a: true });
    runtime.step(1 / 60);
    const jumped = runtime.getState().instances.find((i) => i.objectId === heroId)!;
    expect(jumped.vy).toBeLessThan(0);
  });

  it("runs top-down movement and wall collision", () => {
    const project = createDungeonQuest();
    const runtime = boot(project);
    const heroId = project.objects.find((o) => o.behavior === "Top-Down Hero")!.id;
    const start = runtime.getState().instances.find((i) => i.objectId === heroId)!;
    runtime.setInput({ right: true });
    for (let i = 0; i < 20; i++) runtime.step(1 / 60);
    const moved = runtime.getState().instances.find((i) => i.objectId === heroId)!;
    expect(moved.x).toBeGreaterThan(start.x);
    runtime.setInput({ right: false, left: true });
    for (let i = 0; i < 90; i++) runtime.step(1 / 60);
    const blocked = runtime.getState().instances.find((i) => i.objectId === heroId)!;
    expect(blocked.x).toBeGreaterThanOrEqual(16);
  });

  it("selects RTS units and moves them toward a tap", () => {
    const project = createOutpostDefense();
    const runtime = boot(project);
    const unitId = project.objects.find((o) => o.behavior === "RTS Unit")!.id;
    const unit = runtime.getState().instances.find((i) => i.objectId === unitId)!;
    runtime.tapCanvas(unit.x + 4, unit.y + 4);
    runtime.step(1 / 60);
    const selected = runtime.getState().instances.find((i) => i.id === unit.id)!;
    expect(selected.selected).toBe(true);
    runtime.tapCanvas(unit.x + 48, unit.y - 32);
    runtime.step(1 / 60);
    for (let i = 0; i < 20; i++) runtime.step(1 / 60);
    const moved = runtime.getState().instances.find((i) => i.id === unit.id)!;
    expect(Math.hypot(moved.x - unit.x, moved.y - unit.y)).toBeGreaterThan(4);
  });
});
