import Game from "./game/Game";
import Crosshair from "./ui/Crosshair";

export default function App() {
  return (
    <>
      <Game />
      <Crosshair />
      <div
        style={{
          position: "fixed",
          top: 16,
          left: 16,
          fontSize: 13,
          opacity: 0.7,
          pointerEvents: "none",
          letterSpacing: 1,
        }}
      >
        CLICK TO LOCK MOUSE · WASD MOVE · SPACE JUMP · ESC RELEASE
      </div>
    </>
  );
}
