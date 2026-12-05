import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group, Mesh } from "three";
import { useGame, TARGET_HP } from "./store";
import { playerPos, hasLineOfSight, pushOutOfBlocks } from "./shared";
import { BLOCKS } from "./World";
import { playEnemyShot } from "../audio/audio";
import Humanoid from "./Humanoid";

const WALK = 2.5;
const CHASE = 4;
const STRAFE = 2.2;
const SIGHT = 50;
const KEEP_DIST = 9;
const REACTION = 0.45; // seconds before a bot starts shooting after spotting you
const FIRE_EVERY = 0.8;
const DAMAGE = 10;
const BOT_EYE = 1.6;
const PLAYER_EYE = 0.7;
const LIMIT = 48.4;

type Props = { id: string; home: [number, number, number] };

// Pick a patrol point that isn't inside cover
function randomWaypoint(): [number, number] {
  for (let i = 0; i < 12; i++) {
    const x = (Math.random() - 0.5) * 88;
    const z = (Math.random() - 0.5) * 88;
    const blocked = BLOCKS.some(
      (b) =>
        Math.abs(x - b.pos[0]) < b.size[0] / 2 + 1.5 &&
        Math.abs(z - b.pos[2]) < b.size[2] / 2 + 1.5,
    );
    if (!blocked) return [x, z];
  }
  return [0, 10];
}

export default function Bot({ id, home }: Props) {
  const hp = useGame((s) => s.targetHp[id] ?? TARGET_HP);
  const alive = hp > 0;
  const glow = 0.25 + 0.75 * (hp / TARGET_HP);

  const group = useRef<Group>(null);
  const flash = useRef<Mesh>(null);
  const walk = useRef(0);
  const wasDead = useRef(false);
  const lastHp = useRef(TARGET_HP);
  const alert = useRef(0);
  const seen = useRef(0);
  const cooldown = useRef(1);
  const flashT = useRef(0);
  const strafeDir = useRef(1);
  const strafeT = useRef(0);
  const wp = useRef<[number, number]>(randomWaypoint());
  const wpT = useRef(0);

  useFrame((_, rawDt) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(rawDt, 0.05);
    const st = useGame.getState();
    const curHp = st.targetHp[id] ?? TARGET_HP;

    if (curHp <= 0) {
      wasDead.current = true;
      return;
    }
    if (wasDead.current) {
      wasDead.current = false;
      g.position.set(home[0], 0, home[2]);
      lastHp.current = TARGET_HP;
      alert.current = 0;
      seen.current = 0;
      cooldown.current = 1;
    }

    walk.current = 0;

    if (curHp < lastHp.current) alert.current = 5;
    lastHp.current = curHp;
    alert.current = Math.max(0, alert.current - dt);

    const p = g.position;
    const dx = playerPos.x - p.x;
    const dz = playerPos.z - p.z;
    const dist = Math.max(0.001, Math.hypot(dx, dz));

    const move = (mx: number, mz: number, speed: number) => {
      walk.current = speed / CHASE;
      p.x += mx * speed * dt;
      p.z += mz * speed * dt;
      pushOutOfBlocks(p, 0.5);
      p.x = Math.max(-LIMIT, Math.min(LIMIT, p.x));
      p.z = Math.max(-LIMIT, Math.min(LIMIT, p.z));
    };

    let canSee = false;
    if (!st.dead && dist < SIGHT) {
      const fx = Math.sin(g.rotation.y);
      const fz = Math.cos(g.rotation.y);
      const dot = (fx * dx + fz * dz) / dist;
      const inView = dist < 8 || alert.current > 0 || dot > 0.2;
      if (inView) {
        canSee = hasLineOfSight(
          p.x,
          BOT_EYE,
          p.z,
          playerPos.x,
          playerPos.y + PLAYER_EYE,
          playerPos.z,
        );
      }
    }

    if (canSee) {
      alert.current = Math.max(alert.current, 2);
      seen.current += dt;
      g.rotation.y = Math.atan2(dx, dz);
      const nx = dx / dist;
      const nz = dz / dist;

      if (dist > KEEP_DIST) {
        move(nx, nz, CHASE);
      } else {
        strafeT.current -= dt;
        if (strafeT.current <= 0) {
          strafeDir.current = Math.random() < 0.5 ? -1 : 1;
          strafeT.current = 1 + Math.random() * 1.5;
        }
        move(nz * strafeDir.current, -nx * strafeDir.current, STRAFE);
      }

      cooldown.current -= dt;
      if (seen.current >= REACTION && cooldown.current <= 0) {
        cooldown.current = FIRE_EVERY * (0.8 + Math.random() * 0.4);
        flashT.current = 0.06;
        playEnemyShot(dist);
        const chance = Math.max(0.15, 0.7 - dist * 0.014);
        if (Math.random() < chance) st.damagePlayer(DAMAGE);
      }
    } else if (alert.current > 0 && !st.dead) {
      seen.current = 0;
      g.rotation.y = Math.atan2(dx, dz);
      move(dx / dist, dz / dist, CHASE);
    } else {
      seen.current = 0;
      wpT.current -= dt;
      const wx = wp.current[0] - p.x;
      const wz = wp.current[1] - p.z;
      const wd = Math.hypot(wx, wz);
      if (wd < 1 || wpT.current <= 0) {
        wp.current = randomWaypoint();
        wpT.current = 8;
      } else {
        g.rotation.y = Math.atan2(wx, wz);
        move(wx / wd, wz / wd, WALK);
      }
    }

    flashT.current = Math.max(0, flashT.current - dt);
    if (flash.current) flash.current.visible = flashT.current > 0;
  });

  return (
    // Forward direction of the bot is local +Z
    <group
      ref={group}
      position={[home[0], 0, home[2]]}
      userData={{ targetId: id }}
    >
      {alive && (
        <>
          <Humanoid walk={walk} glow={glow} />
          {/* muzzle flash */}
          <mesh
            ref={flash}
            position={[0.3, 1.5, 1.2]}
            visible={false}
            userData={{ noHit: true }}
          >
            <sphereGeometry args={[0.14, 8, 8]} />
            <meshBasicMaterial color="#ffb0f0" toneMapped={false} />
          </mesh>
        </>
      )}
    </group>
  );
}
