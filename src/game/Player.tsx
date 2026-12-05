import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CapsuleCollider, RigidBody } from "@react-three/rapier";
import type { RapierRigidBody } from "@react-three/rapier";
import { Vector3 } from "three";
import { useKeys } from "./useKeys";

const SPEED = 7;
const JUMP_SPEED = 8;
const EYE_HEIGHT = 0.7;

// Reused every frame so we don't create garbage
const forward = new Vector3();
const right = new Vector3();
const direction = new Vector3();

export default function Player() {
  const body = useRef<RapierRigidBody>(null);
  const keys = useKeys();
  const camera = useThree((s) => s.camera);

  useFrame(() => {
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

    const vel = b.linvel();
    let vy = vel.y;
    if (k.Space && Math.abs(vy) < 0.05) vy = JUMP_SPEED;

    b.setLinvel({ x: direction.x, y: vy, z: direction.z }, true);

    const t = b.translation();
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
