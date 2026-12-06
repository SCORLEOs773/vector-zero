import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, DoubleSide } from "three";
import type { Group, Mesh, MeshBasicMaterial, PointLight } from "three";
import { useGame } from "./store";

const DEBRIS = 30;
const LIFE = 2.4;

// The spike detonation: fireball, shockwave, light pillar, flying shards and a light flash
export default function Explosion() {
  const root = useRef<Group>(null);
  const ball = useRef<Mesh>(null);
  const ring = useRef<Mesh>(null);
  const pillar = useRef<Mesh>(null);
  const light = useRef<PointLight>(null);
  const bits = useRef<(Mesh | null)[]>([]);
  const vel = useRef<number[][]>(
    Array.from({ length: DEBRIS }, () => [0, 0, 0]),
  );
  const t = useRef(-1);
  const seen = useRef(0);

  useFrame((_, rawDt) => {
    const g = root.current;
    if (!g) return;
    const st = useGame.getState();

    // A new detonation (or a reset) was signaled by the store
    if (st.boomAt !== seen.current) {
      seen.current = st.boomAt;
      if (st.boomAt > 0 && st.site) {
        t.current = 0;
        g.position.set(st.site.x, 0, st.site.z);
        g.visible = true;
        for (let i = 0; i < DEBRIS; i++) {
          const a = Math.random() * Math.PI * 2;
          const s = 4 + Math.random() * 12;
          vel.current[i] = [
            Math.cos(a) * s,
            7 + Math.random() * 14,
            Math.sin(a) * s,
          ];
          bits.current[i]?.position.set(0, 0.6, 0);
        }
      } else {
        t.current = -1;
        g.visible = false;
      }
    }
    if (t.current < 0) return;

    const dt = Math.min(rawDt, 0.05);
    t.current += dt;
    const k = t.current / LIFE;
    if (k >= 1) {
      t.current = -1;
      g.visible = false;
      if (light.current) light.current.intensity = 0;
      return;
    }
    const fade = 1 - k;
    const ease = 1 - fade * fade;

    if (ball.current) {
      ball.current.scale.setScalar(1 + 11 * Math.min(1, k * 3.2));
      (ball.current.material as MeshBasicMaterial).opacity = fade * fade;
    }
    if (ring.current) {
      ring.current.scale.setScalar(1 + 38 * ease);
      (ring.current.material as MeshBasicMaterial).opacity = fade;
    }
    if (pillar.current) {
      (pillar.current.material as MeshBasicMaterial).opacity =
        0.6 * fade * fade;
    }
    if (light.current) light.current.intensity = 250 * fade * fade;

    for (let i = 0; i < DEBRIS; i++) {
      const m = bits.current[i];
      if (!m) continue;
      const v = vel.current[i];
      v[1] -= 28 * dt;
      m.position.x += v[0] * dt;
      m.position.y += v[1] * dt;
      m.position.z += v[2] * dt;
      if (m.position.y < 0.1) {
        m.position.y = 0.1;
        v[1] *= -0.35;
        v[0] *= 0.7;
        v[2] *= 0.7;
      }
      m.scale.setScalar(Math.max(0.01, fade));
      m.rotation.x += dt * 6;
      m.rotation.z += dt * 4;
    }
  });

  return (
    <group ref={root} visible={false} userData={{ noHit: true }}>
      <mesh ref={ball} position={[0, 1, 0]}>
        <sphereGeometry args={[1, 24, 24]} />
        <meshBasicMaterial
          color="#ff5577"
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      <mesh ref={ring} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.92, 1, 64]} />
        <meshBasicMaterial
          color="#ff8aa0"
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>

      <mesh ref={pillar} position={[0, 35, 0]}>
        <cylinderGeometry args={[2, 2, 70, 20, 1, true]} />
        <meshBasicMaterial
          color="#ff2d55"
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          side={DoubleSide}
          toneMapped={false}
          fog={false}
        />
      </mesh>

      {Array.from({ length: DEBRIS }).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            bits.current[i] = el;
          }}
        >
          <boxGeometry args={[0.35, 0.35, 0.35]} />
          <meshBasicMaterial
            color={i % 2 ? "#00f0ff" : "#ff2fd6"}
            toneMapped={false}
          />
        </mesh>
      ))}

      <pointLight
        ref={light}
        position={[0, 3, 0]}
        color="#ff6688"
        intensity={0}
        distance={70}
      />
    </group>
  );
}
