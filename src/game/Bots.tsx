import Bot from "./Bot";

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
  return (
    <>
      {HOMES.map((h, i) => (
        <Bot key={i} id={`b${i}`} home={h} />
      ))}
    </>
  );
}
