import { useState } from "react";
import { GraduationCap, Headphones, Music2, PersonStanding, Sparkles } from "lucide-react";
import { useGameStore } from "@/lib/game/state";
import {
  LEVELS,
  MAX_LEVELS,
  startLevelForTier,
  tierLabel,
  type LevelTier,
} from "@/lib/game/levels";

const BANDS: LevelTier[] = ["easy", "medium", "hard", "expert"];

export function TitleScreen({
  onStart,
  onRequestBody,
  onEnterXR,
  onTutorial,
}: {
  onStart: (n: number) => void;
  onRequestBody: () => void;
  onEnterXR: () => void;
  onTutorial: () => void;
}) {
  const bodyEnabled = useGameStore((s) => s.bodyEnabled);
  const bodyReady = useGameStore((s) => s.bodyReady);
  const xrSupported = useGameStore((s) => s.xrSupported);
  const progress = useGameStore((s) => s.progress);
  const [band, setBand] = useState<LevelTier>("easy");

  const start = startLevelForTier(band);
  const next = Math.min(MAX_LEVELS, progress.unlocked);

  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-end overflow-y-auto bg-gradient-to-b from-transparent via-bg/55 to-bg px-3 pb-6 pt-10 sm:justify-center sm:pb-0">
      <div className="flex w-full max-w-lg flex-col items-center rounded-2xl border border-border/80 bg-surface/92 p-5 text-center shadow-2xl backdrop-blur-md sm:p-7">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface-elevated shadow-lg">
          <Music2 className="h-6 w-6 text-fg" strokeWidth={1.5} />
        </div>
        <p className="mb-1 text-xs font-medium uppercase tracking-[0.2em] text-muted">
          Conduct it. Then play it.
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
          Musical Mayhem
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-subtle">
          Forty concert pieces. Swing left → right, return, pause — then steal a chair
          in the pit. Easy through Expert.
        </p>

        <div className="mt-4 grid w-full grid-cols-2 gap-1.5 sm:grid-cols-4">
          {BANDS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setBand(t)}
              className={`min-h-10 rounded-xl border px-2 py-2 text-xs font-semibold ${
                band === t
                  ? "border-accent bg-accent text-accent-fg"
                  : "border-border bg-surface-elevated text-muted hover:text-fg"
              }`}
            >
              {tierLabel(t)} {startLevelForTier(t)}–{startLevelForTier(t) + 9}
            </button>
          ))}
        </div>

        <div className="mt-3 grid w-full grid-cols-5 gap-1.5">
          {LEVELS.slice(start - 1, start + 9).map((lv) => {
            const stars = progress.stars[String(lv.n)] ?? 0;
            return (
              <button
                key={lv.n}
                type="button"
                data-testid={`level-${lv.n}`}
                title={lv.title}
                onClick={() => onStart(lv.n)}
                className={`flex min-h-12 flex-col items-center justify-center rounded-xl border text-sm font-semibold ${
                  lv.boss
                    ? "border-glow-warm/70 bg-surface-elevated"
                    : "border-border bg-bg/50 hover:border-accent"
                }`}
              >
                <span>{lv.n}</span>
                <span className="text-[9px] tracking-wide text-warn">
                  {"★".repeat(stars)}
                  {"☆".repeat(Math.max(0, 3 - stars))}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onTutorial}
          data-testid="start-tutorial"
          className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-accent/60 bg-accent/15 px-6 py-3 text-base font-semibold text-fg transition-transform active:scale-[0.98] hover:bg-accent/25"
        >
          <GraduationCap className="h-4 w-4" />
          {progress.tutorialDone ? "Replay tutorial" : "Try the tutorial"}
        </button>

        <button
          type="button"
          onClick={() => onStart(next)}
          data-testid="start-game"
          className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-base font-semibold text-accent-fg transition-transform active:scale-[0.98] hover:brightness-110"
        >
          <Sparkles className="h-4 w-4" />
          Play {LEVELS[next - 1]?.title ?? "piece"}
        </button>

        <div className="mt-3 flex w-full flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onRequestBody}
            className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
              bodyEnabled
                ? "border-accent bg-accent/15 text-fg"
                : "border-border bg-surface-elevated text-muted hover:text-fg"
            }`}
          >
            <PersonStanding className="h-4 w-4" />
            {bodyReady ? "Hands on" : bodyEnabled ? "Starting…" : "Hands camera"}
          </button>
          {xrSupported && (
            <button
              type="button"
              onClick={onEnterXR}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-surface-elevated px-4 py-2 text-sm font-medium text-muted hover:text-fg"
            >
              <Headphones className="h-4 w-4" />
              Enter VR
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
