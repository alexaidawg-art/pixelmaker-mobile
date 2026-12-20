import { useState } from "react";
import { SFX_PRESETS, WAVEFORMS, playSoundDef } from "../lib/audio";
import type { Project, SoundDef, Waveform } from "../types";

export function SoundEditor({ project, onChange }: { project: Project; onChange: (p: Project) => void }) {
  const [soundId, setSoundId] = useState(project.sounds[0]?.id ?? "");
  const sound = project.sounds.find((s) => s.id === soundId) ?? project.sounds[0];
  if (!sound) return <div className="panel">No sounds yet.</div>;

  function update(patch: Partial<SoundDef>) {
    onChange({
      ...project,
      sounds: project.sounds.map((s) => (s.id === sound.id ? { ...s, ...patch } : s)),
    });
  }

  return (
    <div className="panel" data-testid="sound-editor">
      <div className="row">
        {Object.keys(SFX_PRESETS).map((name) => (
          <button
            key={name}
            data-testid={`sfx-${name.toLowerCase()}`}
            onClick={() => {
              const preset = SFX_PRESETS[name];
              const existing = project.sounds.find((s) => s.name === name);
              if (existing) {
                setSoundId(existing.id);
                playSoundDef(preset);
              } else {
                playSoundDef(preset);
              }
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="card">
        <label className="field">
          Sound
          <select value={sound.id} onChange={(e) => setSoundId(e.target.value)}>
            {project.sounds.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Waveform
          <select value={sound.waveform} onChange={(e) => update({ waveform: e.target.value as Waveform })}>
            {WAVEFORMS.map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
        </label>
        <Slider label="Frequency" min={60} max={1400} value={sound.frequency} onChange={(frequency) => update({ frequency })} />
        <Slider label="Pitch Slide" min={-800} max={800} value={sound.pitchSlide} onChange={(pitchSlide) => update({ pitchSlide })} />
        <Slider
          label="Duration"
          min={0.05}
          max={1}
          step={0.01}
          value={sound.duration}
          onChange={(duration) => update({ duration })}
        />
        <button data-testid="sfx-preview" onClick={() => playSoundDef(sound)}>
          Preview
        </button>
      </div>
    </div>
  );
}

function Slider({
  label,
  min,
  max,
  step = 1,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="slider-row">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <span>{value}</span>
    </div>
  );
}
