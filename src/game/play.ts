import { create } from "zustand";
import { Vector3 } from "three";
import type { Camera } from "three";
import { useSettings } from "./settings";
import { input, playerPos } from "./shared";

// Touch input state, written by TouchControls and read by Player / Weapon / SpikeSystem
export const touch = {
  moveX: 0,
  moveY: 0,
  fire: false,
  jump: false,
  dash: false,
  plant: false,
  yaw: 0,
  pitch: 0,
};

// true while a touch player is actively playing (the touch version of "pointer locked")
export const play = { touch: false };

// Arrow to the target zone (written by SpikeSystem)
export const useNav = create<{ ang: number; dist: number }>(() => ({
  ang: 0,
  dist: 0,
}));

export const isTouchDevice = () =>
  (typeof window !== "undefined" &&
    (window.matchMedia?.("(pointer: coarse)").matches ||
      new URLSearchParams(window.location.search).has("touch"))) ||
  false;

export const isPlaying = () => !!document.pointerLockElement || play.touch;

function resetTouch() {
  touch.moveX = 0;
  touch.moveY = 0;
  touch.fire = false;
  touch.jump = false;
  touch.dash = false;
  touch.plant = false;
  input.ads = false;
}

export function startPlaying() {
  if (isTouchDevice()) {
    play.touch = true;
    useSettings.getState().set({ locked: true });
    try {
      void document.documentElement.requestFullscreen?.()?.catch(() => {});
    } catch {
      /* not supported (iPhone Safari) */
    }
    try {
      const o = screen.orientation as unknown as {
        lock?: (m: string) => Promise<void>;
      };
      void o.lock?.("landscape")?.catch(() => {});
    } catch {
      /* not supported */
    }
  } else {
    const canvas = document.querySelector("canvas");
    if (canvas)
      void Promise.resolve(canvas.requestPointerLock()).catch(() => {});
  }
}

export function stopPlaying() {
  resetTouch();
  if (play.touch) {
    play.touch = false;
    useSettings.getState().set({ locked: false });
  }
  if (document.pointerLockElement) document.exitPointerLock();
}

// Updates the arrow + distance to a target point (node or hot zone)
const navFwd = new Vector3();
export function updateNav(camera: Camera, sx: number, sz: number) {
  const dist = Math.hypot(playerPos.x - sx, playerPos.z - sz);
  camera.getWorldDirection(navFwd);
  let rel =
    Math.atan2(sx - playerPos.x, sz - playerPos.z) -
    Math.atan2(navFwd.x, navFwd.z);
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const ang = Math.round((-rel * 180) / Math.PI / 4) * 4;
  const d = Math.round(dist);
  const nav = useNav.getState();
  if (nav.ang !== ang || nav.dist !== d) useNav.setState({ ang, dist: d });
}
