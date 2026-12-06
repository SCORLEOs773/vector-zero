import { useEffect } from "react";
import { useGame, LEVELS } from "../game/store";

// Screen-space part of the detonation: white flash, screen shake and the banner
export default function BoomOverlay() {
  const boomAt = useGame((s) => s.boomAt);
  const atkWins = useGame((s) => s.atkWins);

  useEffect(() => {
    if (!boomAt) return;
    const canvas = document.querySelector("canvas");
    canvas?.classList.add("shake");
    const timer = window.setTimeout(
      () => canvas?.classList.remove("shake"),
      900,
    );
    return () => {
      window.clearTimeout(timer);
      canvas?.classList.remove("shake");
    };
  }, [boomAt]);

  if (!boomAt) return null;

  return (
    <>
      <div key={`flash-${boomAt}`} className="boom-flash" />
      <div key={`banner-${boomAt}`} className="boom-banner">
        <div className="boom-title">SPIKE DETONATED</div>
        <div className="boom-sub">SECTOR CLEARED</div>
        <div className="boom-sub2">
          {atkWins >= LEVELS
            ? "ZERO POINT REACHED"
            : "DESCENDING DEEPER INTO THE GRID..."}
        </div>
      </div>
    </>
  );
}
