import { ChevronRight, LayoutGrid, RotateCcw } from "lucide-react";
import { useGameStore } from "@/lib/game/state";
import { MAX_LEVELS, tierLabel, tierOf } from "@/lib/game/levels";

export function ResultsScreen({
  onReplay,
  onNext,
  onMenu,
}: {
  onReplay: () => void;
  onNext: () => void;
  onMenu: () => void;
}) {
  const score = useGameStore((s) => s.score);
  const maxCombo = useGameStore((s) => s.maxCombo);
  const cues = useGameStore((s) => s.cues);
  const piece = useGameStore((s) => s.piece);
  const lastStars = useGameStore((s) => s.lastStars);
  const progress = useGameStore((s) => s.progress);
  const hit = cues.filter((c) => c.hit === true).length;
  const total = cues.length || 1;
  const best = progress.best[String(piece.n)] ?? score;
  const last = piece.n >= MAX_LEVELS;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-bg/80 px-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 text-center shadow-xl">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">
          {piece.boss ? "Boss piece" : tierLabel(tierOf(piece.n))} · {piece.n}/40
        </p>
        <h2 className="mt-2 text-3xl font-semibold text-fg">{piece.title}</h2>
        <p className="mt-4 text-2xl tracking-[0.18em] text-warn">
          {"★".repeat(lastStars)}
          {"☆".repeat(Math.max(0, 3 - lastStars))}
        </p>
        <p className="mt-2 text-sm text-subtle">Par {piece.par}</p>
        <div className="mt-6 grid grid-cols-3 gap-3 text-sm">
          <div className="rounded-xl border border-border bg-surface-elevated px-2 py-3">
            <div className="text-xs text-muted">Score</div>
            <div className="mt-1 tabular text-lg font-semibold text-fg">{score}</div>
          </div>
          <div className="rounded-xl border border-border bg-surface-elevated px-2 py-3">
            <div className="text-xs text-muted">Best</div>
            <div className="mt-1 tabular text-lg font-semibold text-fg">{best}</div>
          </div>
          <div className="rounded-xl border border-border bg-surface-elevated px-2 py-3">
            <div className="text-xs text-muted">Combo / solos</div>
            <div className="mt-1 tabular text-lg font-semibold text-fg">
              {maxCombo} · {hit}/{total}
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            data-testid="next-piece"
            onClick={last ? onMenu : onNext}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-base font-semibold text-accent-fg transition-transform active:scale-[0.98]"
          >
            {last ? "Programme" : "Next piece"}
            {!last && <ChevronRight className="h-4 w-4" />}
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onReplay}
              className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-surface-elevated px-4 py-3 text-sm font-medium text-fg"
            >
              <RotateCcw className="h-4 w-4" />
              Again
            </button>
            <button
              type="button"
              onClick={onMenu}
              className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-surface-elevated px-4 py-3 text-sm font-medium text-fg"
            >
              <LayoutGrid className="h-4 w-4" />
              Programme
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
