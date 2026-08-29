import { create } from "zustand";
import type {
  ActiveMode,
  BodySample,
  ConductState,
  CueEvent,
  GamePhase,
  InputMode,
  InstrumentId,
  ScorePopup,
} from "./types";
import type { ConductPhase } from "./shapes";
import { TAKEOVER_HOLD_SEC } from "./shapes";
import {
  getLevel,
  loadProgress,
  playBpm,
  soloHoldSec,
  starsFor,
  writeProgress,
  type Piece,
  type ProgressSave,
} from "./levels";

export type ConductGuide = {
  dir: "down" | "left" | "right" | "up";
  label: string;
  beatIndex: number;
  targetX: number;
  targetY: number;
  match: number;
  swingX: number;
  phase: ConductPhase;
  stepIndex: number;
  stepCount: number;
  stepTitle: string;
  stepHint: string;
  progressInStep: number;
};

/** Live player hand in normalized −1..1 space (same as target). */
export type PlayerHand = {
  x: number;
  y: number;
  /** True when finger/thumb/body recently moved or is held */
  active: boolean;
  /** ms since epoch of last update */
  updatedAt: number;
};

export type TakeoverState = {
  active: boolean;
  instrument: InstrumentId | null;
  holdAccum: number;
  holdRequired: number;
  shapeQuality: number;
  completed: boolean;
};

export type TutorialState = {
  index: number;
  hold: number;
  need: number;
  quality: number;
  finished: boolean;
};

interface GameState {
  phase: GamePhase;
  inputMode: InputMode;
  activeMode: ActiveMode;
  cameraFocus: ActiveMode;
  score: number;
  combo: number;
  maxCombo: number;
  multipliers: number;
  beat: number;
  bar: number;
  bpm: number;
  conduct: ConductState;
  cues: CueEvent[];
  popups: ScorePopup[];
  hallGlow: number;
  sectionEnergy: Record<InstrumentId, number>;
  bodyEnabled: boolean;
  bodyReady: boolean;
  body: BodySample | null;
  bodyPromptOpen: boolean;
  bodyDeclined: boolean;
  bodyDebug: boolean;
  handsEnabled: boolean;
  handsReady: boolean;
  hands: BodySample | null;
  xrSupported: boolean;
  xrActive: boolean;
  cameraReady: boolean;
  muted: boolean;
  showHelp: boolean;
  lastMessage: string;
  pieceProgress: number;
  pieceFrozen: boolean;
  takeover: TakeoverState;
  conductGuide: ConductGuide;
  motionEnergy: number;
  playerHand: PlayerHand;
  levelN: number;
  piece: Piece;
  lastStars: number;
  progress: ProgressSave;
  tutorial: TutorialState;

  setPhase: (p: GamePhase) => void;
  setInputMode: (m: InputMode) => void;
  setActiveMode: (m: ActiveMode) => void;
  setCameraFocus: (m: ActiveMode) => void;
  setBodyEnabled: (v: boolean) => void;
  setBodyReady: (v: boolean) => void;
  setBody: (h: BodySample | null) => void;
  setBodyPromptOpen: (v: boolean) => void;
  setBodyDeclined: (v: boolean) => void;
  setBodyDebug: (v: boolean) => void;
  setHandsEnabled: (v: boolean) => void;
  setHandsReady: (v: boolean) => void;
  setHands: (h: BodySample | null) => void;
  setXrSupported: (v: boolean) => void;
  setXrActive: (v: boolean) => void;
  setCameraReady: (v: boolean) => void;
  setMuted: (v: boolean) => void;
  setShowHelp: (v: boolean) => void;
  setMessage: (m: string) => void;
  addScore: (pts: number, label?: string, x?: number, y?: number) => void;
  setCombo: (c: number) => void;
  bumpCombo: () => void;
  breakCombo: () => void;
  setConduct: (partial: Partial<ConductState>) => void;
  setBeat: (beat: number, bar: number) => void;
  setBpm: (bpm: number) => void;
  setCues: (cues: CueEvent[]) => void;
  updateCue: (id: string, hit: boolean) => void;
  setHallGlow: (v: number) => void;
  setSectionEnergy: (id: InstrumentId, v: number) => void;
  tickPopups: (now: number) => void;
  setPieceProgress: (v: number) => void;
  setPieceFrozen: (v: boolean) => void;
  setConductGuide: (g: ConductGuide) => void;
  setMotionEnergy: (v: number) => void;
  setPlayerHand: (partial: Partial<PlayerHand>) => void;
  beginTakeover: (instrument: InstrumentId) => void;
  updateTakeover: (quality: number, dt: number) => boolean;
  endTakeover: (success: boolean) => void;
  setLevel: (n: number) => void;
  recordResult: () => number;
  resetRun: () => void;
  beginTutorial: () => void;
  setTutorial: (partial: Partial<TutorialState>) => void;
  finishTutorial: () => void;
}

const emptyEnergy = (): Record<InstrumentId, number> => ({
  violin: 0.4,
  bass: 0.4,
  guitar: 0.4,
  drums: 0.4,
  flute: 0.4,
  bagpipes: 0.4,
});

const initialConduct = (): ConductState => ({
  tempo: 1,
  dynamics: 0.65,
  beatPhase: 0,
  lastBeatAt: 0,
  combo: 0,
  accuracy: 1,
  swingX: -1,
});

const emptyTakeover = (): TakeoverState => ({
  active: false,
  instrument: null,
  holdAccum: 0,
  holdRequired: TAKEOVER_HOLD_SEC,
  shapeQuality: 0,
  completed: false,
});

const emptyTutorial = (): TutorialState => ({
  index: 0,
  hold: 0,
  need: 1,
  quality: 0,
  finished: false,
});

const defaultGuide = (): ConductGuide => ({
  dir: "left",
  label: "SWING →",
  beatIndex: 0,
  targetX: -0.85,
  targetY: 0.1,
  match: 0,
  swingX: -1,
  phase: "stroke",
  stepIndex: 1,
  stepCount: 3,
  stepTitle: "1 · Swing LEFT → RIGHT",
  stepHint: "Move your hand with the glowing baton",
  progressInStep: 0,
});

const defaultPlayerHand = (): PlayerHand => ({
  x: 0,
  y: 0,
  active: false,
  updatedAt: 0,
});

const bootProgress =
  typeof window !== "undefined"
    ? loadProgress()
    : { unlocked: 1, best: {}, stars: {}, mute: false, tutorialDone: false };

export const useGameStore = create<GameState>((set, get) => ({
  phase: "title",
  inputMode: "auto",
  activeMode: "conduct",
  cameraFocus: "conduct",
  score: 0,
  combo: 0,
  maxCombo: 0,
  multipliers: 1,
  beat: 0,
  bar: 0,
  bpm: playBpm(getLevel(1)),
  conduct: initialConduct(),
  cues: [],
  popups: [],
  hallGlow: 0.3,
  sectionEnergy: emptyEnergy(),
  bodyEnabled: false,
  bodyReady: false,
  body: null,
  bodyPromptOpen: false,
  bodyDeclined: false,
  bodyDebug: false,
  handsEnabled: false,
  handsReady: false,
  hands: null,
  xrSupported: false,
  xrActive: false,
  cameraReady: false,
  muted: bootProgress.mute,
  showHelp: false,
  lastMessage: "Follow the 3 steps: swing → return → pause",
  pieceProgress: 0,
  pieceFrozen: false,
  takeover: emptyTakeover(),
  conductGuide: defaultGuide(),
  motionEnergy: 0,
  playerHand: defaultPlayerHand(),
  levelN: 1,
  piece: getLevel(1),
  lastStars: 0,
  progress: bootProgress,
  tutorial: emptyTutorial(),

  setPhase: (phase) => set({ phase }),
  setInputMode: (inputMode) => set({ inputMode }),
  setActiveMode: (activeMode) => set({ activeMode, cameraFocus: activeMode }),
  setCameraFocus: (cameraFocus) => set({ cameraFocus }),
  setBodyEnabled: (bodyEnabled) => set({ bodyEnabled, handsEnabled: bodyEnabled }),
  setBodyReady: (bodyReady) => set({ bodyReady, handsReady: bodyReady }),
  setBody: (body) => set({ body, hands: body }),
  setBodyPromptOpen: (bodyPromptOpen) => set({ bodyPromptOpen }),
  setBodyDeclined: (bodyDeclined) => set({ bodyDeclined }),
  setBodyDebug: (bodyDebug) => set({ bodyDebug }),
  setHandsEnabled: (handsEnabled) => set({ handsEnabled, bodyEnabled: handsEnabled }),
  setHandsReady: (handsReady) => set({ handsReady, bodyReady: handsReady }),
  setHands: (hands) => set({ hands, body: hands }),
  setXrSupported: (xrSupported) => set({ xrSupported }),
  setXrActive: (xrActive) => set({ xrActive }),
  setCameraReady: (cameraReady) => set({ cameraReady }),
  setMuted: (muted) => {
    const progress = { ...get().progress, mute: muted };
    writeProgress(progress);
    set({ muted, progress });
  },
  setShowHelp: (showHelp) => set({ showHelp }),
  setMessage: (lastMessage) => set({ lastMessage }),

  addScore: (pts, label, x = 50, y = 40) => {
    const combo = get().combo;
    const mult = 1 + Math.floor(combo / 8) * 0.25;
    const gained = Math.round(pts * mult);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({
      score: s.score + gained,
      multipliers: mult,
      popups: [
        ...s.popups.slice(-12),
        {
          id,
          text: label ?? `+${gained}`,
          x,
          y,
          born: performance.now(),
          color: gained >= 100 ? "#4ac8ff" : gained >= 50 ? "#5ecf9a" : "#d4d8e0",
        },
      ],
    }));
  },

  setCombo: (combo) =>
    set((s) => ({
      combo,
      maxCombo: Math.max(s.maxCombo, combo),
      multipliers: 1 + Math.floor(combo / 8) * 0.25,
    })),

  bumpCombo: () =>
    set((s) => {
      const combo = s.combo + 1;
      return {
        combo,
        maxCombo: Math.max(s.maxCombo, combo),
        multipliers: 1 + Math.floor(combo / 8) * 0.25,
      };
    }),

  breakCombo: () => set({ combo: 0, multipliers: 1 }),

  setConduct: (partial) => set((s) => ({ conduct: { ...s.conduct, ...partial } })),
  setBeat: (beat, bar) => set({ beat, bar }),
  setBpm: (bpm) => set({ bpm }),
  setCues: (cues) => set({ cues }),
  updateCue: (id, hit) =>
    set((s) => ({
      cues: s.cues.map((c) => (c.id === id ? { ...c, hit } : c)),
    })),
  setHallGlow: (hallGlow) => set({ hallGlow }),
  setSectionEnergy: (id, v) =>
    set((s) => ({
      sectionEnergy: { ...s.sectionEnergy, [id]: Math.max(0, Math.min(1.5, v)) },
    })),
  tickPopups: (now) =>
    set((s) => ({
      popups: s.popups.filter((p) => now - p.born < 1200),
    })),
  setPieceProgress: (pieceProgress) => set({ pieceProgress }),
  setPieceFrozen: (pieceFrozen) => set({ pieceFrozen }),
  setConductGuide: (conductGuide) => set({ conductGuide }),
  setMotionEnergy: (motionEnergy) => set({ motionEnergy }),
  setPlayerHand: (partial) =>
    set((s) => ({
      playerHand: {
        ...s.playerHand,
        ...partial,
        updatedAt: performance.now(),
      },
    })),

  beginTakeover: (instrument) => {
    const holdRequired = soloHoldSec(get().piece);
    set({
      activeMode: instrument,
      cameraFocus: instrument,
      pieceFrozen: true,
      takeover: {
        active: true,
        instrument,
        holdAccum: 0,
        holdRequired,
        shapeQuality: 0,
        completed: false,
      },
    });
  },

  updateTakeover: (quality, dt) => {
    const t = get().takeover;
    if (!t.active) return false;
    const rising = quality > 0.4;
    const holdAccum = rising
      ? Math.min(t.holdRequired, t.holdAccum + dt)
      : Math.max(0, t.holdAccum - dt * 0.35);
    const completed = holdAccum >= t.holdRequired;
    set({
      takeover: { ...t, shapeQuality: quality, holdAccum, completed },
    });
    return completed;
  },

  endTakeover: (_success) => {
    set({
      takeover: emptyTakeover(),
      activeMode: "conduct",
      cameraFocus: "conduct",
      pieceFrozen: false,
    });
  },

  setLevel: (n) => {
    const piece = getLevel(n);
    set({ levelN: piece.n, piece, bpm: playBpm(piece) });
  },

  recordResult: () => {
    const s = get();
    const stars = starsFor(s.score, s.piece.par);
    const key = String(s.levelN);
    const best = { ...s.progress.best, [key]: Math.max(s.progress.best[key] ?? 0, s.score) };
    const starMap = { ...s.progress.stars, [key]: Math.max(s.progress.stars[key] ?? 0, stars) };
    const unlocked = Math.max(
      s.progress.unlocked,
      stars > 0 ? Math.min(40, s.levelN + 1) : s.progress.unlocked,
    );
    const progress = { ...s.progress, best, stars: starMap, unlocked };
    writeProgress(progress);
    set({ lastStars: stars, progress });
    return stars;
  },

  resetRun: () => {
    const piece = get().piece;
    set({
      phase: "playing",
      activeMode: "conduct",
      cameraFocus: "conduct",
      score: 0,
      combo: 0,
      maxCombo: 0,
      multipliers: 1,
      beat: 0,
      bar: 0,
      bpm: playBpm(piece),
      conduct: initialConduct(),
      cues: [],
      popups: [],
      hallGlow: 0.35,
      sectionEnergy: emptyEnergy(),
      lastMessage: piece.tag,
      pieceProgress: 0,
      pieceFrozen: false,
      takeover: emptyTakeover(),
      conductGuide: defaultGuide(),
      motionEnergy: 0,
      playerHand: defaultPlayerHand(),
      lastStars: 0,
      tutorial: emptyTutorial(),
    });
  },

  beginTutorial: () => {
    set({
      phase: "tutorial",
      activeMode: "conduct",
      cameraFocus: "conduct",
      score: 0,
      combo: 0,
      maxCombo: 0,
      multipliers: 1,
      beat: 0,
      bar: 0,
      conduct: initialConduct(),
      cues: [],
      popups: [],
      hallGlow: 0.4,
      sectionEnergy: emptyEnergy(),
      lastMessage: "Tutorial — one task at a time",
      pieceProgress: 0,
      pieceFrozen: true,
      takeover: emptyTakeover(),
      conductGuide: defaultGuide(),
      motionEnergy: 0,
      playerHand: defaultPlayerHand(),
      tutorial: emptyTutorial(),
    });
  },

  setTutorial: (partial) =>
    set((s) => ({
      tutorial: { ...s.tutorial, ...partial },
    })),

  finishTutorial: () => {
    const progress = { ...get().progress, tutorialDone: true };
    writeProgress(progress);
    set({
      tutorial: { ...get().tutorial, finished: true, hold: get().tutorial.need, quality: 1 },
      progress,
      lastMessage: "Tutorial done — you’re ready for the hall.",
    });
  },
}));

export function totalBeats(): number {
  return useGameStore.getState().piece.bars * 4;
}
