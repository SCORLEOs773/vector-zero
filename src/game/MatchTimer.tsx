import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame } from "./store";

// Runs inside the Canvas, so it only ticks while the game is actually running
// (the render loop is stopped on the menu). That means pausing pauses the clock.
export default function MatchTimer() {
  const acc = useRef(0);
  const lastMatch = useRef(-1);

  useFrame((_, dt) => {
    const st = useGame.getState();
    if (st.matchOver) return;

    if (st.matchId !== lastMatch.current) {
      lastMatch.current = st.matchId;
      acc.current = 0;
    }

    acc.current += Math.min(dt, 0.1);
    if (acc.current >= 1) {
      acc.current -= 1;
      const next = st.timeLeft - 1;
      st.setTimeLeft(next);
      if (next <= 0) st.endMatch();
    }
  });

  return null;
}
