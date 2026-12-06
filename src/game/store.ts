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
import { pickSite, pickZone, botPositions } from "./shared";
import { stopPlaying } from "./play";

export type Mode = "deathmatch" | "spike" | "hotzone";
export type Phase = "freeze" | "live" | "planted" | "roundEnd";
export type Side = "attackers" | "defenders";
export type ZoneStatus = "away" | "holding" | "contested";

export const MAG_SIZE = 20;
export const TARGET_HP = 100;
export const PLAYER_HP = 100;
export const RELOAD_MS = 1200;
export const RESPAWN_MS = 5000; // bots (deathmatch, hot zones)
export const PLAYER_RESPAWN_MS = 3000; // (deathmatch, hot zones)
export const KILL_TARGET = 20;
export const MATCH_SECONDS = 180;
export const DASH_CD_MS = 6000;

// Spike Rush: 5 sectors, 3 lives
export const LEVELS = 5;
export const MAX_LOSSES = 3;
export const ROUND_END_S = 5;
export const PLANT_S = 3;
export const SECTORS = [
  "BOOT PLANE",
  "WIREFRAME DEPTHS",
  "NULL CORRIDOR",
  "FRACTAL CORE",
  "ZERO POINT",
];

// Hot Zones
export const HZ_SECONDS = 180;
export const HZ_BOTS = 6;
export const ZONE_TARGET = 100; // zone points needed to win
export const ZONE_RADIUS = 7;
export const ZONE_RATE = 4; // points per second while holding the zone alone
export const ZONE_MOVE_S = 25; // the zone relocates this often
export const ZONE_KILL_BONUS = 3; // bonus points for killing a bot inside the zone

export const levelOf = (atkWins: number) => Math.min(LEVELS, atkWins + 1);

export type Difficulty = {
  bots: number; // defenders at the start of the sector
  extra: number; // additional reinforcement slots that open up after the plant
  respawnPre: number; // seconds before a dead defender comes back (before the plant)
  respawnPost: number; // same, after the plant
  damage: number;
  fireEvery: number;
  notice: number;
  sight: number;
  maxEngaged: number;
  accuracy: number;
  speed: number;
  liveS: number; // time to find the zone and plant
  fuseS: number; // time you must hold the spike after planting
  defuseS: number; // how long a bot needs to defuse
};

// Sector 1 is gentle, sector 5 is brutal
export function difficultyFor(level: number): Difficulty {
  const t = (Math.min(Math.max(level, 1), LEVELS) - 1) / (LEVELS - 1);
  return {
    bots: Math.round(3 + t * 4), // 3 -> 7
    extra: Math.round(2 + t * 3), // 2 -> 5
    respawnPre: 16 - t * 8, // 16s -> 8s
    respawnPost: 8 - t * 5, // 8s -> 3s
    damage: Math.round(6 + t * 6), // 6 -> 12
    fireEvery: 1.1 - t * 0.45,
    notice: 0.7 - t * 0.35,
    sight: 26 + t * 14,
    maxEngaged: level >= 4 ? 3 : 2,
    accuracy: 0.45 + t * 0.2,
    speed: 1 + t * 0.3,
    liveS: Math.round(120 - t * 40), // 120s -> 80s
    fuseS: Math.round(40 - t * 10), // 40s -> 30s
    defuseS: 8 - t * 3, // 8s -> 5s
  };
}

export const slotsTotal = (d: Difficulty) => d.bots + d.extra;

// Reinforcement slots start out dead; they open up once the spike is planted
function initialHp(mode: Mode, d: Difficulty): Record<string, number> {
  const hp: Record<string, number> = {};
  if (mode === "spike") {
    for (let i = d.bots; i < slotsTotal(d); i++) hp[`b${i}`] = 0;
  }
  return hp;
}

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
  atkWins: number; // sectors cleared
  defWins: number; // attempts lost
  roundWinner: Side | null;
  roundReason: string;
  site: { x: number; z: number } | null; // the node (spike) or the current hot zone
  diff: Difficulty;
  plantProgress: number;
  defuseProgress: number;
  inSite: boolean;
  boomAt: number; // timestamp of the last detonation (0 = none)
  defuseResetAt: number; // timestamp of the last time a defuser was killed
  // hot zones
  zoneScore: number;
  zoneN: number; // increases every time the zone relocates
  zoneStatus: ZoneStatus;
  zoneLeft: number; // seconds until the zone moves

  tryShoot: () => boolean;
  reload: () => void;
  damageTarget: (id: string, dmg: number, head?: boolean) => void;
  damagePlayer: (dmg: number) => void;
  reviveBot: (id: string) => void;
  addZoneScore: (n: number) => void;
  setTimeLeft: (n: number) => void;
  endMatch: () => void;
  resetMatch: () => void;
  startMatch: (mode: Mode) => void;
  startRound: () => void;
  endRound: (winner: Side, reason: string) => void;
  advancePhase: () => void;
  plantSpike: () => void;
  setPlantProgress: (n: number) => void;
  setDefuseProgress: (n: number) => void;
  setInSite: (b: boolean) => void;
};

function freshState(mode: Mode, matchId: number, respawnCount: number) {
  const diff = difficultyFor(mode === "spike" ? 1 : mode === "hotzone" ? 2 : 3);
  return {
    mode,
    // Spike Rush no longer has a prep phase: the sector starts immediately
    phase: "live" as Phase,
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
    targetHp: initialHp(mode, diff),
    playerHp: PLAYER_HP,
    dead: false,
    lastHitAt: 0,
    respawnCount,
    timeLeft:
      mode === "spike"
        ? diff.liveS
        : mode === "hotzone"
          ? HZ_SECONDS
          : MATCH_SECONDS,
    matchOver: false,
    matchId,
    dashReadyAt: 0,
    roundNumber: 1,
    atkWins: 0,
    defWins: 0,
    roundWinner: null as Side | null,
    roundReason: "",
    site:
      mode === "spike"
        ? pickSite()
        : mode === "hotzone"
          ? pickZone(null)
          : null,
    diff,
    plantProgress: 0,
    defuseProgress: 0,
    inSite: false,
    boomAt: 0,
    defuseResetAt: 0,
    zoneScore: 0,
    zoneN: 0,
    zoneStatus: "away" as ZoneStatus,
    zoneLeft: ZONE_MOVE_S,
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

    // Spike Rush: killing defenders never ends the sector. They respawn
    // (the Bot component handles that). Only the spike detonating clears it.
    if (s.mode === "spike") return;

    // Hot Zones: a bonus for killing a bot that is standing in the zone
    if (s.mode === "hotzone" && s.site) {
      const b = botPositions.get(id);
      if (b && Math.hypot(b.x - s.site.x, b.z - s.site.z) < ZONE_RADIUS) {
        get().addZoneScore(ZONE_KILL_BONUS);
      }
    }

    if (s.mode === "deathmatch" && s.kills >= KILL_TARGET) {
      get().endMatch();
      return;
    }
    if (get().matchOver) return;

    const matchAtKill = s.matchId;
    setTimeout(() => {
      if (get().matchId === matchAtKill) {
        set((st) => ({ targetHp: { ...st.targetHp, [id]: TARGET_HP } }));
      }
    }, RESPAWN_MS);
  },

  // Called by a Bot when it respawns in Spike Rush
  reviveBot: (id) =>
    set((s) => ({ targetHp: { ...s.targetHp, [id]: TARGET_HP } })),

  addZoneScore: (n) => {
    const s = get();
    if (s.matchOver || s.mode !== "hotzone") return;
    const next = Math.min(ZONE_TARGET, s.zoneScore + n);
    set({ zoneScore: next, score: s.score + n * 10 });
    if (next >= ZONE_TARGET) get().endMatch();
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

    const respawn = (delay: number) => {
      const matchAtDeath = s.matchId;
      setTimeout(() => {
        const n = get();
        if (n.matchId !== matchAtDeath || n.matchOver || n.phase === "roundEnd")
          return;
        set((st) => ({
          playerHp: PLAYER_HP,
          dead: false,
          ammo: MAG_SIZE,
          reloading: false,
          respawnCount: st.respawnCount + 1,
        }));
      }, delay);
    };

    if (s.mode !== "spike") respawn(PLAYER_RESPAWN_MS);
    else if (s.phase === "planted")
      respawn(5000); // the spike is down, so the fight goes on
    else get().endRound("defenders", "OPERATIVE ELIMINATED");
  },

  setTimeLeft: (n) => set({ timeLeft: Math.max(0, n) }),

  endMatch: () => {
    if (get().matchOver) return;
    set({ matchOver: true });
    playMatchEnd();
    stopPlaying();
  },

  startMatch: (mode) =>
    set((s) => freshState(mode, s.matchId + 1, s.respawnCount + 1)),

  resetMatch: () => get().startMatch(get().mode),

  /* ---------- Spike Rush ---------- */

  startRound: () =>
    set((s) => {
      const diff = difficultyFor(levelOf(s.atkWins));
      return {
        phase: "live" as Phase, // no prep phase: the sector starts right away
        timeLeft: diff.liveS,
        roundWinner: null,
        roundReason: "",
        plantProgress: 0,
        defuseProgress: 0,
        inSite: false,
        boomAt: 0,
        defuseResetAt: 0,
        targetHp: initialHp("spike", diff),
        playerHp: PLAYER_HP,
        dead: false,
        ammo: MAG_SIZE,
        reloading: false,
        dashReadyAt: 0,
        roundNumber: s.roundNumber + 1,
        diff,
        site: pickSite(), // a new random zone every attempt
        matchId: s.matchId + 1,
        respawnCount: s.respawnCount + 1,
      };
    }),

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
      inSite: false,
    });
    playRoundEnd(winner === "attackers");
  },

  // Called by MatchTimer when the current phase's clock hits zero
  advancePhase: () => {
    const s = get();
    if (s.matchOver) return;
    switch (s.phase) {
      case "freeze":
        set({ phase: "live", timeLeft: s.diff.liveS });
        break;
      case "live":
        get().endRound("defenders", "TIME EXPIRED: NODE NOT SPIKED");
        break;
      case "planted":
        // BOOM: the visuals (Explosion.tsx, BoomOverlay.tsx) react to boomAt
        playBoom();
        set({ boomAt: performance.now() });
        get().endRound("attackers", "SPIKE DETONATED: SECTOR RESET");
        break;
      case "roundEnd":
        if (s.atkWins >= LEVELS || s.defWins >= MAX_LOSSES) get().endMatch();
        else get().startRound();
        break;
    }
  },

  plantSpike: () => {
    const s = get();
    if (s.phase !== "live" || s.dead) return;
    set({
      phase: "planted",
      timeLeft: s.diff.fuseS,
      plantProgress: 0,
      inSite: false,
      score: s.score + 50,
    });
    playBeep(true);
  },

  setPlantProgress: (n) => set({ plantProgress: n }),
  setDefuseProgress: (n) => set({ defuseProgress: n }),
  setInSite: (b) => set({ inSite: b }),
}));
