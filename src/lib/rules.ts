import { uid } from "./ids";
import type { ActionType, BehaviorPreset, EventRule, EventType, GameAction, GameObjectDef } from "../types";

export function makeAction(type: ActionType, extra: Partial<GameAction> = {}): GameAction {
  return { id: uid("act"), type, ...extra };
}

export function makeRule(event: EventType, actions: GameAction[], extra: Partial<EventRule> = {}): EventRule {
  return { id: uid("rule"), event, actions, ...extra };
}

export function defaultRulesForBehavior(behavior: BehaviorPreset, sounds: { jump?: string; coin?: string; hit?: string }): EventRule[] {
  switch (behavior) {
    case "Platformer Hero":
      return [
        makeRule("On D-Pad / Move", [makeAction("Move / Set Velocity")]),
        makeRule("On Action A", [makeAction("Jump"), makeAction("Play SFX", { soundId: sounds.jump })]),
      ];
    case "Top-Down Hero":
      return [makeRule("On D-Pad / Move", [makeAction("Move / Set Velocity")])];
    case "RTS Unit":
      return [makeRule("On Tap Canvas", [makeAction("Move Toward Tap")])];
    case "Patrol Enemy":
      return [makeRule("On Step", [makeAction("Move / Set Velocity", { vx: 40 })])];
    case "Collectible":
      return [
        makeRule("On Collide With", [makeAction("Destroy Self"), makeAction("Change/Set Variable", { variable: "score", value: 1, mode: "change" }), makeAction("Play SFX", { soundId: sounds.coin })], {
          targetObjectId: undefined,
        }),
      ];
    case "Goal/Portal":
      return [makeRule("On Collide With", [makeAction("Next Room")])];
    default:
      return [];
  }
}

export function applyBehaviorDefaults(obj: GameObjectDef, behavior: BehaviorPreset): GameObjectDef {
  const next = { ...obj, behavior };
  if (behavior === "Platformer Hero") {
    next.gravity = next.gravity || 700;
    next.jumpForce = next.jumpForce || 240;
    next.speed = next.speed || 90;
    next.solid = false;
  } else if (behavior === "Top-Down Hero") {
    next.gravity = 0;
    next.speed = next.speed || 80;
    next.solid = false;
  } else if (behavior === "RTS Unit") {
    next.gravity = 0;
    next.speed = next.speed || 70;
    next.solid = false;
  } else if (behavior === "Solid Wall") {
    next.solid = true;
    next.gravity = 0;
    next.speed = 0;
  } else if (behavior === "Patrol Enemy") {
    next.solid = false;
    next.speed = next.speed || 40;
    next.gravity = next.gravity || 700;
  } else if (behavior === "Collectible" || behavior === "Goal/Portal") {
    next.solid = false;
    next.gravity = 0;
  }
  return next;
}
