import { create } from "zustand";
import { playReload, playHurt, playDeath } from "../audio/audio";

export const MAG_SIZE = 20;
export const TARGET_HP = 100;
export const PLAYER_HP = 100;
export const RELOAD_MS = 1200;
export const RESPAWN_MS = 5000; // bots
export const PLAYER_RESPAWN_MS = 3000;

type GameState = {
  ammo: number;
  reloading: boolean;
  score: number;
  kills: number;
  deaths: number;
  hitAt: number;
  hitWasKill: boolean;
  targetHp: Record<string, number>;
  playerHp: number;
  dead: boolean;
  lastHitAt: number;
  respawnCount: number;
  tryShoot: () => boolean;
  reload: () => void;
  damageTarget: (id: string, dmg: number) => void;
  damagePlayer: (dmg: number) => void;
};

export const useGame = create<GameState>((set, get) => ({
  ammo: MAG_SIZE,
  reloading: false,
  score: 0,
  kills: 0,
  deaths: 0,
  hitAt: 0,
  hitWasKill: false,
  targetHp: {},
  playerHp: PLAYER_HP,
  dead: false,
  lastHitAt: 0,
  respawnCount: 0,

  tryShoot: () => {
    const { ammo, reloading, dead } = get();
    if (dead || reloading) return false;
    if (ammo <= 0) {
      get().reload();
      return false;
    }
    set({ ammo: ammo - 1 });
    if (ammo - 1 === 0) get().reload();
    return true;
  },

  reload: () => {
    const { reloading, ammo, dead } = get();
    if (dead || reloading || ammo === MAG_SIZE) return;
    set({ reloading: true });
    playReload();
    setTimeout(() => {
      if (!get().dead) set({ ammo: MAG_SIZE, reloading: false });
    }, RELOAD_MS);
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
      kills: s.kills + (killed ? 1 : 0),
    }));

    if (killed) {
      setTimeout(
        () => set((s) => ({ targetHp: { ...s.targetHp, [id]: TARGET_HP } })),
        RESPAWN_MS,
      );
    }
  },

  damagePlayer: (dmg) => {
    const s = get();
    if (s.dead) return;
    const hp = Math.max(0, s.playerHp - dmg);
    if (hp > 0) {
      set({ playerHp: hp, lastHitAt: performance.now() });
      playHurt();
      return;
    }
    set({
      playerHp: 0,
      dead: true,
      deaths: s.deaths + 1,
      lastHitAt: performance.now(),
    });
    playDeath();
    setTimeout(
      () =>
        set((st) => ({
          playerHp: PLAYER_HP,
          dead: false,
          ammo: MAG_SIZE,
          reloading: false,
          respawnCount: st.respawnCount + 1,
        })),
      PLAYER_RESPAWN_MS,
    );
  },
}));
