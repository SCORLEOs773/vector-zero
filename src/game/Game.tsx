import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { PointerLockControls, Sparkles, Stars } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import World from "./World";
import Player from "./Player";
import Weapon from "./Weapon";
import Bots from "./Bots";
import Sky from "./Sky";
import Skyline from "./Skyline";
import { useSettings } from "./settings";
import MatchTimer from "./MatchTimer";
import SpikeSystem from "./SpikeSystem";
import SiteMarker from "./SiteMarker";
import Origin from "./Origin";
import TouchLook from "./TouchLook";
import ZoneSystem from "./ZoneSystem";
import Explosion from "./Explosion";

export default function Game() {
  const sensitivity = useSettings((s) => s.sensitivity);
  const locked = useSettings((s) => s.locked);

  return (
    <Canvas
      shadows="percentage"
      // Only run the game loop while the mouse is locked, so the menu really pauses everything
      frameloop={locked ? "always" : "demand"}
      camera={{ fov: 75, near: 0.1, far: 500, position: [0, 3.7, 42] }}
    >
      <color attach="background" args={["#0a0e1a"]} />
      <fog attach="fog" args={["#1a1040", 60, 230]} />

      <Sky />
      <Stars
        radius={250}
        depth={40}
        count={2500}
        factor={6}
        saturation={0}
        fade
        speed={0.6}
      />
      <Skyline />

      <ambientLight intensity={0.45} />
      <hemisphereLight args={["#7a5cff", "#0a0e1a", 0.5]} />
      <directionalLight
        position={[30, 50, 20]}
        intensity={1.3}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={55}
        shadow-camera-bottom={-55}
      />
      {/* pink rim light from the opposite side for that two-tone look */}
      <directionalLight
        position={[-30, 15, -25]}
        intensity={0.6}
        color="#ff2fd6"
      />

      {/* floating particles */}
      <Sparkles
        count={250}
        scale={[100, 18, 100]}
        position={[0, 9, 0]}
        size={5}
        speed={0.35}
        color="#00f0ff"
      />
      <Sparkles
        count={150}
        scale={[100, 18, 100]}
        position={[0, 9, 0]}
        size={6}
        speed={0.25}
        color="#ff2fd6"
      />
      <MatchTimer />
      <SpikeSystem />
      <TouchLook />
      <SiteMarker />
      <ZoneSystem />
      <Explosion />
      <Origin />
      <Suspense fallback={null}>
        <Physics gravity={[0, -22, 0]}>
          <World />
          <Bots />
          <Player />
        </Physics>
      </Suspense>

      <Weapon />

      {/* The selector matches nothing on purpose, so clicking the page can never lock the mouse.
          Only the PLAY / RESUME button does that. */}
      <PointerLockControls
        pointerSpeed={sensitivity}
        selector="#never-lock-on-click"
      />

      <EffectComposer>
        <Bloom
          mipmapBlur
          intensity={1.1}
          luminanceThreshold={0.25}
          luminanceSmoothing={0.2}
        />
        <Vignette eskil={false} offset={0.2} darkness={0.7} />
      </EffectComposer>
    </Canvas>
  );
}
