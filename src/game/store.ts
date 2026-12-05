import { create } from "zustand";
import {
  playReload,
  playHurt,
  playDeath,
  playMatchEnd,
  playBeep,
  playBoom,
  playRoundEnd,
} from "../audio/audio";

export type Mode = "deathmatch" | "spike";
export type Phase = "freeze" | "live" | "planted" | "roundEnd";
export type Site = "A" | "B";
export type Side = "attackers" | "defenders";

export const MAG_SIZE = 20;
export const TARGET_HP = 100;
export const PLAYER_HP = 100;
export const RELOAD_MS = 1200;
export const RESPAWN_MS = 5000; // bots (deathmatch)
export const PLAYER_RESPAWN_MS = 3000; // (deathmatch)
export const KILL_TARGET = 20;
export const MATCH_SECONDS = 180;
export const DASH_CD_MS = 6000;

// Spike Rush
export const BOT_COUNT_SPIKE = 5;
export const FREEZE_S = 6;
export const LIVE_S = 100;
export const SPIKE_FUSE_S = 35;
export const ROUND_END_S = 4;
export const ROUNDS_TO_WIN = 5;
export const PLANT_S = 3;
export const DEFUSE_S = 5;

type FrozenCheck = { mode: Mode; phase: Phase };
const isFrozen = (s: FrozenCheck) =>
  s.mode === "spike" && (s.phase === "freeze" || s.phase === "roundEnd");

type GameState = {
  mode: Mode;
  phase: Phase;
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
  // spike rush
  roundNumber: number;
  atkWins: number;
  defWins: number;
  roundWinner: Side | null;
  roundReason: string;
  plantedSite: Site | null;
  plantProgress: number;
  defuseProgress: number;
  siteHint: Site | null;

  tryShoot: () => boolean;
  reload: () => void;
  damageTarget: (id: string, dmg: number, head?: boolean) => void;
  damagePlayer: (dmg: number) => void;
  setTimeLeft: (n: number) => void;
  endMatch: () => void;
  resetMatch: () => void;
  startMatch: (mode: Mode) => void;
  startRound: () => void;
  endRound: (winner: Side, reason: string) => void;
  advancePhase: () => void;
  plantSpike: (site: Site) => void;
  setPlantProgress: (n: number) => void;
  setDefuseProgress: (n: number) => void;
  setSiteHint: (s: Site | null) => void;
};

function freshState(mode: Mode, matchId: number, respawnCount: number) {
  return {
    mode,
    phase: (mode === "spike" ? "freeze" : "live") as Phase,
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
    targetHp: {} as Record<string, number>,
    playerHp: PLAYER_HP,
    dead: false,
    lastHitAt: 0,
    respawnCount,
    timeLeft: mode === "spike" ? FREEZE_S : MATCH_SECONDS,
    matchOver: false,
    matchId,
    dashReadyAt: 0,
    roundNumber: 1,
    atkWins: 0,
    defWins: 0,
    roundWinner: null as Side | null,
    roundReason: "",
    plantedSite: null as Site | null,
    plantProgress: 0,
    defuseProgress: 0,
    siteHint: null as Site | null,
  };
}

export const useGame = create<GameState>((set, get) => ({
  ...freshState("deathmatch", 0, 0),

  tryShoot: () => {
    const s = get();
    if (s.dead || s.reloading || s.matchOver || isFrozen(s)) return false;
    if (s.ammo <= 0) {
      get().reload();
      return false;
    }
    set((st) => ({ ammo: s.ammo - 1, shots: st.shots + 1 }));
    if (s.ammo - 1 === 0) get().reload();
    return true;
  },

  reload: () => {
    const { reloading, ammo, dead, matchOver } = get();
    if (dead || matchOver || reloading || ammo === MAG_SIZE) return;
    set({ reloading: true });
    playReload();
    const matchAtReload = get().matchId;
    setTimeout(() => {
      if (!get().dead && get().matchId === matchAtReload) {
        set({ ammo: MAG_SIZE, reloading: false });
      }
    }, RELOAD_MS);
  },

  damageTarget: (id, dmg, head = false) => {
    const s0 = get();
    if (s0.matchOver || isFrozen(s0)) return;
    const current = s0.targetHp[id] ?? TARGET_HP;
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

    if (!killed) return;
    const s = get();

    if (s.mode === "deathmatch") {
      if (s.kills >= KILL_TARGET) {
        get().endMatch();
        return;
      }
      const matchAtKill = s.matchId;
      setTimeout(() => {
        // Don't respawn into a different match
        if (get().matchId === matchAtKill) {
          set((st) => ({ targetHp: { ...st.targetHp, [id]: TARGET_HP } }));
        }
      }, RESPAWN_MS);
    } else {
      // Spike Rush: no respawns. All defenders dead = attackers win.
      let allDead = true;
      for (let i = 0; i < BOT_COUNT_SPIKE; i++) {
        if ((s.targetHp[`b${i}`] ?? TARGET_HP) > 0) allDead = false;
      }
      if (allDead) get().endRound("attackers", "ALL DEFENDERS ELIMINATED");
    }
  },

  damagePlayer: (dmg) => {
    const s = get();
    if (s.dead || s.matchOver || isFrozen(s)) return;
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

    if (s.mode === "deathmatch") {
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
    } else if (s.phase !== "planted") {
      // One life per round. If the spike is already down, the round plays out.
      get().endRound("defenders", "ATTACKER ELIMINATED");
    }
  },

  setTimeLeft: (n) => set({ timeLeft: Math.max(0, n) }),

  endMatch: () => {
    if (get().matchOver) return;
    set({ matchOver: true });
    playMatchEnd();
    if (document.pointerLockElement) document.exitPointerLock();
  },

  startMatch: (mode) =>
    set((s) => freshState(mode, s.matchId + 1, s.respawnCount + 1)),

  resetMatch: () => get().startMatch(get().mode),

  /* ---------- Spike Rush ---------- */

  startRound: () =>
    set((s) => ({
      phase: "freeze" as Phase,
      timeLeft: FREEZE_S,
      roundWinner: null,
      roundReason: "",
      plantedSite: null,
      plantProgress: 0,
      defuseProgress: 0,
      siteHint: null,
      targetHp: {},
      playerHp: PLAYER_HP,
      dead: false,
      ammo: MAG_SIZE,
      reloading: false,
      dashReadyAt: 0,
      roundNumber: s.roundNumber + 1,
      matchId: s.matchId + 1, // resets bots and cancels old timers
      respawnCount: s.respawnCount + 1, // teleports the player to a spawn
    })),

  endRound: (winner, reason) => {
    const s = get();
    if (s.matchOver || s.phase === "roundEnd") return;
    set({
      phase: "roundEnd",
      timeLeft: ROUND_END_S,
      roundWinner: winner,
      roundReason: reason,
      atkWins: s.atkWins + (winner === "attackers" ? 1 : 0),
      defWins: s.defWins + (winner === "defenders" ? 1 : 0),
      score: s.score + (winner === "attackers" ? 150 : 0),
      plantProgress: 0,
      defuseProgress: 0,
      siteHint: null,
    });
    playRoundEnd(winner === "attackers");
  },

  // Called by MatchTimer when the current phase's clock hits zero
  advancePhase: () => {
    const s = get();
    if (s.matchOver) return;
    switch (s.phase) {
      case "freeze":
        set({ phase: "live", timeLeft: LIVE_S });
        break;
      case "live":
        get().endRound("defenders", "TIME EXPIRED");
        break;
      case "planted":
        playBoom();
        get().endRound("attackers", "SPIKE DETONATED");
        break;
      case "roundEnd":
        if (s.atkWins >= ROUNDS_TO_WIN || s.defWins >= ROUNDS_TO_WIN)
          get().endMatch();
        else get().startRound();
        break;
    }
  },

  plantSpike: (site) => {
    const s = get();
    if (s.phase !== "live" || s.dead) return;
    set({
      phase: "planted",
      timeLeft: SPIKE_FUSE_S,
      plantedSite: site,
      plantProgress: 0,
      siteHint: null,
      score: s.score + 50,
    });
    playBeep(true);
  },

  setPlantProgress: (n) => set({ plantProgress: n }),
  setDefuseProgress: (n) => set({ defuseProgress: n }),
  setSiteHint: (site) => set({ siteHint: site }),
}));
