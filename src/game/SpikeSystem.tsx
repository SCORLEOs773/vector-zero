import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3 } from "three";
import type { Mesh } from "three";
import { useGame, PLANT_S } from "./store";
import { playerPos, botPositions } from "./shared";
import { isPlaying, touch, useNav } from "./play";
import { useKeys } from "./useKeys";
import { playBeep, playBoom } from "../audio/audio";

const SITE_RADIUS = 6.4;
const DEFUSE_RADIUS = 2.5;
const fwd = new Vector3();

export default function SpikeSystem() {
  const keys = useKeys();
  const camera = useThree((s) => s.camera);
  const site = useGame((s) => s.site);
  const planted = useGame((s) => s.phase === "planted");

  const core = useRef<Mesh>(null);
  const plant = useRef(0);
  const defuse = useRef(0);
  const beepT = useRef(0);
  const pulse = useRef(0);
  const boomed = useRef(-1);

  useFrame((_, rawDt) => {
    const st = useGame.getState();
    if (st.mode !== "spike" || st.matchOver || !st.site) return;
    if (!isPlaying()) return;
    const dt = Math.min(rawDt, 0.1);
    const sx = st.site.x;
    const sz = st.site.z;

    // Detonation sound plays once, when the sector is won by the explosion
    if (
      st.phase === "roundEnd" &&
      st.roundReason.startsWith("SPIKE DETONATED") &&
      boomed.current !== st.matchId
    ) {
      boomed.current = st.matchId;
      playBoom();
    }

    // Arrow + distance to the target zone
    const dist = Math.hypot(playerPos.x - sx, playerPos.z - sz);
    camera.getWorldDirection(fwd);
    let rel =
      Math.atan2(sx - playerPos.x, sz - playerPos.z) - Math.atan2(fwd.x, fwd.z);
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const ang = Math.round((-rel * 180) / Math.PI / 4) * 4;
    const d = Math.round(dist);
    const nav = useNav.getState();
    if (nav.ang !== ang || nav.dist !== d) useNav.setState({ ang, dist: d });

    const here = dist < SITE_RADIUS;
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
      let defusing = false;
      for (const [, b] of botPositions) {
        if (Math.hypot(b.x - sx, b.z - sz) < DEFUSE_RADIUS) defusing = true;
      }
      if (defusing) defuse.current += dt / st.diff.defuseS;
      else defuse.current = Math.max(0, defuse.current - dt * 0.5);

      const shown = Math.round(Math.min(1, defuse.current) * 50) / 50;
      if (shown !== st.defuseProgress) st.setDefuseProgress(shown);

      if (defuse.current >= 1) {
        defuse.current = 0;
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
