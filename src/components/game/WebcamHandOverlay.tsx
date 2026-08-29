import { useEffect, useRef } from "react";
import { cueForMode } from "@/lib/game/motionCues";
import { HAND_CONNECTIONS } from "@/lib/game/body";
import { useGameStore } from "@/lib/game/state";
import type { ActiveMode, TrackedHand } from "@/lib/game/types";

/**
 * Live webcam feed with Target + You, plus MediaPipe 21-point hand skeletons.
 */
export function WebcamHandOverlay({
  stream,
}: {
  stream: MediaStream | null;
}) {
  const bodyEnabled = useGameStore((s) => s.bodyEnabled);
  const bodyReady = useGameStore((s) => s.bodyReady);
  const body = useGameStore((s) => s.body);
  const playerHand = useGameStore((s) => s.playerHand);
  const guide = useGameStore((s) => s.conductGuide);
  const activeMode = useGameStore((s) => s.activeMode);
  const takeover = useGameStore((s) => s.takeover);
  const videoRef = useRef<HTMLVideoElement>(null);

  const mode: ActiveMode =
    takeover.active && takeover.instrument ? takeover.instrument : activeMode;
  const cue = cueForMode(mode);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (stream) {
      v.srcObject = stream;
      void v.play().catch(() => {});
    } else {
      v.srcObject = null;
    }
  }, [stream]);

  if (!bodyEnabled) return null;

  const isVertical = cue.axis === "vertical" || cue.axis === "down";
  const targetX = isVertical ? 0 : guide.swingX;
  const targetY = isVertical ? guide.swingX * 0.55 : 0.05 + guide.targetY * 0.3;

  const tracked = body?.rightHand ?? body?.leftHand ?? null;
  const pos = tracked?.center ?? body?.rightWrist ?? body?.leftWrist ?? null;
  const youX = pos?.x ?? playerHand.x;
  const youY = pos?.y ?? playerHand.y;
  const youVisible = !!(pos || playerHand.active);

  const toLeft = (x: number) => 50 + x * 42;
  const toTop = (y: number) => 50 - y * 40;

  const tLeft = toLeft(targetX);
  const tTop = toTop(targetY);
  const yLeft = toLeft(youX);
  const yTop = toTop(youY);

  const dx = youX - targetX;
  const dy = youY - targetY;
  const dist = Math.hypot(isVertical ? 0 : dx, isVertical ? dy : 0) || Math.abs(dx);
  const matched = youVisible && dist < 0.28;

  const sourceLabel =
    body?.source === "mixed"
      ? "Hands + pose"
      : body?.source === "hands"
        ? "MediaPipe Hands"
        : body?.source === "pose"
          ? "Pose (no fingers)"
          : "Looking…";

  return (
    <div
      data-ui
      data-testid="webcam-hand-overlay"
      className="pointer-events-none absolute bottom-3 right-3 z-35 w-[min(46vw,240px)] sm:bottom-5 sm:right-5 sm:w-[280px]"
    >
      <div className="overflow-hidden rounded-2xl border border-border bg-black/80 shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-surface/95 px-2.5 py-1.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            {sourceLabel}
          </p>
          <div className="flex items-center gap-2 text-[10px] font-semibold">
            <span className="flex items-center gap-1" style={{ color: cue.color }}>
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ background: cue.color }}
              />
              Target
            </span>
            <span className="flex items-center gap-1 text-sky-300">
              <span className="inline-block h-2 w-2 rounded-full bg-sky-300" />
              You
            </span>
          </div>
        </div>

        <div className="relative aspect-[4/3] w-full bg-black">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className="absolute inset-0 h-full w-full object-cover"
            style={{ transform: "scaleX(-1)" }}
          />

          {!bodyReady && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-xs text-muted">
              Starting MediaPipe Hands…
            </div>
          )}

          {bodyReady && body && !body.visible && (
            <div className="absolute inset-x-0 top-2 z-10 text-center">
              <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-orange-300">
                Show a hand to the camera
              </span>
            </div>
          )}

          <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
            {body?.leftHand && (
              <HandSkeleton hand={body.leftHand} color="#7dd3fc" toLeft={toLeft} toTop={toTop} />
            )}
            {body?.rightHand && (
              <HandSkeleton hand={body.rightHand} color="#ffb070" toLeft={toLeft} toTop={toTop} />
            )}
            {youVisible && bodyReady && (
              <line
                x1={`${yLeft}%`}
                y1={`${yTop}%`}
                x2={`${tLeft}%`}
                y2={`${tTop}%`}
                stroke={matched ? "rgba(94,207,154,0.9)" : "rgba(125,211,252,0.65)"}
                strokeWidth="2.5"
                strokeDasharray={matched ? "0" : "6 5"}
              />
            )}
          </svg>

          <HandIconBadge
            left={tLeft}
            top={tTop}
            color={cue.color}
            label="Target"
            solid
            pulse={!matched}
          />

          {youVisible && (
            <HandIconBadge
              left={yLeft}
              top={yTop}
              color="#7dd3fc"
              label="You"
              solid={false}
              dim={!playerHand.active && !pos}
            />
          )}

          <div className="absolute inset-x-0 bottom-1.5 flex justify-center">
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-bold"
              style={{
                background: matched ? "rgba(94,207,154,0.9)" : "rgba(0,0,0,0.55)",
                color: matched ? "#0a0a0c" : "#e8e8f0",
              }}
            >
              {statusText({
                matched,
                youVisible,
                isVertical,
                dx,
                dy,
                hand: tracked,
              })}
            </span>
          </div>
        </div>

        <p className="bg-surface/95 px-2.5 py-1.5 text-center text-[10px] text-muted">
          {tracked
            ? `${tracked.handedness} hand · fingers ${(tracked.open * 100) | 0}% open`
            : "Orange = where to go · Blue = your hand"}
        </p>
      </div>
    </div>
  );
}

function HandSkeleton({
  hand,
  color,
  toLeft,
  toTop,
}: {
  hand: TrackedHand;
  color: string;
  toLeft: (x: number) => number;
  toTop: (y: number) => number;
}) {
  return (
    <g>
      {HAND_CONNECTIONS.map(([a, b], i) => {
        const pa = hand.landmarks[a];
        const pb = hand.landmarks[b];
        if (!pa || !pb) return null;
        return (
          <line
            key={i}
            x1={`${toLeft(pa.x)}%`}
            y1={`${toTop(pa.y)}%`}
            x2={`${toLeft(pb.x)}%`}
            y2={`${toTop(pb.y)}%`}
            stroke={color}
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.9"
          />
        );
      })}
      {hand.landmarks.map((p, i) => (
        <circle
          key={i}
          cx={`${toLeft(p.x)}%`}
          cy={`${toTop(p.y)}%`}
          r={i === 0 ? 2.2 : 1.8}
          fill={i === 0 ? `${color}88` : `${color}cc`}
        />
      ))}
      <circle
        cx={`${toLeft(hand.center.x)}%`}
        cy={`${toTop(hand.center.y)}%`}
        r="5.5"
        fill="none"
        stroke={color}
        strokeWidth="2.2"
      />
      <circle
        cx={`${toLeft(hand.center.x)}%`}
        cy={`${toTop(hand.center.y)}%`}
        r="2.4"
        fill={color}
      />
    </g>
  );
}

function statusText({
  matched,
  youVisible,
  isVertical,
  dx,
  dy,
  hand,
}: {
  matched: boolean;
  youVisible: boolean;
  isVertical: boolean;
  dx: number;
  dy: number;
  hand: TrackedHand | null;
}) {
  if (matched) return "Matched";
  if (!youVisible) return "Hold a hand up to the camera";
  if (hand?.fist && hand.fist > 0.75) return "Fist — open a little to conduct";
  if (isVertical) {
    if (dy > 0.15) return "Lower your hand";
    if (dy < -0.15) return "Raise your hand";
    return "Move toward target";
  }
  if (dx > 0.15) return "Move left";
  if (dx < -0.15) return "Move right";
  return "Almost…";
}

function HandIconBadge({
  left,
  top,
  color,
  label,
  solid,
  dim,
  pulse,
}: {
  left: number;
  top: number;
  color: string;
  label: string;
  solid: boolean;
  dim?: boolean;
  pulse?: boolean;
}) {
  return (
    <div
      className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
      style={{
        left: `${Math.max(8, Math.min(92, left))}%`,
        top: `${Math.max(10, Math.min(90, top))}%`,
        opacity: dim ? 0.45 : 1,
        transition: "left 60ms linear, top 60ms linear",
        zIndex: solid ? 2 : 3,
      }}
    >
      <div
        className="flex h-11 w-11 items-center justify-center rounded-full border-[3px] sm:h-12 sm:w-12"
        style={{
          borderColor: color,
          borderStyle: solid ? "solid" : "dashed",
          background: `${color}33`,
          boxShadow: `0 0 16px ${color}88`,
          animation: pulse ? "pulse 1.2s ease-in-out infinite" : undefined,
        }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M8 11V6.5a1.5 1.5 0 0 1 3 0V11M11 10.5V5a1.5 1.5 0 0 1 3 0v6.5M14 11V6.5a1.5 1.5 0 0 1 3 0V14c0 3-2 5.5-5 5.5h-1.5C7.5 19.5 5 17 5 14v-2.5a1.5 1.5 0 0 1 3 0V11"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <span
        className="mt-0.5 rounded px-1 text-[9px] font-bold uppercase tracking-wide"
        style={{ color, background: "rgba(0,0,0,0.55)" }}
      >
        {label}
      </span>
    </div>
  );
}
