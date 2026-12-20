import { describe, expect, it } from "vitest";
import { clearRoom, createRoom, eraseAt, placeInstance } from "../src/lib/roomOps";

describe("room editing", () => {
  it("places, replaces, erases, and clears instances", () => {
    let room = createRoom("Test", 8, 6, 16);
    room = placeInstance(room, "obj_a", 2, 3);
    expect(room.instances).toHaveLength(1);
    expect(room.instances[0]).toMatchObject({ objectId: "obj_a", x: 2, y: 3 });
    room = placeInstance(room, "obj_b", 2, 3);
    expect(room.instances).toHaveLength(1);
    expect(room.instances[0].objectId).toBe("obj_b");
    room = eraseAt(room, 2, 3);
    expect(room.instances).toHaveLength(0);
    room = placeInstance(room, "obj_a", 1, 1);
    room = placeInstance(room, "obj_a", 4, 4);
    room = clearRoom(room);
    expect(room.instances).toHaveLength(0);
  });
});
