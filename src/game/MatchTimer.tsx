import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame } from "./store";
import { isPlaying } from "./play";

// Counts down only while actually playing (mouse locked, or touch play)
export default function MatchTimer() {
  const acc = useRef(0);
  const lastKey = useRef("");

  useFrame((_, dt) => {
    if (!isPlaying()) return;
    const st = useGame.getState();
    if (st.matchOver) return;

    const key = `${st.matchId}-${st.phase}`;
    if (key !== lastKey.current) {
      lastKey.current = key;
      acc.current = 0;
    }

    acc.current += Math.min(dt, 0.1);
    if (acc.current >= 1) {
      acc.current -= 1;
      const next = st.timeLeft - 1;
      st.setTimeLeft(next);
      if (next <= 0) {
        if (st.mode === "spike") st.advancePhase();
        else st.endMatch();
      }
    }
  });

  return null;
}
