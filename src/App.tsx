import { useEffect } from "react";
import Game from "./game/Game";
import Crosshair from "./ui/Crosshair";
import Hud from "./ui/Hud";
import Menu from "./ui/Menu";
import Results from "./ui/Results";
import Lore from "./ui/Lore";
import TouchControls from "./ui/TouchControls";
import { useSettings } from "./game/settings";
import { play, stopPlaying } from "./game/play";
import { setVolumes } from "./audio/audio";
import BoomOverlay from "./ui/BoomOverlay";

export default function App() {
  const { master, sfx, music, locked } = useSettings();

  useEffect(() => {
    // Desktop: locked = pointer lock. Phone: locked = touch play.
    const onChange = () =>
      useSettings
        .getState()
        .set({ locked: !!document.pointerLockElement || play.touch });
    // Phone: pause if the app goes to the background
    const onVis = () => {
      if (document.hidden && play.touch) stopPlaying();
    };
    document.addEventListener("pointerlockchange", onChange);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("pointerlockchange", onChange);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  useEffect(() => {
    setVolumes({ master, sfx, music, duck: !locked });
  }, [master, sfx, music, locked]);

  return (
    <>
      <Game />
      <Crosshair />
      <Hud />
      <BoomOverlay />
      <TouchControls />
      <Menu />
      <Results />
      <Lore />
      <div className="rotate-hint">ROTATE YOUR DEVICE TO LANDSCAPE</div>
    </>
  );
}
