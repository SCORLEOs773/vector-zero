import { AdditiveBlending, DoubleSide } from "three";
import { useGame, levelOf } from "./store";

// The glowing ring (and, on sectors 1-3, a tall beam) that marks the corrupted node
export default function SiteMarker() {
  const mode = useGame((s) => s.mode);
  const site = useGame((s) => s.site);
  const planted = useGame((s) => s.phase === "planted");
  const level = useGame((s) => levelOf(s.atkWins));

  if (mode !== "spike" || !site) return null;
  const color = planted ? "#ff2d55" : "#00f0ff";

  return (
    <group position={[site.x, 0, site.z]} userData={{ noHit: true }}>
      <group position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh>
          <ringGeometry args={[6.4, 7, 64]} />
          <meshBasicMaterial
            color={color}
            toneMapped={false}
            side={DoubleSide}
          />
        </mesh>
        <mesh>
          <circleGeometry args={[6.4, 64]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.08}
            depthWrite={false}
            side={DoubleSide}
          />
        </mesh>
      </group>

      {level <= 3 && (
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
