import {
  playCueSuccess,
  playFinale,
  playInstrumentHit,
  playMetronome,
  playOrchestraBeat,
  playScorePop,
  resetBeatCounter,
  setMasterVolume,
  unlockAudio,
} from "./audio";
import { totalBeats, useGameStore } from "./state";
import type { BodySample, InstrumentId } from "./types";
import { BEATS_PER_BAR, INSTRUMENTS } from "./types";
import {
  getLevel,
  playBpm,
  soloHoldSec,
} from "./levels";
import {
  conductPatternTarget,
  instrumentLabel,
  instrumentShapeHint,
  scoreConductMatch,
  scoreInstrumentShape,
  swingFromBeatPhase,
} from "./shapes";

export type GestureInput = {
  conductY: number;
  conductStroke: number;
  conductX: number;
  instEnergy: number;
  instAxis: number;
  instPad: number;
  cueTap: boolean;
  modeSwitch: ActiveModeRequest | null;
  /** True when the player is currently touching / tracking */
  tracking: boolean;
};

export type ActiveModeRequest = "conduct" | InstrumentId;

let acc = 0;
let strokeCooldown = 0;
let instCooldown = 0;
let cueCooldown = 0;
let lastHandY = 0;
let lastHandX = 0;
let pieceTime = 0;
let running = false;
let lastConductPhase: string = "stroke";
let scheduledCues: { beat: number; instrument: InstrumentId }[] = [];

function scheduleCues() {
  const piece = useGameStore.getState().piece;
  const seq: { beat: number; instrument: InstrumentId }[] = [];
  const feat = piece.featured;
  const total = piece.bars * BEATS_PER_BAR;
  const n = piece.cues;
  for (let i = 0; i < n; i++) {
    const b = Math.floor(((i + 1) / (n + 1)) * total);
    seq.push({
      beat: Math.max(3, Math.min(total - 2, b)),
      instrument: feat[i % feat.length]!,
    });
  }
  scheduledCues = seq.sort((a, b) => a.beat - b.beat);
}

export function startEngine(levelN?: number) {
  unlockAudio();
  resetBeatCounter();
  acc = 0;
  pieceTime = 0;
  strokeCooldown = 0;
  instCooldown = 0;
  cueCooldown = 0;
  lastConductPhase = "stroke";
  if (levelN != null) {
    useGameStore.getState().setLevel(levelN);
  }
  scheduleCues();
  running = true;
  useGameStore.getState().resetRun();
  setMasterVolume(useGameStore.getState().muted ? 0 : 0.85);
}

export function pauseEngine() {
  running = false;
  useGameStore.getState().setPhase("paused");
}

export function resumeEngine() {
  unlockAudio();
  if (useGameStore.getState().phase === "paused") {
    useGameStore.getState().setPhase("playing");
  }
  running = true;
  setMasterVolume(useGameStore.getState().muted ? 0 : 0.85);
}

export function stopEngine() {
  running = false;
}

export function setMuted(muted: boolean) {
  setMasterVolume(muted ? 0 : 0.85);
  useGameStore.getState().setMuted(muted);
}

function publishHand(gesture: GestureInput) {
  useGameStore.getState().setPlayerHand({
    x: Math.max(-1, Math.min(1, gesture.conductX)),
    y: Math.max(-1, Math.min(1, gesture.conductY)),
    active:
      gesture.tracking ||
      gesture.conductStroke > 0.08 ||
      gesture.instEnergy > 0.08,
  });
}

export function buildGestureFromPointer(
  pointer: {
    x: number;
    y: number;
    dx: number;
    dy: number;
    down: boolean;
    justDown: boolean;
  },
  keys: Set<string>,
): GestureInput {
  const horiz = Math.abs(pointer.dx) * 22;
  const vert = Math.abs(pointer.dy) * 10;
  const stroke = pointer.down ? Math.min(1.6, horiz + vert * 0.35) : 0;
  let modeSwitch: ActiveModeRequest | null = null;
  for (const inst of INSTRUMENTS) {
    if (keys.has(`Digit${inst.key}`) || keys.has(`Numpad${inst.key}`)) {
      modeSwitch = inst.id;
    }
  }
  if (keys.has("KeyC") || keys.has("Digit0") || keys.has("Escape")) {
    modeSwitch = "conduct";
  }
  return {
    conductY: pointer.y * 0.5,
    conductStroke: stroke,
    conductX: pointer.x,
    instEnergy: stroke + (pointer.down ? 0.25 : 0),
    instAxis: pointer.x,
    instPad: Math.floor(((pointer.x + 1) / 2) * 4) % 4,
    cueTap: pointer.justDown || keys.has("Space"),
    modeSwitch,
    tracking: pointer.down,
  };
}

export function buildGestureFromBody(body: BodySample | null): GestureInput | null {
  if (!body || !body.visible) return null;

  const tracked = body.rightHand ?? body.leftHand;
  const primary =
    tracked?.center ?? body.rightWrist ?? body.leftWrist ?? null;
  if (!primary) return null;

  const usingRight = !!(body.rightHand || body.rightWrist);
  const raise = usingRight ? body.rightRaise : body.leftRaise;
  const open = tracked?.open ?? (usingRight ? body.rightOpen : body.leftOpen);
  const pinch = tracked?.pinch ?? (usingRight ? body.rightPinch : body.leftPinch);

  const dy = primary.y - lastHandY;
  const dx = primary.x - lastHandX;
  lastHandY = primary.y;
  lastHandX = primary.x;

  const palmBoost = tracked ? Math.abs(tracked.palm.yaw) * 0.15 + Math.abs(tracked.palm.roll) * 0.1 : 0;
  const stroke = Math.min(
    1.6,
    Math.hypot(dx, dy) * 22 + Math.abs(dx) * 12 + raise * 0.12 + palmBoost,
  );

  const oneHandCue = (raise > 0.55 && primary.y > 0.2) || pinch > 0.72;

  let modeSwitch: ActiveModeRequest | null = null;
  if (primary.x < -0.8 && raise > 0.4) {
    modeSwitch = "conduct";
  }

  return {
    conductY: primary.y * 0.6,
    conductStroke: stroke,
    conductX: primary.x,
    instEnergy: stroke + open * 0.25 + pinch * 0.15,
    instAxis: primary.x,
    instPad: Math.floor(((primary.x + 1) / 2) * 4) % 4,
    cueTap: oneHandCue,
    modeSwitch,
    tracking: true,
  };
}

export function buildGestureFromHands(body: BodySample | null): GestureInput | null {
  return buildGestureFromBody(body);
}

export function buildGestureFromXR(
  left: { x: number; y: number; z: number } | null,
  right: { x: number; y: number; z: number } | null,
  leftSelect: boolean,
  rightSelect: boolean,
): GestureInput {
  const r = right ?? left ?? { x: 0, y: 0, z: 0 };
  const stroke = Math.min(
    1.5,
    Math.abs(r.y - lastHandY) * 20 + Math.abs(r.x - lastHandX) * 14,
  );
  lastHandY = r.y;
  lastHandX = r.x;
  let modeSwitch: ActiveModeRequest | null = null;
  if (leftSelect && !right) modeSwitch = "conduct";
  return {
    conductY: r.y,
    conductStroke: stroke,
    conductX: r.x,
    instEnergy: stroke + (rightSelect || leftSelect ? 0.5 : 0),
    instAxis: r.x,
    instPad: Math.floor(((r.x + 1) / 2) * 4) % 4,
    cueTap: rightSelect || leftSelect,
    modeSwitch,
    tracking: !!(left || right),
  };
}

export function tickEngine(dt: number, gesture: GestureInput) {
  if (!running) return;
  const store = useGameStore.getState();
  if (store.phase !== "playing") return;

  const d = Math.min(dt, 0.1);
  store.setMotionEnergy(gesture.conductStroke || gesture.instEnergy);
  publishHand(gesture);

  const piece = store.piece;
  const baseBpm = playBpm(piece);

  if (store.takeover.active && store.takeover.instrument) {
    const body = store.body;
    const quality = scoreInstrumentShape(
      store.takeover.instrument,
      body,
      Math.max(gesture.instEnergy, gesture.conductStroke, Math.abs(gesture.conductX) * 0.4),
    );
    store.setSectionEnergy(store.takeover.instrument, 0.5 + quality);
    store.setHallGlow(0.35 + quality * 0.5);

    if (quality > 0.4 && instCooldown <= 0) {
      playInstrumentHit(
        store.takeover.instrument,
        0.4 + quality * 0.6,
        Math.floor(pieceTime * 8),
        0.7 + quality * 0.3,
      );
      instCooldown = 0.14;
    }
    instCooldown = Math.max(0, instCooldown - d);

    const done = store.updateTakeover(quality, d);
    const t = useGameStore.getState().takeover;
    const left = Math.max(0, t.holdRequired - t.holdAccum);
    store.setMessage(
      `${instrumentLabel(store.takeover.instrument)} · follow the steps · ${left.toFixed(1)}s`,
    );

    if (done) {
      store.addScore(250, "+250 Solo", 50, 35);
      store.bumpCombo();
      playCueSuccess();
      playScorePop(250);
      store.endTakeover(true);
    }

    store.tickPopups(performance.now());
    return;
  }

  if (
    gesture.modeSwitch &&
    gesture.modeSwitch !== "conduct" &&
    !store.takeover.active
  ) {
    const id = gesture.modeSwitch;
    store.beginTakeover(id);
    store.setMessage(
      `${instrumentLabel(id)} — ${instrumentShapeHint(id)} · hold ${soloHoldSec(piece)}s`,
    );
    return;
  }

  if (gesture.modeSwitch === "conduct" && store.activeMode !== "conduct") {
    store.endTakeover(false);
    store.setMessage("Swing → return → pause with each beat");
  }

  pieceTime += d;
  strokeCooldown = Math.max(0, strokeCooldown - d);
  instCooldown = Math.max(0, instCooldown - d);
  cueCooldown = Math.max(0, cueCooldown - d);

  const dynamics = Math.max(0.25, Math.min(1.15, 0.55 + gesture.conductY * 0.25));
  const targetTempo = 0.92 + Math.min(0.18, gesture.conductStroke * 0.12);
  const tempo = store.conduct.tempo * 0.94 + targetTempo * 0.06;
  const bpm = baseBpm * tempo;
  const beatDur = 60 / bpm;

  const beatInBar = store.beat % BEATS_PER_BAR;
  const phaseInBeat = Math.min(0.999, acc / beatDur);
  const beatPhase = (beatInBar + phaseInBeat) / BEATS_PER_BAR;
  const swingX = swingFromBeatPhase(beatPhase);

  const target = conductPatternTarget(beatPhase);
  const match = scoreConductMatch(target, gesture.conductX, gesture.conductY);
  store.setConductGuide({
    dir: target.dir,
    label: target.label,
    beatIndex: target.beatIndex,
    targetX: target.x,
    targetY: target.y,
    match,
    swingX,
    phase: target.phase,
    stepIndex: target.stepIndex,
    stepCount: target.stepCount,
    stepTitle: target.stepTitle,
    stepHint: target.stepHint,
    progressInStep: target.progressInStep,
  });

  store.setConduct({
    dynamics: dynamics + match * 0.1,
    tempo,
    beatPhase,
    swingX,
  });
  store.setBpm(bpm);
  store.setHallGlow(0.25 + dynamics * 0.55 + store.combo * 0.01 + match * 0.12);

  if (target.phase !== lastConductPhase) {
    lastConductPhase = target.phase;
    if (store.activeMode === "conduct") {
      if (target.phase === "stroke") {
        store.setMessage("1 · Swing LEFT → RIGHT");
      } else if (target.phase === "return") {
        store.setMessage("2 · Return RIGHT → LEFT");
      } else {
        store.setMessage("3 · Pause · hold on the left");
      }
    }
  }

  for (const inst of INSTRUMENTS) {
    const e = store.sectionEnergy[inst.id] ?? 0.4;
    const featured = piece.featured.includes(inst.id);
    store.setSectionEnergy(inst.id, e * (1 - d * 0.35) + (featured ? 0.35 : 0.18) * d);
  }

  acc += d;
  while (acc >= beatDur) {
    acc -= beatDur;
    onBeat(store.beat, dynamics + match * 0.1, tempo);
  }

  if (store.activeMode === "conduct" && match > 0.48 && strokeCooldown <= 0) {
    const phaseLabel =
      target.phase === "stroke"
        ? "Swing"
        : target.phase === "return"
          ? "Return"
          : "Hold";
    const pts = Math.max(
      10,
      Math.round(
        (target.phase === "rest" ? 14 : 22) + match * (target.phase === "rest" ? 20 : 40),
      ),
    );
    store.addScore(pts, `${phaseLabel} +${pts}`, 50 + swingX * 20, 38);
    store.bumpCombo();
    playScorePop(pts);
    strokeCooldown = target.phase === "rest" ? 0.55 : 0.38;
  } else if (
    store.activeMode === "conduct" &&
    target.phase !== "rest" &&
    gesture.conductStroke > 0.55 &&
    Math.abs(gesture.conductX - swingX) < 0.85 &&
    strokeCooldown <= 0
  ) {
    const pts = Math.round(10 + gesture.conductStroke * 18);
    store.addScore(pts, `+${pts}`, 50 + gesture.conductX * 18, 36);
    store.bumpCombo();
    strokeCooldown = 0.32;
  }

  const progress = Math.min(1, store.beat / totalBeats());
  store.setPieceProgress(progress);
  store.tickPopups(performance.now());

  if (store.beat >= totalBeats()) {
    running = false;
    playFinale();
    store.recordResult();
    store.setPhase("results");
    store.setMessage("Standing ovation");
  }
}

function onBeat(beatIndex: number, dynamics: number, tempo: number) {
  const store = useGameStore.getState();
  if (store.pieceFrozen || store.takeover.active) return;

  const next = beatIndex + 1;
  const bar = Math.floor(next / BEATS_PER_BAR);
  const beatInBar = next % BEATS_PER_BAR;
  store.setBeat(next, bar);
  store.setConduct({
    beatPhase: beatInBar / BEATS_PER_BAR,
    lastBeatAt: performance.now(),
    swingX: -1,
  });

  playOrchestraBeat(beatInBar, dynamics, tempo);
  if (store.activeMode === "conduct") {
    playMetronome(beatInBar === 0);
  }

  for (const sc of scheduledCues) {
    if (sc.beat === next) {
      const id = `cue-${sc.beat}-${sc.instrument}`;
      const existing = store.cues.some((c) => c.id === id);
      if (!existing) {
        store.setCues([
          ...store.cues.filter((c) => c.hit !== null || next - c.beat < 8),
          {
            id,
            instrument: sc.instrument,
            beat: sc.beat,
            windowMs: Math.round(store.piece.window * 1000),
            hit: true,
          },
        ]);
        store.beginTakeover(sc.instrument);
        store.setHallGlow(1);
        store.setMessage(
          `Cue — ${instrumentLabel(sc.instrument)}. Play the shape.`,
        );
      }
    }
  }

  const feat = store.piece.featured;
  for (const inst of INSTRUMENTS) {
    const e = store.sectionEnergy[inst.id] ?? 0.4;
    const hot = feat.includes(inst.id);
    if (store.activeMode !== inst.id && beatInBar % 2 === 0 && e > 0.35 && hot) {
      if (Math.random() < 0.4 + e * 0.3) {
        playInstrumentHit(inst.id, 0.35 * e, next + beatInBar, dynamics * 0.7);
      }
    }
  }
}

export function isEngineRunning() {
  return running;
}

export { getLevel };
