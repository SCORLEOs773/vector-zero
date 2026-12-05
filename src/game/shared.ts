import { Vector3 } from "three";
import { BLOCKS } from "./World";

// Updated every frame by Player.tsx so bots know where you are
export const playerPos = new Vector3(0, 1, 42);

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
      if (t1 > t2) [t1, t2] = [t2, t1];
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
