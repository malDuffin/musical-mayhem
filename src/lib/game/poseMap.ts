import * as THREE from "three";
import type { BodySample, PalmOrient, Vec3 } from "./types";

export type ArmPose = {
  leftShoulder: THREE.Euler;
  rightShoulder: THREE.Euler;
  leftElbow: number;
  rightElbow: number;
};

/**
 * Map upper-body pose to character arm eulers so conductor arms
 * closely follow the user's shoulders → elbows → wrists.
 */
export function bodyToArmPose(body: BodySample | null, idleT: number): ArmPose {
  if (!body || !body.visible) {
    return idlePose(idleT);
  }

  const ls = body.leftShoulder;
  const rs = body.rightShoulder;
  const le = body.leftElbow;
  const re = body.rightElbow;
  const lw = body.leftHand?.wrist ?? body.leftWrist;
  const rw = body.rightHand?.wrist ?? body.rightWrist;

  // Need at least wrists for a useful match
  if (!lw && !rw) return idlePose(idleT);

  const left = mapArm(ls, le, lw, "left", body.leftHand?.palm ?? null);
  const right = mapArm(rs, re, rw, "right", body.rightHand?.palm ?? null);

  return {
    leftShoulder: left.shoulder,
    rightShoulder: right.shoulder,
    leftElbow: left.elbow,
    rightElbow: right.elbow,
  };
}

function idlePose(idleT: number): ArmPose {
  return {
    leftShoulder: new THREE.Euler(
      Math.sin(idleT * 2.2) * 0.35 - 0.4,
      0,
      0.55 + Math.sin(idleT * 1.7) * 0.15,
    ),
    rightShoulder: new THREE.Euler(
      Math.cos(idleT * 2.2) * 0.35 - 0.4,
      0,
      -0.55 + Math.cos(idleT * 1.7) * 0.15,
    ),
    leftElbow: 0.55 + Math.sin(idleT * 3) * 0.15,
    rightElbow: 0.55 + Math.cos(idleT * 3) * 0.15,
  };
}

/**
 * Shoulder local axes (character facing +Z before root rotation):
 *  rotation.x — raise/lower (negative = forward/up)
 *  rotation.y — twist
 *  rotation.z — open out to side (left +, right −)
 */
function mapArm(
  shoulder: Vec3 | null,
  elbow: Vec3 | null,
  wrist: Vec3 | null,
  side: "left" | "right",
  palm: PalmOrient | null,
): { shoulder: THREE.Euler; elbow: number } {
  if (!wrist) {
    return {
      shoulder: new THREE.Euler(-0.35, 0, side === "left" ? 0.5 : -0.5),
      elbow: 0.5,
    };
  }

  // Prefer shoulder as origin; fall back to approximate
  const ox = shoulder?.x ?? (side === "left" ? 0.2 : -0.2);
  const oy = shoulder?.y ?? 0.35;
  const oz = shoulder?.z ?? 0;

  // Normalized deltas in camera/body space (x right, y up)
  let dx = wrist.x - ox;
  let dy = wrist.y - oy;
  let dz = (wrist.z - oz) * 3; // exaggerate depth a little

  // Scale to usable meters-ish (~0.5 arm length)
  const len = Math.hypot(dx, dy, dz) || 0.001;
  const scale = 0.55 / Math.max(len, 0.15);
  dx *= scale;
  dy *= scale;
  dz *= scale;

  // Convert to shoulder euler
  // up: dy positive → arm up → negative pitch in our rig
  const pitch = THREE.MathUtils.clamp(
    -dy * 2.4 - 0.15 + (palm ? palm.pitch * 0.35 : 0),
    -1.7,
    1.3,
  );
  // out to side
  const out = side === "left" ? dx : -dx;
  const roll = THREE.MathUtils.clamp(
    (side === "left" ? 1 : -1) * (0.35 + out * 1.6 + Math.max(0, -dy) * 0.2),
    side === "left" ? -0.3 : -1.8,
    side === "left" ? 1.8 : 0.3,
  );
  // slight yaw from depth
  const yaw = THREE.MathUtils.clamp(
    dz * 0.8 + dx * 0.25 + (palm ? palm.yaw * 0.4 : 0),
    -0.9,
    0.9,
  );

  // Elbow bend from shoulder-elbow-wrist triangle if available
  let elbowBend = 0.55;
  if (elbow && shoulder) {
    const u = {
      x: elbow.x - shoulder.x,
      y: elbow.y - shoulder.y,
      z: elbow.z - shoulder.z,
    };
    const v = {
      x: wrist.x - elbow.x,
      y: wrist.y - elbow.y,
      z: wrist.z - elbow.z,
    };
    const ul = Math.hypot(u.x, u.y, u.z) || 1;
    const vl = Math.hypot(v.x, v.y, v.z) || 1;
    const dot = (u.x * v.x + u.y * v.y + u.z * v.z) / (ul * vl);
    const ang = Math.acos(THREE.MathUtils.clamp(dot, -1, 1));
    elbowBend = THREE.MathUtils.clamp(Math.PI - ang, 0.12, 1.6);
  } else {
    // Heuristic: closer wrists / lower = more bent
    elbowBend = THREE.MathUtils.clamp(0.9 - dy * 0.5 + Math.abs(dx) * 0.3, 0.2, 1.5);
  }

  return {
    shoulder: new THREE.Euler(pitch, yaw * (side === "left" ? 1 : -1), roll),
    elbow: elbowBend,
  };
}
