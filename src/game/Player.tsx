import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CapsuleCollider, RigidBody, useRapier } from "@react-three/rapier";
import type { RapierRigidBody } from "@react-three/rapier";
import { Vector3 } from "three";
import { useKeys } from "./useKeys";
import { playStep, playJump } from "../audio/audio";

const SPEED = 7;
const JUMP_SPEED = 8;
const EYE_HEIGHT = 0.7;
const GROUND_CHECK_DIST = 1.05;
const STEP_INTERVAL = 0.36;

const forward = new Vector3();
const right = new Vector3();
const direction = new Vector3();

export default function Player() {
  const body = useRef<RapierRigidBody>(null);
  const keys = useKeys();
  const camera = useThree((s) => s.camera);
  const { world, rapier } = useRapier();
  const stepTimer = useRef(0);

  useFrame((_, dt) => {
    const b = body.current;
    if (!b) return;
    const k = keys.current;

    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    right.crossVectors(forward, camera.up).normalize();

    direction.set(0, 0, 0);
    if (k.KeyW) direction.add(forward);
    if (k.KeyS) direction.sub(forward);
    if (k.KeyD) direction.add(right);
    if (k.KeyA) direction.sub(right);
    direction.normalize().multiplyScalar(SPEED);

    const t = b.translation();

    const ray = new rapier.Ray(
      { x: t.x, y: t.y, z: t.z },
      { x: 0, y: -1, z: 0 },
    );
    const grounded =
      world.castRay(
        ray,
        GROUND_CHECK_DIST,
        true,
        undefined,
        undefined,
        undefined,
        b,
      ) !== null;

    let vy = b.linvel().y;
    if (k.Space && grounded && vy <= 0.1) {
      vy = JUMP_SPEED;
      playJump();
    }

    // Footsteps
    const moving = direction.lengthSq() > 0;
    if (grounded && moving && document.pointerLockElement) {
      stepTimer.current -= dt;
      if (stepTimer.current <= 0) {
        playStep();
        stepTimer.current = STEP_INTERVAL;
      }
    } else if (!moving) {
      stepTimer.current = 0;
    }

    b.setLinvel({ x: direction.x, y: vy, z: direction.z }, true);

    camera.position.set(t.x, t.y + EYE_HEIGHT, t.z);
  });

  return (
    <RigidBody
      ref={body}
      position={[0, 3, 8]}
      enabledRotations={[false, false, false]}
      colliders={false}
      linearDamping={0.5}
    >
      <CapsuleCollider args={[0.5, 0.4]} friction={0} />
    </RigidBody>
  );
}
