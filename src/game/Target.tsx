import { RigidBody } from "@react-three/rapier";
import { useGame, TARGET_HP } from "./store";

type Props = {
  id: string;
  position: [number, number, number];
};

export default function Target({ id, position }: Props) {
  const hp = useGame((s) => s.targetHp[id] ?? TARGET_HP);

  // Dead targets disappear until they respawn
  if (hp <= 0) return null;

  // Face the center of the arena
  const rotY = Math.atan2(-position[0], -position[2]);
  const glow = 0.25 + 0.75 * (hp / TARGET_HP);

  return (
    <RigidBody
      type="fixed"
      colliders="cuboid"
      position={position}
      rotation={[0, rotY, 0]}
    >
      <group userData={{ targetId: id }}>
        {/* body */}
        <mesh position={[0, 0.8, 0]} castShadow>
          <boxGeometry args={[0.9, 1.6, 0.5]} />
          <meshStandardMaterial
            color="#2a0f3a"
            emissive="#ff2fd6"
            emissiveIntensity={glow}
          />
        </mesh>
        {/* head */}
        <mesh position={[0, 1.95, 0]} userData={{ part: "head" }} castShadow>
          <sphereGeometry args={[0.3, 16, 16]} />
          <meshStandardMaterial
            color="#2a0f3a"
            emissive="#ff8ae9"
            emissiveIntensity={glow}
          />
        </mesh>
      </group>
    </RigidBody>
  );
}
