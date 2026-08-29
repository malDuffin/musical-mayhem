import type { BodySample, InstrumentId } from "./types";
import { INSTRUMENTS } from "./types";

export const TAKEOVER_HOLD_SEC = 10;

/**
 * Instrument shapes work with one hand / thumb motion.
 * Motion energy alone can fill progress when body tracking is limited.
 */
export function scoreInstrumentShape(
  id: InstrumentId,
  body: BodySample | null,
  motionEnergy: number,
): number {
  const motion = Math.min(1, motionEnergy);
  const hand = body?.rightHand ?? body?.leftHand ?? null;

  if (!body?.visible) {
    return Math.max(0.15, Math.min(1, motion * 0.75 + 0.12));
  }

  const lw = body.leftHand?.center ?? body.leftWrist;
  const rw = body.rightHand?.center ?? body.rightWrist;
  const pos = hand?.center ?? rw ?? lw;
  if (!pos) {
    return Math.max(0.15, Math.min(1, motion * 0.7));
  }

  const other = rw && lw ? (rw === pos ? lw : rw) : null;
  const midY = other && lw && rw ? (lw.y + rw.y) / 2 : pos.y;
  const spanX = other && lw && rw ? Math.abs(rw.x - lw.x) : Math.abs(pos.x) * 1.2;
  const raise = Math.max(body.leftRaise, body.rightRaise);
  const curl = hand ? (hand.curl.index + hand.curl.middle + hand.curl.ring) / 3 : 0.4;
  const pinch = hand?.pinch ?? Math.max(body.leftPinch, body.rightPinch);
  const open = hand?.open ?? Math.max(body.leftOpen, body.rightOpen);
  const fist = hand?.fist ?? 1 - open;
  const palm = hand?.palm;

  let score = 0;

  switch (id) {
    case "violin": {
      // Bow: hand around chin height, mostly horizontal palm, modest curl (grip)
      const height = 1 - Math.abs(pos.y - 0.1) * 1.2;
      const grip = 1 - Math.abs(curl - 0.45);
      const flat = palm ? 1 - Math.abs(palm.pitch) * 0.6 : 0.6;
      score = clamp01(height) * 0.25 + grip * 0.15 + flat * 0.1 + motion * 0.5;
      break;
    }
    case "bass": {
      const low = clamp01(1 - (midY + 0.05) * 1.1);
      score = low * 0.25 + pinch * 0.25 + motion * 0.5;
      break;
    }
    case "guitar": {
      const windmill = motion * 0.55 + clamp01(spanX) * 0.15;
      score = windmill + open * 0.15 + (palm ? Math.abs(palm.roll) * 0.15 : 0.1);
      break;
    }
    case "drums": {
      score = motion * 0.55 + raise * 0.2 + fist * 0.25;
      break;
    }
    case "flute": {
      const high = clamp01((pos.y - 0.1) * 1.4);
      // Cover / lift: want some curl plus a bit of spread change (finger motion)
      const fingering = clamp01(0.35 + curl * 0.4 + (1 - fist) * 0.25);
      score = high * 0.35 + fingering * 0.25 + motion * 0.4;
      break;
    }
    case "bagpipes": {
      const mid = 1 - Math.abs(pos.y) * 1.1;
      score = clamp01(mid) * 0.25 + fist * 0.25 + pinch * 0.1 + motion * 0.4;
      break;
    }
  }

  return clamp01(Math.max(score, motion * 0.5));
}

export function instrumentShapeHint(id: InstrumentId): string {
  const map: Record<InstrumentId, string> = {
    violin: "Bow out left→right, then draw back",
    bass: "Pluck down, then lift back up",
    guitar: "Strum down, then recover up",
    drums: "Raise, hit down, lift again",
    flute: "Cover holes, lift fingers, cover again",
    bagpipes: "Squeeze, pump out, squeeze again",
  };
  return map[id];
}

export function instrumentLabel(id: InstrumentId): string {
  return INSTRUMENTS.find((i) => i.id === id)?.label ?? id;
}

export type ConductPhase = "stroke" | "return" | "rest";

/**
 * Full conduct cycle within one beat:
 *  0.00–0.50  STROKE  left → right
 *  0.50–0.82  RETURN  right → left
 *  0.82–1.00  REST    hold left (pause before next beat)
 */
export function conductCycle(beatPhase: number): {
  swingX: number;
  phase: ConductPhase;
  stepIndex: number;
  stepCount: number;
  stepTitle: string;
  stepHint: string;
  progressInStep: number;
  dir: "left" | "right" | "hold";
  label: string;
  beatIndex: number;
} {
  const beatIndex = Math.min(3, Math.floor((((beatPhase % 1) + 1) % 1) * 4));
  const perBeat = ((beatPhase * 4) % 1 + 1) % 1;

  const STROKE_END = 0.5;
  const RETURN_END = 0.82;

  if (perBeat < STROKE_END) {
    const u = perBeat / STROKE_END;
    const eased = u * u * (3 - 2 * u);
    const swingX = -1 + eased * 2;
    return {
      swingX,
      phase: "stroke",
      stepIndex: 1,
      stepCount: 3,
      stepTitle: "1 · Swing LEFT → RIGHT",
      stepHint: "Move your hand with the glowing baton",
      progressInStep: u,
      dir: swingX < 0 ? "left" : "right",
      label: "SWING →",
      beatIndex,
    };
  }

  if (perBeat < RETURN_END) {
    const u = (perBeat - STROKE_END) / (RETURN_END - STROKE_END);
    const eased = u * u * (3 - 2 * u);
    const swingX = 1 - eased * 2;
    return {
      swingX,
      phase: "return",
      stepIndex: 2,
      stepCount: 3,
      stepTitle: "2 · Return RIGHT → LEFT",
      stepHint: "Bring your hand back for the next beat",
      progressInStep: u,
      dir: swingX > 0 ? "right" : "left",
      label: "← RETURN",
      beatIndex,
    };
  }

  // Rest / delay at left
  return {
    swingX: -1,
    phase: "rest",
    stepIndex: 3,
    stepCount: 3,
    stepTitle: "3 · Pause · ready",
    stepHint: "Hold still on the left — next beat is coming",
    progressInStep: (perBeat - RETURN_END) / (1 - RETURN_END),
    dir: "hold",
    label: "HOLD",
    beatIndex,
  };
}

/** @deprecated use conductCycle — kept for call sites expecting a number */
export function swingFromBeatPhase(beatPhase: number): number {
  return conductCycle(beatPhase).swingX;
}

export function conductPatternTarget(beatPhase: number): {
  x: number;
  y: number;
  dir: "down" | "left" | "right" | "up";
  label: string;
  beatIndex: number;
  swingX: number;
  phase: ConductPhase;
  stepIndex: number;
  stepCount: number;
  stepTitle: string;
  stepHint: string;
  progressInStep: number;
} {
  const c = conductCycle(beatPhase);
  const dirMap: Record<string, "down" | "left" | "right" | "up"> = {
    left: "left",
    right: "right",
    hold: "left",
  };
  return {
    x: c.swingX * 0.85,
    y: 0.1,
    dir: dirMap[c.dir] ?? "left",
    label: c.label,
    beatIndex: c.beatIndex,
    swingX: c.swingX,
    phase: c.phase,
    stepIndex: c.stepIndex,
    stepCount: c.stepCount,
    stepTitle: c.stepTitle,
    stepHint: c.stepHint,
    progressInStep: c.progressInStep,
  };
}

/** Match baton primarily on X — rest phase is forgiving (hold near left). */
export function scoreConductMatch(
  target: { x: number; y: number; phase?: ConductPhase },
  wristX: number,
  _wristY: number,
): number {
  if (target.phase === "rest") {
    // Hold near left
    const dx = Math.abs(wristX - target.x);
    return clamp01(1 - dx * 0.7);
  }
  const dx = Math.abs(wristX - target.x);
  return clamp01(1 - dx * 0.95);
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}
