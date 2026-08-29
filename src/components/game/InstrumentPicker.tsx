import { ChevronDown, Music2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MOTION_CUES } from "@/lib/game/motionCues";
import { INSTRUMENTS, type ActiveMode, type InstrumentId } from "@/lib/game/types";
import { useGameStore } from "@/lib/game/state";

/**
 * Dropdown to switch Conductor / instruments and try each hand motion.
 */
export function InstrumentPicker({
  onSelect,
}: {
  onSelect: (mode: ActiveMode) => void;
}) {
  const phase = useGameStore((s) => s.phase);
  const activeMode = useGameStore((s) => s.activeMode);
  const takeover = useGameStore((s) => s.takeover);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  const current: ActiveMode =
    takeover.active && takeover.instrument ? takeover.instrument : activeMode;
  const cue = MOTION_CUES[current];

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (phase !== "playing" && phase !== "paused") return null;

  const options: { id: ActiveMode; label: string; color: string; motion: string }[] = [
    {
      id: "conduct",
      label: "Conductor",
      color: "#ff9a4a",
      motion: MOTION_CUES.conduct.instruction,
    },
    ...INSTRUMENTS.map((i) => ({
      id: i.id as InstrumentId,
      label: i.label,
      color: i.color,
      motion: MOTION_CUES[i.id].instruction,
    })),
  ];

  return (
    <div
      ref={root}
      data-ui
      data-testid="instrument-picker"
      className="pointer-events-auto absolute left-3 top-3 z-35 w-[min(100%-1.5rem,20rem)] sm:left-5 sm:top-5"
    >
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full min-h-12 items-center gap-2 rounded-xl border border-border bg-surface/95 px-3 py-2 text-left shadow-lg backdrop-blur-md transition-colors hover:bg-surface-elevated"
        style={{ borderColor: `${cue.color}66` }}
      >
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
          style={{ borderColor: `${cue.color}88`, background: `${cue.color}22` }}
        >
          <Music2 className="h-4 w-4" style={{ color: cue.color }} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted">
            Try instrument
          </span>
          <span className="block truncate text-sm font-semibold text-fg" style={{ color: cue.color }}>
            {cue.title}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="mt-1.5 max-h-[min(60vh,22rem)] overflow-y-auto rounded-xl border border-border bg-surface/98 py-1 shadow-2xl backdrop-blur-md"
        >
          {options.map((opt) => {
            const active = opt.id === current;
            return (
              <li key={opt.id} role="option" aria-selected={active}>
                <button
                  type="button"
                  data-testid={`pick-${opt.id}`}
                  onClick={() => {
                    onSelect(opt.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors ${
                    active ? "bg-surface-elevated" : "hover:bg-surface-elevated/70"
                  }`}
                >
                  <span
                    className="mt-0.5 h-3 w-3 shrink-0 rounded-full"
                    style={{
                      background: opt.color,
                      boxShadow: active ? `0 0 10px ${opt.color}` : "none",
                    }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-fg">{opt.label}</span>
                      {active && (
                        <span className="text-[10px] font-bold uppercase tracking-wide text-muted">
                          active
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-muted">
                      {opt.motion}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
