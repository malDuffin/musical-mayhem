import { Check, ChevronRight, GraduationCap, SkipForward, Sparkles } from "lucide-react";
import { TUTORIAL_TASKS, skipTutorialTask, stopTutorial } from "@/lib/game/tutorial";
import { cueForMode } from "@/lib/game/motionCues";
import { useGameStore } from "@/lib/game/state";
import { instrumentLabel } from "@/lib/game/shapes";

export function TutorialCoach({
  onPlayEasy,
}: {
  onPlayEasy: () => void;
}) {
  const tutorial = useGameStore((s) => s.tutorial);
  const playerHand = useGameStore((s) => s.playerHand);
  const guide = useGameStore((s) => s.conductGuide);

  if (tutorial.finished) {
    return (
      <div
        data-ui
        data-testid="tutorial-done"
        className="pointer-events-auto absolute inset-x-0 top-[4.6rem] z-30 flex justify-center px-3 sm:top-[5rem]"
      >
        <div className="w-full max-w-md rounded-2xl border border-accent/70 bg-surface/95 p-5 text-center shadow-2xl backdrop-blur-md">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface-elevated">
            <Check className="h-6 w-6 text-accent" strokeWidth={2} />
          </div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
            Tutorial complete
          </p>
          <h2 className="mt-1 text-2xl font-semibold text-fg">You’re ready</h2>
          <p className="mt-2 text-sm leading-relaxed text-subtle">
            Conduct the three steps, then take a chair when a cue lands. Same moves, real hall.
          </p>
          <button
            type="button"
            data-testid="tutorial-play"
            onClick={onPlayEasy}
            className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-fg"
          >
            <Sparkles className="h-4 w-4" />
            Play Easy 1
          </button>
          <button
            type="button"
            onClick={stopTutorial}
            className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface-elevated px-4 py-2 text-sm font-medium text-muted hover:text-fg"
          >
            Programme
          </button>
        </div>
      </div>
    );
  }

  const task = TUTORIAL_TASKS[tutorial.index];
  if (!task) return null;
  const cue = cueForMode(task.mode);
  const pct = Math.min(100, (tutorial.hold / Math.max(0.01, tutorial.need)) * 100);
  const locked = tutorial.quality > 0.48;
  const modeLabel = task.mode === "conduct" ? "Conductor" : instrumentLabel(task.mode);

  const youX = 50 + playerHand.x * 42;
  const youY = 50 - playerHand.y * 38;
  const tX = 50 + guide.swingX * 42;
  const tY = 50 - guide.targetY * 38;

  return (
    <div
      data-ui
      data-testid="tutorial-coach"
      className="pointer-events-none absolute inset-x-0 top-[4.6rem] z-30 flex flex-col items-center px-3 sm:top-[5rem]"
    >
      <div
        className="pointer-events-auto w-full max-w-md rounded-2xl border bg-surface/95 px-4 py-3.5 shadow-2xl backdrop-blur-md sm:px-5"
        style={{
          borderColor: locked ? `${cue.color}aa` : "rgba(60,60,75,0.95)",
          boxShadow: locked ? `0 0 28px ${cue.color}33` : undefined,
        }}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
            <GraduationCap className="h-3.5 w-3.5" />
            Task {tutorial.index + 1} of {TUTORIAL_TASKS.length}
          </p>
          <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ color: cue.color, background: `${cue.color}22` }}>
            {modeLabel}
          </span>
        </div>

        <h2 className="text-xl font-semibold leading-tight text-fg sm:text-2xl">{task.title}</h2>
        <p className="mt-1 text-sm leading-snug text-fg/90">{task.hint}</p>
        <p className="mt-1.5 text-xs leading-relaxed text-subtle">{task.why}</p>

        <div className="relative mt-3 h-24 overflow-hidden rounded-xl border border-border bg-bg/70 sm:h-28">
          <div className="absolute inset-x-3 top-1/2 h-px bg-border" />
          <div className="absolute inset-y-3 left-1/2 w-px bg-border" />
          <TargetDot left={tX} top={tY} color={cue.color} label="Target" pulse={!locked} />
          <TargetDot
            left={youX}
            top={youY}
            color="#7dd3fc"
            label="You"
            dashed
            dim={!playerHand.active}
          />
        </div>

        <div className="mt-3 h-2 overflow-hidden rounded-full bg-bg">
          <div
            className="h-full rounded-full transition-[width] duration-150"
            style={{
              width: `${pct}%`,
              background: locked ? cue.color : "rgba(180,180,190,0.55)",
            }}
          />
        </div>
        <p className="mt-1.5 text-center text-[11px] font-medium" style={{ color: locked ? cue.color : "var(--muted, #9aa0ae)" }}>
          {locked ? "That’s it — keep it going" : "Match blue to orange"}
        </p>

        <div className="pointer-events-auto mt-3 flex gap-2">
          <button
            type="button"
            data-testid="skip-tutorial-task"
            onClick={skipTutorialTask}
            className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3 text-xs font-medium text-muted hover:text-fg"
          >
            <SkipForward className="h-3.5 w-3.5" />
            Skip task
          </button>
          <button
            type="button"
            data-testid="leave-tutorial"
            onClick={stopTutorial}
            className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3 text-xs font-medium text-muted hover:text-fg"
          >
            Leave
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function TargetDot({
  left,
  top,
  color,
  label,
  dashed,
  dim,
  pulse,
}: {
  left: number;
  top: number;
  color: string;
  label: string;
  dashed?: boolean;
  dim?: boolean;
  pulse?: boolean;
}) {
  return (
    <div
      className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
      style={{
        left: `${Math.max(10, Math.min(90, left))}%`,
        top: `${Math.max(18, Math.min(82, top))}%`,
        opacity: dim ? 0.4 : 1,
        transition: "left 80ms linear, top 80ms linear",
      }}
    >
      <div
        className="h-8 w-8 rounded-full border-[3px]"
        style={{
          borderColor: color,
          borderStyle: dashed ? "dashed" : "solid",
          background: `${color}33`,
          boxShadow: `0 0 12px ${color}77`,
          animation: pulse ? "pulse 1.2s ease-in-out infinite" : undefined,
        }}
      />
      <span
        className="mt-0.5 rounded px-1 text-[9px] font-bold uppercase"
        style={{ color, background: "rgba(0,0,0,0.55)" }}
      >
        {label}
      </span>
    </div>
  );
}
