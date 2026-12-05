import { Edges, Grid } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";

type Block = {
  pos: [number, number, number];
  size: [number, number, number];
  color: string;
};

export const BLOCKS: Block[] = [
  // outer walls
  { pos: [0, 3, -30], size: [60, 6, 1], color: "#141b34" },
  { pos: [0, 3, 30], size: [60, 6, 1], color: "#141b34" },
  { pos: [-30, 3, 0], size: [1, 6, 60], color: "#141b34" },
  { pos: [30, 3, 0], size: [1, 6, 60], color: "#141b34" },
  // cover
  { pos: [-8, 1, -6], size: [4, 2, 4], color: "#1b2550" },
  { pos: [9, 1.5, -10], size: [3, 3, 6], color: "#1b2550" },
  { pos: [0, 0.75, 0], size: [6, 1.5, 2], color: "#1b2550" },
  { pos: [-14, 2, 8], size: [2, 4, 8], color: "#1b2550" },
  { pos: [12, 1, 10], size: [5, 2, 5], color: "#1b2550" },
  // steps
  { pos: [20, 0.5, -20], size: [4, 1, 4], color: "#2a1b50" },
  { pos: [20, 1.5, -24], size: [4, 3, 4], color: "#2a1b50" },
];

export default function World() {
  return (
    <>
      {/* Floor */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, -0.5, 0]} receiveShadow>
          <boxGeometry args={[60, 1, 60]} />
          <meshStandardMaterial color="#0d1224" />
        </mesh>
      </RigidBody>

      {/* Neon grid on the floor */}
      <Grid
        position={[0, 0.01, 0]}
        args={[60, 60]}
        cellSize={2}
        cellThickness={0.8}
        cellColor="#0b5a66"
        sectionSize={10}
        sectionThickness={1.5}
        sectionColor="#00f0ff"
        fadeDistance={60}
        infiniteGrid={false}
      />

      {/* Blocks with neon outlines */}
      {BLOCKS.map((b, i) => (
        <RigidBody key={i} type="fixed" colliders="cuboid" position={b.pos}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={b.size} />
            <meshStandardMaterial color={b.color} />
            <Edges color="#ff2fd6" threshold={15} />
          </mesh>
        </RigidBody>
      ))}
    </>
  );
}
