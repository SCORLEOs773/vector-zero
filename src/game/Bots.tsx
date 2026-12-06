import { useEffect, useMemo } from "react";
import Bot from "./Bot";
import { useGame } from "./store";
import { homesAround, setMaxEngaged } from "./shared";

const DM_HOMES: [number, number, number][] = [
  [-34, 0, -34],
  [34, 0, -34],
  [0, 0, -30],
  [-26, 0, 0],
  [26, 0, 0],
  [-40, 0, 10],
  [40, 0, 10],
  [6, 0, -6],
];

export default function Bots() {
  const mode = useGame((s) => s.mode);
  const site = useGame((s) => s.site);
  const matchId = useGame((s) => s.matchId);
  const diff = useGame((s) => s.diff);

  // Spike Rush: the defenders guard the random zone, and there are more of them each sector
  const homes = useMemo(
    () => (mode === "spike" && site ? homesAround(site, diff.bots) : DM_HOMES),
    [mode, site, diff.bots],
  );

  useEffect(() => {
    setMaxEngaged(diff.maxEngaged);
  }, [diff]);

  return (
    <>
      {homes.map((h, i) => (
        <Bot key={`${matchId}-${i}`} id={`b${i}`} home={h} />
      ))}
    </>
  );
}
