import type { ActiveMode, InstrumentId } from "./types";

export type MotionAxis =
  | "horizontal"
  | "vertical"
  | "diagonal"
  | "down"
  | "fingers"
  | "squeeze";

export type MotionStep = {
  title: string;
  hint: string;
  /** Fraction of the cycle this step occupies (sum ≈ 1) */
  weight: number;
};

export type MotionCueDef = {
  id: ActiveMode;
  title: string;
  short: string;
  axis: MotionAxis;
  from: string;
  to: string;
  color: string;
  instruction: string;
  /** Full motion recipe shown in the coach UI */
  steps: MotionStep[];
};

export const MOTION_CUES: Record<ActiveMode, MotionCueDef> = {
  conduct: {
    id: "conduct",
    title: "Conductor",
    short: "Baton cycle",
    axis: "horizontal",
    from: "LEFT",
    to: "RIGHT",
    color: "#ff9a4a",
    instruction: "Swing left→right, return right→left, then a short pause",
    steps: [
      {
        title: "Swing LEFT → RIGHT",
        hint: "Move with the beat — follow the glowing hand",
        weight: 0.5,
      },
      {
        title: "Return RIGHT → LEFT",
        hint: "Bring your hand back so you’re ready again",
        weight: 0.32,
      },
      {
        title: "Pause · ready",
        hint: "Hold still on the left for a moment",
        weight: 0.18,
      },
    ],
  },
  violin: {
    id: "violin",
    title: "Violin",
    short: "Bow cycle",
    axis: "horizontal",
    from: "FROG",
    to: "TIP",
    color: "#ff9a4a",
    instruction: "Draw the bow out, then draw it back",
    steps: [
      {
        title: "Draw bow →",
        hint: "Sweep side to side across the strings",
        weight: 0.5,
      },
      {
        title: "Draw bow ←",
        hint: "Bring the bow back the other way",
        weight: 0.35,
      },
      {
        title: "Brief rest",
        hint: "Tiny pause, then repeat",
        weight: 0.15,
      },
    ],
  },
  bass: {
    id: "bass",
    title: "Double Bass",
    short: "Pluck cycle",
    axis: "vertical",
    from: "UP",
    to: "DOWN",
    color: "#c4a06a",
    instruction: "Pluck down, lift up, repeat",
    steps: [
      { title: "Pluck DOWN", hint: "Tap your hand downward", weight: 0.45 },
      { title: "Lift UP", hint: "Raise your hand for the next note", weight: 0.4 },
      { title: "Ready", hint: "Short pause", weight: 0.15 },
    ],
  },
  guitar: {
    id: "guitar",
    title: "Electric Guitar",
    short: "Strum cycle",
    axis: "diagonal",
    from: "HIGH",
    to: "LOW",
    color: "#b06cff",
    instruction: "Strum down, recover up",
    steps: [
      { title: "Strum HIGH → LOW", hint: "Big diagonal down-stroke", weight: 0.5 },
      { title: "Recover LOW → HIGH", hint: "Bring the arm back up", weight: 0.35 },
      { title: "Ready", hint: "Short pause", weight: 0.15 },
    ],
  },
  drums: {
    id: "drums",
    title: "Drum Kit",
    short: "Hit cycle",
    axis: "down",
    from: "RAISE",
    to: "HIT",
    color: "#4ac8ff",
    instruction: "Raise, hit down, lift again",
    steps: [
      { title: "Raise stick", hint: "Lift your hand above the pad", weight: 0.3 },
      { title: "HIT down", hint: "Strike downward hard", weight: 0.35 },
      { title: "Lift · ready", hint: "Come back up for the next hit", weight: 0.35 },
    ],
  },
  flute: {
    id: "flute",
    title: "Flute",
    short: "Finger cycle",
    axis: "fingers",
    from: "COVER",
    to: "LIFT",
    color: "#7ae0c8",
    instruction: "Cover holes, lift fingers, cover again",
    steps: [
      { title: "Cover holes", hint: "Press fingers down on the holes", weight: 0.4 },
      { title: "Lift fingers", hint: "Lift off one by one", weight: 0.4 },
      { title: "Ready", hint: "Hands hover over the flute", weight: 0.2 },
    ],
  },
  bagpipes: {
    id: "bagpipes",
    title: "Bagpipes",
    short: "Pump cycle",
    axis: "squeeze",
    from: "SQUEEZE",
    to: "PUMP",
    color: "#5ecf9a",
    instruction: "Squeeze the bag, pump out, squeeze again",
    steps: [
      { title: "Squeeze bag", hint: "Press the bag into your side", weight: 0.4 },
      { title: "Pump out", hint: "Push air with your arm", weight: 0.4 },
      { title: "Reset", hint: "Brief pause before the next pump", weight: 0.2 },
    ],
  },
};

export function cueForMode(mode: ActiveMode): MotionCueDef {
  return MOTION_CUES[mode];
}

export function isInstrument(mode: ActiveMode): mode is InstrumentId {
  return mode !== "conduct";
}

/** Which step of the recipe is active for a 0..1 cycle phase (uses beatPhase). */
export function stepFromPhase(
  cue: MotionCueDef,
  cycle01: number,
): { stepIndex: number; progressInStep: number; step: MotionStep } {
  const t = ((cycle01 % 1) + 1) % 1;
  let acc = 0;
  for (let i = 0; i < cue.steps.length; i++) {
    const w = cue.steps[i]!.weight;
    if (t < acc + w || i === cue.steps.length - 1) {
      const progressInStep = Math.min(1, Math.max(0, (t - acc) / Math.max(0.001, w)));
      return { stepIndex: i + 1, progressInStep, step: cue.steps[i]! };
    }
    acc += w;
  }
  const last = cue.steps[cue.steps.length - 1]!;
  return { stepIndex: cue.steps.length, progressInStep: 1, step: last };
}
