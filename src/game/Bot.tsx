import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group, Mesh } from "three";
import { useGame, TARGET_HP } from "./store";
import {
  playerPos,
  hasLineOfSight,
  pushOutOfBlocks,
  botPositions,
  tryEngage,
  releaseEngage,
  isEngaged,
} from "./shared";
import { BLOCKS } from "./World";
import { playEnemyShot } from "../audio/audio";
import Humanoid from "./Humanoid";

const WALK = 2.5;
const CHASE = 3.8;
const STRAFE = 2.2;
const SIGHT = 32; // how far a bot can see
const CLOSE = 5; // inside this range they notice you from any direction
const CONE = 0.45; // dot product of the view cone (0.45 is about 63 degrees each side)
const KEEP_DIST = 10;
const NOTICE_BASE = 0.5; // seconds to spot you; farther away takes a bit longer
const LOSE_TIME = 3.5; // seconds without seeing you before giving up the fight
const FIRE_EVERY = 0.85;
const FIRST_SHOT_DELAY = 0.3;
const DAMAGE = 10;
const BOT_EYE = 1.6;
const PLAYER_EYE = 0.7;
const LIMIT = 48.4;
const SEPARATION = 1.4;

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
  const lastMatch = useRef(-1);
  const wasDead = useRef(false);
  const lastHp = useRef(TARGET_HP);
  const alert = useRef(0); // set when shot
  const notice = useRef(0); // builds up while the bot can see you
  const lostT = useRef(0); // time since it last saw you
  const seen = useRef(0); // time spent fighting
  const cooldown = useRef(1);
  const flashT = useRef(0);
  const strafeDir = useRef(1);
  const strafeT = useRef(0);
  const wp = useRef<[number, number]>(randomWaypoint());
  const wpT = useRef(0);
  const lastKnown = useRef({ x: 0, z: 0 });
  const hasLast = useRef(false);

  useFrame((_, rawDt) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(rawDt, 0.05);
    const st = useGame.getState();
    const curHp = st.targetHp[id] ?? TARGET_HP;
    const p = g.position;

    const reset = () => {
      p.set(home[0], 0, home[2]);
      releaseEngage(id);
      lastHp.current = TARGET_HP;
      alert.current = 0;
      notice.current = 0;
      lostT.current = 0;
      seen.current = 0;
      cooldown.current = 1;
      hasLast.current = false;
      wasDead.current = false;
      walk.current = 0;
    };

    // New match: everyone back home
    if (st.matchId !== lastMatch.current) {
      lastMatch.current = st.matchId;
      reset();
    }

    if (curHp <= 0) {
      wasDead.current = true;
      releaseEngage(id);
      botPositions.delete(id);
      return;
    }
    if (wasDead.current) reset();

    botPositions.set(id, p);
    walk.current = 0;

    // Got shot: remember where it came from, and try to join the fight
    if (curHp < lastHp.current) {
      alert.current = 4;
      lastKnown.current = { x: playerPos.x, z: playerPos.z };
      hasLast.current = true;
      tryEngage(id);
    }
    lastHp.current = curHp;
    alert.current = Math.max(0, alert.current - dt);

    const dx = playerPos.x - p.x;
    const dz = playerPos.z - p.z;
    const dist = Math.max(0.001, Math.hypot(dx, dz));

    const move = (mx: number, mz: number, speed: number) => {
      walk.current = speed / CHASE;
      p.x += mx * speed * dt;
      p.z += mz * speed * dt;
      // Don't stack on top of other bots
      for (const [oid, o] of botPositions) {
        if (oid === id) continue;
        const ox = p.x - o.x;
        const oz = p.z - o.z;
        const d = Math.hypot(ox, oz);
        if (d < SEPARATION && d > 0.001) {
          const push = (SEPARATION - d) * 0.5;
          p.x += (ox / d) * push;
          p.z += (oz / d) * push;
        }
      }
      pushOutOfBlocks(p, 0.5);
      p.x = Math.max(-LIMIT, Math.min(LIMIT, p.x));
      p.z = Math.max(-LIMIT, Math.min(LIMIT, p.z));
    };

    // Can this bot see the player? (distance, view cone, then line of sight)
    let canSee = false;
    if (!st.dead && dist < SIGHT) {
      const fx = Math.sin(g.rotation.y);
      const fz = Math.cos(g.rotation.y);
      const dot = (fx * dx + fz * dz) / dist;
      if (dist < CLOSE || dot > CONE) {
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
      lastKnown.current.x = playerPos.x;
      lastKnown.current.z = playerPos.z;
      hasLast.current = true;
      lostT.current = 0;
      notice.current += dt;
    } else {
      notice.current = Math.max(0, notice.current - dt * 0.6);
      lostT.current += dt;
    }

    // Spotted long enough: ask for one of the limited attack slots
    if (canSee && notice.current >= NOTICE_BASE + dist * 0.02) tryEngage(id);
    if (lostT.current > LOSE_TIME || st.dead) releaseEngage(id);

    const engaged = isEngaged(id);
    // A bot fights if it has an attack slot, or if it was just shot
    const fighting = canSee && (engaged || alert.current > 0);

    if (fighting) {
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
      if (seen.current >= FIRST_SHOT_DELAY && cooldown.current <= 0) {
        cooldown.current = FIRE_EVERY * (0.8 + Math.random() * 0.4);
        flashT.current = 0.06;
        playEnemyShot(dist);
        const chance = Math.max(0.1, 0.6 - dist * 0.012);
        if (Math.random() < chance) st.damagePlayer(DAMAGE);
      }
    } else if ((engaged || alert.current > 0) && hasLast.current) {
      // Lost sight: go check the last place the player was seen
      seen.current = 0;
      const lx = lastKnown.current.x - p.x;
      const lz = lastKnown.current.z - p.z;
      const d = Math.hypot(lx, lz);
      if (d > 1.5) {
        g.rotation.y = Math.atan2(lx, lz);
        move(lx / d, lz / d, CHASE);
      } else {
        g.rotation.y += dt * 1.5; // look around
      }
    } else if (canSee) {
      // Noticed you but has no attack slot free: stands and watches
      seen.current = 0;
      g.rotation.y = Math.atan2(dx, dz);
    } else {
      // Patrol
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
