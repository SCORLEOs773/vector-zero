import { useEffect, useState } from "react";
import {
  useGame,
  MAG_SIZE,
  PLAYER_HP,
  KILL_TARGET,
  DASH_CD_MS,
} from "../game/store";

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
    <div
      style={{
        position: "fixed",
        bottom: 24,
        left: "50%",
        transform: "translateX(-50%)",
        textAlign: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          fontSize: 12,
          letterSpacing: 3,
          opacity: ready ? 0.9 : 0.5,
          color: ready ? "#00f0ff" : "#e8f6ff",
        }}
      >
        DASH · SHIFT
      </div>
      <div
        style={{
          marginTop: 6,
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

export default function Hud() {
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

  const hpColor = hp > 60 ? "#00f0ff" : hp > 30 ? "#ffd23f" : "#ff4d6d";
  const mm = Math.floor(timeLeft / 60);
  const ss = String(timeLeft % 60).padStart(2, "0");
  const timeColor = timeLeft <= 30 ? "#ff4d6d" : "#e8f6ff";

  return (
    <>
      {lastHitAt > 0 && <div key={lastHitAt} className="damage-flash" />}
      {hitAt > 0 && (
        <div key={hitAt} className={`hit-marker${hitWasKill ? " kill" : ""}`} />
      )}

      {/* Match timer */}
      <div
        style={{
          position: "fixed",
          top: 14,
          left: "50%",
          transform: "translateX(-50%)",
          textAlign: "center",
          pointerEvents: "none",
        }}
      >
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
        <div style={{ fontSize: 11, letterSpacing: 4, opacity: 0.6 }}>
          FIRST TO {KILL_TARGET} · {kills}/{KILL_TARGET}
        </div>
      </div>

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
            width: 220,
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

      {/* Ammo */}
      <div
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

      {/* Death screen */}
      {dead && (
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
