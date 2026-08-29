import {
  PersonStanding,
  Headphones,
  HelpCircle,
  LayoutGrid,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { INSTRUMENTS } from "@/lib/game/types";
import { useGameStore } from "@/lib/game/state";
import { tierLabel, tierOf } from "@/lib/game/levels";

export function Hud({
  onRequestBody,
  onToggleMute,
  onToggleHelp,
  onPause,
  onResume,
  onEnterXR,
  onMenu,
}: {
  onRequestBody: () => void;
  onToggleMute: () => void;
  onToggleHelp: () => void;
  onPause: () => void;
  onResume: () => void;
  onEnterXR: () => void;
  onMenu: () => void;
}) {
  const phase = useGameStore((s) => s.phase);
  const score = useGameStore((s) => s.score);
  const combo = useGameStore((s) => s.combo);
  const mult = useGameStore((s) => s.multipliers);
  const bpm = useGameStore((s) => s.bpm);
  const progress = useGameStore((s) => s.pieceProgress);
  const message = useGameStore((s) => s.lastMessage);
  const cues = useGameStore((s) => s.cues);
  const popups = useGameStore((s) => s.popups);
  const bodyEnabled = useGameStore((s) => s.bodyEnabled);
  const bodyReady = useGameStore((s) => s.bodyReady);
  const muted = useGameStore((s) => s.muted);
  const xrSupported = useGameStore((s) => s.xrSupported);
  const showHelp = useGameStore((s) => s.showHelp);
  const takeover = useGameStore((s) => s.takeover);
  const guide = useGameStore((s) => s.conductGuide);
  const activeMode = useGameStore((s) => s.activeMode);
  const piece = useGameStore((s) => s.piece);

  const openCue = cues.find((c) => c.hit === null);

  if (phase === "title" || phase === "results") return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="pointer-events-none max-w-[42%] rounded-xl border border-border bg-surface/90 px-3 py-2 backdrop-blur-sm">
          {phase === "tutorial" ? (
            <>
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted">
                Tutorial
              </p>
              <p className="truncate text-sm font-semibold text-fg">One task at a time</p>
            </>
          ) : (
            <>
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted">
                {tierLabel(tierOf(piece.n))} · {piece.n}/40
                {piece.boss ? " · Boss" : ""}
              </p>
              <p className="truncate text-sm font-semibold text-fg">{piece.title}</p>
            </>
          )}
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          {phase !== "tutorial" && (
          <div className="flex flex-col gap-1 rounded-xl border border-border bg-surface/90 px-3 py-2 backdrop-blur-sm">
            <div className="flex items-baseline gap-2">
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted">
                Score
              </span>
              <span className="tabular text-lg font-semibold text-fg sm:text-xl">{score}</span>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 text-[11px] text-muted">
              <span>
                Combo <span className="tabular text-fg">{combo}</span>
              </span>
              <span>·</span>
              <span>
                ×<span className="tabular text-fg">{mult.toFixed(2)}</span>
              </span>
              <span>·</span>
              <span>
                <span className="tabular text-fg">{Math.round(bpm)}</span> BPM
              </span>
              {takeover.active && <span className="text-fg">· Solo</span>}
            </div>
          </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <IconBtn onClick={onToggleMute} label={muted ? "Unmute" : "Mute"}>
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </IconBtn>
            <IconBtn onClick={onRequestBody} label="Hand tracking" active={bodyEnabled}>
              <PersonStanding className="h-4 w-4" />
            </IconBtn>
            {xrSupported && (
              <IconBtn onClick={onEnterXR} label="Enter VR">
                <Headphones className="h-4 w-4" />
              </IconBtn>
            )}
            <IconBtn onClick={onToggleHelp} label="Help" active={showHelp}>
              <HelpCircle className="h-4 w-4" />
            </IconBtn>
            <IconBtn onClick={onMenu} label="Programme">
              <LayoutGrid className="h-4 w-4" />
            </IconBtn>
            {phase !== "tutorial" &&
              (phase === "paused" ? (
                <IconBtn onClick={onResume} label="Resume">
                  <Play className="h-4 w-4" />
                </IconBtn>
              ) : (
                <IconBtn onClick={onPause} label="Pause">
                  <Pause className="h-4 w-4" />
                </IconBtn>
              ))}
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-[26.5rem] flex flex-col items-center gap-1.5 px-3 sm:top-[28rem]">
        {activeMode === "conduct" && !takeover.active && phase !== "tutorial" && (
          <div className="flex items-center gap-2 rounded-full border border-border bg-surface/90 px-3 py-1 text-[11px] backdrop-blur-sm sm:text-xs">
            <StepDot active={guide.phase === "stroke"} label="Swing" />
            <span className="text-subtle">→</span>
            <StepDot active={guide.phase === "return"} label="Return" />
            <span className="text-subtle">→</span>
            <StepDot active={guide.phase === "rest"} label="Pause" />
          </div>
        )}
        {phase !== "tutorial" && (
          <p className="max-w-[90vw] rounded-lg border border-border bg-surface/80 px-3 py-1.5 text-center text-xs text-fg backdrop-blur-sm sm:text-sm">
            {message}
          </p>
        )}
        {openCue && !takeover.active && phase !== "tutorial" && (
          <div className="animate-pulse rounded-full border border-glow-cool/50 bg-surface-elevated px-4 py-1.5 text-xs font-medium text-glow-cool">
            Cue —{" "}
            {INSTRUMENTS.find((i) => i.id === openCue.instrument)?.label ?? openCue.instrument}
          </div>
        )}
        {bodyEnabled && (
          <p className="text-[11px] text-muted">
            {bodyReady ? "Hands camera · 21 landmarks" : "Starting MediaPipe Hands…"}
          </p>
        )}
      </div>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {popups.map((p) => {
          const age = (performance.now() - p.born) / 1200;
          return (
            <span
              key={p.id}
              className="absolute text-sm font-semibold tabular"
              style={{
                left: `${p.x}%`,
                top: `${p.y - age * 12}%`,
                color: p.color,
                opacity: 1 - age,
                transform: `translate(-50%, -50%) scale(${1 + age * 0.3})`,
              }}
            >
              {p.text}
            </span>
          );
        })}
      </div>

      <div className="mt-auto flex flex-col gap-2 pb-[7.5rem] sm:pb-[8.5rem]">
        <div className="mx-auto h-1.5 w-full max-w-md overflow-hidden rounded-full bg-surface-elevated">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-150"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        <p className="text-center text-[11px] text-subtle">
          Each beat: swing left→right · return right→left · short pause
        </p>
      </div>

      {showHelp && (
        <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-bg/70 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">How your hand moves</h2>
              <button
                type="button"
                onClick={onToggleHelp}
                className="rounded-lg border border-border p-2 text-muted hover:text-fg"
                aria-label="Close help"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="space-y-3 text-sm text-muted">
              <li>
                <strong className="text-fg">Conductor — 3 steps every beat</strong>
                <ol className="mt-1 list-decimal space-y-1 pl-5">
                  <li>
                    <strong className="text-fg">Swing</strong> left → right with the beat
                  </li>
                  <li>
                    <strong className="text-fg">Return</strong> right → left (bring the hand back)
                  </li>
                  <li>
                    <strong className="text-fg">Pause</strong> briefly on the left, then repeat
                  </li>
                </ol>
              </li>
              <li>
                <strong className="text-fg">Forty pieces</strong> — Easy 1–10, Medium 11–20, Hard
                21–30, Expert 31–40. Boss finales on 10 / 20 / 30 / 40.
              </li>
              <li>
                <strong className="text-fg">Solos</strong> — a cue pauses the piece and moves
                the camera onto a player. Match the motion until the bar fills.
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

function StepDot({ active, label }: { active: boolean; label: string }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 font-semibold ${
        active ? "bg-accent text-accent-fg" : "text-muted"
      }`}
    >
      {label}
    </span>
  );
}

function IconBtn({
  children,
  onClick,
  label,
  active,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border backdrop-blur-sm transition-colors sm:h-11 sm:w-11 ${
        active
          ? "border-accent bg-accent text-accent-fg"
          : "border-border bg-surface/90 text-fg hover:bg-surface-elevated"
      }`}
    >
      {children}
    </button>
  );
}
