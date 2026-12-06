import { useEffect, useMemo } from "react";
import Bot from "./Bot";
import { useGame, slotsTotal, HZ_BOTS } from "./store";
import { homesAround, pickSite, setMaxEngaged } from "./shared";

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

  // The hot zone moves around, so its bots must NOT be re-placed every time it does
  const siteKey = mode === "spike" ? site : null;

  const homes = useMemo(() => {
    if (mode === "spike" && siteKey) {
      // About 60% of the starting defenders guard the node, the rest are spread randomly.
      // The extra slots start empty and fill up after the plant.
      const guard = Math.ceil(diff.bots * 0.6);
      const guards = homesAround(siteKey, guard);
      const roamers = Array.from({ length: slotsTotal(diff) - guard }, () => {
        const r = pickSite();
        return [r.x, 0, r.z] as [number, number, number];
      });
      return [...guards, ...roamers];
    }
    if (mode === "hotzone") {
      return Array.from({ length: HZ_BOTS }, () => {
        const r = pickSite();
        return [r.x, 0, r.z] as [number, number, number];
      });
    }
    return DM_HOMES;
  }, [mode, siteKey, diff, matchId]);

  useEffect(() => {
    setMaxEngaged(diff.maxEngaged);
  }, [diff]);

  return (
    <>
      {homes.map((h, i) => (
        <Bot key={`${matchId}-${i}`} id={`b${i}`} index={i} home={h} />
      ))}
    </>
  );
}
