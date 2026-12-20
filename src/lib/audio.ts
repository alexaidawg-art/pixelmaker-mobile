import type { SoundDef, Waveform } from "../types";

export const SFX_PRESETS: Record<string, Omit<SoundDef, "id" | "name">> = {
  Jump: { waveform: "square", frequency: 420, pitchSlide: 280, duration: 0.18 },
  Coin: { waveform: "square", frequency: 880, pitchSlide: 440, duration: 0.16 },
  Hit: { waveform: "sawtooth", frequency: 180, pitchSlide: -120, duration: 0.2 },
  Laser: { waveform: "sawtooth", frequency: 920, pitchSlide: -640, duration: 0.22 },
  Explosion: { waveform: "triangle", frequency: 140, pitchSlide: -90, duration: 0.4 },
  Select: { waveform: "triangle", frequency: 640, pitchSlide: 80, duration: 0.1 },
  Powerup: { waveform: "square", frequency: 360, pitchSlide: 520, duration: 0.32 },
};

let sharedCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) sharedCtx = new Ctor();
  if (sharedCtx.state === "suspended") void sharedCtx.resume();
  return sharedCtx;
}

export function playSoundDef(sound: Pick<SoundDef, "waveform" | "frequency" | "pitchSlide" | "duration">): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = sound.waveform as OscillatorType;
  const now = ctx.currentTime;
  const dur = Math.max(0.04, sound.duration);
  osc.frequency.setValueAtTime(Math.max(40, sound.frequency), now);
  osc.frequency.linearRampToValueAtTime(Math.max(40, sound.frequency + sound.pitchSlide), now + dur);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.18, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export function defaultSounds(): SoundDef[] {
  return Object.entries(SFX_PRESETS).map(([name, preset]) => ({
    id: `sfx_${name.toLowerCase()}`,
    name,
    ...preset,
  }));
}

export const WAVEFORMS: Waveform[] = ["square", "sawtooth", "triangle", "sine"];
