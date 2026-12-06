import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import {
  useGame,
  MAG_SIZE,
  PLAYER_HP,
  KILL_TARGET,
  DASH_CD_MS,
  LEVELS,
  MAX_LOSSES,
  SECTORS,
  levelOf,
  ZONE_TARGET,
  ZONE_RATE,
  HZ_SECONDS,
  ZONE_MOVE_S,
} from "../game/store";
import { useNav, isTouchDevice } from "../game/play";

const center: CSSProperties = {
  position: "fixed",
  left: "50%",
  transform: "translateX(-50%)",
  textAlign: "center",
  pointerEvents: "none",
};

function useNow(ms = 100) {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    const i = setInterval(() => setNow(performance.now()), ms);
    return () => clearInterval(i);
  }, [ms]);
  return now;
}

function DashBar() {
  const readyAt = useGame((s) => s.dashReadyAt);
  const now = useNow();
  const left = Math.max(0, readyAt - now);
  const ready = left <= 0;
  const pct = ready ? 100 : (1 - left / DASH_CD_MS) * 100;

  return (
    <div style={{ ...center, bottom: 24 }}>
      <div
        style={{
          fontSize: 12,
          letterSpacing: 3,
          opacity: ready ? 0.9 : 0.5,
          color: ready ? "#00f0ff" : "#e8f6ff",
        }}
      >
        {isTouchDevice() ? "DASH · DASH BUTTON" : "DASH · SHIFT"}
      </div>
      <div
        style={{
          margin: "6px auto 0",
          width: 140,
          height: 6,
          background: "rgba(255,255,255,0.12)",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background: ready ? "#00f0ff" : "#7a5cff",
            boxShadow: ready ? "0 0 8px #00f0ff" : "none",
          }}
        />
      </div>
    </div>
  );
}

function Bar({ pct, color }: { pct: number; color: string }) {
  return (
    <div
      style={{ width: 220, height: 8, background: "rgba(255,255,255,0.15)" }}
    >
      <div
        style={{
          width: `${pct * 100}%`,
          height: "100%",
          background: color,
          boxShadow: `0 0 10px ${color}`,
        }}
      />
    </div>
  );
}

// Points toward the corrupted node / hot zone
function NavArrow({ label, top }: { label: string; top: number }) {
  const ang = useNav((s) => s.ang);
  const dist = useNav((s) => s.dist);
  return (
    <div style={{ ...center, top }}>
      <div
        style={{
          display: "inline-block",
          transform: `rotate(${ang}deg)`,
          fontSize: 28,
          lineHeight: 1,
          color: "#ff2fd6",
          textShadow: "0 0 10px #ff2fd6",
        }}
      >
        ▲
      </div>
      <div style={{ fontSize: 12, letterSpacing: 3, opacity: 0.85 }}>
        {label} · {dist}M
      </div>
    </div>
  );
}

export default function Hud() {
  const mode = useGame((s) => s.mode);
  const phase = useGame((s) => s.phase);
  const diff = useGame((s) => s.diff);
  const ammo = useGame((s) => s.ammo);
  const reloading = useGame((s) => s.reloading);
  const score = useGame((s) => s.score);
  const kills = useGame((s) => s.kills);
  const deaths = useGame((s) => s.deaths);
  const hitAt = useGame((s) => s.hitAt);
  const hitWasKill = useGame((s) => s.hitWasKill);
  const hp = useGame((s) => s.playerHp);
  const dead = useGame((s) => s.dead);
  const lastHitAt = useGame((s) => s.lastHitAt);
  const timeLeft = useGame((s) => s.timeLeft);
  const atkWins = useGame((s) => s.atkWins);
  const defWins = useGame((s) => s.defWins);
  const roundWinner = useGame((s) => s.roundWinner);
  const roundReason = useGame((s) => s.roundReason);
  const plantProgress = useGame((s) => s.plantProgress);
  const defuseProgress = useGame((s) => s.defuseProgress);
  const defuseResetAt = useGame((s) => s.defuseResetAt);
  const inSite = useGame((s) => s.inSite);
  const zoneScore = useGame((s) => s.zoneScore);
  const zoneStatus = useGame((s) => s.zoneStatus);
  const zoneLeft = useGame((s) => s.zoneLeft);

  const spike = mode === "spike";
  const hz = mode === "hotzone";
  const planted = spike && phase === "planted";
  const level = levelOf(atkWins);
  const lives = Math.max(0, MAX_LOSSES - defWins);

  const hpColor = hp > 60 ? "#00f0ff" : hp > 30 ? "#ffd23f" : "#ff4d6d";
  const mm = Math.floor(timeLeft / 60);
  const ss = String(timeLeft % 60).padStart(2, "0");
  const urgent =
    planted ||
    (spike && phase === "live" && timeLeft <= 15) ||
    (!spike && timeLeft <= 30);
  const timeColor = urgent ? "#ff4d6d" : "#e8f6ff";
  const zoneColor =
    zoneStatus === "holding"
      ? "#00f0ff"
      : zoneStatus === "contested"
        ? "#ffd23f"
        : "#ff2fd6";

  const phaseLabel =
    phase === "live"
      ? "FIND THE NODE · PLANT THE SPIKE"
      : phase === "planted"
        ? "DEFEND THE SPIKE"
        : "SECTOR RESULT";

  // The sector briefing shows for the first 5 seconds
  const showSpikeBrief = spike && phase === "live" && timeLeft > diff.liveS - 5;
  const showZoneBrief = hz && timeLeft > HZ_SECONDS - 5;

  return (
    <>
      {lastHitAt > 0 && <div key={lastHitAt} className="damage-flash" />}
      {hitAt > 0 && (
        <div key={hitAt} className={`hit-marker${hitWasKill ? " kill" : ""}`} />
      )}

      {/* Timer and match info */}
      <div style={{ ...center, top: 14 }}>
        <div
          style={{
            fontSize: 36,
            fontWeight: 700,
            color: timeColor,
            textShadow: `0 0 12px ${timeColor}`,
          }}
        >
          {mm}:{ss}
        </div>
        {spike ? (
          <>
            <div
              style={{
                fontSize: 11,
                letterSpacing: 4,
                color: urgent ? "#ff4d6d" : undefined,
                opacity: urgent ? 1 : 0.75,
              }}
            >
              {phaseLabel}
            </div>
            <div
              style={{
                fontSize: 11,
                letterSpacing: 3,
                opacity: 0.6,
                marginTop: 2,
              }}
            >
              SECTOR {level}/{LEVELS} · {SECTORS[level - 1]} · LIVES{" "}
              {"◆".repeat(lives)}
              {"◇".repeat(defWins)}
            </div>
          </>
        ) : hz ? (
          <div style={{ fontSize: 11, letterSpacing: 4, opacity: 0.7 }}>
            HOT ZONES · HOLD THE ZONE
          </div>
        ) : (
          <div style={{ fontSize: 11, letterSpacing: 4, opacity: 0.6 }}>
            FIRST TO {KILL_TARGET} · {kills}/{KILL_TARGET}
          </div>
        )}
      </div>

      {/* Briefings */}
      {showSpikeBrief && (
        <div style={{ ...center, top: "30%" }}>
          <div style={{ fontSize: 14, letterSpacing: 8, opacity: 0.7 }}>
            SECTOR 0{level}
          </div>
          <div
            style={{
              fontSize: "clamp(24px, 5vw, 44px)",
              fontWeight: 800,
              letterSpacing: 6,
              color: "#ff2fd6",
              textShadow: "0 0 18px #ff2fd6",
            }}
          >
            {SECTORS[level - 1]}
          </div>
          <div
            style={{
              fontSize: 13,
              letterSpacing: 3,
              opacity: 0.8,
              marginTop: 10,
              lineHeight: 1.7,
            }}
          >
            LOCATE THE CORRUPTED NODE
            <br />
            PLANT THE SPIKE BEFORE TIME RUNS OUT
            <br />
            THEN HOLD IT UNTIL IT DETONATES
            <br />
            SENTINELS KEEP RESPAWNING. KILLING THEM WON&apos;T CLEAR THE SECTOR
          </div>
        </div>
      )}
      {showZoneBrief && (
        <div style={{ ...center, top: "30%" }}>
          <div
            style={{
              fontSize: "clamp(24px, 5vw, 44px)",
              fontWeight: 800,
              letterSpacing: 6,
              color: "#ff2fd6",
              textShadow: "0 0 18px #ff2fd6",
            }}
          >
            HOT ZONES
          </div>
          <div
            style={{
              fontSize: 13,
              letterSpacing: 3,
              opacity: 0.8,
              marginTop: 10,
              lineHeight: 1.7,
            }}
          >
            STAND IN THE ZONE TO CAPTURE IT · {ZONE_TARGET} POINTS WINS
            <br />
            SENTINELS IN THE ZONE = CONTESTED = NO POINTS
            <br />
            THE ZONE MOVES EVERY {ZONE_MOVE_S} SECONDS
          </div>
        </div>
      )}

      {/* Spike Rush: nav arrow, plant prompt, defuse bar */}
      {spike && phase === "live" && (
        <NavArrow label="CORRUPTED NODE" top={104} />
      )}

      {spike && phase === "live" && inSite && !dead && (
        <div style={{ ...center, top: "58%" }}>
          <div
            style={{
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: 4,
              color: "#00f0ff",
              textShadow: "0 0 10px #00f0ff",
              marginBottom: 8,
            }}
          >
            {isTouchDevice() ? "HOLD [PLANT] BUTTON" : "HOLD [E] TO PLANT"}
          </div>
          {plantProgress > 0 && (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <Bar pct={plantProgress} color="#00f0ff" />
            </div>
          )}
        </div>
      )}

      {planted && (
        <div style={{ ...center, top: 112 }}>
          <div
            style={{
              fontSize: 12,
              letterSpacing: 4,
              opacity: 0.85,
              marginBottom: 6,
            }}
          >
            {defuseProgress > 0
              ? "A SENTINEL IS DEFUSING! KILL IT!"
              : "SENTINELS INBOUND · KEEP THEM OFF THE SPIKE"}
          </div>
          {defuseProgress > 0 && (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <Bar pct={defuseProgress} color="#ff4d6d" />
            </div>
          )}
        </div>
      )}
      {planted && defuseResetAt > 0 && (
        <div key={defuseResetAt} className="defuse-reset">
          DEFUSER ELIMINATED · DEFUSE RESET
        </div>
      )}

      {/* Hot Zones: capture bar, status and arrow */}
      {hz && (
        <div style={{ ...center, top: 84 }}>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <div
              style={{
                width: 260,
                height: 8,
                background: "rgba(255,255,255,0.15)",
              }}
            >
              <div
                style={{
                  width: `${(zoneScore / ZONE_TARGET) * 100}%`,
                  height: "100%",
                  background: zoneColor,
                  boxShadow: `0 0 10px ${zoneColor}`,
                  transition: "width 0.2s",
                }}
              />
            </div>
          </div>
          <div
            style={{
              fontSize: 12,
              letterSpacing: 4,
              marginTop: 6,
              color: zoneColor,
            }}
          >
            ZONE {zoneScore}/{ZONE_TARGET} ·{" "}
            {zoneStatus === "holding"
              ? `HOLDING +${ZONE_RATE}/S`
              : zoneStatus === "contested"
                ? "CONTESTED · CLEAR THE SENTINELS"
                : "ENTER THE HOT ZONE"}
          </div>
          <div
            style={{
              fontSize: 11,
              letterSpacing: 3,
              opacity: 0.6,
              marginTop: 2,
            }}
          >
            ZONE MOVES IN {zoneLeft}S
          </div>
        </div>
      )}
      {hz && zoneStatus === "away" && <NavArrow label="HOT ZONE" top={150} />}

      {/* Spike Rush round result (the detonation has its own banner) */}
      {spike &&
        phase === "roundEnd" &&
        roundWinner &&
        !roundReason.startsWith("SPIKE DETONATED") && (
          <div style={{ ...center, top: "30%" }}>
            <div
              style={{
                fontSize: "clamp(28px, 6vw, 60px)",
                fontWeight: 800,
                letterSpacing: "0.18em",
                color: roundWinner === "attackers" ? "#00f0ff" : "#ff4d6d",
                textShadow: `0 0 24px ${roundWinner === "attackers" ? "#00f0ff" : "#ff4d6d"}`,
              }}
            >
              {roundWinner === "attackers"
                ? "SECTOR CLEARED"
                : "ATTEMPT FAILED"}
            </div>
            <div
              style={{
                fontSize: 14,
                letterSpacing: 5,
                opacity: 0.8,
                marginTop: 6,
              }}
            >
              {roundReason}
            </div>
            <div
              style={{
                fontSize: 12,
                letterSpacing: 4,
                opacity: 0.6,
                marginTop: 10,
              }}
            >
              {roundWinner === "attackers"
                ? atkWins >= LEVELS
                  ? "ZERO POINT REACHED"
                  : "DESCENDING DEEPER INTO THE GRID..."
                : lives > 0
                  ? "RECOMPILING OPERATIVE..."
                  : "THE GRID COLLAPSES"}
            </div>
          </div>
        )}

      {/* Score and K/D */}
      <div
        style={{
          position: "fixed",
          top: 16,
          right: 24,
          textAlign: "right",
          pointerEvents: "none",
        }}
      >
        <div style={{ fontSize: 12, opacity: 0.6, letterSpacing: 3 }}>
          SCORE
        </div>
        <div style={{ fontSize: 34, fontWeight: 700, color: "#ff2fd6" }}>
          {score}
        </div>
        <div style={{ fontSize: 13, opacity: 0.7, letterSpacing: 2 }}>
          K {kills} / D {deaths}
        </div>
      </div>

      {/* Health */}
      <div
        className="hud-health"
        style={{
          position: "fixed",
          bottom: 24,
          left: 28,
          pointerEvents: "none",
        }}
      >
        <div style={{ fontSize: 12, opacity: 0.6, letterSpacing: 3 }}>
          HEALTH
        </div>
        <div
          style={{
            fontSize: 48,
            fontWeight: 700,
            color: hpColor,
            textShadow: "0 0 12px currentColor",
          }}
        >
          {hp}
        </div>
        <div
          style={{
            width: 200,
            height: 6,
            background: "rgba(255,255,255,0.12)",
          }}
        >
          <div
            style={{
              width: `${(hp / PLAYER_HP) * 100}%`,
              height: "100%",
              background: hpColor,
              boxShadow: `0 0 8px ${hpColor}`,
              transition: "width 0.15s",
            }}
          />
        </div>
      </div>

      <DashBar />

      {/* Ammo (moves up on phones, so the thumbs don't cover it) */}
      <div
        className="hud-ammo"
        style={{
          position: "fixed",
          bottom: 24,
          right: 28,
          textAlign: "right",
          pointerEvents: "none",
        }}
      >
        <div style={{ fontSize: 12, opacity: 0.6, letterSpacing: 3 }}>
          {reloading ? "RELOADING..." : "AMMO"}
        </div>
        <div
          className="hud-ammo-num"
          style={{
            fontSize: 48,
            fontWeight: 700,
            color: ammo <= 5 ? "#ff4d6d" : "#00f0ff",
            textShadow: "0 0 12px currentColor",
          }}
        >
          {ammo}
          <span style={{ fontSize: 22, opacity: 0.6 }}> / {MAG_SIZE}</span>
        </div>
      </div>

      {dead && phase !== "roundEnd" && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(40,0,10,0.55)",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              fontSize: "clamp(32px, 7vw, 72px)",
              fontWeight: 800,
              letterSpacing: "0.2em",
              color: "#ff4d6d",
              textShadow: "0 0 24px #ff4d6d",
            }}
          >
            ELIMINATED
          </div>
          <div
            style={{
              marginTop: 8,
              fontSize: 14,
              letterSpacing: 6,
              opacity: 0.7,
            }}
          >
            REINITIALIZING...
          </div>
        </div>
      )}
    </>
  );
}
