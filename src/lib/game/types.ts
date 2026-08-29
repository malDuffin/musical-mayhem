export type InstrumentId =
  | "violin"
  | "bass"
  | "guitar"
  | "drums"
  | "flute"
  | "bagpipes";

export type GamePhase = "title" | "playing" | "paused" | "results" | "tutorial";

export type InputMode = "auto" | "pointer" | "body" | "xr";

export type ActiveMode = "conduct" | InstrumentId;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type FingerCurl = {
  thumb: number;
  index: number;
  middle: number;
  ring: number;
  pinky: number;
};

/** Palm basis in selfie-mirrored camera space (−1..1). */
export type PalmOrient = {
  /** −1 looking left, +1 looking right */
  yaw: number;
  /** −1 palm down, +1 palm up */
  pitch: number;
  /** forearm twist, −1..1 */
  roll: number;
  /** unit normal pointing out of the palm */
  normal: Vec3;
  /** unit vector wrist → middle knuckle */
  forward: Vec3;
};

export type TrackedHand = {
  handedness: "left" | "right";
  score: number;
  wrist: Vec3;
  /**
   * Mean of the five fingertips — used as the hand's position
   * (not the wrist, which sits back on the forearm).
   */
  center: Vec3;
  /** 21 MediaPipe hand landmarks, selfie-mirrored */
  landmarks: Vec3[];
  tips: {
    thumb: Vec3;
    index: Vec3;
    middle: Vec3;
    ring: Vec3;
    pinky: Vec3;
  };
  curl: FingerCurl;
  /** 1 = thumb tip on index tip */
  pinch: number;
  /** 0 fist … 1 fingers splayed */
  spread: number;
  /** 0 closed … 1 open palm */
  open: number;
  /** 1 = all fingers curled */
  fist: number;
  palm: PalmOrient;
};

/** Camera sample: MediaPipe Hands (fingers) fused with optional Pose (arms). */
export interface BodySample {
  leftWrist: Vec3 | null;
  rightWrist: Vec3 | null;
  leftElbow: Vec3 | null;
  rightElbow: Vec3 | null;
  leftShoulder: Vec3 | null;
  rightShoulder: Vec3 | null;
  nose: Vec3 | null;
  leftHip: Vec3 | null;
  rightHip: Vec3 | null;
  /** How open/raised arms are 0..1 */
  leftRaise: number;
  rightRaise: number;
  leftOpen: number;
  rightOpen: number;
  leftPinch: number;
  rightPinch: number;
  visible: boolean;
  timestamp: number;
  /** "hands" = HandLandmarker, "pose" = Pose only, "mixed" = both */
  source: "hands" | "pose" | "mixed" | "none";
  leftHand: TrackedHand | null;
  rightHand: TrackedHand | null;
}

/** @deprecated alias kept for gesture helpers */
export type HandSample = BodySample;

export interface ConductState {
  tempo: number;
  dynamics: number;
  beatPhase: number;
  lastBeatAt: number;
  combo: number;
  accuracy: number;
  /** −1..1 baton swing across the beat (left → right) */
  swingX: number;
}

export interface CueEvent {
  id: string;
  instrument: InstrumentId;
  beat: number;
  windowMs: number;
  hit: boolean | null;
}

export interface ScorePopup {
  id: string;
  text: string;
  x: number;
  y: number;
  born: number;
  color: string;
}

export const INSTRUMENTS: {
  id: InstrumentId;
  label: string;
  key: string;
  color: string;
  hint: string;
}[] = [
  {
    id: "violin",
    label: "Violin",
    key: "1",
    color: "#ff9a4a",
    hint: "Draw the bow — horizontal arm sweeps",
  },
  {
    id: "bass",
    label: "Double Bass",
    key: "2",
    color: "#c4a06a",
    hint: "Pluck a walking line — vertical arm taps",
  },
  {
    id: "guitar",
    label: "Electric Guitar",
    key: "3",
    color: "#b06cff",
    hint: "Windmill strums — big diagonal strokes",
  },
  {
    id: "drums",
    label: "Drum Kit",
    key: "4",
    color: "#4ac8ff",
    hint: "Hit pads — snare, toms, cymbals",
  },
  {
    id: "flute",
    label: "Flute",
    key: "5",
    color: "#7ae0c8",
    hint: "Cover holes and blow — hold arms + wiggle",
  },
  {
    id: "bagpipes",
    label: "Bagpipes",
    key: "6",
    color: "#5ecf9a",
    hint: "Squeeze and pump the bag with both arms",
  },
];

/** World positions for each section (shared by scene + camera). */
export const SECTION_WORLD: Record<
  InstrumentId,
  { x: number; y: number; z: number; color: string }
> = {
  violin: { x: -2.6, y: 1.2, z: -0.2, color: "#ff9a4a" },
  bass: { x: -1.5, y: 1.2, z: -1.1, color: "#c4a06a" },
  guitar: { x: -0.3, y: 1.2, z: -1.7, color: "#b06cff" },
  drums: { x: 0.85, y: 1.2, z: -1.85, color: "#4ac8ff" },
  flute: { x: 1.9, y: 1.2, z: -1.0, color: "#7ae0c8" },
  bagpipes: { x: 2.7, y: 1.2, z: -0.15, color: "#5ecf9a" },
};

export const CONDUCTOR_WORLD = { x: 0, y: 1.4, z: 1.35 };

/** Fallback tempo — pieces override via playBpm(). */
export const BPM_BASE = 36;
export const BEATS_PER_BAR = 4;

