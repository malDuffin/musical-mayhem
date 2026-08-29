import { useEffect, useRef } from "react";
import { useGameStore } from "@/lib/game/state";

/**
 * Upper-body tracking debug: live skeleton + wrist readouts so you can
 * see that conductor arms should match shoulders → elbows → wrists.
 */
export function BodyDebug() {
  const body = useGameStore((s) => s.body);
  const bodyReady = useGameStore((s) => s.bodyReady);
  const bodyEnabled = useGameStore((s) => s.bodyEnabled);
  const bodyDebug = useGameStore((s) => s.bodyDebug);
  const guide = useGameStore((s) => s.conductGuide);
  const activeMode = useGameStore((s) => s.activeMode);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !bodyDebug) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);

    // Panel
    ctx.fillStyle = "rgba(12,10,20,0.78)";
    ctx.strokeStyle = "rgba(244,244,245,0.18)";
    ctx.lineWidth = 1;
    roundRect(ctx, 0, 0, w, h, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(244,244,245,0.75)";
    ctx.font = "600 11px system-ui,sans-serif";
    ctx.fillText("UPPER BODY TRACKING", 14, 20);

    if (!bodyEnabled) {
      ctx.fillStyle = "rgba(212,216,224,0.55)";
      ctx.font = "12px system-ui,sans-serif";
      ctx.fillText("Enable body camera to drive arms", 14, 48);
      return;
    }
    if (!bodyReady) {
      ctx.fillStyle = "rgba(212,216,224,0.55)";
      ctx.font = "12px system-ui,sans-serif";
      ctx.fillText("Starting camera…", 14, 48);
      return;
    }
    if (!body?.visible) {
      ctx.fillStyle = "#ff9a4a";
      ctx.font = "12px system-ui,sans-serif";
      ctx.fillText("Step back — upper body in frame", 14, 48);
      drawEmptySilhouette(ctx, w, h);
      return;
    }

    // Map body coords (−1..1) into panel
    const to = (x: number, y: number) => ({
      x: w * 0.5 + x * w * 0.38,
      y: h * 0.52 - y * h * 0.38,
    });

    const nose = body.nose ? to(body.nose.x, body.nose.y) : null;
    const ls = body.leftShoulder ? to(body.leftShoulder.x, body.leftShoulder.y) : null;
    const rs = body.rightShoulder ? to(body.rightShoulder.x, body.rightShoulder.y) : null;
    const le = body.leftElbow ? to(body.leftElbow.x, body.leftElbow.y) : null;
    const re = body.rightElbow ? to(body.rightElbow.x, body.rightElbow.y) : null;
    const lw = body.leftWrist ? to(body.leftWrist.x, body.leftWrist.y) : null;
    const rw = body.rightWrist ? to(body.rightWrist.x, body.rightWrist.y) : null;
    const lh = body.leftHip ? to(body.leftHip.x, body.leftHip.y) : null;
    const rh = body.rightHip ? to(body.rightHip.x, body.rightHip.y) : null;

    // Torso
    if (ls && rs) line(ctx, ls, rs, "#d4d8e0", 3);
    if (ls && lh) line(ctx, ls, lh, "rgba(212,216,224,0.45)", 2);
    if (rs && rh) line(ctx, rs, rh, "rgba(212,216,224,0.45)", 2);
    if (lh && rh) line(ctx, lh, rh, "rgba(212,216,224,0.45)", 2);
    if (nose && ls && rs) {
      const mid = { x: (ls.x + rs.x) / 2, y: (ls.y + rs.y) / 2 };
      line(ctx, nose, mid, "rgba(212,216,224,0.5)", 2);
      dot(ctx, nose, "#f4f4f5", 5);
    }

    // Arms — bright so match with conductor is obvious
    if (ls && le) line(ctx, ls, le, "#4ac8ff", 5);
    if (le && lw) line(ctx, le, lw, "#4ac8ff", 5);
    if (rs && re) line(ctx, rs, re, "#ff9a4a", 5);
    if (re && rw) line(ctx, re, rw, "#ff9a4a", 5);

    if (ls) dot(ctx, ls, "#a8e0ff", 6);
    if (rs) dot(ctx, rs, "#ffd0a0", 6);
    if (le) dot(ctx, le, "#4ac8ff", 7);
    if (re) dot(ctx, re, "#ff9a4a", 7);
    if (lw) {
      dot(ctx, lw, "#7ae0ff", 9);
      label(ctx, "L", lw.x - 14, lw.y - 10, "#4ac8ff");
    }
    if (rw) {
      dot(ctx, rw, "#ffc080", 9);
      label(ctx, "R", rw.x + 6, rw.y - 10, "#ff9a4a");
    }

    // Conduct target ghost
    if (activeMode === "conduct") {
      const tx = w * 0.5 + guide.targetX * w * 0.38;
      const ty = h * 0.52 - guide.targetY * h * 0.38;
      ctx.beginPath();
      ctx.arc(tx, ty, 16, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(94,207,154,${0.45 + guide.match * 0.55})`;
      ctx.lineWidth = 2 + guide.match * 3;
      ctx.stroke();
      ctx.fillStyle = `rgba(94,207,154,${0.12 + guide.match * 0.25})`;
      ctx.fill();
      ctx.fillStyle = "#5ecf9a";
      ctx.font = "700 10px system-ui,sans-serif";
      ctx.fillText(guide.label, tx - 14, ty + 28);
    }

    // Status line
    ctx.fillStyle = "rgba(212,216,224,0.7)";
    ctx.font = "11px system-ui,sans-serif";
    ctx.fillText(
      activeMode === "conduct"
        ? `Conductor arms ← your arms · move ${guide.label}`
        : "Your arms drive this player",
      14,
      h - 12,
    );
  }, [body, bodyReady, bodyEnabled, bodyDebug, guide, activeMode]);

  if (!bodyDebug) return null;

  return (
    <div
      className="pointer-events-none absolute bottom-3 left-3 z-30 sm:bottom-5 sm:left-5"
      data-ui
      aria-hidden
    >
      <canvas
        ref={canvasRef}
        width={220}
        height={200}
        className="h-[160px] w-[176px] rounded-2xl sm:h-[200px] sm:w-[220px]"
      />
    </div>
  );
}

function line(
  ctx: CanvasRenderingContext2D,
  a: { x: number; y: number },
  b: { x: number; y: number },
  color: string,
  width: number,
) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.stroke();
}

function dot(
  ctx: CanvasRenderingContext2D,
  p: { x: number; y: number },
  color: string,
  r: number,
) {
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.font = "700 11px system-ui,sans-serif";
  ctx.fillText(text, x, y);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawEmptySilhouette(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.strokeStyle = "rgba(244,244,245,0.2)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.32, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.4);
  ctx.lineTo(w * 0.5, h * 0.7);
  ctx.moveTo(w * 0.5, h * 0.48);
  ctx.lineTo(w * 0.28, h * 0.58);
  ctx.moveTo(w * 0.5, h * 0.48);
  ctx.lineTo(w * 0.72, h * 0.58);
  ctx.stroke();
}
