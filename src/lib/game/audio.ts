import type { InstrumentId } from "./types";

/** Procedural orchestra engine — no external samples required. */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicBus: GainNode | null = null;
let sfxBus: GainNode | null = null;
let unlocked = false;

const instrumentGains = new Map<InstrumentId | "orchestra", GainNode>();
const activeVoices = new Set<AudioNode>();

export function getAudioContext(): AudioContext | null {
  return ctx;
}

export function isAudioUnlocked(): boolean {
  return unlocked && !!ctx && ctx.state === "running";
}

export function unlockAudio(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: "interactive" });
    master = ctx.createGain();
    master.gain.value = 0.85;
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.7;
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.9;
    musicBus.connect(master);
    sfxBus.connect(master);
    master.connect(ctx.destination);

    const ids: (InstrumentId | "orchestra")[] = [
      "violin",
      "bass",
      "guitar",
      "drums",
      "flute",
      "bagpipes",
      "orchestra",
    ];
    for (const id of ids) {
      const g = ctx.createGain();
      g.gain.value = id === "orchestra" ? 0.55 : 0.35;
      g.connect(musicBus);
      instrumentGains.set(id, g);
    }
  }
  if (ctx.state === "suspended") {
    void ctx.resume();
  }
  unlocked = true;
  return ctx;
}

export function setMasterVolume(v: number) {
  if (!master || !ctx) return;
  master.gain.setTargetAtTime(Math.max(0, Math.min(1, v)) ** 2, ctx.currentTime, 0.02);
}

export function setInstrumentLevel(id: InstrumentId | "orchestra", level: number) {
  const g = instrumentGains.get(id);
  if (!g || !ctx) return;
  g.gain.setTargetAtTime(Math.max(0, Math.min(1.5, level)), ctx.currentTime, 0.05);
}

function env(
  gain: GainNode,
  t0: number,
  attack: number,
  decay: number,
  sustain: number,
  release: number,
  peak = 0.3,
) {
  gain.gain.cancelScheduledValues(t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + attack);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * sustain), t0 + attack + decay);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay + release);
}

function tone(
  bus: GainNode,
  freq: number,
  type: OscillatorType,
  duration: number,
  peak = 0.25,
  detune = 0,
) {
  if (!ctx) return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  osc.detune.value = detune;
  osc.connect(g);
  g.connect(bus);
  env(g, t0, 0.01, 0.08, 0.4, duration * 0.7, peak);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
  activeVoices.add(osc);
  osc.onended = () => {
    activeVoices.delete(osc);
    try {
      osc.disconnect();
      g.disconnect();
    } catch {
      /* disposed */
    }
  };
}

function noiseBurst(bus: GainNode, duration: number, peak = 0.35, filterFreq = 2000) {
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  const t0 = ctx.currentTime;
  src.connect(filter);
  filter.connect(g);
  g.connect(bus);
  g.gain.setValueAtTime(peak, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  src.start(t0);
  src.stop(t0 + duration + 0.02);
}

const NOTE = {
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  G5: 783.99,
};

const WALKING = [NOTE.E3, NOTE.G3, NOTE.A3, NOTE.B3, NOTE.C4, NOTE.B3, NOTE.A3, NOTE.G3];
const VIOLIN_PHRASE = [NOTE.E5, NOTE.D5, NOTE.C5, NOTE.B4, NOTE.A4, NOTE.G4, NOTE.A4, NOTE.B4];
const FLUTE_PHRASE = [NOTE.G5, NOTE.E5, NOTE.D5, NOTE.C5, NOTE.D5, NOTE.E5, NOTE.G5, NOTE.E5];
const PIPE_DRONE = NOTE.A3;
const GUITAR_POWER = [NOTE.E3, NOTE.B3, NOTE.E4];

let beatCounter = 0;

export function resetBeatCounter() {
  beatCounter = 0;
}

export function playOrchestraBeat(beatInBar: number, dynamics: number, tempoScale: number) {
  const bus = instrumentGains.get("orchestra");
  if (!bus || !ctx) return;
  const d = Math.max(0.15, Math.min(1.2, dynamics));
  const isDown = beatInBar === 0;
  // Soft pad chord
  const root = isDown ? NOTE.C4 : beatInBar === 2 ? NOTE.G3 : NOTE.E4;
  tone(bus, root, "triangle", 0.35 / tempoScale, 0.08 * d);
  tone(bus, root * 1.25, "sine", 0.4 / tempoScale, 0.05 * d, 4);
  if (isDown) {
    // Kick-ish
    noiseBurst(bus, 0.08, 0.12 * d, 180);
    tone(bus, 55, "sine", 0.18, 0.2 * d);
  }
}

export function playInstrumentHit(
  id: InstrumentId,
  intensity: number,
  variant = 0,
  dynamics = 0.8,
) {
  const bus = instrumentGains.get(id);
  if (!bus || !ctx) return;
  const i = Math.max(0.1, Math.min(1.5, intensity)) * Math.max(0.3, dynamics);
  const v = Math.abs(variant) | 0;

  switch (id) {
    case "violin": {
      const n = VIOLIN_PHRASE[v % VIOLIN_PHRASE.length]!;
      tone(bus, n, "sawtooth", 0.28, 0.12 * i, 3);
      tone(bus, n * 2.01, "sine", 0.22, 0.04 * i);
      break;
    }
    case "bass": {
      const n = WALKING[v % WALKING.length]!;
      tone(bus, n, "triangle", 0.35, 0.28 * i);
      tone(bus, n * 0.5, "sine", 0.4, 0.1 * i);
      break;
    }
    case "guitar": {
      for (const n of GUITAR_POWER) {
        tone(bus, n * (1 + (v % 3) * 0.12), "sawtooth", 0.22, 0.1 * i, v * 2);
      }
      noiseBurst(bus, 0.05, 0.08 * i, 4000);
      break;
    }
    case "drums": {
      const pad = v % 4;
      if (pad === 0) {
        // snare
        noiseBurst(bus, 0.12, 0.35 * i, 3500);
        tone(bus, 180, "triangle", 0.08, 0.15 * i);
      } else if (pad === 1) {
        // tom
        tone(bus, 120 - (v % 3) * 20, "sine", 0.2, 0.3 * i);
      } else if (pad === 2) {
        // hihat
        noiseBurst(bus, 0.04, 0.2 * i, 9000);
      } else {
        // crash
        noiseBurst(bus, 0.35, 0.28 * i, 6000);
        tone(bus, 400, "triangle", 0.3, 0.08 * i);
      }
      break;
    }
    case "flute": {
      const n = FLUTE_PHRASE[v % FLUTE_PHRASE.length]!;
      tone(bus, n, "sine", 0.4, 0.18 * i);
      tone(bus, n * 2, "sine", 0.25, 0.04 * i);
      break;
    }
    case "bagpipes": {
      tone(bus, PIPE_DRONE, "sawtooth", 0.5, 0.1 * i);
      tone(bus, NOTE.E4 * (1 + (v % 4) * 0.06), "triangle", 0.35, 0.14 * i, 8);
      break;
    }
  }
}

export function playCueSuccess() {
  const bus = sfxBus;
  if (!bus || !ctx) return;
  tone(bus, NOTE.C5, "sine", 0.12, 0.15);
  tone(bus, NOTE.E5, "sine", 0.15, 0.12);
  tone(bus, NOTE.G5, "sine", 0.2, 0.1);
}

export function playCueMiss() {
  const bus = sfxBus;
  if (!bus || !ctx) return;
  tone(bus, 90, "sawtooth", 0.15, 0.08);
}

export function playScorePop(amount: number) {
  const bus = sfxBus;
  if (!bus || !ctx) return;
  const f = 400 + Math.min(800, amount);
  tone(bus, f, "sine", 0.1, 0.1);
}

export function playFinale() {
  const bus = musicBus;
  if (!bus || !ctx) return;
  [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5].forEach((n, idx) => {
    setTimeout(() => {
      if (!ctx || !musicBus) return;
      tone(musicBus, n, "triangle", 0.5, 0.2);
      tone(musicBus, n * 2, "sine", 0.4, 0.08);
    }, idx * 120);
  });
}

/** Lightweight metronome click for conduct feedback */
export function playMetronome(strong: boolean) {
  const bus = sfxBus;
  if (!bus || !ctx) return;
  tone(bus, strong ? 1200 : 900, "sine", 0.04, strong ? 0.12 : 0.06);
}

export function advanceBeat(): number {
  beatCounter += 1;
  return beatCounter;
}

export function getBeatCounter(): number {
  return beatCounter;
}
