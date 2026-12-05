import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame } from "./store";

// Counts down only while the mouse is locked (= actually playing).
// This is the fix for the timer ticking behind the menu on page load.
export default function MatchTimer() {
  const acc = useRef(0);
  const lastKey = useRef("");

  useFrame((_, dt) => {
    if (!document.pointerLockElement) return;
    const st = useGame.getState();
    if (st.matchOver) return;

    // Every new match or phase starts counting from a clean second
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
