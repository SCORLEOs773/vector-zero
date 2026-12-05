import Bot from "./Bot";

const HOMES: [number, number, number][] = [
  [-10, 0, -20],
  [0, 0, -22],
  [10, 0, -20],
  [-22, 0, -8],
  [22, 0, -4],
  [24, 0, -14],
];

export default function Bots() {
  return (
    <>
      {HOMES.map((h, i) => (
        <Bot key={i} id={`b${i}`} home={h} />
      ))}
    </>
  );
}
