import { Edges, Grid } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import { DoubleSide } from "three";

type Vec3 = [number, number, number];

type Block = {
  pos: Vec3;
  size: Vec3;
  color: string;
  edge?: string;
};

const WALL = "#141b34";
const COVER = "#1b2550";
const CYAN = "#00f0ff";
const MAG = "#ff2fd6";
const BLUE = "#5b6cff";
const VIOLET = "#7a5cff";

// North is -Z. You spawn in the south and fight north.
// Three lanes: west (x < -15), middle, east (x > 15), with two sites in the north.
export const BLOCKS: Block[] = [
  // outer walls
  { pos: [0, 4, -50], size: [100, 8, 1], color: WALL, edge: BLUE },
  { pos: [0, 4, 50], size: [100, 8, 1], color: WALL, edge: BLUE },
  { pos: [-50, 4, 0], size: [1, 8, 100], color: WALL, edge: BLUE },
  { pos: [50, 4, 0], size: [1, 8, 100], color: WALL, edge: BLUE },

  // corner pillars
  { pos: [-44, 6, -44], size: [3, 12, 3], color: WALL, edge: CYAN },
  { pos: [44, 6, -44], size: [3, 12, 3], color: WALL, edge: MAG },
  { pos: [-44, 6, 44], size: [3, 12, 3], color: WALL, edge: CYAN },
  { pos: [44, 6, 44], size: [3, 12, 3], color: WALL, edge: MAG },

  // lane dividers (gap in the middle so lanes connect)
  { pos: [-14, 3, -26], size: [2, 6, 28], color: WALL, edge: VIOLET },
  { pos: [-14, 3, 26], size: [2, 6, 28], color: WALL, edge: VIOLET },
  { pos: [14, 3, -26], size: [2, 6, 28], color: WALL, edge: VIOLET },
  { pos: [14, 3, 26], size: [2, 6, 28], color: WALL, edge: VIOLET },

  // site A (north-west, cyan)
  { pos: [-38, 1.5, -30], size: [4, 3, 4], color: COVER, edge: CYAN },
  { pos: [-30, 1, -38], size: [6, 2, 3], color: COVER, edge: CYAN },
  { pos: [-24, 1.5, -26], size: [3, 3, 3], color: COVER, edge: CYAN },

  // site B (north-east, magenta)
  { pos: [38, 1.5, -30], size: [4, 3, 4], color: COVER, edge: MAG },
  { pos: [30, 1, -38], size: [6, 2, 3], color: COVER, edge: MAG },
  { pos: [24, 1.5, -26], size: [3, 3, 3], color: COVER, edge: MAG },

  // middle
  { pos: [0, 2, 0], size: [6, 4, 6], color: COVER, edge: MAG },
  { pos: [0, 1, -18], size: [10, 2, 2], color: COVER, edge: CYAN },
  { pos: [0, 1, 18], size: [10, 2, 2], color: COVER, edge: CYAN },
  { pos: [-8, 1.5, -6], size: [3, 3, 3], color: COVER, edge: MAG },
  { pos: [8, 1.5, 6], size: [3, 3, 3], color: COVER, edge: MAG },

  // lane cover
  { pos: [-32, 1, 0], size: [3, 2, 10], color: COVER, edge: CYAN },
  { pos: [32, 1, 0], size: [3, 2, 10], color: COVER, edge: MAG },
  { pos: [-34, 1.5, 30], size: [5, 3, 5], color: COVER, edge: CYAN },
  { pos: [34, 1.5, 30], size: [5, 3, 5], color: COVER, edge: MAG },
];

export const SITES: { name: string; pos: Vec3; color: string }[] = [
  { name: "A", pos: [-34, 0.03, -34], color: CYAN },
  { name: "B", pos: [34, 0.03, -34], color: MAG },
];

export default function World() {
  return (
    <>
      {/* Floor */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, -0.5, 0]} receiveShadow>
          <boxGeometry args={[100, 1, 100]} />
          <meshStandardMaterial color="#0d1224" />
        </mesh>
      </RigidBody>

      {/* Neon grid */}
      <Grid
        position={[0, 0.01, 0]}
        args={[100, 100]}
        cellSize={2}
        cellThickness={0.8}
        cellColor="#0b5a66"
        sectionSize={10}
        sectionThickness={1.5}
        sectionColor="#00f0ff"
        fadeDistance={120}
        infiniteGrid={false}
      />

      {/* Site markers painted on the floor (the rounds mode will use these later) */}
      {SITES.map((s) => (
        <group
          key={s.name}
          position={s.pos}
          rotation={[-Math.PI / 2, 0, 0]}
          userData={{ noHit: true }}
        >
          <mesh>
            <ringGeometry args={[6.4, 7, 64]} />
            <meshBasicMaterial
              color={s.color}
              toneMapped={false}
              side={DoubleSide}
            />
          </mesh>
          <mesh>
            <circleGeometry args={[6.4, 64]} />
            <meshBasicMaterial
              color={s.color}
              transparent
              opacity={0.08}
              depthWrite={false}
              side={DoubleSide}
            />
          </mesh>
        </group>
      ))}

      {/* Blocks with neon outlines */}
      {BLOCKS.map((b, i) => (
        <RigidBody key={i} type="fixed" colliders="cuboid" position={b.pos}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={b.size} />
            <meshStandardMaterial color={b.color} />
            <Edges color={b.edge ?? MAG} threshold={15} />
          </mesh>
        </RigidBody>
      ))}
    </>
  );
}
