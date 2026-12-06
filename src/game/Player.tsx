import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CapsuleCollider, RigidBody, useRapier } from "@react-three/rapier";
import type { RapierRigidBody } from "@react-three/rapier";
import { Vector3 } from "three";
import { useKeys } from "./useKeys";
import { useGame, DASH_CD_MS } from "./store";
import { playerPos, input, SPAWN_POINTS } from "./shared";
import { isPlaying, play, touch } from "./play";
import { playStep, playJump, playDash } from "../audio/audio";

const SPEED = 7;
const ADS_SPEED = 0.7;
const JUMP_SPEED = 8;
const EYE_HEIGHT = 0.7;
const GROUND_CHECK_DIST = 1.05;
const STEP_INTERVAL = 0.36;
const DASH_SPEED = 26;
const DASH_TIME = 0.16;

const forward = new Vector3();
const right = new Vector3();
const direction = new Vector3();
const dashDir = new Vector3();

export default function Player() {
  const body = useRef<RapierRigidBody>(null);
  const keys = useKeys();
  const camera = useThree((s) => s.camera);
  const { world, rapier } = useRapier();
  const stepTimer = useRef(0);
  const lastRespawn = useRef(0);
  const dashT = useRef(0);
  const prevShift = useRef(false);

  useFrame((_, dt) => {
    const b = body.current;
    if (!b) return;
    const k = keys.current;
    const game = useGame.getState();

    const frozen =
      game.mode === "spike" &&
      (game.phase === "freeze" || game.phase === "roundEnd");

    // Respawn: teleport to a random spawn point
    if (game.respawnCount !== lastRespawn.current) {
      lastRespawn.current = game.respawnCount;
      const s = SPAWN_POINTS[Math.floor(Math.random() * SPAWN_POINTS.length)];
      b.setTranslation({ x: s[0], y: s[1], z: s[2] }, true);
      b.setLinvel({ x: 0, y: 0, z: 0 }, true);
      dashT.current = 0;
    }

    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    right.crossVectors(forward, camera.up).normalize();

    direction.set(0, 0, 0);
    if (!game.dead && !frozen) {
      if (k.KeyW) direction.add(forward);
      if (k.KeyS) direction.sub(forward);
      if (k.KeyD) direction.add(right);
      if (k.KeyA) direction.sub(right);
      if (play.touch) {
        // joystick: up on the stick = forward
        direction.addScaledVector(forward, -touch.moveY);
        direction.addScaledVector(right, touch.moveX);
      }
    }
    const len = direction.length();
    if (len > 1) direction.divideScalar(len);
    direction.multiplyScalar(SPEED * (input.ads ? ADS_SPEED : 1));

    // Dash: Shift, or double-tap on the fire button
    const shift = !!k.ShiftLeft;
    const wantsDash = (shift && !prevShift.current) || touch.dash;
    touch.dash = false;
    prevShift.current = shift;
    if (
      wantsDash &&
      !game.dead &&
      !frozen &&
      !game.matchOver &&
      isPlaying() &&
      performance.now() >= game.dashReadyAt
    ) {
      dashT.current = DASH_TIME;
      if (direction.lengthSq() > 0) dashDir.copy(direction).normalize();
      else dashDir.copy(forward);
      useGame.setState({ dashReadyAt: performance.now() + DASH_CD_MS });
      playDash();
    }

    const t = b.translation();
    playerPos.set(t.x, t.y, t.z);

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
    if (
      !game.dead &&
      !frozen &&
      (k.Space || touch.jump) &&
      grounded &&
      vy <= 0.1
    ) {
      vy = JUMP_SPEED;
      playJump();
    }

    const moving = direction.lengthSq() > 0;
    if (grounded && moving && dashT.current <= 0 && isPlaying()) {
      stepTimer.current -= dt;
      if (stepTimer.current <= 0) {
        playStep();
        stepTimer.current = STEP_INTERVAL;
      }
    } else if (!moving) {
      stepTimer.current = 0;
    }

    if (dashT.current > 0) {
      dashT.current -= dt;
      b.setLinvel(
        { x: dashDir.x * DASH_SPEED, y: vy, z: dashDir.z * DASH_SPEED },
        true,
      );
    } else {
      b.setLinvel({ x: direction.x, y: vy, z: direction.z }, true);
    }

    camera.position.set(t.x, t.y + EYE_HEIGHT, t.z);
  });

  return (
    <RigidBody
      ref={body}
      position={[0, 3, 42]}
      enabledRotations={[false, false, false]}
      colliders={false}
      linearDamping={0.5}
    >
      <CapsuleCollider args={[0.5, 0.4]} friction={0} />
    </RigidBody>
  );
}
