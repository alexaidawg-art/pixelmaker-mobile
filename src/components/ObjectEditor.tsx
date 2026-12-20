import { useState } from "react";
import { uid } from "../lib/ids";
import { applyBehaviorDefaults, defaultRulesForBehavior, makeAction, makeRule } from "../lib/rules";
import { ACTIONS, BEHAVIORS, EVENTS, type GameObjectDef, type Project } from "../types";

export function ObjectEditor({ project, onChange }: { project: Project; onChange: (p: Project) => void }) {
  const [objectId, setObjectId] = useState(project.objects[0]?.id ?? "");
  const obj = project.objects.find((o) => o.id === objectId) ?? project.objects[0];
  if (!obj) return <div className="panel">No objects yet.</div>;

  function update(patch: Partial<GameObjectDef>) {
    onChange({
      ...project,
      objects: project.objects.map((o) => (o.id === obj.id ? { ...o, ...patch } : o)),
    });
  }

  function addObject() {
    const next: GameObjectDef = {
      id: uid("obj"),
      name: `Object ${project.objects.length + 1}`,
      spriteId: project.sprites[0]?.id ?? null,
      solid: false,
      behavior: "Custom",
      speed: 80,
      gravity: 0,
      jumpForce: 220,
      hp: 3,
      rules: [],
    };
    onChange({ ...project, objects: [...project.objects, next] });
    setObjectId(next.id);
  }

  return (
    <div className="panel" data-testid="object-editor">
      <div className="row">
        <select data-testid="object-select" value={obj.id} onChange={(e) => setObjectId(e.target.value)}>
          {project.objects.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
        <button data-testid="add-object" onClick={addObject}>
          Add Object
        </button>
      </div>
      <div className="card grid-2">
        <label className="field">
          Name
          <input data-testid="object-name" value={obj.name} onChange={(e) => update({ name: e.target.value })} />
        </label>
        <label className="field">
          Sprite
          <select value={obj.spriteId ?? ""} onChange={(e) => update({ spriteId: e.target.value || null })}>
            <option value="">None</option>
            {project.sprites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Behavior
          <select
            data-testid="object-behavior"
            value={obj.behavior}
            onChange={(e) => {
              const behavior = e.target.value as GameObjectDef["behavior"];
              const seeded = applyBehaviorDefaults(obj, behavior);
              if (!seeded.rules.length) {
                seeded.rules = defaultRulesForBehavior(behavior, {
                  jump: project.sounds.find((s) => s.name === "Jump")?.id,
                  coin: project.sounds.find((s) => s.name === "Coin")?.id,
                  hit: project.sounds.find((s) => s.name === "Hit")?.id,
                });
              }
              update(seeded);
            }}
          >
            {BEHAVIORS.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
        <label className="row">
          <input type="checkbox" checked={obj.solid} onChange={(e) => update({ solid: e.target.checked })} />
          Solid
        </label>
        <label className="field">
          Speed
          <input type="number" value={obj.speed} onChange={(e) => update({ speed: Number(e.target.value) })} />
        </label>
        <label className="field">
          Gravity
          <input type="number" value={obj.gravity} onChange={(e) => update({ gravity: Number(e.target.value) })} />
        </label>
        <label className="field">
          Jump Force
          <input type="number" value={obj.jumpForce} onChange={(e) => update({ jumpForce: Number(e.target.value) })} />
        </label>
        <label className="field">
          HP
          <input type="number" value={obj.hp} onChange={(e) => update({ hp: Number(e.target.value) })} />
        </label>
      </div>
      <div className="row">
        <strong>Event → Action</strong>
        <button
          data-testid="add-rule"
          onClick={() => update({ rules: [...obj.rules, makeRule("On Create", [makeAction("Show Message", { message: "Hello" })])] })}
        >
          Add Rule
        </button>
      </div>
      {obj.rules.map((rule, ri) => (
        <div className="card" key={rule.id} data-testid="rule-card">
          <div className="grid-2">
            <label className="field">
              Event
              <select
                value={rule.event}
                onChange={(e) => {
                  const rules = obj.rules.map((r, i) => (i === ri ? { ...r, event: e.target.value as typeof rule.event } : r));
                  update({ rules });
                }}
              >
                {EVENTS.map((ev) => (
                  <option key={ev}>{ev}</option>
                ))}
              </select>
            </label>
            {rule.event === "On Collide With" && (
              <label className="field">
                Object
                <select
                  value={rule.targetObjectId ?? ""}
                  onChange={(e) => {
                    const rules = obj.rules.map((r, i) => (i === ri ? { ...r, targetObjectId: e.target.value } : r));
                    update({ rules });
                  }}
                >
                  <option value="">Any</option>
                  {project.objects.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {rule.event === "Every N Seconds" && (
              <label className="field">
                Seconds
                <input
                  type="number"
                  value={rule.seconds ?? 1}
                  onChange={(e) => {
                    const rules = obj.rules.map((r, i) => (i === ri ? { ...r, seconds: Number(e.target.value) } : r));
                    update({ rules });
                  }}
                />
              </label>
            )}
            {rule.event === "When Variable >= Value" && (
              <>
                <label className="field">
                  Variable
                  <input
                    value={rule.variable ?? "score"}
                    onChange={(e) => {
                      const rules = obj.rules.map((r, i) => (i === ri ? { ...r, variable: e.target.value } : r));
                      update({ rules });
                    }}
                  />
                </label>
                <label className="field">
                  Value
                  <input
                    type="number"
                    value={rule.value ?? 1}
                    onChange={(e) => {
                      const rules = obj.rules.map((r, i) => (i === ri ? { ...r, value: Number(e.target.value) } : r));
                      update({ rules });
                    }}
                  />
                </label>
              </>
            )}
          </div>
          {rule.actions.map((action, ai) => (
            <div className="grid-2" key={action.id} style={{ marginTop: 8 }}>
              <label className="field">
                Action
                <select
                  value={action.type}
                  onChange={(e) => {
                    const rules = obj.rules.map((r, i) =>
                      i === ri
                        ? {
                            ...r,
                            actions: r.actions.map((a, j) => (j === ai ? { ...a, type: e.target.value as typeof action.type } : a)),
                          }
                        : r,
                    );
                    update({ rules });
                  }}
                >
                  {ACTIONS.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
              {action.type === "Spawn" && (
                <label className="field">
                  Spawn
                  <select
                    value={action.objectId ?? ""}
                    onChange={(e) => {
                      const rules = obj.rules.map((r, i) =>
                        i === ri
                          ? { ...r, actions: r.actions.map((a, j) => (j === ai ? { ...a, objectId: e.target.value } : a)) }
                          : r,
                      );
                      update({ rules });
                    }}
                  >
                    {project.objects.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {action.type === "Change/Set Variable" && (
                <>
                  <label className="field">
                    Variable
                    <input
                      value={action.variable ?? "score"}
                      onChange={(e) => {
                        const rules = obj.rules.map((r, i) =>
                          i === ri
                            ? { ...r, actions: r.actions.map((a, j) => (j === ai ? { ...a, variable: e.target.value } : a)) }
                            : r,
                        );
                        update({ rules });
                      }}
                    />
                  </label>
                  <label className="field">
                    Value
                    <input
                      type="number"
                      value={action.value ?? 1}
                      onChange={(e) => {
                        const rules = obj.rules.map((r, i) =>
                          i === ri
                            ? { ...r, actions: r.actions.map((a, j) => (j === ai ? { ...a, value: Number(e.target.value) } : a)) }
                            : r,
                        );
                        update({ rules });
                      }}
                    />
                  </label>
                </>
              )}
              {action.type === "Play SFX" && (
                <label className="field">
                  Sound
                  <select
                    value={action.soundId ?? ""}
                    onChange={(e) => {
                      const rules = obj.rules.map((r, i) =>
                        i === ri
                          ? { ...r, actions: r.actions.map((a, j) => (j === ai ? { ...a, soundId: e.target.value } : a)) }
                          : r,
                      );
                      update({ rules });
                    }}
                  >
                    {project.sounds.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {action.type === "Show Message" && (
                <label className="field">
                  Message
                  <input
                    value={action.message ?? ""}
                    onChange={(e) => {
                      const rules = obj.rules.map((r, i) =>
                        i === ri
                          ? { ...r, actions: r.actions.map((a, j) => (j === ai ? { ...a, message: e.target.value } : a)) }
                          : r,
                      );
                      update({ rules });
                    }}
                  />
                </label>
              )}
            </div>
          ))}
          <div className="row" style={{ marginTop: 8 }}>
            <button
              onClick={() => {
                const rules = obj.rules.map((r, i) => (i === ri ? { ...r, actions: [...r.actions, makeAction("Jump")] } : r));
                update({ rules });
              }}
            >
              Add Action
            </button>
            <button
              onClick={() => update({ rules: obj.rules.filter((_, i) => i !== ri) })}
            >
              Delete Rule
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
