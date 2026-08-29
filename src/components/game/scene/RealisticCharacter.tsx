import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useGameStore } from "@/lib/game/state";
import { bodyToArmPose } from "@/lib/game/poseMap";
import type { InstrumentId } from "@/lib/game/types";

type CharProps = {
  instrument?: InstrumentId;
  isConductor?: boolean;
  controlled: boolean;
  energy: number;
  accent: string;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
};

/**
 * Hierarchical humanoid. Conductor right arm swings left→right on the beat.
 */
export function RealisticCharacter({
  instrument,
  isConductor,
  controlled,
  energy,
  accent,
  position,
  rotationY = 0,
  scale = 1,
}: CharProps) {
  const root = useRef<THREE.Group>(null);
  const lShoulder = useRef<THREE.Group>(null);
  const rShoulder = useRef<THREE.Group>(null);
  const lElbow = useRef<THREE.Group>(null);
  const rElbow = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const coatMat = useRef<THREE.MeshStandardMaterial>(null);
  const lacquerMat = useRef<THREE.MeshStandardMaterial>(null);

  const skinTone = useMemo(() => {
    const tones = ["#e0b892", "#d4a574", "#c68642", "#f1c27d", "#8d5524"];
    return tones[Math.abs(Math.floor(position[0] * 10)) % tones.length]!;
  }, [position]);

  const hairTone = useMemo(() => {
    const tones = ["#1a1210", "#2c1810", "#3b2f2f", "#1c1c1c", "#4a3728"];
    return tones[Math.abs(Math.floor(position[0] * 7 + 3)) % tones.length]!;
  }, [position]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const store = useGameStore.getState();
    const body = store.body;
    const swingX = store.conduct.swingX;
    const beatPhase = store.conduct.beatPhase;

    if (isConductor) {
      // Left arm steadies; right arm swings left → right with the beat
      // swingX: −1 left … +1 right
      const raise = -0.55 - Math.sin(Math.abs(swingX) * Math.PI) * 0.12;
      const out = -0.35 + swingX * 0.95; // roll/yaw-ish horizontal
      const twist = swingX * 0.35;
      const elbow = 0.55 + (1 - Math.abs(swingX)) * 0.25;

      // Optional body blend on top of musical swing
      let bodyBlend = 0;
      let bodyPose = bodyToArmPose(null, t);
      if (controlled && body?.visible && body.rightWrist) {
        bodyPose = bodyToArmPose(body, t);
        bodyBlend = 0.35;
      }

      if (rShoulder.current) {
        const tx = raise * (1 - bodyBlend) + bodyPose.rightShoulder.x * bodyBlend;
        const ty = twist * (1 - bodyBlend) + bodyPose.rightShoulder.y * bodyBlend;
        const tz = out * (1 - bodyBlend) + bodyPose.rightShoulder.z * bodyBlend;
        rShoulder.current.rotation.x = THREE.MathUtils.lerp(
          rShoulder.current.rotation.x,
          tx,
          0.28,
        );
        rShoulder.current.rotation.y = THREE.MathUtils.lerp(
          rShoulder.current.rotation.y,
          ty,
          0.28,
        );
        rShoulder.current.rotation.z = THREE.MathUtils.lerp(
          rShoulder.current.rotation.z,
          tz,
          0.28,
        );
      }
      if (rElbow.current) {
        rElbow.current.rotation.x = THREE.MathUtils.lerp(
          rElbow.current.rotation.x,
          elbow * (1 - bodyBlend) + bodyPose.rightElbow * bodyBlend,
          0.28,
        );
      }
      // Left arm: gentle counter-pose
      if (lShoulder.current) {
        lShoulder.current.rotation.x = THREE.MathUtils.lerp(
          lShoulder.current.rotation.x,
          -0.35 + Math.sin(beatPhase * Math.PI * 2) * 0.08,
          0.15,
        );
        lShoulder.current.rotation.z = THREE.MathUtils.lerp(
          lShoulder.current.rotation.z,
          0.55,
          0.15,
        );
      }
      if (lElbow.current) {
        lElbow.current.rotation.x = THREE.MathUtils.lerp(lElbow.current.rotation.x, 0.7, 0.12);
      }
    } else {
      const follow = controlled ? 0.32 : 0.18;
      const pose = bodyToArmPose(controlled ? body : null, t + position[0] * 2);

      if (lShoulder.current) {
        lShoulder.current.rotation.x = THREE.MathUtils.lerp(
          lShoulder.current.rotation.x,
          pose.leftShoulder.x,
          follow,
        );
        lShoulder.current.rotation.y = THREE.MathUtils.lerp(
          lShoulder.current.rotation.y,
          pose.leftShoulder.y,
          follow,
        );
        lShoulder.current.rotation.z = THREE.MathUtils.lerp(
          lShoulder.current.rotation.z,
          pose.leftShoulder.z,
          follow,
        );
      }
      if (rShoulder.current) {
        rShoulder.current.rotation.x = THREE.MathUtils.lerp(
          rShoulder.current.rotation.x,
          pose.rightShoulder.x,
          follow,
        );
        rShoulder.current.rotation.y = THREE.MathUtils.lerp(
          rShoulder.current.rotation.y,
          pose.rightShoulder.y,
          follow,
        );
        rShoulder.current.rotation.z = THREE.MathUtils.lerp(
          rShoulder.current.rotation.z,
          pose.rightShoulder.z,
          follow,
        );
      }
      if (lElbow.current) {
        lElbow.current.rotation.x = THREE.MathUtils.lerp(
          lElbow.current.rotation.x,
          pose.leftElbow,
          follow,
        );
      }
      if (rElbow.current) {
        rElbow.current.rotation.x = THREE.MathUtils.lerp(
          rElbow.current.rotation.x,
          pose.rightElbow,
          follow,
        );
      }
    }

    if (root.current) {
      const bob = isConductor ? 0.01 : controlled ? 0.008 : 0.025;
      root.current.position.y =
        position[1] + Math.sin(t * (1.2 + energy) + position[0]) * bob * (0.5 + energy);
      root.current.rotation.y = THREE.MathUtils.lerp(
        root.current.rotation.y,
        rotationY,
        0.08,
      );
    }
    if (torso.current) {
      // Conductor torso leans slightly with the swing
      if (isConductor) {
        torso.current.rotation.z = THREE.MathUtils.lerp(
          torso.current.rotation.z,
          swingX * 0.06,
          0.12,
        );
        torso.current.rotation.y = THREE.MathUtils.lerp(
          torso.current.rotation.y,
          swingX * 0.08,
          0.12,
        );
      } else {
        const sway = controlled ? 0.015 : 0.04;
        torso.current.rotation.y = Math.sin(t * 1.4 + position[0]) * sway * (0.4 + energy);
        torso.current.rotation.z = Math.sin(t * 1.1) * sway * 0.6;
      }
    }
    if (head.current) {
      if (isConductor) {
        head.current.rotation.y = THREE.MathUtils.lerp(
          head.current.rotation.y,
          swingX * 0.12,
          0.1,
        );
      } else {
        head.current.rotation.y = Math.sin(t * 0.9) * 0.06;
        head.current.rotation.x = -0.05 + Math.sin(t * 1.3) * 0.03;
      }
    }

    if (coatMat.current) {
      coatMat.current.emissiveIntensity = controlled || isConductor ? 0.4 : 0.06 + energy * 0.1;
    }
    if (lacquerMat.current) {
      lacquerMat.current.emissiveIntensity = controlled ? 0.5 : 0.08 + energy * 0.15;
    }
  });

  const coatColor = isConductor ? "#1a1a2a" : "#2a2440";
  const pantsColor = isConductor ? "#12121c" : "#1e1830";

  return (
    <group ref={root} position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh position={[-0.12, 0.45, 0]} castShadow>
        <capsuleGeometry args={[0.07, 0.55, 4, 8]} />
        <meshStandardMaterial color={pantsColor} roughness={0.45} metalness={0.15} />
      </mesh>
      <mesh position={[0.12, 0.45, 0]} castShadow>
        <capsuleGeometry args={[0.07, 0.55, 4, 8]} />
        <meshStandardMaterial color={pantsColor} roughness={0.45} metalness={0.15} />
      </mesh>
      <mesh position={[-0.12, 0.08, 0.06]} castShadow>
        <boxGeometry args={[0.12, 0.08, 0.22]} />
        <meshStandardMaterial color="#0e0e14" roughness={0.5} metalness={0.25} />
      </mesh>
      <mesh position={[0.12, 0.08, 0.06]} castShadow>
        <boxGeometry args={[0.12, 0.08, 0.22]} />
        <meshStandardMaterial color="#0e0e14" roughness={0.5} metalness={0.25} />
      </mesh>

      <group ref={torso} position={[0, 0.95, 0]}>
        <mesh position={[0, -0.12, 0]} castShadow>
          <boxGeometry args={[0.36, 0.18, 0.2]} />
          <meshStandardMaterial color={pantsColor} roughness={0.45} metalness={0.15} />
        </mesh>
        <mesh position={[0, 0.22, 0]} castShadow>
          <capsuleGeometry args={[0.18, 0.42, 6, 12]} />
          <meshStandardMaterial
            ref={coatMat}
            color={coatColor}
            roughness={0.4}
            metalness={0.25}
            emissive={accent}
            emissiveIntensity={0.08}
          />
        </mesh>
        <mesh position={[0, 0.48, 0.06]} castShadow>
          <boxGeometry args={[0.16, 0.1, 0.08]} />
          <meshStandardMaterial color="#f2ebe3" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.42, 0.12]}>
          <boxGeometry args={[0.12, 0.04, 0.03]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.45} />
        </mesh>

        <group ref={head} position={[0, 0.72, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.135, 24, 24]} />
            <meshStandardMaterial color={skinTone} roughness={0.52} metalness={0.06} />
          </mesh>
          <mesh position={[0, 0.08, -0.02]} castShadow>
            <sphereGeometry args={[0.13, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial color={hairTone} roughness={0.75} />
          </mesh>
          <mesh position={[-0.13, 0, 0]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshStandardMaterial color={skinTone} roughness={0.55} />
          </mesh>
          <mesh position={[0.13, 0, 0]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshStandardMaterial color={skinTone} roughness={0.55} />
          </mesh>
          <mesh position={[-0.045, 0.02, 0.115]}>
            <sphereGeometry args={[0.018, 8, 8]} />
            <meshStandardMaterial color="#1a1a22" roughness={0.2} metalness={0.3} />
          </mesh>
          <mesh position={[0.045, 0.02, 0.115]}>
            <sphereGeometry args={[0.018, 8, 8]} />
            <meshStandardMaterial color="#1a1a22" roughness={0.2} metalness={0.3} />
          </mesh>
          <mesh position={[-0.045, 0.025, 0.128]}>
            <sphereGeometry args={[0.007, 6, 6]} />
            <meshStandardMaterial color="#e8f0ff" emissive="#a0c8ff" emissiveIntensity={0.3} />
          </mesh>
          <mesh position={[0.045, 0.025, 0.128]}>
            <sphereGeometry args={[0.007, 6, 6]} />
            <meshStandardMaterial color="#e8f0ff" emissive="#a0c8ff" emissiveIntensity={0.3} />
          </mesh>
          <mesh position={[0, -0.01, 0.13]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshStandardMaterial color={skinTone} roughness={0.55} />
          </mesh>
        </group>

        <group ref={lShoulder} position={[-0.22, 0.38, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshStandardMaterial color={coatColor} roughness={0.4} metalness={0.2} />
          </mesh>
          <mesh position={[0, -0.16, 0]} castShadow>
            <capsuleGeometry args={[0.045, 0.22, 4, 8]} />
            <meshStandardMaterial color={coatColor} roughness={0.4} metalness={0.2} />
          </mesh>
          <group ref={lElbow} position={[0, -0.32, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.042, 10, 10]} />
              <meshStandardMaterial color={skinTone} roughness={0.52} />
            </mesh>
            <mesh position={[0, -0.15, 0]} castShadow>
              <capsuleGeometry args={[0.038, 0.2, 4, 8]} />
              <meshStandardMaterial color={skinTone} roughness={0.52} />
            </mesh>
            <group position={[0, -0.3, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.04, 10, 10]} />
                <meshStandardMaterial color={skinTone} roughness={0.52} />
              </mesh>
            </group>
          </group>
        </group>

        <group ref={rShoulder} position={[0.22, 0.38, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshStandardMaterial color={coatColor} roughness={0.4} metalness={0.2} />
          </mesh>
          <mesh position={[0, -0.16, 0]} castShadow>
            <capsuleGeometry args={[0.045, 0.22, 4, 8]} />
            <meshStandardMaterial color={coatColor} roughness={0.4} metalness={0.2} />
          </mesh>
          <group ref={rElbow} position={[0, -0.32, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.042, 10, 10]} />
              <meshStandardMaterial color={skinTone} roughness={0.52} />
            </mesh>
            <mesh position={[0, -0.15, 0]} castShadow>
              <capsuleGeometry args={[0.038, 0.2, 4, 8]} />
              <meshStandardMaterial color={skinTone} roughness={0.52} />
            </mesh>
            <group position={[0, -0.3, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.04, 10, 10]} />
                <meshStandardMaterial color={skinTone} roughness={0.52} />
              </mesh>
              {isConductor && (
                <mesh position={[0, -0.14, 0.02]} rotation={[0.25, 0, 0.15]}>
                  <cylinderGeometry args={[0.008, 0.01, 0.32, 8]} />
                  <meshStandardMaterial
                    color="#f5f0e6"
                    roughness={0.3}
                    metalness={0.2}
                    emissive="#ff9a4a"
                    emissiveIntensity={0.35}
                  />
                </mesh>
              )}
            </group>
          </group>
        </group>

        {instrument && (
          <InstrumentDetail
            id={instrument}
            accent={accent}
            controlled={controlled}
            lacquerRef={lacquerMat}
          />
        )}
      </group>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.42, 0.55, 32]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={controlled || isConductor ? 1.6 : 0.35 + energy * 0.5}
          transparent
          opacity={0.9}
        />
      </mesh>
      {(controlled || isConductor) && (
        <pointLight position={[0, 1.6, 0.4]} color={accent} intensity={2.5} distance={4} />
      )}
    </group>
  );
}

function InstrumentDetail({
  id,
  accent,
  controlled,
  lacquerRef,
}: {
  id: InstrumentId;
  accent: string;
  controlled: boolean;
  lacquerRef: React.RefObject<THREE.MeshStandardMaterial | null>;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (!ref.current) return;
    ref.current.rotation.z =
      Math.sin(s.clock.elapsedTime * 3) * 0.06 * (controlled ? 1.4 : 0.6);
  });

  const wood = "#8b5a2b";
  const metal = "#c8d0d8";

  switch (id) {
    case "violin":
      return (
        <group ref={ref} position={[0.18, 0.15, 0.2]} rotation={[0.5, 0.2, 0.8]}>
          <mesh castShadow>
            <boxGeometry args={[0.14, 0.38, 0.06]} />
            <meshStandardMaterial color={wood} roughness={0.42} metalness={0.12} />
          </mesh>
          <mesh position={[0, 0.02, 0.01]}>
            <boxGeometry args={[0.1, 0.22, 0.04]} />
            <meshStandardMaterial color="#5a3018" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <cylinderGeometry args={[0.015, 0.02, 0.32, 8]} />
            <meshStandardMaterial color={wood} roughness={0.45} />
          </mesh>
          <mesh position={[0.12, 0.1, 0.08]} rotation={[0, 0, 1.1]}>
            <boxGeometry args={[0.01, 0.42, 0.015]} />
            <meshStandardMaterial color="#c4a06a" roughness={0.4} />
          </mesh>
        </group>
      );
    case "bass":
      return (
        <group ref={ref} position={[0.28, -0.15, 0.15]} rotation={[0.1, 0, 0.15]}>
          <mesh castShadow>
            <boxGeometry args={[0.32, 0.95, 0.14]} />
            <meshStandardMaterial color={wood} roughness={0.42} metalness={0.12} />
          </mesh>
          <mesh position={[0, 0.65, 0]}>
            <cylinderGeometry args={[0.04, 0.05, 0.55, 10]} />
            <meshStandardMaterial color={wood} roughness={0.45} />
          </mesh>
        </group>
      );
    case "guitar":
      return (
        <group ref={ref} position={[0.22, 0.05, 0.18]} rotation={[0.2, 0.3, -0.9]}>
          <mesh castShadow>
            <boxGeometry args={[0.28, 0.42, 0.08]} />
            <meshStandardMaterial
              ref={lacquerRef}
              color={accent}
              roughness={0.32}
              metalness={0.4}
              emissive={accent}
              emissiveIntensity={0.15}
            />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <boxGeometry args={[0.07, 0.55, 0.05]} />
            <meshStandardMaterial color="#1a1028" roughness={0.4} metalness={0.3} />
          </mesh>
        </group>
      );
    case "drums":
      return (
        <group ref={ref} position={[0, -0.15, 0.35]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.26, 0.28, 0.3, 24]} />
            <meshStandardMaterial color="#1a1520" roughness={0.42} metalness={0.28} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.255, 0.255, 0.02, 24]} />
            <meshStandardMaterial color="#e8e4dc" roughness={0.7} />
          </mesh>
          <mesh position={[0.42, 0.2, 0.05]} rotation={[0.4, 0, 0.5]} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.03, 24]} />
            <meshStandardMaterial color={metal} metalness={0.9} roughness={0.18} />
          </mesh>
        </group>
      );
    case "flute":
      return (
        <group ref={ref} position={[0.15, 0.45, 0.2]} rotation={[0, 0.2, 1.2]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.022, 0.024, 0.65, 12]} />
            <meshStandardMaterial color={metal} metalness={0.88} roughness={0.2} />
          </mesh>
        </group>
      );
    case "bagpipes":
      return (
        <group ref={ref} position={[0.2, 0.1, 0.2]}>
          <mesh castShadow>
            <sphereGeometry args={[0.2, 20, 20]} />
            <meshStandardMaterial
              color="#1a4a38"
              roughness={0.62}
              metalness={0.1}
              emissive="#0a2a1a"
              emissiveIntensity={controlled ? 0.3 : 0.05}
            />
          </mesh>
        </group>
      );
  }
}
