import Target from "./Target";

const POSITIONS: [number, number, number][] = [
  [-10, 0, -20],
  [0, 0, -22],
  [10, 0, -20],
  [-20, 0, -10],
  [22, 0, -8],
  [18, 0, 5],
  [-5, 0, 20],
];

export default function Targets() {
  return (
    <>
      {POSITIONS.map((p, i) => (
        <Target key={i} id={`t${i}`} position={p} />
      ))}
    </>
  );
}
