import { Camera, Hand, X } from "lucide-react";

export function BodyPrompt({
  onEnable,
  onSkip,
}: {
  onEnable: () => void;
  onSkip: () => void;
}) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-bg/80 p-4 backdrop-blur-sm">
      <div
        className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl"
        role="dialog"
        aria-labelledby="body-prompt-title"
        aria-modal="true"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-elevated">
            <Hand className="h-6 w-6 text-fg" strokeWidth={1.5} />
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="rounded-lg border border-border p-2 text-muted hover:text-fg"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <h2 id="body-prompt-title" className="text-xl font-semibold text-fg">
          Track your hands?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          MediaPipe reads 21 points per hand — fingers, palm facing, pinch and fist —
          then overlays{" "}
          <strong className="text-fg">orange Target</strong> and{" "}
          <strong className="text-fg">blue You</strong> on the live camera. Match blue
          to orange. Skip and the thumb pad still works.
        </p>
        <ul className="mt-4 space-y-2 text-sm text-subtle">
          <li className="flex gap-2">
            <Hand className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
            Thumb pad works without any camera
          </li>
          <li className="flex gap-2">
            <Camera className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
            Camera stays on-device — never uploaded
          </li>
        </ul>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onEnable}
            data-testid="enable-body"
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-fg transition-transform active:scale-[0.98]"
          >
            <Camera className="h-4 w-4" />
            Show camera overlay
          </button>
          <button
            type="button"
            onClick={onSkip}
            data-testid="skip-body"
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-surface-elevated px-4 py-3 text-sm font-medium text-muted hover:text-fg"
          >
            <Hand className="h-4 w-4" />
            Thumb pad only
          </button>
        </div>
      </div>
    </div>
  );
}
