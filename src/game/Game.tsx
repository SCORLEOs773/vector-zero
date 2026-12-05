import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { PointerLockControls } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import World from "./World";
import Player from "./Player";
import Weapon from "./Weapon";
// import Targets from "./Targets";
import Bots from "./Bots";
import { useSettings } from "./settings";

export default function Game() {
  const sensitivity = useSettings((s) => s.sensitivity);
  return (
    <Canvas shadows camera={{ fov: 75, near: 0.1, far: 200 }}>
      <color attach="background" args={["#0a0e1a"]} />
      <fog attach="fog" args={["#0a0e1a", 25, 90]} />

      <ambientLight intensity={0.7} />
      <directionalLight
        position={[15, 25, 10]}
        intensity={1.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
      />

      <Suspense fallback={null}>
        <Physics gravity={[0, -22, 0]}>
          <World />
          {/* <Targets /> */}
          <Bots />
          <Player />
        </Physics>
      </Suspense>

      <Weapon />
      <PointerLockControls pointerSpeed={sensitivity} />

      <EffectComposer>
        <Bloom
          mipmapBlur
          intensity={1.1}
          luminanceThreshold={0.25}
          luminanceSmoothing={0.2}
        />
      </EffectComposer>
    </Canvas>
  );
}
