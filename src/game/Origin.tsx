import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";

type Shape = {
  p: [number, number, number];
  s: number;
  k: "ico" | "oct" | "box" | "tet";
  c: string;
  sp: number;
};

// Slowly turning wireframe geometry: the Grid's raw vectors showing through the sky
const SHAPES: Shape[] = [
  { p: [0, 20, 0], s: 5, k: "ico", c: "#00f0ff", sp: 0.25 },
  { p: [-70, 34, -60], s: 10, k: "oct", c: "#ff2fd6", sp: 0.12 },
  { p: [75, 40, -50], s: 12, k: "ico", c: "#7a5cff", sp: 0.1 },
  { p: [-80, 30, 50], s: 9, k: "box", c: "#00f0ff", sp: 0.15 },
  { p: [70, 36, 65], s: 8, k: "tet", c: "#ff2fd6", sp: 0.2 },
  { p: [0, 50, -90], s: 16, k: "oct", c: "#00f0ff", sp: 0.07 },
  { p: [-30, 28, 85], s: 7, k: "ico", c: "#7a5cff", sp: 0.18 },
];

export default function Origin() {
  const group = useRef<Group>(null);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    g.children.forEach((c, i) => {
      const sp = SHAPES[i]?.sp ?? 0.1;
      c.rotation.y += dt * sp;
      c.rotation.x += dt * sp * 0.6;
    });
  });

  return (
    <group userData={{ noHit: true }}>
      <group ref={group}>
        {SHAPES.map((s, i) => (
          <mesh key={i} position={s.p} scale={s.s}>
            {s.k === "ico" && <icosahedronGeometry args={[1, 0]} />}
            {s.k === "oct" && <octahedronGeometry args={[1, 0]} />}
            {s.k === "box" && <boxGeometry args={[1.4, 1.4, 1.4]} />}
            {s.k === "tet" && <tetrahedronGeometry args={[1.2, 0]} />}
            <meshBasicMaterial
              color={s.c}
              wireframe
              toneMapped={false}
              fog={false}
            />
          </mesh>
        ))}
      </group>

      {/* The origin gizmo: X, Y, Z axes meeting at the center of the Grid */}
      <group position={[0, 26, 0]}>
        <mesh>
          <boxGeometry args={[24, 0.14, 0.14]} />
          <meshBasicMaterial color="#ff2fd6" toneMapped={false} fog={false} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.14, 24, 0.14]} />
          <meshBasicMaterial color="#00f0ff" toneMapped={false} fog={false} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.14, 0.14, 24]} />
          <meshBasicMaterial color="#5b6cff" toneMapped={false} fog={false} />
        </mesh>
      </group>
    </group>
  );
}
