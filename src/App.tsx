import Game from "./game/Game";
import Crosshair from "./ui/Crosshair";
import Hud from "./ui/Hud";

export default function App() {
  return (
    <>
      <Game />
      <Crosshair />
      <Hud />
      <div
        style={{
          position: "fixed",
          top: 16,
          left: 16,
          fontSize: 13,
          opacity: 0.7,
          pointerEvents: "none",
          letterSpacing: 1,
          lineHeight: 1.6,
        }}
      >
        CLICK TO LOCK MOUSE · WASD MOVE · SPACE JUMP
        <br />
        MOUSE1 SHOOT (HOLD FOR AUTO) · R RELOAD · ESC RELEASE
      </div>
    </>
  );
}
