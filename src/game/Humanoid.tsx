import { useRef } from "react";
import type { MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";

type Props = {
  walk: MutableRefObject<number>; // 0 = standing, 1 = running
  glow: number; // 0.25 .. 1, drops as the bot loses health
  accent?: string;
  soft?: string;
};

const ARMOR = "#1a1235";
const DARK = "#0d0a1c";

// The character faces local +Z, and its feet are at y = 0.
// The head is tagged 'head' so Weapon.tsx treats hits on it as headshots.
export default function Humanoid({
  walk,
  glow,
  accent = "#ff2fd6",
  soft = "#ff8ae9",
}: Props) {
  const body = useRef<Group>(null);
  const legL = useRef<Group>(null);
  const legR = useRef<Group>(null);
  const phase = useRef(Math.random() * 6);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const w = walk.current;
    phase.current += dt * (3 + 7 * w);
    const swing = Math.sin(phase.current) * 0.8 * w;
    if (legL.current) legL.current.rotation.x = swing;
    if (legR.current) legR.current.rotation.x = -swing;
    if (body.current) {
      body.current.position.y =
        Math.abs(Math.cos(phase.current)) * 0.06 * w +
        Math.sin(phase.current) * 0.01;
    }
  });

  const neon = glow * 2.5;

  return (
    <group ref={body}>
      {/* pelvis */}
      <mesh position={[0, 0.98, 0]} castShadow>
        <boxGeometry args={[0.5, 0.22, 0.3]} />
        <meshStandardMaterial color={DARK} />
      </mesh>

      {/* torso */}
      <mesh position={[0, 1.4, 0]} castShadow>
        <boxGeometry args={[0.64, 0.62, 0.36]} />
        <meshStandardMaterial color={ARMOR} />
      </mesh>

      {/* chest core */}
      <mesh position={[0, 1.45, 0.185]}>
        <boxGeometry args={[0.18, 0.28, 0.02]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={neon}
          toneMapped={false}
        />
      </mesh>

      {/* shoulder pads */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.44, 1.72, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.24, 0.16, 0.3]} />
            <meshStandardMaterial color={ARMOR} />
          </mesh>
          <mesh position={[0, 0.085, 0]}>
            <boxGeometry args={[0.24, 0.015, 0.3]} />
            <meshStandardMaterial
              color={accent}
              emissive={accent}
              emissiveIntensity={neon}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* head + visor (the visor counts as head) */}
      <mesh position={[0, 1.98, 0]} userData={{ part: "head" }} castShadow>
        <sphereGeometry args={[0.27, 16, 16]} />
        <meshStandardMaterial
          color={ARMOR}
          emissive={soft}
          emissiveIntensity={glow * 0.5}
        />
        <mesh position={[0, 0.03, 0.22]}>
          <boxGeometry args={[0.34, 0.09, 0.08]} />
          <meshBasicMaterial color="#ffe14d" toneMapped={false} />
        </mesh>
      </mesh>

      {/* legs */}
      {[
        { ref: legL, x: -0.14 },
        { ref: legR, x: 0.14 },
      ].map((l) => (
        <group key={l.x} ref={l.ref} position={[l.x, 0.9, 0]}>
          <mesh position={[0, -0.41, 0]} castShadow>
            <boxGeometry args={[0.2, 0.82, 0.22]} />
            <meshStandardMaterial color={DARK} />
          </mesh>
          <mesh position={[0, -0.4, 0.115]}>
            <boxGeometry args={[0.05, 0.5, 0.02]} />
            <meshStandardMaterial
              color={accent}
              emissive={accent}
              emissiveIntensity={neon}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, -0.84, 0.05]} castShadow>
            <boxGeometry args={[0.22, 0.12, 0.32]} />
            <meshStandardMaterial color={ARMOR} />
          </mesh>
        </group>
      ))}

      {/* arms, posed to hold the rifle */}
      <group position={[0.4, 1.66, 0]} rotation={[-1.3, 0, -0.15]}>
        <mesh position={[0, -0.26, 0]} castShadow>
          <boxGeometry args={[0.14, 0.52, 0.16]} />
          <meshStandardMaterial color={ARMOR} />
        </mesh>
      </group>
      <group position={[-0.4, 1.66, 0]} rotation={[-1.1, 0, 0.35]}>
        <mesh position={[0, -0.26, 0]} castShadow>
          <boxGeometry args={[0.14, 0.52, 0.16]} />
          <meshStandardMaterial color={ARMOR} />
        </mesh>
      </group>

      {/* rifle */}
      <group position={[0.3, 1.5, 0.5]}>
        <mesh castShadow>
          <boxGeometry args={[0.09, 0.12, 0.7]} />
          <meshStandardMaterial color={DARK} metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.02, 0.45]}>
          <boxGeometry args={[0.04, 0.04, 0.3]} />
          <meshStandardMaterial color="#05060e" />
        </mesh>
        <mesh position={[0.048, 0.01, 0]}>
          <boxGeometry args={[0.006, 0.03, 0.5]} />
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={neon}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}
