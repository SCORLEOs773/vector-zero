import { useEffect } from "react";
import Game from "./game/Game";
import Crosshair from "./ui/Crosshair";
import Hud from "./ui/Hud";
import Menu from "./ui/Menu";
import Results from "./ui/Results";
import { useSettings } from "./game/settings";
import { setVolumes } from "./audio/audio";

export default function App() {
  const { master, sfx, music, locked } = useSettings();

  // Track whether the mouse is locked (playing) or not (menu/paused)
  useEffect(() => {
    const onChange = () =>
      useSettings.getState().set({ locked: !!document.pointerLockElement });
    document.addEventListener("pointerlockchange", onChange);
    return () => document.removeEventListener("pointerlockchange", onChange);
  }, []);

  // Keep audio volumes in sync; music gets quieter while paused
  useEffect(() => {
    setVolumes({ master, sfx, music, duck: !locked });
  }, [master, sfx, music, locked]);

  return (
    <>
      <Game />
      <Crosshair />
      <Hud />
      <Menu />
      <Results />
    </>
  );
}
