import { useRef } from "react";
import { cueForMode } from "@/lib/game/motionCues";
import { useGameStore } from "@/lib/game/state";

/**
 * Thumb strip: Target (orange) + You (blue) so the player sees the gap.
 */
export function OneHandPad({
  onPointer,
}: {
  onPointer: (sample: {
    x: number;
    y: number;
    dx: number;
    dy: number;
    down: boolean;
    justDown: boolean;
  }) => void;
}) {
  const phase = useGameStore((s) => s.phase);
  const takeover = useGameStore((s) => s.takeover);
  const guide = useGameStore((s) => s.conductGuide);
  const activeMode = useGameStore((s) => s.activeMode);
  const playerHand = useGameStore((s) => s.playerHand);
  const last = useRef({ x: 0, y: 0 });
  const down = useRef(false);

  if (phase !== "playing" && phase !== "paused" && phase !== "tutorial") return null;

  const mode =
    takeover.active && takeover.instrument ? takeover.instrument : activeMode;
  const cue = cueForMode(mode);
  const isConduct = mode === "conduct";
  const isVertical = cue.axis === "vertical" || cue.axis === "down";

  const targetPct = 50 + guide.swingX * 42;
  // Your hand on the same axis as the motion
  const youPct = isVertical
    ? 50 - playerHand.y * 42
    : 50 + playerHand.x * 42;

  const phaseLabel =
    isConduct && !takeover.active
      ? guide.phase === "stroke"
        ? "SWING →"
        : guide.phase === "return"
          ? "← RETURN"
          : "PAUSE"
      : cue.short.toUpperCase();

  const norm = (clientX: number, clientY: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * 2 - 1;
    const y = -(((clientY - r.top) / r.height) * 2 - 1);
    return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
  };

  const restHold = isConduct && guide.phase === "rest";
  const gap = Math.abs(
    isVertical ? playerHand.y - guide.swingX : playerHand.x - guide.swingX,
  );
  const close = playerHand.active && gap < 0.22;

  return (
    <div
      data-ui
      data-testid="one-hand-pad"
      className="pointer-events-auto absolute inset-x-0 bottom-[5.5rem] z-30 px-3 sm:bottom-[6.5rem] sm:px-6"
      style={{ touchAction: "none" }}
    >
      <div
        className="relative mx-auto h-[5.75rem] w-full max-w-lg select-none overflow-hidden rounded-2xl border-2 bg-surface/94 shadow-xl backdrop-blur-md sm:h-28"
        style={{
          borderColor: close
            ? "rgba(94,207,154,0.85)"
            : restHold
              ? "rgba(120,120,140,0.7)"
              : `${cue.color}88`,
          boxShadow: close
            ? "0 0 22px rgba(94,207,154,0.35)"
            : restHold
              ? undefined
              : `0 0 24px ${cue.color}33`,
        }}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const el = e.currentTarget;
          const { x, y } = norm(e.clientX, e.clientY, el);
          down.current = true;
          last.current = { x, y };
          onPointer({ x, y, dx: 0, dy: 0, down: true, justDown: true });
          try {
            el.setPointerCapture(e.pointerId);
          } catch {
            /* */
          }
        }}
        onPointerMove={(e) => {
          if (!down.current) return;
          e.preventDefault();
          const el = e.currentTarget;
          const { x, y } = norm(e.clientX, e.clientY, el);
          const dx = x - last.current.x;
          const dy = y - last.current.y;
          last.current = { x, y };
          onPointer({ x, y, dx, dy, down: true, justDown: false });
        }}
        onPointerUp={(e) => {
          down.current = false;
          onPointer({
            x: last.current.x,
            y: last.current.y,
            dx: 0,
            dy: 0,
            down: false,
            justDown: false,
          });
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {
            /* */
          }
        }}
        onPointerCancel={() => {
          down.current = false;
          onPointer({
            x: last.current.x,
            y: last.current.y,
            dx: 0,
            dy: 0,
            down: false,
            justDown: false,
          });
        }}
      >
        <div className="pointer-events-none absolute inset-x-0 top-1.5 flex items-center justify-between px-3">
          <span
            className="text-[10px] font-bold tracking-wider sm:text-xs"
            style={{ color: cue.color }}
          >
            {phaseLabel}
          </span>
          <span className="flex items-center gap-2 text-[10px] font-semibold">
            <span style={{ color: cue.color }}>● Target</span>
            <span className="text-sky-300">● You</span>
          </span>
        </div>

        <span className="pointer-events-none absolute bottom-1.5 left-3 text-[11px] font-semibold text-subtle">
          {isVertical ? cue.from : isConduct && guide.phase === "return" ? "← BACK" : cue.from}
        </span>
        <span className="pointer-events-none absolute bottom-1.5 right-3 text-[11px] font-semibold text-subtle">
          {isVertical ? cue.to : isConduct && guide.phase === "stroke" ? "GO →" : cue.to}
        </span>

        {/* Target ghost (solid) */}
        <div
          className="pointer-events-none absolute h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] sm:h-12 sm:w-12"
          style={
            isVertical
              ? {
                  left: "50%",
                  top: `${targetPct}%`,
                  borderColor: restHold ? "#8888a0" : cue.color,
                  background: restHold ? "rgba(100,100,120,0.35)" : `${cue.color}40`,
                  boxShadow: restHold ? "none" : `0 0 18px ${cue.color}66`,
                }
              : {
                  left: `${targetPct}%`,
                  top: "42%",
                  borderColor: restHold ? "#8888a0" : cue.color,
                  background: restHold ? "rgba(100,100,120,0.35)" : `${cue.color}40`,
                  boxShadow: restHold ? "none" : `0 0 18px ${cue.color}66`,
                }
          }
        />

        {/* You ghost (dashed blue) */}
        <div
          className="pointer-events-none absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-dashed sm:h-11 sm:w-11"
          style={
            isVertical
              ? {
                  left: "50%",
                  top: `${Math.max(12, Math.min(88, youPct))}%`,
                  borderColor: "#7dd3fc",
                  background: "rgba(125,211,252,0.25)",
                  boxShadow: playerHand.active ? "0 0 14px rgba(125,211,252,0.55)" : "none",
                  opacity: playerHand.active || down.current ? 1 : 0.4,
                }
              : {
                  left: `${Math.max(8, Math.min(92, youPct))}%`,
                  top: "62%",
                  borderColor: "#7dd3fc",
                  background: "rgba(125,211,252,0.25)",
                  boxShadow: playerHand.active ? "0 0 14px rgba(125,211,252,0.55)" : "none",
                  opacity: playerHand.active || down.current ? 1 : 0.4,
                }
          }
        />

        {/* Gap connector on pad (horizontal) */}
        {!isVertical && playerHand.active && (
          <div
            className="pointer-events-none absolute top-1/2 h-0.5 -translate-y-1/2"
            style={{
              left: `${Math.min(targetPct, youPct)}%`,
              width: `${Math.abs(targetPct - youPct)}%`,
              background: close
                ? "rgba(94,207,154,0.7)"
                : "rgba(125,211,252,0.45)",
            }}
          />
        )}

        <p className="pointer-events-none absolute inset-x-0 top-[52%] -translate-y-1/2 px-14 text-center text-[11px] font-semibold text-fg/90 sm:text-xs">
          {close
            ? "Matched!"
            : isConduct && !takeover.active
              ? guide.phase === "stroke"
                ? "Blue hand → follow orange"
                : guide.phase === "return"
                  ? "Slide back under the target"
                  : "Hold blue on the left with orange"
              : "Match blue to orange"}
        </p>
      </div>
    </div>
  );
}
