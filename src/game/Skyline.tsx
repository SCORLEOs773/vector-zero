import { Edges } from "@react-three/drei";

type Tower = { x: number; z: number; w: number; d: number; h: number };

// Deterministic pseudo-random, so the skyline is identical on every load
function rand(seed: number) {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

const COUNT = 44;

const TOWERS: Tower[] = Array.from({ length: COUNT }, (_, i) => {
  const angle = (i / COUNT) * Math.PI * 2;
  const radius = 115 + rand(i + 1) * 40;
  return {
    x: Math.cos(angle) * radius,
    z: Math.sin(angle) * radius,
    w: 6 + rand(i + 100) * 10,
    d: 6 + rand(i + 150) * 10,
    h: 20 + rand(i + 50) * 70,
  };
});

export default function Skyline() {
  return (
    <group userData={{ noHit: true }}>
      {TOWERS.map((t, i) => (
        <mesh key={i} position={[t.x, t.h / 2 - 1, t.z]}>
          <boxGeometry args={[t.w, t.h, t.d]} />
          <meshStandardMaterial color="#0b0f24" />
          <Edges color={i % 3 === 0 ? "#ff2fd6" : "#00f0ff"} />
        </mesh>
      ))}
    </group>
  );
}
