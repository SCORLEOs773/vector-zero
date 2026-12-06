import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, DoubleSide } from "three";
import type { Mesh, MeshBasicMaterial } from "three";
import { useGame, levelOf, ZONE_RADIUS } from "./store";

// The glowing ring (plus a tall beam) that marks the corrupted node or the hot zone
export default function SiteMarker() {
  const mode = useGame((s) => s.mode);
  const site = useGame((s) => s.site);
  const planted = useGame((s) => s.phase === "planted");
  const level = useGame((s) => levelOf(s.atkWins));
  const status = useGame((s) => s.zoneStatus);

  const pulse = useRef<Mesh>(null);
  const t = useRef(0);

  // A ring that keeps expanding outward from the center
  useFrame((_, dt) => {
    const m = pulse.current;
    if (!m) return;
    t.current = (t.current + Math.min(dt, 0.1) * 0.6) % 1;
    m.scale.setScalar(0.15 + 0.85 * t.current);
    (m.material as MeshBasicMaterial).opacity = 0.7 * (1 - t.current);
  });

  if (!site || (mode !== "spike" && mode !== "hotzone")) return null;

  const hz = mode === "hotzone";
  const r = hz ? ZONE_RADIUS : 6.4;
  // Hot zone colors: magenta = away, cyan = you are holding it, amber = contested
  const color = hz
    ? status === "holding"
      ? "#00f0ff"
      : status === "contested"
        ? "#ffd23f"
        : "#ff2fd6"
    : planted
      ? "#ff2d55"
      : "#00f0ff";

  return (
    <group position={[site.x, 0, site.z]} userData={{ noHit: true }}>
      <group position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh>
          <ringGeometry args={[r - 0.6, r, 64]} />
          <meshBasicMaterial
            color={color}
            toneMapped={false}
            side={DoubleSide}
          />
        </mesh>
        <mesh>
          <circleGeometry args={[r - 0.6, 64]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={hz ? 0.14 : 0.08}
            depthWrite={false}
            side={DoubleSide}
          />
        </mesh>
        <mesh ref={pulse}>
          <ringGeometry args={[r - 0.35, r, 64]} />
          <meshBasicMaterial
            color={color}
            transparent
            depthWrite={false}
            side={DoubleSide}
            toneMapped={false}
          />
        </mesh>
      </group>

      {(hz || level <= 3) && (
        <mesh position={[0, 30, 0]}>
          <cylinderGeometry args={[0.6, 0.6, 60, 16, 1, true]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.22}
            blending={AdditiveBlending}
            depthWrite={false}
            side={DoubleSide}
            toneMapped={false}
            fog={false}
          />
        </mesh>
      )}
    </group>
  );
}
