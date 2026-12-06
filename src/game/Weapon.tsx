import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Raycaster, Vector2 } from "three";
import type {
  Group,
  Mesh,
  Object3D,
  PerspectiveCamera,
  PointLight,
} from "three";
import { useGame } from "./store";
import { input } from "./shared";
import { playShot, playHit } from "../audio/audio";
import { play, touch, isPlaying } from "./play";

const FIRE_INTERVAL = 0.11; // seconds between shots (full auto)
const BODY_DAMAGE = 25;
const HEAD_DAMAGE = 100;
const IMPACT_COUNT = 12;
const IMPACT_LIFE = 0.25;

const FOV_HIP = 75;
const FOV_ADS = 56; // a small zoom, not a sniper scope
const SPREAD_HIP = 0.03; // random bullet spread when firing from the hip
const SPREAD_ADS = 0.004;

// Walk up the parents of an object looking for a userData key
function findTag(obj: Object3D | null, key: string) {
  let o: Object3D | null = obj;
  while (o) {
    if (o.userData[key] !== undefined) return o.userData[key];
    o = o.parent;
  }
  return undefined;
}

export default function Weapon() {
  const { camera, scene } = useThree();
  const raycaster = useMemo(() => {
    const r = new Raycaster();
    r.far = 120;
    return r;
  }, []);
  const aimPoint = useMemo(() => new Vector2(), []);

  const root = useRef<Group>(null);
  const gun = useRef<Group>(null);
  const flash = useRef<Mesh>(null);
  const flashLight = useRef<PointLight>(null);
  const impacts = useRef<(Mesh | null)[]>([]);
  const impactLife = useRef<number[]>(new Array(IMPACT_COUNT).fill(0));
  const nextImpact = useRef(0);

  const firing = useRef(false);
  const cooldown = useRef(0);
  const recoil = useRef(0);
  const flashTime = useRef(0);
  const aim = useRef(0); // 0 = hip, 1 = fully aimed

  useEffect(() => {
    const down = (e: MouseEvent) => {
      if (play.touch || !document.pointerLockElement) return;
      if (e.button === 0) firing.current = true;
      if (e.button === 2) input.ads = true;
    };
    const up = (e: MouseEvent) => {
      if (e.button === 0) firing.current = false;
      if (e.button === 2) input.ads = false;
    };
    const key = (e: KeyboardEvent) => {
      if (e.code === "KeyR") useGame.getState().reload();
    };
    const noMenu = (e: Event) => e.preventDefault(); // no browser right-click menu
    const lockChange = () => {
      if (!document.pointerLockElement && !play.touch) {
        firing.current = false;
        input.ads = false;
      }
    };
    window.addEventListener("mousedown", down);
    window.addEventListener("mouseup", up);
    window.addEventListener("keydown", key);
    window.addEventListener("contextmenu", noMenu);
    document.addEventListener("pointerlockchange", lockChange);
    return () => {
      window.removeEventListener("mousedown", down);
      window.removeEventListener("mouseup", up);
      window.removeEventListener("keydown", key);
      window.removeEventListener("contextmenu", noMenu);
      document.removeEventListener("pointerlockchange", lockChange);
    };
  }, []);

  const fire = () => {
    if (!useGame.getState().tryShoot()) return;
    playShot();

    recoil.current = 1;
    flashTime.current = 0.05;

    // Hip fire is a little inaccurate, aimed fire is nearly perfect
    const spread = SPREAD_HIP + (SPREAD_ADS - SPREAD_HIP) * aim.current;
    aimPoint.set(
      (Math.random() - 0.5) * 2 * spread,
      (Math.random() - 0.5) * 2 * spread,
    );

    camera.updateMatrixWorld();
    raycaster.setFromCamera(aimPoint, camera);
    const hits = raycaster.intersectObjects(scene.children, true);
    const hit = hits.find(
      (h) => (h.object as Mesh).isMesh && findTag(h.object, "noHit") !== true,
    );
    if (!hit) return;

    // Impact spark
    const i = nextImpact.current;
    nextImpact.current = (i + 1) % IMPACT_COUNT;
    const spark = impacts.current[i];
    if (spark) {
      spark.position.copy(hit.point);
      spark.visible = true;
      spark.scale.setScalar(1);
      impactLife.current[i] = IMPACT_LIFE;
    }

    // Damage
    const targetId = findTag(hit.object, "targetId");
    if (targetId !== undefined) {
      const isHead = findTag(hit.object, "part") === "head";
      useGame
        .getState()
        .damageTarget(targetId, isHead ? HEAD_DAMAGE : BODY_DAMAGE, isHead);
      playHit(useGame.getState().hitWasKill, isHead);
    }
  };

  useFrame((_, dt) => {
    const r = root.current;
    const g = gun.current;
    if (!r || !g) return;

    // Smooth zoom
    aim.current += ((input.ads ? 1 : 0) - aim.current) * Math.min(1, dt * 14);
    const cam = camera as PerspectiveCamera;
    const fov = FOV_HIP + (FOV_ADS - FOV_HIP) * aim.current;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    r.position.copy(camera.position);
    r.quaternion.copy(camera.quaternion);

    cooldown.current -= dt;
        if (
          (firing.current || touch.fire) &&
          isPlaying() &&
          cooldown.current <= 0
        ) {
          fire();
          cooldown.current = FIRE_INTERVAL;
        }

    // Recoil animation, with the gun sliding toward the center when aiming
    const a = aim.current;
    recoil.current = Math.max(0, recoil.current - dt * 9);
    g.position.set(
      0.28 - 0.2 * a,
      -0.24 + 0.06 * a,
      -0.55 + recoil.current * 0.09 * (1 - 0.4 * a),
    );
    g.rotation.x = recoil.current * 0.1 * (1 - 0.4 * a);

    // Muzzle flash
    flashTime.current = Math.max(0, flashTime.current - dt);
    const on = flashTime.current > 0;
    if (flash.current) {
      flash.current.visible = on;
      flash.current.scale.setScalar(0.7 + Math.random() * 0.6);
    }
    if (flashLight.current) flashLight.current.intensity = on ? 8 : 0;

    // Impact sparks fade out
    for (let i = 0; i < IMPACT_COUNT; i++) {
      const life = impactLife.current[i];
      const m = impacts.current[i];
      if (!m || life <= 0) continue;
      impactLife.current[i] = life - dt;
      if (impactLife.current[i] <= 0) m.visible = false;
      else m.scale.setScalar(impactLife.current[i] / IMPACT_LIFE);
    }
  });

  return (
    <>
      <group ref={root} userData={{ noHit: true }}>
        <group ref={gun}>
          <mesh>
            <boxGeometry args={[0.07, 0.11, 0.42]} />
            <meshStandardMaterial
              color="#1a2140"
              metalness={0.6}
              roughness={0.35}
            />
          </mesh>
          <mesh position={[0, 0.015, -0.3]}>
            <boxGeometry args={[0.035, 0.035, 0.25]} />
            <meshStandardMaterial
              color="#0d1224"
              metalness={0.8}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0, -0.1, 0.1]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[0.055, 0.14, 0.07]} />
            <meshStandardMaterial color="#0d1224" />
          </mesh>
          <mesh position={[0.036, 0.01, -0.02]}>
            <boxGeometry args={[0.004, 0.02, 0.3]} />
            <meshBasicMaterial color="#00f0ff" toneMapped={false} />
          </mesh>
          <mesh ref={flash} position={[0, 0.015, -0.46]} visible={false}>
            <sphereGeometry args={[0.07, 8, 8]} />
            <meshBasicMaterial color="#aaf8ff" toneMapped={false} />
          </mesh>
          <pointLight
            ref={flashLight}
            position={[0, 0.015, -0.5]}
            color="#00f0ff"
            intensity={0}
            distance={8}
          />
        </group>
      </group>

      {Array.from({ length: IMPACT_COUNT }).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            impacts.current[i] = el;
          }}
          visible={false}
          userData={{ noHit: true }}
        >
          <sphereGeometry args={[0.07, 6, 6]} />
          <meshBasicMaterial color="#00f0ff" toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}
