import { playCueSuccess, playInstrumentHit, playScorePop, unlockAudio } from "./audio";
import { cueForMode } from "./motionCues";
import { useGameStore } from "./state";
import type { ActiveMode, InstrumentId } from "./types";
import type { ConductPhase } from "./shapes";
import type { GestureInput } from "./engine";

export type TutorialTask = {
  id: string;
  title: string;
  hint: string;
  why: string;
  mode: ActiveMode;
  /** Seconds of good motion required */
  hold: number;
  targetX: number;
  targetY: number;
  phase: ConductPhase;
  stepTitle: string;
  stepHint: string;
  dir: "left" | "right" | "hold" | "down" | "up";
};

export const TUTORIAL_TASKS: TutorialTask[] = [
  {
    id: "see-hand",
    title: "Find your hand",
    hint: "Move one hand in front of the camera, or slide the thumb pad at the bottom.",
    why: "Blue is you. Orange is the target. Every piece uses this.",
    mode: "conduct",
    hold: 1.15,
    targetX: 0,
    targetY: 0.08,
    phase: "stroke",
    stepTitle: "Show your hand",
    stepHint: "Wiggle until the blue marker follows you",
    dir: "hold",
  },
  {
    id: "swing-right",
    title: "Swing LEFT → RIGHT",
    hint: "Start on the left, then sweep your hand across to the right.",
    why: "This is the conductor’s beat. You do this every bar.",
    mode: "conduct",
    hold: 1.5,
    targetX: 0.85,
    targetY: 0.08,
    phase: "stroke",
    stepTitle: "1 · Swing LEFT → RIGHT",
    stepHint: "Follow the orange target across",
    dir: "right",
  },
  {
    id: "return-left",
    title: "Return RIGHT → LEFT",
    hint: "Bring your hand back to the left. The beat needs a return, not just a swing.",
    why: "Without the return, the next beat has nowhere to start.",
    mode: "conduct",
    hold: 1.5,
    targetX: -0.85,
    targetY: 0.08,
    phase: "return",
    stepTitle: "2 · Return RIGHT → LEFT",
    stepHint: "Sweep back with the orange target",
    dir: "left",
  },
  {
    id: "pause-left",
    title: "Pause · hold still",
    hint: "Rest on the left for a moment. Don’t swing yet.",
    why: "A short hold keeps the orchestra together before the next beat.",
    mode: "conduct",
    hold: 1.35,
    targetX: -0.85,
    targetY: 0.08,
    phase: "rest",
    stepTitle: "3 · Pause · ready",
    stepHint: "Keep your hand on the left target",
    dir: "hold",
  },
  {
    id: "violin",
    title: "Bow the Violin",
    hint: "Sweep your hand left and right, like drawing a bow.",
    why: "When a cue hits, you take over a player. Violin is the first chair.",
    mode: "violin",
    hold: 2.1,
    targetX: 0,
    targetY: 0.1,
    phase: "stroke",
    stepTitle: "Draw the bow",
    stepHint: "Side to side — out, then back",
    dir: "right",
  },
  {
    id: "drums",
    title: "Hit the Drum Kit",
    hint: "Raise your hand, then strike downward.",
    why: "Drum Kit cues want a clear down-hit, not a side swing.",
    mode: "drums",
    hold: 1.9,
    targetX: 0,
    targetY: -0.35,
    phase: "stroke",
    stepTitle: "Raise, then hit down",
    stepHint: "Drop your hand toward the orange target",
    dir: "down",
  },
  {
    id: "flute",
    title: "Fingers on the Flute",
    hint: "Hold your hand up and wiggle — cover, then lift.",
    why: "Flute solos read finger motion, not a big arm swing.",
    mode: "flute",
    hold: 1.9,
    targetX: 0,
    targetY: 0.45,
    phase: "stroke",
    stepTitle: "Cover, then lift",
    stepHint: "Keep the hand high and move a little",
    dir: "up",
  },
];

let hold = 0;
let lastX = 0;
let lastY = 0;
let cycleT = 0;
let celebrate = 0;
let instCd = 0;
let running = false;

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function ease(u: number) {
  return u * u * (3 - 2 * u);
}

function applyTaskToStore(task: TutorialTask, index: number) {
  const store = useGameStore.getState();
  store.setActiveMode(task.mode);
  store.setCameraFocus(task.mode);
  store.setMessage(task.hint);
  store.setTutorial({
    index,
    hold: 0,
    need: task.hold,
    quality: 0,
    finished: false,
  });
}

export function currentTutorialTask(): TutorialTask | null {
  const i = useGameStore.getState().tutorial.index;
  return TUTORIAL_TASKS[i] ?? null;
}

export function startTutorial() {
  unlockAudio();
  hold = 0;
  cycleT = 0;
  celebrate = 0;
  instCd = 0;
  lastX = 0;
  lastY = 0;
  running = true;
  const store = useGameStore.getState();
  store.beginTutorial();
  applyTaskToStore(TUTORIAL_TASKS[0]!, 0);
}

export function stopTutorial() {
  running = false;
  useGameStore.getState().setPhase("title");
}

export function isTutorialRunning() {
  return running;
}

export function skipTutorialTask() {
  const store = useGameStore.getState();
  if (store.phase !== "tutorial" || store.tutorial.finished) return;
  completeCurrent();
}

function completeCurrent() {
  const store = useGameStore.getState();
  const i = store.tutorial.index;
  playCueSuccess();
  playScorePop(80);
  store.addScore(50, "Got it", 50, 38);
  hold = 0;
  cycleT = 0;
  celebrate = 0.85;
  const next = i + 1;
  if (next >= TUTORIAL_TASKS.length) {
    running = false;
    store.finishTutorial();
    store.setMessage("Tutorial done — you’re ready for the hall.");
    return;
  }
  applyTaskToStore(TUTORIAL_TASKS[next]!, next);
}

function qualityFor(
  task: TutorialTask,
  g: GestureInput,
  targetX: number,
  targetY: number,
): number {
  const x = g.conductX;
  const y = g.conductY;
  const energy = Math.max(g.conductStroke, g.instEnergy);
  const dx = x - lastX;
  const dy = y - lastY;

  switch (task.id) {
    case "see-hand":
      return g.tracking || energy > 0.06 ? 1 : clamp01(energy * 4);
    case "swing-right": {
      const follow = clamp01(1 - Math.abs(x - targetX) * 0.95);
      const moving = dx > 0.012 ? 0.55 : 0;
      const side = x > 0.15 ? 0.45 : 0;
      return clamp01(Math.max(follow, moving + side, energy * 0.35));
    }
    case "return-left": {
      const follow = clamp01(1 - Math.abs(x - targetX) * 0.95);
      const moving = dx < -0.012 ? 0.55 : 0;
      const side = x < -0.15 ? 0.45 : 0;
      return clamp01(Math.max(follow, moving + side, energy * 0.35));
    }
    case "pause-left": {
      const near = clamp01(1 - Math.abs(x - targetX) * 1.15);
      const still = Math.abs(dx) < 0.045 && Math.abs(dy) < 0.045 ? 0.25 : 0;
      return clamp01(near * 0.85 + still);
    }
    case "violin": {
      const horiz = clamp01(Math.abs(dx) * 18 + energy * 0.5);
      const height = clamp01(1 - Math.abs(y - 0.08) * 1.1);
      return clamp01(horiz * 0.7 + height * 0.3);
    }
    case "drums": {
      const down = dy < -0.01 ? clamp01(Math.abs(dy) * 16) : 0;
      const hit = y < -0.05 ? 0.35 : 0;
      return clamp01(Math.max(down + hit, energy * 0.45));
    }
    case "flute": {
      const high = clamp01((y - 0.05) * 1.6);
      const wiggle = clamp01(energy * 0.8 + Math.abs(dx) * 6);
      return clamp01(high * 0.55 + wiggle * 0.45);
    }
    default:
      return clamp01(energy);
  }
}

function animatedTarget(task: TutorialTask, dt: number): { x: number; y: number; progress: number } {
  cycleT += dt;
  if (task.id === "swing-right") {
    const u = ease((cycleT % 2.6) / 2.6);
    return { x: -1 + u * 2, y: task.targetY, progress: u };
  }
  if (task.id === "return-left") {
    const u = ease((cycleT % 2.6) / 2.6);
    return { x: 1 - u * 2, y: task.targetY, progress: u };
  }
  if (task.id === "violin") {
    const u = ease((cycleT % 2.2) / 2.2);
    const x = Math.sin(u * Math.PI * 2) * 0.85;
    return { x, y: task.targetY, progress: u };
  }
  if (task.id === "drums") {
    const u = (cycleT % 1.8) / 1.8;
    const y = u < 0.45 ? 0.55 - ease(u / 0.45) * 1.05 : -0.5 + ease((u - 0.45) / 0.55) * 1.05;
    return { x: 0, y, progress: u };
  }
  if (task.id === "flute") {
    const u = (cycleT % 2) / 2;
    const y = 0.28 + Math.sin(u * Math.PI * 2) * 0.22;
    return { x: Math.sin(u * Math.PI) * 0.12, y, progress: u };
  }
  return { x: task.targetX, y: task.targetY, progress: 0.5 };
}

export function tickTutorial(dt: number, gesture: GestureInput) {
  if (!running) return;
  const store = useGameStore.getState();
  if (store.phase !== "tutorial") return;

  const d = Math.min(dt, 0.1);
  store.setPlayerHand({
    x: Math.max(-1, Math.min(1, gesture.conductX)),
    y: Math.max(-1, Math.min(1, gesture.conductY)),
    active: gesture.tracking || gesture.conductStroke > 0.06 || gesture.instEnergy > 0.06,
  });
  store.setMotionEnergy(gesture.conductStroke || gesture.instEnergy);

  if (store.tutorial.finished) {
    lastX = gesture.conductX;
    lastY = gesture.conductY;
    return;
  }

  if (celebrate > 0) {
    celebrate = Math.max(0, celebrate - d);
    lastX = gesture.conductX;
    lastY = gesture.conductY;
    return;
  }

  const task = TUTORIAL_TASKS[store.tutorial.index];
  if (!task) return;

  const target = animatedTarget(task, d);
  const q = qualityFor(task, gesture, target.x, target.y);

  if (q > 0.48) hold = Math.min(task.hold, hold + d);
  else hold = Math.max(0, hold - d * 0.45);

  const cue = cueForMode(task.mode);
  store.setConductGuide({
    dir:
      task.dir === "down" || task.dir === "up"
        ? task.dir
        : task.dir === "hold"
          ? "left"
          : task.dir,
    label: task.title,
    beatIndex: 0,
    targetX: target.x,
    targetY: target.y,
    match: q,
    swingX: target.x,
    phase: task.phase,
    stepIndex: store.tutorial.index + 1,
    stepCount: TUTORIAL_TASKS.length,
    stepTitle: task.stepTitle,
    stepHint: task.stepHint,
    progressInStep: clamp01(hold / task.hold),
  });
  store.setConduct({
    swingX: target.x,
    beatPhase: target.progress,
    dynamics: 0.55 + q * 0.4,
    tempo: 1,
  });
  store.setHallGlow(0.3 + q * 0.45);
  if (task.mode !== "conduct") {
    store.setSectionEnergy(task.mode as InstrumentId, 0.4 + q);
  }

  instCd = Math.max(0, instCd - d);
  if (task.mode !== "conduct" && q > 0.55 && instCd <= 0) {
    playInstrumentHit(task.mode as InstrumentId, 0.45 + q * 0.5, Math.floor(cycleT * 6), 0.8);
    instCd = 0.22;
  }

  store.setTutorial({
    index: store.tutorial.index,
    hold,
    need: task.hold,
    quality: q,
    finished: false,
  });
  store.setMessage(q > 0.48 ? `${task.stepTitle} — keep going` : `${cue.short}: ${task.hint}`);
  store.tickPopups(performance.now());

  lastX = gesture.conductX;
  lastY = gesture.conductY;

  if (hold >= task.hold) completeCurrent();
}
