import type { BodySample, FingerCurl, PalmOrient, TrackedHand, Vec3 } from "./types";

/**
 * Camera tracking:
 *  1. MediaPipe HandLandmarker — 21 landmarks × 2 hands (fingers, palm, pinch)
 *  2. MediaPipe PoseLandmarker (lite) — shoulders / elbows / hips for arm IK
 *
 * Hands are primary. Pose is fused when available. Coordinates are selfie-mirrored
 * into −1..1 (x right, y up) so overlays match the CSS-mirrored video.
 */

export type BodyController = {
  start: () => Promise<boolean>;
  stop: () => void;
  getSample: () => BodySample | null;
  isReady: () => boolean;
  videoEl: HTMLVideoElement | null;
  stream: MediaStream | null;
};

type Landmark = { x: number; y: number; z: number; visibility?: number };
type Category = { categoryName?: string; displayName?: string; score?: number };

type HandLM = {
  detectForVideo: (
    video: HTMLVideoElement,
    ts: number,
  ) => {
    landmarks?: Landmark[][];
    worldLandmarks?: Landmark[][];
    handedness?: Category[][];
    handednesses?: Category[][];
  };
  close: () => void;
};

type PoseLM = {
  detectForVideo: (
    video: HTMLVideoElement,
    ts: number,
  ) => { landmarks?: Landmark[][] };
  close: () => void;
};

const WASM =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.0/wasm";
const HAND_MODEL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const POSE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

/** MediaPipe Hands topology (21 points). */
export const HAND_CONNECTIONS: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [0, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [0, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [5, 9],
  [9, 13],
  [13, 17],
];

const WRIST = 0;
const THUMB_TIP = 4;
const INDEX_MCP = 5;
const INDEX_PIP = 6;
const INDEX_TIP = 8;
const MIDDLE_MCP = 9;
const MIDDLE_TIP = 12;
const RING_MCP = 13;
const RING_TIP = 16;
const PINKY_MCP = 17;
const PINKY_TIP = 20;

const P_L_SHOULDER = 11;
const P_R_SHOULDER = 12;
const P_L_ELBOW = 13;
const P_R_ELBOW = 14;
const P_L_WRIST = 15;
const P_R_WRIST = 16;
const P_L_HIP = 23;
const P_R_HIP = 24;
const P_NOSE = 0;

function mapPoint(p: Landmark | undefined, vis = true): Vec3 | null {
  if (!p) return null;
  if (vis && p.visibility !== undefined && p.visibility < 0.35) return null;
  return {
    x: (0.5 - p.x) * 2,
    y: (0.5 - p.y) * 2,
    z: p.z,
  };
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}
function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}
function norm(a: Vec3): Vec3 {
  const l = Math.hypot(a.x, a.y, a.z) || 1e-6;
  return { x: a.x / l, y: a.y / l, z: a.z / l };
}
function dist(a: Vec3, b: Vec3) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function fingerCurlFrom(pts: Vec3[], mcp: number, pip: number, tip: number): number {
  const a = pts[mcp];
  const b = pts[pip];
  const c = pts[tip];
  if (!a || !b || !c) return 0;
  const u = sub(b, a);
  const v = sub(c, b);
  const ul = Math.hypot(u.x, u.y, u.z) || 1;
  const vl = Math.hypot(v.x, v.y, v.z) || 1;
  const dot = (u.x * v.x + u.y * v.y + u.z * v.z) / (ul * vl);
  const ang = Math.acos(Math.max(-1, Math.min(1, dot)));
  // straight ~0, fully curled ~π → 1
  return Math.max(0, Math.min(1, (ang - 0.15) / 2.2));
}

function thumbCurl(pts: Vec3[]): number {
  const cmc = pts[1];
  const mcp = pts[2];
  const tip = pts[4];
  if (!cmc || !mcp || !tip) return 0;
  const u = sub(mcp, cmc);
  const v = sub(tip, mcp);
  const ul = Math.hypot(u.x, u.y, u.z) || 1;
  const vl = Math.hypot(v.x, v.y, v.z) || 1;
  const dot = (u.x * v.x + u.y * v.y + u.z * v.z) / (ul * vl);
  const ang = Math.acos(Math.max(-1, Math.min(1, dot)));
  return Math.max(0, Math.min(1, (ang - 0.2) / 1.8));
}

function palmFrom(pts: Vec3[]): PalmOrient {
  const wrist = pts[WRIST];
  const iMcp = pts[INDEX_MCP];
  const pMcp = pts[PINKY_MCP];
  const mMcp = pts[MIDDLE_MCP];
  const fallback: PalmOrient = {
    yaw: 0,
    pitch: 0,
    roll: 0,
    normal: { x: 0, y: 0, z: -1 },
    forward: { x: 0, y: 1, z: 0 },
  };
  if (!wrist || !iMcp || !pMcp || !mMcp) return fallback;
  const vIndex = sub(iMcp, wrist);
  const vPinky = sub(pMcp, wrist);
  const forward = norm(sub(mMcp, wrist));
  const normal = norm(cross(vIndex, vPinky));
  // After selfie mirror: +x right, +y up, +z toward camera (MediaPipe z is toward cam for near)
  const yaw = Math.max(-1, Math.min(1, forward.x * 1.4));
  const pitch = Math.max(-1, Math.min(1, forward.y * 1.4));
  const roll = Math.max(-1, Math.min(1, normal.x * 1.2));
  return { yaw, pitch, roll, normal, forward };
}

function buildTrackedHand(
  raw: Landmark[],
  handedness: "left" | "right",
  score: number,
): TrackedHand | null {
  const landmarks: Vec3[] = [];
  for (let i = 0; i < 21; i++) {
    const p = mapPoint(raw[i], false);
    if (!p) return null;
    landmarks.push(p);
  }
  const wrist = landmarks[WRIST]!;
  const curl: FingerCurl = {
    thumb: thumbCurl(landmarks),
    index: fingerCurlFrom(landmarks, INDEX_MCP, INDEX_PIP, INDEX_TIP),
    middle: fingerCurlFrom(landmarks, 9, 10, 12),
    ring: fingerCurlFrom(landmarks, 13, 14, 16),
    pinky: fingerCurlFrom(landmarks, 17, 18, 20),
  };
  const meanCurl = (curl.index + curl.middle + curl.ring + curl.pinky) / 4;
  const pinch = (() => {
    const t = landmarks[THUMB_TIP];
    const i = landmarks[INDEX_TIP];
    if (!t || !i) return 0;
    return Math.max(0, Math.min(1, 1 - dist(t, i) * 6));
  })();
  const spread = (() => {
    const i = landmarks[INDEX_TIP];
    const p = landmarks[PINKY_TIP];
    if (!i || !p) return 0.4;
    return Math.max(0, Math.min(1, dist(i, p) * 3.2));
  })();
  const open = Math.max(0, Math.min(1, 1 - meanCurl));
  const fist = Math.max(0, Math.min(1, meanCurl * 0.85 + curl.thumb * 0.15));
  const tips = {
    thumb: landmarks[THUMB_TIP]!,
    index: landmarks[INDEX_TIP]!,
    middle: landmarks[MIDDLE_TIP]!,
    ring: landmarks[RING_TIP]!,
    pinky: landmarks[PINKY_TIP]!,
  };
  return {
    handedness,
    score,
    wrist,
    center: fingerCenter(landmarks),
    landmarks,
    tips,
    curl,
    pinch,
    spread,
    open,
    fist,
    palm: palmFrom(landmarks),
  };
}

function parseHandedness(h: Category[] | undefined): { name: "left" | "right"; score: number } {
  const cat = h?.[0];
  const raw = (cat?.categoryName || cat?.displayName || "Right").toLowerCase();
  const name: "left" | "right" = raw.includes("left") ? "left" : "right";
  return { name, score: cat?.score ?? 0.8 };
}

function raiseAmount(shoulder: Vec3 | null, wrist: Vec3 | null): number {
  if (!wrist) return 0;
  if (!shoulder) return Math.max(0, Math.min(1, (wrist.y + 0.15) * 0.9));
  return Math.max(0, Math.min(1, (wrist.y - shoulder.y + 0.15) * 1.4));
}

function fingerCenter(landmarks: Vec3[]): Vec3 {
  // Five fingertips (thumb, index, middle, ring, pinky) — not the wrist.
  const ids = [THUMB_TIP, INDEX_TIP, MIDDLE_TIP, RING_TIP, PINKY_TIP];
  let x = 0;
  let y = 0;
  let z = 0;
  let n = 0;
  for (const i of ids) {
    const p = landmarks[i];
    if (!p) continue;
    x += p.x;
    y += p.y;
    z += p.z;
    n++;
  }
  const d = n || 1;
  return {
    x: x / d,
    y: y / d,
    z: z / d,
  };
}

/** Live hand position: finger-tip centroid. */
export function handPosition(hand: TrackedHand | null | undefined): Vec3 | null {
  if (!hand) return null;
  return hand.center;
}

/** Best available hand location from a camera sample. */
export function primaryHandPosition(body: BodySample | null): Vec3 | null {
  if (!body) return null;
  return (
    body.rightHand?.center ??
    body.leftHand?.center ??
    body.rightWrist ??
    body.leftWrist ??
    null
  );
}

export function emptySample(ts = performance.now()): BodySample {
  return {
    leftWrist: null,
    rightWrist: null,
    leftElbow: null,
    rightElbow: null,
    leftShoulder: null,
    rightShoulder: null,
    nose: null,
    leftHip: null,
    rightHip: null,
    leftRaise: 0,
    rightRaise: 0,
    leftOpen: 0,
    rightOpen: 0,
    leftPinch: 0,
    rightPinch: 0,
    visible: false,
    timestamp: ts,
    source: "none",
    leftHand: null,
    rightHand: null,
  };
}

function estimateElbow(shoulder: Vec3 | null, wrist: Vec3 | null, side: "left" | "right"): Vec3 | null {
  if (!wrist) return null;
  const sx = shoulder?.x ?? (side === "left" ? 0.22 : -0.22);
  const sy = shoulder?.y ?? 0.38;
  const sz = shoulder?.z ?? 0;
  return {
    x: (sx + wrist.x) * 0.5 + (side === "left" ? 0.04 : -0.04),
    y: (sy + wrist.y) * 0.5 - 0.06,
    z: (sz + wrist.z) * 0.5,
  };
}

export function createBodyController(
  onSample?: (s: BodySample | null) => void,
): BodyController {
  let hands: HandLM | null = null;
  let pose: PoseLM | null = null;
  let video: HTMLVideoElement | null = null;
  let stream: MediaStream | null = null;
  let raf = 0;
  let ready = false;
  let last: BodySample | null = null;
  let running = false;
  let poseTick = 0;
  let lastPoseMarks: Landmark[] | null = null;

  async function makeHands(vision: typeof import("@mediapipe/tasks-vision"), fileset: unknown) {
    const { HandLandmarker } = vision;
    const opts = {
      baseOptions: { modelAssetPath: HAND_MODEL, delegate: "GPU" as const },
      runningMode: "VIDEO" as const,
      numHands: 2,
      minHandDetectionConfidence: 0.45,
      minHandPresenceConfidence: 0.45,
      minTrackingConfidence: 0.45,
    };
    try {
      return await HandLandmarker.createFromOptions(fileset as never, opts);
    } catch {
      return await HandLandmarker.createFromOptions(fileset as never, {
        ...opts,
        baseOptions: { modelAssetPath: HAND_MODEL, delegate: "CPU" },
      });
    }
  }

  async function makePose(vision: typeof import("@mediapipe/tasks-vision"), fileset: unknown) {
    const { PoseLandmarker } = vision;
    const opts = {
      baseOptions: { modelAssetPath: POSE_MODEL, delegate: "GPU" as const },
      runningMode: "VIDEO" as const,
      numPoses: 1,
      minPoseDetectionConfidence: 0.4,
      minPosePresenceConfidence: 0.4,
      minTrackingConfidence: 0.4,
    };
    try {
      return await PoseLandmarker.createFromOptions(fileset as never, opts);
    } catch {
      try {
        return await PoseLandmarker.createFromOptions(fileset as never, {
          ...opts,
          baseOptions: { modelAssetPath: POSE_MODEL, delegate: "CPU" },
        });
      } catch {
        return null;
      }
    }
  }

  async function start(): Promise<boolean> {
    if (running) return ready;
    running = true;
    try {
      const vision = await import("@mediapipe/tasks-vision");
      const fileset = await vision.FilesetResolver.forVisionTasks(WASM);
      hands = (await makeHands(vision, fileset)) as unknown as HandLM;
      pose = (await makePose(vision, fileset)) as unknown as PoseLM | null;

      video = document.createElement("video");
      video.setAttribute("playsinline", "true");
      video.setAttribute("aria-hidden", "true");
      video.muted = true;
      video.autoplay = true;
      video.style.cssText =
        "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:-9999px;top:0;";

      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();
      document.body.appendChild(video);

      ready = true;
      loop();
      return true;
    } catch (err) {
      console.warn("[hands] MediaPipe Hands unavailable:", err);
      stop();
      return false;
    }
  }

  function loop() {
    if (!running || !video) return;
    if (video.readyState >= 2 && hands) {
      try {
        const ts = performance.now();
        const hr = hands.detectForVideo(video, ts);
        const marks = hr.landmarks ?? [];
        const handed = hr.handedness ?? hr.handednesses ?? [];

        let leftHand: TrackedHand | null = null;
        let rightHand: TrackedHand | null = null;
        for (let i = 0; i < marks.length; i++) {
          const info = parseHandedness(handed[i]);
          const h = buildTrackedHand(marks[i]!, info.name, info.score);
          if (!h) continue;
          if (h.handedness === "left") leftHand = h;
          else rightHand = h;
        }

        poseTick++;
        if (pose && poseTick % 2 === 0) {
          try {
            const pr = pose.detectForVideo(video, ts + 0.5);
            lastPoseMarks = pr.landmarks?.[0] ?? lastPoseMarks;
          } catch {
            /* skip pose frame */
          }
        }

        const pm = lastPoseMarks;
        const leftShoulder = mapPoint(pm?.[P_L_SHOULDER]);
        const rightShoulder = mapPoint(pm?.[P_R_SHOULDER]);
        const poseLeftWrist = mapPoint(pm?.[P_L_WRIST]);
        const poseRightWrist = mapPoint(pm?.[P_R_WRIST]);

        const leftWrist = leftHand?.wrist ?? poseLeftWrist;
        const rightWrist = rightHand?.wrist ?? poseRightWrist;
        const leftElbow =
          mapPoint(pm?.[P_L_ELBOW]) ?? estimateElbow(leftShoulder, leftWrist, "left");
        const rightElbow =
          mapPoint(pm?.[P_R_ELBOW]) ?? estimateElbow(rightShoulder, rightWrist, "right");

        const hasHands = !!(leftHand || rightHand);
        const hasPose = !!pm;
        const visible = hasHands || !!(leftWrist || rightWrist);

        const sample: BodySample = {
          leftWrist,
          rightWrist,
          leftElbow,
          rightElbow,
          leftShoulder,
          rightShoulder,
          nose: mapPoint(pm?.[P_NOSE]),
          leftHip: mapPoint(pm?.[P_L_HIP]),
          rightHip: mapPoint(pm?.[P_R_HIP]),
          leftRaise: raiseAmount(leftShoulder, leftHand?.center ?? leftWrist),
          rightRaise: raiseAmount(rightShoulder, rightHand?.center ?? rightWrist),
          leftOpen: leftHand?.open ?? 0.4,
          rightOpen: rightHand?.open ?? 0.4,
          leftPinch: leftHand?.pinch ?? 0,
          rightPinch: rightHand?.pinch ?? 0,
          visible,
          timestamp: ts,
          source: hasHands && hasPose ? "mixed" : hasHands ? "hands" : hasPose ? "pose" : "none",
          leftHand,
          rightHand,
        };
        last = sample;
        onSample?.(sample);
      } catch {
        /* frame skip */
      }
    }
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    ready = false;
    cancelAnimationFrame(raf);
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    if (video) {
      video.pause();
      video.srcObject = null;
      video.remove();
      video = null;
    }
    try {
      hands?.close();
    } catch {
      /* */
    }
    try {
      pose?.close();
    } catch {
      /* */
    }
    hands = null;
    pose = null;
    lastPoseMarks = null;
    last = null;
    onSample?.(null);
  }

  return {
    start,
    stop,
    getSample: () => last,
    isReady: () => ready,
    get videoEl() {
      return video;
    },
    get stream() {
      return stream;
    },
  };
}
