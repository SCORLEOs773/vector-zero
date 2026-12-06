import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { Mesh } from "three";
import { useGame, PLANT_S } from "./store";
import { playerPos, botPositions } from "./shared";
import { isPlaying, touch, updateNav } from "./play";
import { useKeys } from "./useKeys";
import { playBeep } from "../audio/audio";

const SITE_RADIUS = 6.4;
const DEFUSE_RADIUS = 2.5;
const REARM_S = 1.2; // pause before a new bot can start defusing after the defuser was killed

export default function SpikeSystem() {
  const keys = useKeys();
  const camera = useThree((s) => s.camera);
  const site = useGame((s) => s.site);
  const planted = useGame((s) => s.phase === "planted");

  const core = useRef<Mesh>(null);
  const plant = useRef(0);
  const defuse = useRef(0);
  const defuser = useRef<string | null>(null); // the ONE bot that is currently defusing
  const rearm = useRef(0);
  const beepT = useRef(0);
  const pulse = useRef(0);

  useFrame((_, rawDt) => {
    const st = useGame.getState();
    if (st.mode !== "spike" || st.matchOver || !st.site) return;
    if (!isPlaying()) return;
    const dt = Math.min(rawDt, 0.1);
    const sx = st.site.x;
    const sz = st.site.z;

    // Arrow + distance to the target zone
    updateNav(camera, sx, sz);

    const here = Math.hypot(playerPos.x - sx, playerPos.z - sz) < SITE_RADIUS;
    const hint = st.phase === "live" && !st.dead && here;
    if (hint !== st.inSite) st.setInSite(hint);

    // Planting: hold E (or the PLANT button) inside the zone
    const holding = keys.current.KeyE || touch.plant;
    if (st.phase === "live" && !st.dead && here && holding) {
      plant.current += dt / PLANT_S;
      st.setPlantProgress(Math.min(1, plant.current));
      if (plant.current >= 1) {
        plant.current = 0;
        st.plantSpike();
      }
    } else if (plant.current > 0) {
      plant.current = 0;
      st.setPlantProgress(0);
    }

    if (st.phase === "planted") {
      // Keep the current defuser if it is still on the spike, otherwise pick the closest bot on it
      const cur = defuser.current;
      const curPos = cur ? botPositions.get(cur) : undefined;
      let next: string | null = null;
      if (
        cur &&
        curPos &&
        Math.hypot(curPos.x - sx, curPos.z - sz) < DEFUSE_RADIUS
      ) {
        next = cur;
      } else {
        let best = DEFUSE_RADIUS;
        for (const [id, b] of botPositions) {
          const d = Math.hypot(b.x - sx, b.z - sz);
          if (d < best) {
            best = d;
            next = id;
          }
        }
      }

      if (next !== cur) {
        // The defuser was killed or walked off: ALL progress is lost
        if (cur && defuse.current > 0.05)
          useGame.setState({ defuseResetAt: performance.now() });
        defuse.current = 0;
        if (cur) rearm.current = REARM_S;
      }
      defuser.current = next;
      rearm.current = Math.max(0, rearm.current - dt);

      if (next && rearm.current <= 0) defuse.current += dt / st.diff.defuseS;

      const shown = Math.round(Math.min(1, defuse.current) * 50) / 50;
      if (shown !== st.defuseProgress) st.setDefuseProgress(shown);

      if (defuse.current >= 1) {
        defuse.current = 0;
        defuser.current = null;
        st.endRound("defenders", "SPIKE DEFUSED BY SENTINELS");
        return;
      }

      // The spike beeps faster as the fuse burns down
      const urgency = 1 - st.timeLeft / st.diff.fuseS;
      beepT.current -= dt;
      if (beepT.current <= 0) {
        playBeep(st.timeLeft <= 10);
        beepT.current = 0.25 + 0.9 * (1 - urgency);
      }
      pulse.current += dt * (4 + 12 * urgency);
      if (core.current)
        core.current.scale.setScalar(1 + 0.25 * Math.sin(pulse.current));
    } else {
      defuse.current = 0;
      defuser.current = null;
      rearm.current = 0;
      beepT.current = 0;
    }
  });

  if (!site || !planted) return null;

  return (
    <group position={[site.x, 0, site.z]} userData={{ noHit: true }}>
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[0.7, 0.5, 0.7]} />
        <meshStandardMaterial color="#1a0508" />
      </mesh>
      <mesh ref={core} position={[0, 0.75, 0]}>
        <octahedronGeometry args={[0.28]} />
        <meshBasicMaterial color="#ff2d55" toneMapped={false} />
      </mesh>
    </group>
  );
}
