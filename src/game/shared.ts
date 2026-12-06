import { Vector3 } from "three";
import { BLOCKS } from "./World";

// Updated every frame by Player.tsx so bots know where you are
export const playerPos = new Vector3(0, 1, 42);

export const SPAWN_POINTS: [number, number, number][] = [
  [0, 3, 42],
  [-30, 3, 42],
  [30, 3, 42],
  [0, 3, 32],
];

// Does the segment A->B cross the box? (slab method)
function segmentHitsBox(
  a: [number, number, number],
  b: [number, number, number],
  pos: [number, number, number],
  size: [number, number, number],
) {
  let tmin = 0;
  let tmax = 1;
  for (let i = 0; i < 3; i++) {
    const d = b[i] - a[i];
    const lo = pos[i] - size[i] / 2;
    const hi = pos[i] + size[i] / 2;
    if (Math.abs(d) < 1e-8) {
      if (a[i] < lo || a[i] > hi) return false;
    } else {
      let t1 = (lo - a[i]) / d;
      let t2 = (hi - a[i]) / d;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }
  }
  return true;
}

export function hasLineOfSight(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
) {
  const a: [number, number, number] = [ax, ay, az];
  const b: [number, number, number] = [bx, by, bz];
  for (const blk of BLOCKS) {
    if (segmentHitsBox(a, b, blk.pos, blk.size)) return false;
  }
  return true;
}

// Push a circle (on the XZ plane) out of any block it overlaps
export function pushOutOfBlocks(p: { x: number; z: number }, radius: number) {
  for (const blk of BLOCKS) {
    const hx = blk.size[0] / 2 + radius;
    const hz = blk.size[2] / 2 + radius;
    const dx = p.x - blk.pos[0];
    const dz = p.z - blk.pos[2];
    if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
      const px = hx - Math.abs(dx);
      const pz = hz - Math.abs(dz);
      if (px < pz) p.x += (dx >= 0 ? 1 : -1) * px;
      else p.z += (dz >= 0 ? 1 : -1) * pz;
    }
  }
}

export function nearBlock(x: number, z: number, margin: number) {
  return BLOCKS.some(
    (b) =>
      Math.abs(x - b.pos[0]) < b.size[0] / 2 + margin &&
      Math.abs(z - b.pos[2]) < b.size[2] / 2 + margin,
  );
}

/* ---------- Random target zone ---------- */

export function pickSite(): { x: number; z: number } {
  for (const margin of [4, 2]) {
    for (let i = 0; i < 300; i++) {
      const x = (Math.random() - 0.5) * 76;
      const z = (Math.random() - 0.5) * 76;
      // Far enough from where you spawn, so you actually have to search
      if (!SPAWN_POINTS.every((s) => Math.hypot(x - s[0], z - s[2]) > 34))
        continue;
      if (nearBlock(x, z, margin)) continue;
      return { x, z };
    }
  }
  return { x: 0, z: -30 };
}

// Spread defenders around the zone
export function homesAround(
  site: { x: number; z: number },
  count: number,
): [number, number, number][] {
  const out: [number, number, number][] = [];
  const off = Math.random() * Math.PI * 2;
  const clamp = (v: number) => Math.max(-45, Math.min(45, v));
  for (let i = 0; i < count; i++) {
    let placed = false;
    for (let k = 0; k < 14 && !placed; k++) {
      const a = off + (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      const r = 5 + Math.random() * 9;
      const x = clamp(site.x + Math.cos(a) * r);
      const z = clamp(site.z + Math.sin(a) * r);
      if (!nearBlock(x, z, 1.5)) {
        out.push([x, 0, z]);
        placed = true;
      }
    }
    if (!placed) out.push([site.x + (i - count / 2) * 1.4, 0, site.z]);
  }
  return out;
}

/* ---------- Pathfinding (A* on a 2-unit grid) ---------- */

const CELL = 2;
const HALF = 50;
const N = 50;
const blockedGrid = new Uint8Array(N * N);
for (let iz = 0; iz < N; iz++) {
  for (let ix = 0; ix < N; ix++) {
    const cx = -HALF + (ix + 0.5) * CELL;
    const cz = -HALF + (iz + 0.5) * CELL;
    if (nearBlock(cx, cz, 0.9)) blockedGrid[iz * N + ix] = 1;
  }
}

const cellOf = (v: number) =>
  Math.max(0, Math.min(N - 1, Math.floor((v + HALF) / CELL)));

function nearestFree(ix: number, iz: number): number {
  if (!blockedGrid[iz * N + ix]) return iz * N + ix;
  for (let r = 1; r <= 8; r++) {
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const x = ix + dx;
        const z = iz + dz;
        if (x < 0 || z < 0 || x >= N || z >= N) continue;
        if (!blockedGrid[z * N + x]) return z * N + x;
      }
    }
  }
  return -1;
}

const NEIGH: [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.414],
  [1, -1, 1.414],
  [-1, 1, 1.414],
  [-1, -1, 1.414],
];

// Returns world-space waypoints (x, z) from the start toward the goal
export function findPath(
  sx: number,
  sz: number,
  tx: number,
  tz: number,
): [number, number][] {
  const start = nearestFree(cellOf(sx), cellOf(sz));
  const goal = nearestFree(cellOf(tx), cellOf(tz));
  if (start < 0 || goal < 0 || start === goal) return [];

  const gs = new Float32Array(N * N).fill(Infinity);
  const came = new Int32Array(N * N).fill(-1);
  const closed = new Uint8Array(N * N);

  // tiny binary min-heap (node ids + their f scores)
  const hn: number[] = [];
  const hf: number[] = [];
  const push = (n: number, f: number) => {
    let i = hn.length;
    hn.push(n);
    hf.push(f);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (hf[p] <= hf[i]) break;
      const tn = hn[p];
      hn[p] = hn[i];
      hn[i] = tn;
      const tf = hf[p];
      hf[p] = hf[i];
      hf[i] = tf;
      i = p;
    }
  };
  const pop = (): number => {
    const top = hn[0];
    const ln = hn.pop() as number;
    const lf = hf.pop() as number;
    if (hn.length) {
      hn[0] = ln;
      hf[0] = lf;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < hn.length && hf[l] < hf[m]) m = l;
        if (r < hn.length && hf[r] < hf[m]) m = r;
        if (m === i) break;
        const tn = hn[m];
        hn[m] = hn[i];
        hn[i] = tn;
        const tf = hf[m];
        hf[m] = hf[i];
        hf[i] = tf;
        i = m;
      }
    }
    return top;
  };

  const gx = goal % N;
  const gz = (goal / N) | 0;
  const h = (i: number) => {
    const dx = Math.abs((i % N) - gx);
    const dz = Math.abs(((i / N) | 0) - gz);
    return dx + dz - 0.586 * Math.min(dx, dz);
  };

  gs[start] = 0;
  push(start, h(start));
  let found = false;

  while (hn.length) {
    const cur = pop();
    if (cur === goal) {
      found = true;
      break;
    }
    if (closed[cur]) continue;
    closed[cur] = 1;
    const cx = cur % N;
    const cz = (cur / N) | 0;
    for (const [dx, dz, c] of NEIGH) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
      const ni = nz * N + nx;
      if (blockedGrid[ni] || closed[ni]) continue;
      // no cutting corners through walls
      if (
        dx !== 0 &&
        dz !== 0 &&
        (blockedGrid[cz * N + nx] || blockedGrid[nz * N + cx])
      )
        continue;
      const ng = gs[cur] + c;
      if (ng < gs[ni]) {
        gs[ni] = ng;
        came[ni] = cur;
        push(ni, ng + h(ni));
      }
    }
  }

  if (!found) return [];
  const out: [number, number][] = [];
  for (let c = goal; c !== start && c >= 0; c = came[c]) {
    out.push([
      -HALF + ((c % N) + 0.5) * CELL,
      -HALF + (((c / N) | 0) + 0.5) * CELL,
    ]);
  }
  return out.reverse();
}

/* ---------- shared runtime state ---------- */

// Aim state, written by Weapon.tsx / TouchControls and read by Player.tsx
export const input = { ads: false };

// Bots register their positions here so they can keep apart from each other
export const botPositions = new Map<string, { x: number; z: number }>();

// Only this many bots may actively attack at the same time (set per sector)
let maxEngaged = 2;
const engaged = new Set<string>();

export function setMaxEngaged(n: number) {
  maxEngaged = n;
}
export function tryEngage(id: string) {
  if (engaged.has(id)) return true;
  if (engaged.size >= maxEngaged) return false;
  engaged.add(id);
  return true;
}
export function releaseEngage(id: string) {
  engaged.delete(id);
}
export function isEngaged(id: string) {
  return engaged.has(id);
}

/* ---------- Fair random bot spawns ---------- */

// Picks a random spot for a (re)spawning bot.
// - near: spawn in a ring around this point (used for the spike), otherwise anywhere on the map
// - minDist: stay at least this far from the player
// Prefers spots the player can't see, so a bot never pops into existence in your face.
export function pickBotSpawn(
  near: { x: number; z: number } | null,
  minDist: number,
): [number, number] {
  const ex = playerPos.x;
  const ey = playerPos.y + 0.7;
  const ez = playerPos.z;
  let best: [number, number] = [0, -30];
  let bestScore = -Infinity;

  for (let i = 0; i < 80; i++) {
    let x: number;
    let z: number;
    if (near) {
      const a = Math.random() * Math.PI * 2;
      const r = 8 + Math.random() * 14;
      x = near.x + Math.cos(a) * r;
      z = near.z + Math.sin(a) * r;
    } else {
      x = (Math.random() - 0.5) * 88;
      z = (Math.random() - 0.5) * 88;
    }
    x = Math.max(-46, Math.min(46, x));
    z = Math.max(-46, Math.min(46, z));

    if (nearBlock(x, z, 1.5)) continue;

    let crowded = false;
    for (const [, o] of botPositions) {
      if (Math.hypot(x - o.x, z - o.z) < 3) {
        crowded = true;
        break;
      }
    }
    if (crowded) continue;

    const d = Math.hypot(x - ex, z - ez);
    const visible = hasLineOfSight(ex, ey, ez, x, 1.6, z);
    if (d >= minDist && !visible) return [x, z]; // ideal: far enough and out of sight

    // otherwise remember the best fallback: hidden is better than visible, then farther is better
    const score = (visible ? 0 : 100) + Math.min(d, 60);
    if (score > bestScore) {
      bestScore = score;
      best = [x, z];
    }
  }
  return best;
}

/* ---------- Hot Zones: pick a new zone location ---------- */

export function pickZone(prev: { x: number; z: number } | null): {
  x: number;
  z: number;
} {
  for (const margin of [4, 2]) {
    for (let i = 0; i < 300; i++) {
      const x = (Math.random() - 0.5) * 76;
      const z = (Math.random() - 0.5) * 76;
      // Always move somewhere noticeably different from the last zone
      if (prev && Math.hypot(x - prev.x, z - prev.z) < 24) continue;
      if (nearBlock(x, z, margin)) continue;
      return { x, z };
    }
  }
  return { x: 0, z: -20 };
}
