import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group, Mesh } from "three";
import { useGame, TARGET_HP } from "./store";
import { playerPos, hasLineOfSight, pushOutOfBlocks } from "./shared";
import { playEnemyShot } from "../audio/audio";

const WALK = 2.5;
const CHASE = 4;
const STRAFE = 2.2;
const SIGHT = 40;
const KEEP_DIST = 9;
const REACTION = 0.45; // seconds before a bot starts shooting after spotting you
const FIRE_EVERY = 0.8;
const DAMAGE = 10;
const BOT_EYE = 1.6;
const PLAYER_EYE = 0.7; // player's eye is this far above the capsule center
const LIMIT = 28.4;

type Props = { id: string; home: [number, number, number] };

function randomWaypoint(): [number, number] {
  return [(Math.random() - 0.5) * 48, (Math.random() - 0.5) * 48];
}

export default function Bot({ id, home }: Props) {
  const hp = useGame((s) => s.targetHp[id] ?? TARGET_HP);
  const alive = hp > 0;
  const glow = 0.25 + 0.75 * (hp / TARGET_HP);

  const group = useRef<Group>(null);
  const flash = useRef<Mesh>(null);
  const init = useRef(false);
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

    if (!init.current) {
      init.current = true;
      g.position.set(home[0], 0, home[2]);
    }

    if (curHp <= 0) {
      wasDead.current = true;
      return;
    }
    if (wasDead.current) {
      // Just respawned
      wasDead.current = false;
      g.position.set(home[0], 0, home[2]);
      lastHp.current = TARGET_HP;
      alert.current = 0;
      seen.current = 0;
      cooldown.current = 1;
    }

    // Got shot? Become alert.
    if (curHp < lastHp.current) alert.current = 5;
    lastHp.current = curHp;
    alert.current = Math.max(0, alert.current - dt);

    const p = g.position;
    const dx = playerPos.x - p.x;
    const dz = playerPos.z - p.z;
    const dist = Math.max(0.001, Math.hypot(dx, dz));

    const move = (mx: number, mz: number, speed: number) => {
      p.x += mx * speed * dt;
      p.z += mz * speed * dt;
      pushOutOfBlocks(p, 0.5);
      p.x = Math.max(-LIMIT, Math.min(LIMIT, p.x));
      p.z = Math.max(-LIMIT, Math.min(LIMIT, p.z));
    };

    // Can this bot see the player?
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
        // Strafe sideways, flipping direction now and then
        strafeT.current -= dt;
        if (strafeT.current <= 0) {
          strafeDir.current = Math.random() < 0.5 ? -1 : 1;
          strafeT.current = 1 + Math.random() * 1.5;
        }
        move(nz * strafeDir.current, -nx * strafeDir.current, STRAFE);
      }

      // Shooting
      cooldown.current -= dt;
      if (seen.current >= REACTION && cooldown.current <= 0) {
        cooldown.current = FIRE_EVERY * (0.8 + Math.random() * 0.4);
        flashT.current = 0.06;
        playEnemyShot(dist);
        const chance = Math.max(0.15, 0.7 - dist * 0.014);
        if (Math.random() < chance) st.damagePlayer(DAMAGE);
      }
    } else if (alert.current > 0 && !st.dead) {
      // Hunt toward the player's last known direction
      seen.current = 0;
      g.rotation.y = Math.atan2(dx, dz);
      move(dx / dist, dz / dist, CHASE);
    } else {
      // Patrol
      seen.current = 0;
      wpT.current -= dt;
      const wx = wp.current[0] - p.x;
      const wz = wp.current[1] - p.z;
      const wd = Math.hypot(wx, wz);
      if (wd < 1 || wpT.current <= 0) {
        wp.current = randomWaypoint();
        wpT.current = 6;
      } else {
        g.rotation.y = Math.atan2(wx, wz);
        move(wx / wd, wz / wd, WALK);
      }
    }

    // Muzzle flash
    flashT.current = Math.max(0, flashT.current - dt);
    if (flash.current) flash.current.visible = flashT.current > 0;
  });

  return (
    // Forward direction of the bot is local +Z
    <group ref={group} userData={{ targetId: id }}>
      {alive && (
        <>
          {/* body */}
          <mesh position={[0, 0.8, 0]} castShadow>
            <boxGeometry args={[0.9, 1.6, 0.5]} />
            <meshStandardMaterial
              color="#2a0f3a"
              emissive="#ff2fd6"
              emissiveIntensity={glow}
            />
          </mesh>
          {/* head */}
          <mesh position={[0, 1.95, 0]} userData={{ part: "head" }} castShadow>
            <sphereGeometry args={[0.3, 16, 16]} />
            <meshStandardMaterial
              color="#2a0f3a"
              emissive="#ff8ae9"
              emissiveIntensity={glow}
            />
            {/* visor (counts as head) */}
            <mesh position={[0, 0.03, 0.26]}>
              <boxGeometry args={[0.36, 0.08, 0.06]} />
              <meshBasicMaterial color="#ffe14d" toneMapped={false} />
            </mesh>
          </mesh>
          {/* gun */}
          <mesh position={[0.35, 1.1, 0.4]}>
            <boxGeometry args={[0.08, 0.1, 0.55]} />
            <meshStandardMaterial color="#0d1224" />
          </mesh>
          {/* muzzle flash */}
          <mesh
            ref={flash}
            position={[0.35, 1.1, 0.8]}
            visible={false}
            userData={{ noHit: true }}
          >
            <sphereGeometry args={[0.12, 8, 8]} />
            <meshBasicMaterial color="#ffb0f0" toneMapped={false} />
          </mesh>
        </>
      )}
    </group>
  );
}
