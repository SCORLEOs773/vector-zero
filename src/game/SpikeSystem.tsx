import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Mesh } from "three";
import { useGame, PLANT_S, DEFUSE_S, SPIKE_FUSE_S } from "./store";
import type { Site } from "./store";
import { playerPos, botPositions } from "./shared";
import { SITES } from "./World";
import { useKeys } from "./useKeys";
import { playBeep } from "../audio/audio";

const SITE_RADIUS = 6.4;
const DEFUSE_RADIUS = 2.5;

export default function SpikeSystem() {
  const keys = useKeys();
  const plantedSite = useGame((s) => s.plantedSite);
  const site = SITES.find((s) => s.name === plantedSite);

  const core = useRef<Mesh>(null);
  const plant = useRef(0);
  const defuse = useRef(0);
  const beepT = useRef(0);
  const pulse = useRef(0);

  useFrame((_, rawDt) => {
    const st = useGame.getState();
    if (st.mode !== "spike" || st.matchOver) return;
    if (!document.pointerLockElement) return;
    const dt = Math.min(rawDt, 0.1);

    // Which site ring is the player standing in?
    let here: Site | null = null;
    for (const s of SITES) {
      if (
        Math.hypot(playerPos.x - s.pos[0], playerPos.z - s.pos[2]) < SITE_RADIUS
      ) {
        here = s.name as Site;
      }
    }
    const hint = st.phase === "live" && !st.dead ? here : null;
    if (hint !== st.siteHint) st.setSiteHint(hint);

    // Planting: hold E inside a site
    if (st.phase === "live" && !st.dead && here && keys.current.KeyE) {
      plant.current += dt / PLANT_S;
      st.setPlantProgress(Math.min(1, plant.current));
      if (plant.current >= 1) {
        plant.current = 0;
        st.plantSpike(here);
      }
    } else if (plant.current > 0) {
      plant.current = 0;
      st.setPlantProgress(0);
    }

    // After the plant: bots defuse, the spike beeps faster and faster
    if (st.phase === "planted") {
      const spike = SITES.find((s) => s.name === st.plantedSite);
      if (spike) {
        let defusing = false;
        for (const [, b] of botPositions) {
          if (
            Math.hypot(b.x - spike.pos[0], b.z - spike.pos[2]) < DEFUSE_RADIUS
          )
            defusing = true;
        }
        if (defusing) defuse.current += dt / DEFUSE_S;
        else defuse.current = Math.max(0, defuse.current - dt * 0.5);

        const shown = Math.round(Math.min(1, defuse.current) * 50) / 50;
        if (shown !== st.defuseProgress) st.setDefuseProgress(shown);

        if (defuse.current >= 1) {
          defuse.current = 0;
          st.endRound("defenders", "SPIKE DEFUSED");
          return;
        }
      }

      const urgency = 1 - st.timeLeft / SPIKE_FUSE_S;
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

  if (!site) return null;

  return (
    <group position={[site.pos[0], 0, site.pos[2]]} userData={{ noHit: true }}>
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
