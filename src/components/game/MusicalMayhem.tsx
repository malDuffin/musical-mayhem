import { useCallback, useEffect, useRef, useState } from "react";
import { GameCanvas } from "./scene/GameCanvas";
import { Hud } from "./Hud";
import { TitleScreen } from "./TitleScreen";
import { ResultsScreen } from "./ResultsScreen";
import { BodyPrompt } from "./BodyPrompt";
import { WebcamHandOverlay } from "./WebcamHandOverlay";
import { ConductGuide } from "./ConductGuide";
import { TakeoverHud } from "./TakeoverHud";
import { OneHandPad } from "./OneHandPad";
import { InstrumentPicker } from "./InstrumentPicker";
import { MotionCue } from "./MotionCue";
import { TutorialCoach } from "./TutorialCoach";
import { createBodyController, type BodyController } from "@/lib/game/body";
import {
  buildGestureFromBody,
  buildGestureFromPointer,
  buildGestureFromXR,
  isEngineRunning,
  pauseEngine,
  resumeEngine,
  setMuted,
  startEngine,
  stopEngine,
  tickEngine,
  type GestureInput,
} from "@/lib/game/engine";
import { unlockAudio } from "@/lib/game/audio";
import { useGameStore } from "@/lib/game/state";
import type { ActiveMode, InstrumentId } from "@/lib/game/types";
import { instrumentLabel } from "@/lib/game/shapes";
import { cueForMode } from "@/lib/game/motionCues";
import { startTutorial, stopTutorial, tickTutorial } from "@/lib/game/tutorial";

export function MusicalMayhem() {
  const phase = useGameStore((s) => s.phase);
  const setBodyEnabled = useGameStore((s) => s.setBodyEnabled);
  const setBodyReady = useGameStore((s) => s.setBodyReady);
  const setBody = useGameStore((s) => s.setBody);
  const setBodyPromptOpen = useGameStore((s) => s.setBodyPromptOpen);
  const setBodyDeclined = useGameStore((s) => s.setBodyDeclined);
  const setXrSupported = useGameStore((s) => s.setXrSupported);
  const bodyEnabled = useGameStore((s) => s.bodyEnabled);
  const bodyPromptOpen = useGameStore((s) => s.bodyPromptOpen);
  const bodyDeclined = useGameStore((s) => s.bodyDeclined);
  const showHelp = useGameStore((s) => s.showHelp);
  const setShowHelp = useGameStore((s) => s.setShowHelp);
  const muted = useGameStore((s) => s.muted);
  const takeover = useGameStore((s) => s.takeover);

  const [xrRequest, setXrRequest] = useState(false);
  const [ready, setReady] = useState(false);
  const [camStream, setCamStream] = useState<MediaStream | null>(null);
  const pendingLevel = useRef(1);
  const pendingStart = useRef(false);
  const pendingTutorial = useRef(false);

  const keysRef = useRef(new Set<string>());
  const pointerRef = useRef({
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    down: false,
    justDown: false,
    lastX: 0,
    lastY: 0,
  });
  const thumbRef = useRef({
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    down: false,
    justDown: false,
    lastX: 0,
    lastY: 0,
  });
  const bodyCtrl = useRef<BodyController | null>(null);
  const xrControllers = useRef<{
    left: { x: number; y: number; z: number } | null;
    right: { x: number; y: number; z: number } | null;
    leftSelect: boolean;
    rightSelect: boolean;
  }>({ left: null, right: null, leftSelect: false, rightSelect: false });
  const shellRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef(0);
  const lastT = useRef(0);

  useEffect(() => {
    setReady(true);
    const nav = navigator as Navigator & {
      xr?: { isSessionSupported: (m: string) => Promise<boolean> };
    };
    if (nav.xr?.isSessionSupported) {
      nav.xr
        .isSessionSupported("immersive-vr")
        .then((ok) => setXrSupported(!!ok))
        .catch(() => setXrSupported(false));
    }
  }, [setXrSupported]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const blur = () => keysRef.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  useEffect(() => {
    const el = shellRef.current;
    if (!el) return;

    const norm = (clientX: number, clientY: number) => {
      const r = el.getBoundingClientRect();
      const x = ((clientX - r.left) / r.width) * 2 - 1;
      const y = -(((clientY - r.top) / r.height) * 2 - 1);
      return { x, y };
    };

    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("button, a, input, [data-ui]")) return;
      const { x, y } = norm(e.clientX, e.clientY);
      pointerRef.current.down = true;
      pointerRef.current.justDown = true;
      pointerRef.current.x = x;
      pointerRef.current.y = y;
      pointerRef.current.lastX = x;
      pointerRef.current.lastY = y;
      pointerRef.current.dx = 0;
      pointerRef.current.dy = 0;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* */
      }
    };
    const onMove = (e: PointerEvent) => {
      const { x, y } = norm(e.clientX, e.clientY);
      const p = pointerRef.current;
      p.dx = x - p.lastX;
      p.dy = y - p.lastY;
      p.lastX = x;
      p.lastY = y;
      p.x = x;
      p.y = y;
    };
    const onUp = () => {
      pointerRef.current.down = false;
      pointerRef.current.dx = 0;
      pointerRef.current.dy = 0;
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    };
  }, [ready]);

  useEffect(() => {
    if (!bodyEnabled) {
      bodyCtrl.current?.stop();
      bodyCtrl.current = null;
      setBodyReady(false);
      setBody(null);
      setCamStream(null);
      return;
    }
    const ctrl = createBodyController((sample) => setBody(sample));
    bodyCtrl.current = ctrl;
    void ctrl.start().then((ok) => {
      setBodyReady(ok);
      if (!ok) {
        setBodyEnabled(false);
        setCamStream(null);
        useGameStore.getState().setMessage("Hands camera unavailable — use the thumb pad");
      } else {
        setCamStream(ctrl.stream);
        useGameStore
          .getState()
          .setMessage("Hands on — 21 landmarks. Match blue You to orange Target");
      }
    });
    return () => {
      ctrl.stop();
      setCamStream(null);
    };
  }, [bodyEnabled, setBody, setBodyEnabled, setBodyReady]);

  useEffect(() => {
    lastT.current = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - lastT.current) / 1000);
      lastT.current = now;

      const st = useGameStore.getState();
      if (
        (isEngineRunning() && st.phase === "playing") ||
        st.phase === "tutorial"
      ) {
        let gesture: GestureInput | null = null;

        if (thumbRef.current.down || thumbRef.current.justDown) {
          gesture = buildGestureFromPointer(thumbRef.current, keysRef.current);
        }
        if (!gesture && bodyEnabled && bodyCtrl.current?.isReady()) {
          gesture = buildGestureFromBody(bodyCtrl.current.getSample());
        }
        if (!gesture && st.xrActive) {
          const xc = xrControllers.current;
          gesture = buildGestureFromXR(xc.left, xc.right, xc.leftSelect, xc.rightSelect);
        }
        if (!gesture) {
          gesture = buildGestureFromPointer(pointerRef.current, keysRef.current);
        }

        if (st.phase === "tutorial") {
          tickTutorial(dt, gesture);
        } else {
          tickEngine(dt, gesture);
        }
        pointerRef.current.justDown = false;
        pointerRef.current.dx *= 0.55;
        pointerRef.current.dy *= 0.55;
        thumbRef.current.justDown = false;
        thumbRef.current.dx *= 0.55;
        thumbRef.current.dy *= 0.55;
        keysRef.current.delete("Space");
      }

      rafRef.current = requestAnimationFrame(frame);
    };
    rafRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafRef.current);
  }, [bodyEnabled]);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "visible") unlockAudio();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const handleThumb = useCallback(
    (sample: {
      x: number;
      y: number;
      dx: number;
      dy: number;
      down: boolean;
      justDown: boolean;
    }) => {
      const t = thumbRef.current;
      t.x = sample.x;
      t.y = sample.y;
      t.dx = sample.dx;
      t.dy = sample.dy;
      t.down = sample.down;
      if (sample.justDown) t.justDown = true;
      t.lastX = sample.x;
      t.lastY = sample.y;
    },
    [],
  );

  const doStart = useCallback((n?: number) => {
    unlockAudio();
    startEngine(n ?? pendingLevel.current);
    setMuted(muted);
  }, [muted]);

  const handleStart = useCallback((n: number) => {
    unlockAudio();
    pendingLevel.current = n;
    useGameStore.getState().setLevel(n);
    if (!bodyEnabled && !bodyDeclined) {
      pendingStart.current = true;
      setBodyPromptOpen(true);
      return;
    }
    doStart(n);
  }, [bodyEnabled, bodyDeclined, doStart, setBodyPromptOpen]);

  const handleEnableBody = useCallback(() => {
    setBodyPromptOpen(false);
    setBodyDeclined(false);
    setBodyEnabled(true);
    if (pendingStart.current) {
      pendingStart.current = false;
      setTimeout(() => doStart(pendingLevel.current), 100);
    } else if (pendingTutorial.current) {
      pendingTutorial.current = false;
      setTimeout(() => startTutorial(), 100);
    }
  }, [doStart, setBodyDeclined, setBodyEnabled, setBodyPromptOpen]);

  const handleSkipBody = useCallback(() => {
    setBodyPromptOpen(false);
    setBodyDeclined(true);
    if (pendingStart.current) {
      pendingStart.current = false;
      doStart(pendingLevel.current);
    } else if (pendingTutorial.current) {
      pendingTutorial.current = false;
      startTutorial();
    }
  }, [doStart, setBodyDeclined, setBodyPromptOpen]);

  const handleRequestBody = useCallback(() => {
    if (bodyEnabled) {
      setBodyEnabled(false);
      return;
    }
    pendingStart.current = false;
    pendingTutorial.current = false;
    setBodyPromptOpen(true);
  }, [bodyEnabled, setBodyEnabled, setBodyPromptOpen]);

  const handleTutorial = useCallback(() => {
    unlockAudio();
    if (!bodyEnabled && !bodyDeclined) {
      pendingTutorial.current = true;
      pendingStart.current = false;
      setBodyPromptOpen(true);
      return;
    }
    startTutorial();
  }, [bodyEnabled, bodyDeclined, setBodyPromptOpen]);

  const handleTutorialPlay = useCallback(() => {
    stopEngine();
    doStart(1);
  }, [doStart]);

  const handleReplay = useCallback(() => {
    unlockAudio();
    startEngine(useGameStore.getState().levelN);
  }, []);

  const handleNext = useCallback(() => {
    const n = Math.min(40, useGameStore.getState().levelN + 1);
    unlockAudio();
    startEngine(n);
  }, []);

  const handleMenu = useCallback(() => {
    stopEngine();
    stopTutorial();
    useGameStore.getState().setPhase("title");
  }, []);

  const handleSelectMode = useCallback((mode: ActiveMode) => {
    const store = useGameStore.getState();
    if (mode === "conduct") {
      if (store.takeover.active) store.endTakeover(false);
      store.setActiveMode("conduct");
      store.setMessage(cueForMode("conduct").instruction);
      return;
    }
    if (store.takeover.active && store.takeover.instrument !== mode) {
      store.endTakeover(false);
    }
    if (!store.takeover.active || store.takeover.instrument !== mode) {
      store.beginTakeover(mode as InstrumentId);
    }
    const cue = cueForMode(mode);
    store.setMessage(`${instrumentLabel(mode as InstrumentId)} — ${cue.instruction}`);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted(!muted);
  }, [muted]);

  const handlePause = useCallback(() => {
    if (useGameStore.getState().takeover.active) return;
    pauseEngine();
  }, []);

  const handleResume = useCallback(() => {
    resumeEngine();
  }, []);

  const handleEnterXR = useCallback(() => {
    unlockAudio();
    setXrRequest(true);
    if (useGameStore.getState().phase === "title") {
      if (!bodyEnabled && !bodyDeclined) {
        pendingStart.current = true;
        setBodyPromptOpen(true);
      } else {
        startEngine(pendingLevel.current);
      }
    }
  }, [bodyDeclined, bodyEnabled, setBodyPromptOpen]);

  if (!ready) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-bg text-muted">
        Loading stage…
      </div>
    );
  }

  return (
    <div
      ref={shellRef}
      className="relative h-dvh w-full touch-none overflow-hidden bg-bg select-none"
      style={{ touchAction: "none" }}
    >
      <GameCanvas xrRequest={xrRequest} />

      {phase === "title" && (
        <TitleScreen
          onStart={handleStart}
          onRequestBody={handleRequestBody}
          onEnterXR={handleEnterXR}
          onTutorial={handleTutorial}
        />
      )}

      {(phase === "playing" || phase === "paused") && (
        <>
          <InstrumentPicker onSelect={handleSelectMode} />
          <MotionCue />
          <Hud
            onRequestBody={handleRequestBody}
            onToggleMute={handleToggleMute}
            onToggleHelp={() => setShowHelp(!showHelp)}
            onPause={handlePause}
            onResume={handleResume}
            onEnterXR={handleEnterXR}
            onMenu={handleMenu}
          />
          <ConductGuide />
          <OneHandPad onPointer={handleThumb} />
          <TakeoverHud />
          <WebcamHandOverlay stream={camStream} />
        </>
      )}

      {phase === "tutorial" && (
        <>
          <TutorialCoach onPlayEasy={handleTutorialPlay} />
          <Hud
            onRequestBody={handleRequestBody}
            onToggleMute={handleToggleMute}
            onToggleHelp={() => setShowHelp(!showHelp)}
            onPause={handlePause}
            onResume={handleResume}
            onEnterXR={handleEnterXR}
            onMenu={handleMenu}
          />
          <OneHandPad onPointer={handleThumb} />
          <WebcamHandOverlay stream={camStream} />
        </>
      )}
      {phase === "results" && (
        <ResultsScreen onReplay={handleReplay} onNext={handleNext} onMenu={handleMenu} />
      )}

      {phase === "paused" && !takeover.active && (
        <div className="pointer-events-none absolute inset-0 z-25 flex items-center justify-center bg-bg/50">
          <p className="rounded-xl border border-border bg-surface px-6 py-3 text-lg font-medium text-fg">
            Paused
          </p>
        </div>
      )}

      {bodyPromptOpen && (
        <BodyPrompt onEnable={handleEnableBody} onSkip={handleSkipBody} />
      )}
    </div>
  );
}
