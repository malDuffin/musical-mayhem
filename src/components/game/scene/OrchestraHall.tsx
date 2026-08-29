import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useGameStore } from "@/lib/game/state";
import { INSTRUMENTS, SECTION_WORLD, type InstrumentId } from "@/lib/game/types";
import { RealisticCharacter } from "./RealisticCharacter";
import { tierMood, tierOf } from "@/lib/game/levels";

function Audience() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const count = 160;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    let i = 0;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 20; col++) {
        if (i >= count) break;
        const x = (col - 9.5) * 0.55 + (row % 2) * 0.18;
        const z = 3.0 + row * 0.5;
        const y = 0.45 + row * 0.15;
        dummy.position.set(x, y, z);
        dummy.scale.set(0.28, 0.48 + (i % 3) * 0.05, 0.28);
        dummy.updateMatrix();
        mesh.current.setMatrixAt(i, dummy.matrix);
        color.setHSL(0.72 + (i % 6) * 0.015, 0.35, 0.32 + (i % 4) * 0.05);
        mesh.current.setColorAt(i, color);
        i++;
      }
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [color, count, dummy]);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.8} metalness={0.05} />
    </instancedMesh>
  );
}

function Musician({ id }: { id: InstrumentId }) {
  const energy = useGameStore((s) => s.sectionEnergy[id]);
  const active = useGameStore((s) => s.activeMode === id || s.takeover.instrument === id);
  const pos = SECTION_WORLD[id];
  const meta = INSTRUMENTS.find((i) => i.id === id)!;
  const faceCam = Math.atan2(0 - pos.x * 0.2, 2.8 - pos.z);

  return (
    <group>
      <RealisticCharacter
        instrument={id}
        controlled={active}
        energy={energy}
        accent={meta.color}
        position={[pos.x, 0, pos.z]}
        rotationY={faceCam}
        scale={1.05}
      />
      <mesh position={[pos.x + 0.42, 0.55, pos.z + 0.25]}>
        <boxGeometry args={[0.04, 1.05, 0.04]} />
        <meshStandardMaterial color="#121018" metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[pos.x + 0.42, 1.12, pos.z + 0.38]} rotation={[-0.45, 0, 0]}>
        <boxGeometry args={[0.38, 0.3, 0.02]} />
        <meshStandardMaterial
          color="#0a1520"
          emissive="#4ac8ff"
          emissiveIntensity={0.55 + energy * 0.6}
        />
      </mesh>
      <mesh position={[pos.x, 0.28, pos.z + 0.05]}>
        <boxGeometry args={[0.5, 0.08, 0.45]} />
        <meshStandardMaterial color="#1e1830" roughness={0.7} />
      </mesh>
    </group>
  );
}

function FloatingNotes() {
  const ref = useRef<THREE.Points>(null);
  const count = 70;
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 8;
      arr[i * 3 + 1] = 1.2 + Math.random() * 4;
      arr[i * 3 + 2] = -0.5 + (Math.random() - 0.5) * 5;
    }
    return arr;
  }, [count]);

  useFrame((state, dt) => {
    if (!ref.current) return;
    const glow = useGameStore.getState().hallGlow;
    const pos = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = pos.getY(i) + dt * (0.4 + glow * 0.9) * (0.5 + (i % 5) * 0.12);
      if (y > 6) y = 1.2;
      pos.setY(i, y);
      pos.setX(i, pos.getX(i) + Math.sin(state.clock.elapsedTime + i) * dt * 0.2);
    }
    pos.needsUpdate = true;
    (ref.current.material as THREE.PointsMaterial).opacity = 0.5 + glow * 0.45;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.16}
        color="#fff6e8"
        transparent
        opacity={0.6}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

function StageLights() {
  const warm = useRef<THREE.SpotLight>(null);
  const cool = useRef<THREE.SpotLight>(null);
  const piece = useGameStore((s) => s.piece);
  const mood = tierMood(tierOf(piece.n));

  useFrame((state) => {
    const glow = Math.max(0.4, useGameStore.getState().hallGlow);
    const t = state.clock.elapsedTime;
    if (warm.current) warm.current.intensity = 14 + glow * 14 + Math.sin(t * 2) * 1.2;
    if (cool.current) cool.current.intensity = 12 + glow * 12 + Math.cos(t * 1.7) * 1;
  });

  return (
    <>
      <color attach="background" args={[mood.fog]} />
      <ambientLight intensity={0.55} color={mood.hemiSky} />
      <hemisphereLight args={[mood.hemiSky, mood.hemiGround, 0.95]} />
      <spotLight
        ref={warm}
        position={[-3, 8, 3]}
        angle={0.7}
        penumbra={0.45}
        intensity={16}
        color={mood.key}
        castShadow
      />
      <spotLight
        ref={cool}
        position={[3, 8, 3]}
        angle={0.7}
        penumbra={0.45}
        intensity={14}
        color={mood.fill}
      />
      <spotLight position={[0, 9, 2]} angle={0.55} penumbra={0.55} intensity={10} color={mood.key} />
      <pointLight position={[0, 2.1, 2.4]} intensity={5} color={mood.rim} distance={7} />
      <pointLight position={[0, 3, -1]} intensity={5} color={mood.fill} distance={16} />
    </>
  );
}

function HallStructure() {
  const piece = useGameStore((s) => s.piece);
  const mood = tierMood(tierOf(piece.n));
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[14, 48]} />
        <meshStandardMaterial color={mood.floor} roughness={0.7} metalness={0.08} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -0.6]} receiveShadow>
        <circleGeometry args={[4.8, 40]} />
        <meshStandardMaterial color={mood.wood} roughness={0.48} metalness={0.12} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, -0.6]}>
        <ringGeometry args={[4.5, 4.8, 48]} />
        <meshStandardMaterial
          color={mood.bloom}
          emissive={mood.bloom}
          emissiveIntensity={0.45}
          transparent
          opacity={0.7}
        />
      </mesh>
      <mesh position={[0, 0.18, 1.35]} castShadow receiveShadow>
        <cylinderGeometry args={[0.55, 0.65, 0.34, 32]} />
        <meshStandardMaterial color={mood.wood} roughness={0.4} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.36, 1.35]}>
        <cylinderGeometry args={[0.5, 0.5, 0.08, 32]} />
        <meshStandardMaterial
          color={mood.wood}
          roughness={0.32}
          metalness={0.2}
          emissive={mood.rim}
          emissiveIntensity={0.22}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 7.2, 3.2, 1]}>
          <mesh>
            <boxGeometry args={[1.2, 0.22, 10]} />
            <meshStandardMaterial color={mood.seats} roughness={0.7} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 4, -5.2]}>
        <boxGeometry args={[16, 8.5, 0.45]} />
        <meshStandardMaterial color={mood.fog} roughness={0.9} />
      </mesh>
      {[
        { x: -5.2, warm: true },
        { x: -2.6, warm: false },
        { x: 2.6, warm: true },
        { x: 5.2, warm: false },
      ].map((b, i) => (
        <group key={i} position={[b.x, 4.4, -4.9]}>
          <mesh>
            <planeGeometry args={[1.3, 2.3]} />
            <meshStandardMaterial
              color={mood.seats}
              emissive={b.warm ? mood.rim : mood.fill}
              emissiveIntensity={0.85}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 9.5, 0]}>
        <sphereGeometry args={[12, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.4]} />
        <meshStandardMaterial color={mood.fog} side={THREE.BackSide} roughness={1} />
      </mesh>
    </group>
  );
}

function ConductorOnPodium() {
  const controlled = useGameStore(
    (s) => s.activeMode === "conduct" && !s.takeover.active,
  );
  const energy = useGameStore((s) => s.conduct.dynamics);

  return (
    <RealisticCharacter
      isConductor
      controlled={controlled}
      energy={energy}
      accent="#ff9a4a"
      position={[0, 0.38, 1.35]}
      // Face the camera (+Z) so arms mirror your body tracking
      rotationY={0}
      scale={1.18}
    />
  );
}

function BodyGhostOverlay() {
  const left = useRef<THREE.Mesh>(null);
  const right = useRef<THREE.Mesh>(null);
  const lElbow = useRef<THREE.Mesh>(null);
  const rElbow = useRef<THREE.Mesh>(null);
  const bones = useRef<THREE.Group>(null);

  useFrame(() => {
    const body = useGameStore.getState().body;
    const mode = useGameStore.getState().activeMode;
    const takeover = useGameStore.getState().takeover;
    if (!body?.visible || (!body.leftWrist && !body.rightWrist && !body.leftHand && !body.rightHand)) {
      if (bones.current) bones.current.visible = false;
      return;
    }
    if (bones.current) bones.current.visible = true;

    let baseX = 0;
    let baseY = 1.9;
    let baseZ = 1.7;
    if (takeover.active && takeover.instrument) {
      const sec = SECTION_WORLD[takeover.instrument];
      baseX = sec.x;
      baseY = 1.55;
      baseZ = sec.z + 0.55;
    } else if (mode === "conduct") {
      baseX = 0;
      baseY = 1.95;
      baseZ = 1.75;
    }

    const place = (
      mesh: THREE.Mesh | null,
      p: { x: number; y: number; z: number } | null,
    ) => {
      if (!mesh || !p) {
        if (mesh) mesh.visible = false;
        return;
      }
      mesh.visible = true;
      mesh.position.set(baseX + p.x * 0.55, baseY + p.y * 0.45, baseZ);
    };

    place(left.current, body.leftHand?.center ?? body.leftWrist);
    place(right.current, body.rightHand?.center ?? body.rightWrist);
    place(lElbow.current, body.leftElbow);
    place(rElbow.current, body.rightElbow);
  });

  return (
    <group ref={bones}>
      <mesh ref={left} visible={false}>
        <sphereGeometry args={[0.065, 12, 12]} />
        <meshStandardMaterial
          color="#a8e0ff"
          emissive="#4ac8ff"
          emissiveIntensity={2.2}
          transparent
          opacity={0.8}
        />
      </mesh>
      <mesh ref={right} visible={false}>
        <sphereGeometry args={[0.065, 12, 12]} />
        <meshStandardMaterial
          color="#ffd0a0"
          emissive="#ff9a4a"
          emissiveIntensity={2.2}
          transparent
          opacity={0.8}
        />
      </mesh>
      <mesh ref={lElbow} visible={false}>
        <sphereGeometry args={[0.05, 10, 10]} />
        <meshStandardMaterial color="#4ac8ff" emissive="#4ac8ff" emissiveIntensity={1.4} />
      </mesh>
      <mesh ref={rElbow} visible={false}>
        <sphereGeometry args={[0.05, 10, 10]} />
        <meshStandardMaterial color="#ff9a4a" emissive="#ff9a4a" emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
}

function RainbowFinale() {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const progress = useGameStore.getState().pieceProgress;
    const glow = useGameStore.getState().hallGlow;
    if (!ref.current) return;
    ref.current.visible = progress > 0.85 || glow > 0.95;
    ref.current.rotation.y += 0.003;
  });
  const colors = ["#ff6b6b", "#ffb347", "#ffe66d", "#7aef9a", "#4ac8ff", "#b06cff", "#ff8ad4"];
  return (
    <group ref={ref} position={[0, 2.8, -0.8]} visible={false}>
      {colors.map((c, i) => {
        const a = (i / colors.length) * Math.PI * 2;
        return (
          <mesh key={c} position={[Math.cos(a) * 2.2, Math.sin(a * 2) * 0.45, Math.sin(a) * 2.2]}>
            <sphereGeometry args={[0.14, 12, 12]} />
            <meshBasicMaterial color={c} />
          </mesh>
        );
      })}
    </group>
  );
}

export function OrchestraHall() {
  const piece = useGameStore((s) => s.piece);
  const mood = tierMood(tierOf(piece.n));
  return (
    <>
      <StageLights />
      <HallStructure />
      <Audience />
      <ConductorOnPodium />
      {INSTRUMENTS.map((inst) => (
        <Musician key={inst.id} id={inst.id} />
      ))}
      <BodyGhostOverlay />
      <FloatingNotes />
      <RainbowFinale />
      <fog attach="fog" args={[mood.fog, 11, 30]} />
    </>
  );
}
