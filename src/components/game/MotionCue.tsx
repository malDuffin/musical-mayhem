import { cueForMode, stepFromPhase } from "@/lib/game/motionCues";
import type { ActiveMode } from "@/lib/game/types";
import { useGameStore } from "@/lib/game/state";

/**
 * Step-by-step hand coach with TARGET (guide) + YOU (actual) overlays.
 */
export function MotionCue() {
  const phase = useGameStore((s) => s.phase);
  const activeMode = useGameStore((s) => s.activeMode);
  const takeover = useGameStore((s) => s.takeover);
  const guide = useGameStore((s) => s.conductGuide);
  const beatPhase = useGameStore((s) => s.conduct.beatPhase);
  const shape = useGameStore((s) => s.takeover.shapeQuality);
  const playerHand = useGameStore((s) => s.playerHand);

  if (phase !== "playing" && phase !== "paused") return null;

  const mode: ActiveMode =
    takeover.active && takeover.instrument ? takeover.instrument : activeMode;
  const cue = cueForMode(mode);
  const isConduct = mode === "conduct" && !takeover.active;

  const cycle01 = ((beatPhase * 4) % 1 + 1) % 1;
  const instrumentStep = stepFromPhase(cue, cycle01);
  const stepIndex = isConduct ? guide.stepIndex : instrumentStep.stepIndex;
  const stepCount = isConduct ? guide.stepCount : cue.steps.length;
  const stepTitle = isConduct ? guide.stepTitle : `${stepIndex} · ${instrumentStep.step.title}`;
  const stepHint = isConduct ? guide.stepHint : instrumentStep.step.hint;
  const progressInStep = isConduct
    ? guide.progressInStep
    : instrumentStep.progressInStep;
  const locked = takeover.active ? shape >= 0.4 : guide.match > 0.48;

  // Target position in −1..1 along the motion axis
  const targetX = isConduct
    ? guide.swingX
    : stepIndex === 1
      ? -1 + progressInStep * 2
      : stepIndex === 2
        ? 1 - progressInStep * 2
        : -1;

  // For vertical axes, map swing to Y; for horizontal, X
  const isVertical = cue.axis === "vertical" || cue.axis === "down";
  const isDiagonal = cue.axis === "diagonal";
  const targetPos = {
    x: isVertical ? 0 : targetX,
    y: isVertical ? targetX : isDiagonal ? targetX * 0.7 : 0,
  };

  // Actual hand — horizontal uses X, vertical uses Y (or -Y depending on coord)
  const youPos = {
    x: isVertical ? 0 : playerHand.x,
    y: isVertical
      ? // pointer y: up is positive in our norm; map to track
        playerHand.y
      : isDiagonal
        ? playerHand.y
        : 0,
  };

  // Gap along the primary axis (for the “how far off” readout)
  const primaryGap = isVertical
    ? youPos.y - targetPos.y
    : youPos.x - targetPos.x;
  const gapAbs = Math.abs(primaryGap);
  const gapLabel = isVertical
    ? primaryGap > 0.12
      ? "You're too high"
      : primaryGap < -0.12
        ? "You're too low"
        : "Aligned"
    : primaryGap > 0.12
      ? "You're too far right"
      : primaryGap < -0.12
        ? "You're too far left"
        : "Aligned";

  const phaseKey = isConduct
    ? guide.phase
    : stepIndex === 1
      ? "stroke"
      : stepIndex === 2
        ? "return"
        : "rest";

  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-[6.75rem] z-22 flex flex-col items-center px-3 sm:top-[7.25rem]"
      data-testid="motion-cue"
    >
      <div
        className="w-full max-w-md rounded-2xl border bg-surface/94 px-4 py-3 shadow-2xl backdrop-blur-md sm:px-5 sm:py-4"
        style={{
          borderColor: locked ? `${cue.color}aa` : "rgba(60,60,75,0.95)",
          boxShadow: locked ? `0 0 32px ${cue.color}40` : "0 12px 40px rgba(0,0,0,0.45)",
        }}
      >
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
              What to do with your hand
            </p>
            <p className="truncate text-base font-semibold sm:text-lg" style={{ color: cue.color }}>
              {cue.title}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            {locked && (
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                style={{ background: `${cue.color}33`, color: cue.color }}
              >
                In time
              </span>
            )}
            <span className="text-[11px] tabular text-muted">
              Step {stepIndex}/{stepCount}
            </span>
          </div>
        </div>

        {/* Legend: Target vs You */}
        <div className="mb-2 flex items-center justify-center gap-4 text-[11px] font-semibold">
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block h-3 w-3 rounded-full border-2"
              style={{ borderColor: cue.color, background: `${cue.color}55` }}
            />
            <span style={{ color: cue.color }}>Target</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full border-2 border-sky-300 bg-sky-400/50" />
            <span className="text-sky-300">You</span>
          </span>
        </div>

        {/* Step pills */}
        <div className="mb-3 flex gap-1.5">
          {Array.from({ length: stepCount }, (_, i) => {
            const n = i + 1;
            const active = n === stepIndex;
            const done = n < stepIndex;
            return (
              <div
                key={n}
                className="flex h-8 min-w-0 flex-1 items-center justify-center rounded-lg text-[11px] font-bold transition-all"
                style={{
                  background: active
                    ? cue.color
                    : done
                      ? `${cue.color}44`
                      : "rgba(40,40,52,0.9)",
                  color: active ? "#0a0a0c" : done ? cue.color : "#8a8a9a",
                  boxShadow: active ? `0 0 14px ${cue.color}88` : "none",
                }}
              >
                {n}
              </div>
            );
          })}
        </div>

        <div
          className="mb-3 rounded-xl border px-3 py-2.5"
          style={{
            borderColor: `${cue.color}66`,
            background: `${cue.color}14`,
          }}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Now</p>
          <p className="text-sm font-semibold text-fg sm:text-base">{stepTitle}</p>
          <p className="mt-0.5 text-xs text-muted sm:text-sm">{stepHint}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/30">
            <div
              className="h-full rounded-full transition-[width] duration-75"
              style={{
                width: `${Math.min(100, progressInStep * 100)}%`,
                background: cue.color,
              }}
            />
          </div>
        </div>

        {/* Dual-hand track */}
        <div className="relative mx-auto h-32 w-full sm:h-36" data-testid="hand-compare">
          <CompareTrack
            axis={cue.axis}
            color={cue.color}
            from={cue.from}
            to={cue.to}
            target={targetPos}
            you={youPos}
            youActive={playerHand.active}
            phase={phaseKey}
            gapLabel={gapLabel}
            gapAbs={gapAbs}
          />
        </div>

        <p className="mt-1.5 text-center text-[11px] text-subtle">
          Orange = where to go · Blue = your hand · Close the gap
        </p>
      </div>
    </div>
  );
}

function toPct(v: number, spread = 40) {
  return 50 + Math.max(-1, Math.min(1, v)) * spread;
}

function CompareTrack({
  axis,
  color,
  from,
  to,
  target,
  you,
  youActive,
  phase,
  gapLabel,
  gapAbs,
}: {
  axis: string;
  color: string;
  from: string;
  to: string;
  target: { x: number; y: number };
  you: { x: number; y: number };
  youActive: boolean;
  phase: string;
  gapLabel: string;
  gapAbs: number;
}) {
  const vertical = axis === "vertical" || axis === "down";
  const diagonal = axis === "diagonal";
  const special = axis === "fingers" || axis === "squeeze";

  if (special) {
    // Still show a 1D comparator for primary motion
    const t = toPct(target.x !== 0 ? target.x : target.y);
    const y = toPct(you.x !== 0 ? you.x : you.y);
    return (
      <div className="relative h-full w-full">
        <TrackLine horizontal color={color} from={from} to={to} />
        <PhaseBadge phase={phase} color={color} />
        <Connector
          x1={y}
          y1={50}
          x2={t}
          y2={50}
          close={gapAbs < 0.2}
        />
        <HandMarker
          left={`${t}%`}
          top="50%"
          color={color}
          label="Target"
          kind="target"
        />
        <HandMarker
          left={`${y}%`}
          top="58%"
          color="#7dd3fc"
          label="You"
          kind="you"
          dim={!youActive}
        />
        <GapReadout label={gapLabel} close={gapAbs < 0.2} color={color} />
      </div>
    );
  }

  if (vertical) {
    // Primary axis is Y: target.y / you.y in −1..1 (up positive)
    // CSS top: higher y → smaller top%
    const tTop = 50 - target.y * 36;
    const yTop = 50 - you.y * 36;
    return (
      <div className="relative h-full w-full">
        <div
          className="absolute left-1/2 top-[10%] bottom-[14%] w-1 -translate-x-1/2 rounded-full opacity-40"
          style={{ background: color }}
        />
        <span className="absolute left-[58%] top-[8%] text-xs font-bold" style={{ color }}>
          {from}
        </span>
        <span className="absolute bottom-[10%] left-[58%] text-xs font-bold" style={{ color }}>
          {to}
        </span>
        <PhaseBadge phase={phase} color={color} />
        <Connector x1={50} y1={yTop} x2={50} y2={tTop} close={gapAbs < 0.2} vertical />
        <HandMarker
          left="50%"
          top={`${tTop}%`}
          color={color}
          label="Target"
          kind="target"
        />
        <HandMarker
          left="62%"
          top={`${yTop}%`}
          color="#7dd3fc"
          label="You"
          kind="you"
          dim={!youActive}
        />
        {axis === "down" && (
          <div
            className="absolute bottom-[12%] left-1/2 h-3 w-16 -translate-x-1/2 rounded-full opacity-70"
            style={{ background: color, boxShadow: `0 0 12px ${color}` }}
          />
        )}
        <GapReadout label={gapLabel} close={gapAbs < 0.2} color={color} />
      </div>
    );
  }

  if (diagonal) {
    const tLeft = toPct(target.x, 34);
    const tTop = 50 + target.y * 30;
    const yLeft = toPct(you.x, 34);
    const yTop = 50 - you.y * 30;
    return (
      <div className="relative h-full w-full">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" aria-hidden>
          <line
            x1="14"
            y1="18"
            x2="86"
            y2="82"
            stroke={color}
            strokeWidth="2.5"
            strokeDasharray="5 4"
            opacity="0.45"
          />
        </svg>
        <span className="absolute left-[8%] top-[8%] text-xs font-bold" style={{ color }}>
          {from}
        </span>
        <span className="absolute bottom-[8%] right-[8%] text-xs font-bold" style={{ color }}>
          {to}
        </span>
        <PhaseBadge phase={phase} color={color} />
        <Connector x1={yLeft} y1={yTop} x2={tLeft} y2={tTop} close={gapAbs < 0.25} />
        <HandMarker left={`${tLeft}%`} top={`${tTop}%`} color={color} label="Target" kind="target" />
        <HandMarker
          left={`${yLeft}%`}
          top={`${yTop}%`}
          color="#7dd3fc"
          label="You"
          kind="you"
          dim={!youActive}
        />
        <GapReadout label={gapLabel} close={gapAbs < 0.25} color={color} />
      </div>
    );
  }

  // Horizontal (conduct, violin)
  const tLeft = toPct(target.x);
  const yLeft = toPct(you.x);
  return (
    <div className="relative h-full w-full">
      <TrackLine horizontal color={color} from={from} to={to} />
      <PhaseBadge phase={phase} color={color} />
      <Connector x1={yLeft} y1={58} x2={tLeft} y2={42} close={gapAbs < 0.2} />
      <HandMarker
        left={`${tLeft}%`}
        top="42%"
        color={color}
        label="Target"
        kind="target"
      />
      <HandMarker
        left={`${yLeft}%`}
        top="62%"
        color="#7dd3fc"
        label="You"
        kind="you"
        dim={!youActive}
      />
      <GapReadout label={gapLabel} close={gapAbs < 0.2} color={color} />
    </div>
  );
}

function TrackLine({
  horizontal,
  color,
  from,
  to,
}: {
  horizontal?: boolean;
  color: string;
  from: string;
  to: string;
}) {
  if (!horizontal) return null;
  return (
    <>
      <div
        className="absolute left-[8%] right-[8%] top-1/2 h-1 -translate-y-1/2 rounded-full opacity-40"
        style={{ background: color }}
      />
      <span className="absolute left-[6%] top-[8%] text-xs font-bold tracking-wide" style={{ color }}>
        {from}
      </span>
      <span className="absolute right-[6%] top-[8%] text-xs font-bold tracking-wide" style={{ color }}>
        {to}
      </span>
    </>
  );
}

function PhaseBadge({ phase, color }: { phase: string; color: string }) {
  const text =
    phase === "stroke" ? "→ SWING" : phase === "return" ? "← RETURN" : "PAUSE";
  return (
    <div
      className="absolute left-1/2 top-0 -translate-x-1/2 rounded-full px-2.5 py-0.5 text-[10px] font-bold"
      style={{
        background: phase === "rest" ? "rgba(80,80,95,0.9)" : `${color}33`,
        color: phase === "rest" ? "#c8c8d4" : color,
      }}
    >
      {text}
    </div>
  );
}

function HandMarker({
  left,
  top,
  color,
  label,
  kind,
  dim,
}: {
  left: string;
  top: string;
  color: string;
  label: string;
  kind: "target" | "you";
  dim?: boolean;
}) {
  const size = kind === "target" ? "h-12 w-12 sm:h-14 sm:w-14" : "h-11 w-11 sm:h-12 sm:w-12";
  return (
    <div
      className={`absolute flex ${size} -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-[3px]`}
      style={{
        left,
        top,
        borderColor: color,
        background: `${color}28`,
        boxShadow: dim ? "none" : `0 0 18px ${color}77`,
        opacity: dim ? 0.45 : 1,
        borderStyle: kind === "you" ? "dashed" : "solid",
        transition: "left 50ms linear, top 50ms linear, opacity 150ms",
        zIndex: kind === "you" ? 3 : 2,
      }}
    >
      <HandSvg color={color} />
      <span
        className="absolute -bottom-4 text-[9px] font-bold uppercase tracking-wide"
        style={{ color }}
      >
        {label}
      </span>
    </div>
  );
}

/** Line connecting YOU → TARGET so the gap is obvious */
function Connector({
  x1,
  y1,
  x2,
  y2,
  close,
  vertical,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  close: boolean;
  vertical?: boolean;
}) {
  // Use SVG overlay in percent coords
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
      <line
        x1={`${x1}%`}
        y1={vertical ? `${y1}%` : `${y1}%`}
        x2={`${x2}%`}
        y2={`${y2}%`}
        stroke={close ? "rgba(94,207,154,0.85)" : "rgba(125,211,252,0.55)"}
        strokeWidth="2"
        strokeDasharray={close ? "0" : "5 4"}
      />
      {/* Mid gap arrows */}
      {!close && (
        <circle
          cx={`${(x1 + x2) / 2}%`}
          cy={`${(y1 + y2) / 2}%`}
          r="3"
          fill={close ? "#5ecf9a" : "#7dd3fc"}
          opacity="0.8"
        />
      )}
    </svg>
  );
}

function GapReadout({
  label,
  close,
  color,
}: {
  label: string;
  close: boolean;
  color: string;
}) {
  return (
    <div
      className="absolute inset-x-0 bottom-0 text-center text-[11px] font-semibold"
      style={{ color: close ? "#5ecf9a" : color }}
      data-testid="gap-readout"
    >
      {close ? "✓ Matched" : label}
    </div>
  );
}

function HandSvg({ color }: { color: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M8 11V6.5a1.5 1.5 0 0 1 3 0V11M11 10.5V5a1.5 1.5 0 0 1 3 0v6.5M14 11V6.5a1.5 1.5 0 0 1 3 0V14c0 3-2 5.5-5 5.5h-1.5C7.5 19.5 5 17 5 14v-2.5a1.5 1.5 0 0 1 3 0V11"
        stroke={color}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
