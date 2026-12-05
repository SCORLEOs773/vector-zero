import { create } from "zustand";
import { playReload } from "../audio/audio";

export const MAG_SIZE = 20;
export const TARGET_HP = 100;
export const RELOAD_MS = 1200;
export const RESPAWN_MS = 3000;

type GameState = {
  ammo: number;
  reloading: boolean;
  score: number;
  hitAt: number;
  hitWasKill: boolean;
  targetHp: Record<string, number>;
  tryShoot: () => boolean;
  reload: () => void;
  damageTarget: (id: string, dmg: number) => void;
};

export const useGame = create<GameState>((set, get) => ({
  ammo: MAG_SIZE,
  reloading: false,
  score: 0,
  hitAt: 0,
  hitWasKill: false,
  targetHp: {},

  // Returns true if a shot was actually fired
  tryShoot: () => {
    const { ammo, reloading } = get();
    if (reloading) return false;
    if (ammo <= 0) {
      get().reload();
      return false;
    }
    set({ ammo: ammo - 1 });
    if (ammo - 1 === 0) get().reload();
    return true;
  },

  reload: () => {
    const { reloading, ammo } = get();
    if (reloading || ammo === MAG_SIZE) return;
    set({ reloading: true });
    playReload();
    setTimeout(() => set({ ammo: MAG_SIZE, reloading: false }), RELOAD_MS);
  },

  damageTarget: (id, dmg) => {
    const current = get().targetHp[id] ?? TARGET_HP;
    if (current <= 0) return;
    const next = Math.max(0, current - dmg);
    const killed = next === 0;

    set((s) => ({
      targetHp: { ...s.targetHp, [id]: next },
      hitAt: performance.now(),
      hitWasKill: killed,
      score: s.score + (killed ? 100 : 10),
    }));

    if (killed) {
      setTimeout(
        () => set((s) => ({ targetHp: { ...s.targetHp, [id]: TARGET_HP } })),
        RESPAWN_MS,
      );
    }
  },
}));
