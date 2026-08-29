import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef } from "react";
import * as THREE from "three";
import { OrchestraHall } from "./OrchestraHall";
import { useGameStore } from "@/lib/game/state";
import { SECTION_WORLD, type InstrumentId } from "@/lib/game/types";

function CameraRig() {
  const { camera } = useThree();
  const desiredPos = useRef(new THREE.Vector3(0, 1.9, 5));
  const desiredLook = useRef(new THREE.Vector3(0, 1.2, -1.5));
  const smoothLook = useRef(new THREE.Vector3(0, 1.2, -1.5));
  const lastFocus = useRef<string>("");

  useFrame((state) => {
    const glow = useGameStore.getState().hallGlow;
    const phase = useGameStore.getState().phase;
    const focus = useGameStore.getState().cameraFocus;
    const takeover = useGameStore.getState().takeover;
    const t = state.clock.elapsedTime;
    const focusChanged = lastFocus.current !== focus + String(takeover.active);
    lastFocus.current = focus + String(takeover.active);
    const posLerp = focusChanged ? 0.28 : 0.1;
    const lookLerp = focusChanged ? 0.24 : 0.12;

    if (phase === "title" || phase === "results") {
      desiredPos.current.set(Math.sin(t * 0.14) * 1.6, 1.95, 5.8);
      desiredLook.current.set(0, 1.25, -1.4);
    } else if (focus === "conduct" && !takeover.active) {
      // Close frontal shot of conductor (faces +Z toward camera)
      desiredPos.current.set(
        Math.sin(t * 0.04) * 0.12,
        1.75 + glow * 0.03,
        3.15,
      );
      desiredLook.current.set(0, 1.65, 1.35);
    } else {
      const sec = SECTION_WORLD[focus as InstrumentId];
      if (sec) {
        desiredPos.current.set(
          sec.x * 0.12 + Math.sin(t * 0.2) * 0.03,
          1.45,
          sec.z + 2.45,
        );
        desiredLook.current.set(sec.x, 1.3, sec.z);
      }
    }

    camera.position.lerp(desiredPos.current, posLerp);
    smoothLook.current.lerp(desiredLook.current, lookLerp);
    camera.lookAt(smoothLook.current);
  });

  return null;
}

function XRManager({ active }: { active: boolean }) {
  const { gl } = useThree();
  const setXrActive = useGameStore((s) => s.setXrActive);

  useEffect(() => {
    let session: XRSession | null = null;
    let cancelled = false;

    async function enter() {
      if (!active) return;
      const nav = navigator as Navigator & {
        xr?: {
          isSessionSupported: (m: string) => Promise<boolean>;
          requestSession: (m: string, init?: XRSessionInit) => Promise<XRSession>;
        };
      };
      if (!nav.xr) return;
      try {
        const ok = await nav.xr.isSessionSupported("immersive-vr");
        if (!ok || cancelled) return;
        session = await nav.xr.requestSession("immersive-vr", {
          optionalFeatures: ["local-floor", "bounded-floor", "hand-tracking", "layers"],
        });
        await gl.xr.setSession(session);
        gl.xr.enabled = true;
        setXrActive(true);
        session.addEventListener("end", () => {
          setXrActive(false);
          gl.xr.enabled = false;
        });
      } catch (e) {
        console.warn("[xr] session failed", e);
        setXrActive(false);
      }
    }

    if (active) void enter();

    return () => {
      cancelled = true;
      if (session) void session.end();
    };
  }, [active, gl, setXrActive]);

  return null;
}

export function GameCanvas({ xrRequest }: { xrRequest: boolean }) {
  return (
    <div className="absolute inset-0 h-full w-full" aria-hidden>
      <Canvas
        className="touch-none h-full w-full"
        style={{ width: "100%", height: "100%", display: "block", background: "#1a1030" }}
        shadows
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
          preserveDrawingBuffer: true,
        }}
        camera={{ position: [0, 1.75, 3.15], fov: 46, near: 0.1, far: 100 }}
        onCreated={({ gl, scene }) => {
          gl.setClearColor("#1a1030", 1);
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.45;
          scene.background = new THREE.Color("#1a1030");
          gl.xr.enabled = false;
        }}
      >
        <Suspense fallback={null}>
          <CameraRig />
          <OrchestraHall />
          <XRManager active={xrRequest} />
        </Suspense>
      </Canvas>
    </div>
  );
}
