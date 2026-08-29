import { useGameStore } from "@/lib/game/state";
import { instrumentLabel } from "@/lib/game/shapes";
import { cueForMode } from "@/lib/game/motionCues";
import { INSTRUMENTS } from "@/lib/game/types";

/** Compact solo progress — motion cue card above handles the gesture visual. */
export function TakeoverHud() {
  const takeover = useGameStore((s) => s.takeover);
  if (!takeover.active || !takeover.instrument) return null;

  const meta = INSTRUMENTS.find((i) => i.id === takeover.instrument);
  const cue = cueForMode(takeover.instrument);
  const pct = Math.min(1, takeover.holdAccum / takeover.holdRequired);
  const remaining = Math.max(0, takeover.holdRequired - takeover.holdAccum);
  const quality = takeover.shapeQuality;
  const good = quality >= 0.4;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[14.5rem] z-25 flex justify-center px-4 sm:bottom-[15.5rem]">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface/92 px-4 py-3 shadow-xl backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
              Solo · follow the hand cue
            </p>
            <p className="text-base font-semibold" style={{ color: meta?.color }}>
              {instrumentLabel(takeover.instrument)}
            </p>
          </div>
          <span className="tabular text-sm font-semibold text-fg">{remaining.toFixed(1)}s</span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-elevated">
          <div
            className="h-full rounded-full transition-[width] duration-100"
            style={{
              width: `${pct * 100}%`,
              background: meta?.color ?? cue.color,
              boxShadow: good ? `0 0 12px ${meta?.color ?? cue.color}88` : "none",
            }}
          />
        </div>
        <p className="mt-1.5 text-center text-[11px] text-muted">
          Shape match {Math.round(quality * 100)}%
          {good ? " · keep going" : " · match the arrow"}
        </p>
      </div>
    </div>
  );
}
