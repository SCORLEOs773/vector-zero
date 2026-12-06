import { useEffect, useRef } from "react";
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
  findPath,
  nearBlock,
  pickBotSpawn,
} from "./shared";
import { isPlaying } from "./play";
import { playEnemyShot } from "../audio/audio";
import Humanoid from "./Humanoid";

const WALK = 2.5;
const CHASE = 3.8;
const STRAFE = 2.2;
const CLOSE = 5;
const CONE = 0.45;
const KEEP_DIST = 10;
const LOSE_TIME = 3.5;
const FIRST_SHOT_DELAY = 0.3;
const SPAWN_GRACE = 1.4; // a freshly spawned bot can't shoot for this long
const BOT_EYE = 1.6;
const PLAYER_EYE = 0.7;
const LIMIT = 48.4;
const SEPARATION = 1.4;

type Props = { id: string; index: number; home: [number, number, number] };

function randomWaypoint(): [number, number] {
  for (let i = 0; i < 12; i++) {
    const x = (Math.random() - 0.5) * 88;
    const z = (Math.random() - 0.5) * 88;
    if (!nearBlock(x, z, 1.5)) return [x, z];
  }
  return [0, 10];
}

function waypointNear(
  home: [number, number, number],
  spread = 16,
): [number, number] {
  for (let i = 0; i < 12; i++) {
    const x = Math.max(
      -46,
      Math.min(46, home[0] + (Math.random() - 0.5) * spread),
    );
    const z = Math.max(
      -46,
      Math.min(46, home[2] + (Math.random() - 0.5) * spread),
    );
    if (!nearBlock(x, z, 1.5)) return [x, z];
  }
  return [home[0], home[2]];
}

export default function Bot({ id, index, home }: Props) {
  const hp = useGame((s) => s.targetHp[id] ?? TARGET_HP);
  const alive = hp > 0;
  const glow = 0.25 + 0.75 * (hp / TARGET_HP);

  const group = useRef<Group>(null);
  const flash = useRef<Mesh>(null);
  const walk = useRef(0);
  const homeRef = useRef<[number, number, number]>(home);
  const wasDead = useRef(false);
  const deadT = useRef(0);
  const waitMul = useRef(1);
  const spawnAnim = useRef(1);
  const graceT = useRef(2.5);
  const lastZoneN = useRef(0);
  const lastHp = useRef(TARGET_HP);
  const alert = useRef(0);
  const notice = useRef(0);
  const lostT = useRef(0);
  const seen = useRef(0);
  const cooldown = useRef(1);
  const flashT = useRef(0);
  const strafeDir = useRef(1);
  const strafeT = useRef(0);
  const wp = useRef<[number, number]>([home[0], home[2]]);
  const wpT = useRef(0);
  const lastKnown = useRef({ x: 0, z: 0 });
  const hasLast = useRef(false);
  // pathfinding
  const path = useRef<[number, number][]>([]);
  const pathIdx = useRef(0);
  const pathT = useRef(0);
  const pathGoal = useRef({ x: 1e9, z: 1e9 });

  useEffect(
    () => () => {
      botPositions.delete(id);
      releaseEngage(id);
    },
    [id],
  );

  useFrame((_, rawDt) => {
    const g = group.current;
    if (!g || !isPlaying()) return;

    const dt = Math.min(rawDt, 0.05);
    const st = useGame.getState();
    const D = st.diff;
    const curHp = st.targetHp[id] ?? TARGET_HP;
    const p = g.position;
    const chase = CHASE * D.speed;

    // Put this bot at a new spot with a clean slate
    const respawnAt = (x: number, z: number) => {
      p.set(x, 0, z);
      homeRef.current = [x, 0, z];
      wp.current = [x, z];
      releaseEngage(id);
      lastHp.current = TARGET_HP;
      alert.current = 0;
      notice.current = 0;
      lostT.current = 0;
      seen.current = 0;
      cooldown.current = 1;
      graceT.current = SPAWN_GRACE;
      hasLast.current = false;
      path.current = [];
      walk.current = 0;
      spawnAnim.current = 0.05;
      wasDead.current = false;
      deadT.current = 0;
      waitMul.current = 0.7 + Math.random() * 0.6;
    };

    if (curHp <= 0) {
      if (!wasDead.current) {
        wasDead.current = true;
        deadT.current = 0;
        waitMul.current = 0.7 + Math.random() * 0.6;
      }
      releaseEngage(id);
      botPositions.delete(id);

      // Spike Rush: dead defenders come back at a fresh random spot.
      // Before the plant only the starting defenders return, slowly.
      // After the plant every slot opens, they return fast and spawn around the spike.
      if (st.mode === "spike") {
        const planted = st.phase === "planted";
        const eligible = planted || (st.phase === "live" && index < D.bots);
        if (!eligible) {
          deadT.current = 0;
          return;
        }
        deadT.current += dt;
        const base = planted ? D.respawnPost : D.respawnPre;
        const stagger = planted && index >= D.bots ? (index - D.bots) * 1 : 0;
        if (deadT.current >= base * waitMul.current + stagger) {
          const [x, z] = pickBotSpawn(
            planted ? st.site : null,
            planted ? 14 : 26,
          );
          respawnAt(x, z);
          st.reviveBot(id);
        }
      }
      return;
    }

    // Deathmatch respawn (the store already restored HP): pick a fresh random spot
    if (wasDead.current) {
      const [x, z] = pickBotSpawn(null, 24);
      respawnAt(x, z);
    }

    // "Materialize" animation
    if (spawnAnim.current < 1) {
      spawnAnim.current = Math.min(1, spawnAnim.current + dt * 2.5);
      g.scale.setScalar(spawnAnim.current);
    }
    graceT.current = Math.max(0, graceT.current - dt);

    botPositions.set(id, p);
    walk.current = 0;

    // Hot Zones: when the zone relocates, idle bots pick a new patrol point right away
    if (st.mode === "hotzone" && st.zoneN !== lastZoneN.current) {
      lastZoneN.current = st.zoneN;
      wpT.current = 0;
    }

    // Prep phase and round-over: bots hold still
    if (
      st.mode === "spike" &&
      (st.phase === "freeze" || st.phase === "roundEnd")
    )
      return;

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
      walk.current = Math.min(1, speed / CHASE);
      p.x += mx * speed * dt;
      p.z += mz * speed * dt;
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

    // Walk to a point, routing around walls with A*
    const goTo = (tx: number, tz: number, speed: number) => {
      pathT.current -= dt;
      const moved = Math.hypot(
        tx - pathGoal.current.x,
        tz - pathGoal.current.z,
      );
      if (pathT.current <= 0 || moved > 3) {
        path.current = findPath(p.x, p.z, tx, tz);
        pathIdx.current = 0;
        pathGoal.current = { x: tx, z: tz };
        pathT.current = 1 + Math.random() * 0.5;
      }
      let t = path.current[pathIdx.current];
      while (t && Math.hypot(t[0] - p.x, t[1] - p.z) < 0.9) {
        pathIdx.current++;
        t = path.current[pathIdx.current];
      }
      const wx = t ? t[0] : tx;
      const wz = t ? t[1] : tz;
      const d = Math.hypot(wx - p.x, wz - p.z);
      if (d > 0.05) {
        g.rotation.y = Math.atan2(wx - p.x, wz - p.z);
        move((wx - p.x) / d, (wz - p.z) / d, speed);
      }
    };

    const shoot = (accMul: number) => {
      seen.current += dt;
      cooldown.current -= dt;
      if (
        graceT.current <= 0 &&
        seen.current >= FIRST_SHOT_DELAY &&
        cooldown.current <= 0
      ) {
        cooldown.current = D.fireEvery * (0.8 + Math.random() * 0.4);
        flashT.current = 0.06;
        playEnemyShot(dist);
        const chance = Math.max(0.08, (D.accuracy - dist * 0.012) * accMul);
        if (Math.random() < chance) st.damagePlayer(D.damage);
      }
    };

    let canSee = false;
    if (!st.dead && dist < D.sight) {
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

    if (canSee && notice.current >= D.notice + dist * 0.02) tryEngage(id);
    if (lostT.current > LOSE_TIME || st.dead) releaseEngage(id);

    const engaged = isEngaged(id);
    const fighting = canSee && (engaged || alert.current > 0);
    const site = st.phase === "planted" ? st.site : null;

    if (site) {
      // RETAKE: the spike is down. Every bot runs to it, and only the engaged ones shoot on the way.
      const sd = Math.hypot(site.x - p.x, site.z - p.z);
      if (sd > 1.2) goTo(site.x, site.z, chase);
      const shooting =
        canSee && dist < 20 && (engaged || alert.current > 0 || sd < 4);
      if (shooting) {
        g.rotation.y = Math.atan2(dx, dz);
        shoot(sd > 1.2 ? 0.7 : 1);
      } else {
        seen.current = 0;
        if (sd <= 1.2 && canSee) g.rotation.y = Math.atan2(dx, dz);
      }
    } else if (fighting) {
      if (dist > KEEP_DIST) {
        goTo(playerPos.x, playerPos.z, chase);
      } else {
        strafeT.current -= dt;
        if (strafeT.current <= 0) {
          strafeDir.current = Math.random() < 0.5 ? -1 : 1;
          strafeT.current = 1 + Math.random() * 1.5;
        }
        const nx = dx / dist;
        const nz = dz / dist;
        move(nz * strafeDir.current, -nx * strafeDir.current, STRAFE);
      }
      g.rotation.y = Math.atan2(dx, dz);
      shoot(1);
    } else if ((engaged || alert.current > 0) && hasLast.current) {
      seen.current = 0;
      const d = Math.hypot(
        lastKnown.current.x - p.x,
        lastKnown.current.z - p.z,
      );
      if (d > 1.5) goTo(lastKnown.current.x, lastKnown.current.z, chase);
      else g.rotation.y += dt * 1.5;
    } else if (canSee) {
      seen.current = 0;
      g.rotation.y = Math.atan2(dx, dz);
    } else {
      seen.current = 0;
      wpT.current -= dt;
      const wd = Math.hypot(wp.current[0] - p.x, wp.current[1] - p.z);
      if (wd < 1.2 || wpT.current <= 0) {
        if (st.mode === "spike") wp.current = waypointNear(homeRef.current);
        else if (st.mode === "hotzone" && st.site && Math.random() < 0.6)
          wp.current = waypointNear([st.site.x, 0, st.site.z], 10);
        else wp.current = randomWaypoint();
        wpT.current = 8;
      } else {
        goTo(wp.current[0], wp.current[1], WALK);
      }
    }

    flashT.current = Math.max(0, flashT.current - dt);
    if (flash.current) flash.current.visible = flashT.current > 0;
  });

  return (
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
