import Bot from "./Bot";
import { useGame, BOT_COUNT_SPIKE } from "./store";

const HOMES: [number, number, number][] = [
  [-34, 0, -34], // site A
  [34, 0, -34], // site B
  [0, 0, -30],
  [-26, 0, 0],
  [26, 0, 0],
  [-40, 0, 10],
  [40, 0, 10],
  [6, 0, -6],
];

export default function Bots() {
  const mode = useGame((s) => s.mode);
  // Spike Rush uses the first 5 spots (both sites, mid, and both lanes)
  const homes = mode === "spike" ? HOMES.slice(0, BOT_COUNT_SPIKE) : HOMES;

  return (
    <>
      {homes.map((h, i) => (
        <Bot key={i} id={`b${i}`} home={h} />
      ))}
    </>
  );
}
