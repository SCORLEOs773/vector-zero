import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGame, ZONE_RADIUS, ZONE_RATE, ZONE_MOVE_S } from "./store";
import type { ZoneStatus } from "./store";
import { playerPos, botPositions, pickZone } from "./shared";
import { isPlaying, updateNav } from "./play";
import { playBeep } from "../audio/audio";

// Hot Zones: scoring, bot contesting and relocation
export default function ZoneSystem() {
  const camera = useThree((s) => s.camera);
  const carry = useRef(0);
  const moveT = useRef(0);
  const lastMatch = useRef(-1);

  useFrame((_, rawDt) => {
    const st = useGame.getState();
    if (st.mode !== "hotzone" || st.matchOver || !st.site) return;
    if (!isPlaying()) return;
    const dt = Math.min(rawDt, 0.1);

    if (st.matchId !== lastMatch.current) {
      lastMatch.current = st.matchId;
      carry.current = 0;
      moveT.current = 0;
    }

    // Countdown to the next relocation
    moveT.current += dt;
    const left = Math.max(0, Math.ceil(ZONE_MOVE_S - moveT.current));
    if (left !== st.zoneLeft) useGame.setState({ zoneLeft: left });
    if (moveT.current >= ZONE_MOVE_S) {
      moveT.current = 0;
      useGame.setState((s) => ({
        site: pickZone(s.site),
        zoneN: s.zoneN + 1,
        zoneLeft: ZONE_MOVE_S,
        zoneStatus: "away" as ZoneStatus,
      }));
      playBeep(true);
      return;
    }

    const sx = st.site.x;
    const sz = st.site.z;
    updateNav(camera, sx, sz);

    const inside =
      !st.dead && Math.hypot(playerPos.x - sx, playerPos.z - sz) < ZONE_RADIUS;
    let botsInside = 0;
    for (const [, b] of botPositions) {
      if (Math.hypot(b.x - sx, b.z - sz) < ZONE_RADIUS) botsInside++;
    }

    const status: ZoneStatus = !inside
      ? "away"
      : botsInside > 0
        ? "contested"
        : "holding";
    if (status !== st.zoneStatus) useGame.setState({ zoneStatus: status });

    // Points only tick up while you hold the zone alone
    if (status === "holding") {
      carry.current += ZONE_RATE * dt;
      if (carry.current >= 1) {
        const n = Math.floor(carry.current);
        carry.current -= n;
        st.addZoneScore(n);
      }
    }
  });

  return null;
}
