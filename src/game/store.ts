import { create } from "zustand";
import { playReload, playHurt, playDeath, playMatchEnd } from "../audio/audio";

export const MAG_SIZE = 20;
export const TARGET_HP = 100;
export const PLAYER_HP = 100;
export const RELOAD_MS = 1200;
export const RESPAWN_MS = 5000; // bots
export const PLAYER_RESPAWN_MS = 3000;
export const KILL_TARGET = 20;
export const MATCH_SECONDS = 180;
export const DASH_CD_MS = 6000;

type GameState = {
  ammo: number;
  reloading: boolean;
  score: number;
  kills: number;
  deaths: number;
  shots: number;
  hits: number;
  headshots: number;
  hitAt: number;
  hitWasKill: boolean;
  targetHp: Record<string, number>;
  playerHp: number;
  dead: boolean;
  lastHitAt: number;
  respawnCount: number;
  timeLeft: number;
  matchOver: boolean;
  matchId: number;
  dashReadyAt: number;
  tryShoot: () => boolean;
  reload: () => void;
  damageTarget: (id: string, dmg: number, head?: boolean) => void;
  damagePlayer: (dmg: number) => void;
  setTimeLeft: (n: number) => void;
  endMatch: () => void;
  resetMatch: () => void;
};

export const useGame = create<GameState>((set, get) => ({
  ammo: MAG_SIZE,
  reloading: false,
  score: 0,
  kills: 0,
  deaths: 0,
  shots: 0,
  hits: 0,
  headshots: 0,
  hitAt: 0,
  hitWasKill: false,
  targetHp: {},
  playerHp: PLAYER_HP,
  dead: false,
  lastHitAt: 0,
  respawnCount: 0,
  timeLeft: MATCH_SECONDS,
  matchOver: false,
  matchId: 0,
  dashReadyAt: 0,

  tryShoot: () => {
    const { ammo, reloading, dead, matchOver } = get();
    if (dead || reloading || matchOver) return false;
    if (ammo <= 0) {
      get().reload();
      return false;
    }
    set((s) => ({ ammo: ammo - 1, shots: s.shots + 1 }));
    if (ammo - 1 === 0) get().reload();
    return true;
  },

  reload: () => {
    const { reloading, ammo, dead, matchOver } = get();
    if (dead || matchOver || reloading || ammo === MAG_SIZE) return;
    set({ reloading: true });
    playReload();
    setTimeout(() => {
      if (!get().dead) set({ ammo: MAG_SIZE, reloading: false });
    }, RELOAD_MS);
  },

  damageTarget: (id, dmg, head = false) => {
    if (get().matchOver) return;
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
      hits: s.hits + 1,
      headshots: s.headshots + (head ? 1 : 0),
    }));

    if (killed) {
      if (get().kills >= KILL_TARGET) {
        get().endMatch();
        return;
      }
      const matchAtKill = get().matchId;
      setTimeout(() => {
        // Don't respawn into a different match
        if (get().matchId === matchAtKill) {
          set((s) => ({ targetHp: { ...s.targetHp, [id]: TARGET_HP } }));
        }
      }, RESPAWN_MS);
    }
  },

  damagePlayer: (dmg) => {
    const s = get();
    if (s.dead || s.matchOver) return;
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
    const matchAtDeath = s.matchId;
    setTimeout(() => {
      if (get().matchId !== matchAtDeath || get().matchOver) return;
      set((st) => ({
        playerHp: PLAYER_HP,
        dead: false,
        ammo: MAG_SIZE,
        reloading: false,
        respawnCount: st.respawnCount + 1,
      }));
    }, PLAYER_RESPAWN_MS);
  },

  setTimeLeft: (n) => set({ timeLeft: Math.max(0, n) }),

  endMatch: () => {
    if (get().matchOver) return;
    set({ matchOver: true });
    playMatchEnd();
    if (document.pointerLockElement) document.exitPointerLock();
  },

  resetMatch: () =>
    set((s) => ({
      ammo: MAG_SIZE,
      reloading: false,
      score: 0,
      kills: 0,
      deaths: 0,
      shots: 0,
      hits: 0,
      headshots: 0,
      hitAt: 0,
      hitWasKill: false,
      targetHp: {},
      playerHp: PLAYER_HP,
      dead: false,
      lastHitAt: 0,
      timeLeft: MATCH_SECONDS,
      matchOver: false,
      dashReadyAt: 0,
      matchId: s.matchId + 1,
      respawnCount: s.respawnCount + 1, // teleports the player to a spawn
    })),
}));
