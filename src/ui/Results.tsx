import { useGame, KILL_TARGET, LEVELS, ZONE_TARGET } from "../game/store";
import { initAudio } from "../audio/audio";
import { startPlaying } from "../game/play";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 11, letterSpacing: 3, opacity: 0.55 }}>
        {label}
      </div>
      <div
        style={{
          fontSize: 30,
          fontWeight: 700,
          color: "#00f0ff",
          textShadow: "0 0 10px #00f0ff",
        }}
      >
        {value}
      </div>
    </div>
  );
}

export default function Results() {
  const matchOver = useGame((s) => s.matchOver);
  const mode = useGame((s) => s.mode);
  const kills = useGame((s) => s.kills);
  const deaths = useGame((s) => s.deaths);
  const score = useGame((s) => s.score);
  const shots = useGame((s) => s.shots);
  const hits = useGame((s) => s.hits);
  const headshots = useGame((s) => s.headshots);
  const atkWins = useGame((s) => s.atkWins);
  const zoneScore = useGame((s) => s.zoneScore);

  if (!matchOver) return null;

  const spike = mode === "spike";
  const hz = mode === "hotzone";
  const won = spike
    ? atkWins >= LEVELS
    : hz
      ? zoneScore >= ZONE_TARGET
      : kills >= KILL_TARGET;
  const title = won
    ? hz
      ? "ZONE SECURED"
      : "VICTORY"
    : spike
      ? "GRID COLLAPSED"
      : "TIME UP";
  const sub = spike
    ? won
      ? "ZERO POINT REACHED · THE SIMULATION REBOOTS"
      : `SECTORS CLEARED ${atkWins}/${LEVELS} · THE GRID FALLS BACK TO (0, 0, 0)`
    : hz
      ? `ZONE CONTROL ${zoneScore}/${ZONE_TARGET}`
      : "SIMULATION CYCLE COMPLETE";
  const accuracy = shots > 0 ? Math.round((hits / shots) * 100) : 0;
  const kd = deaths === 0 ? kills.toFixed(2) : (kills / deaths).toFixed(2);

  const again = () => {
    initAudio();
    useGame.getState().resetMatch();
    startPlaying();
  };

  const color = won ? "#00f0ff" : "#ff2fd6";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 20,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 28,
        padding: 16,
        overflowY: "auto",
        background:
          "radial-gradient(circle at center, rgba(10,14,26,0.9), rgba(5,7,14,0.97))",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            fontSize: "clamp(34px, 8vw, 88px)",
            fontWeight: 800,
            letterSpacing: "0.16em",
            color,
            textShadow: `0 0 28px ${color}, 0 0 64px ${color}`,
          }}
        >
          {title}
        </div>
        <div
          style={{
            marginTop: 8,
            fontSize: 13,
            letterSpacing: 4,
            opacity: 0.65,
          }}
        >
          {sub}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: "clamp(16px, 4vw, 48px)",
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        <Stat label="SCORE" value={score} />
        <Stat label="KILLS" value={kills} />
        <Stat label="DEATHS" value={deaths} />
        <Stat label="K/D" value={kd} />
        <Stat label="ACCURACY" value={`${accuracy}%`} />
        <Stat label="HEADSHOTS" value={headshots} />
        {hz && <Stat label="ZONE" value={`${zoneScore}/${ZONE_TARGET}`} />}
      </div>

      <button
        onClick={again}
        style={{
          padding: "14px 56px",
          fontSize: 20,
          fontWeight: 700,
          letterSpacing: 6,
          color: "#00f0ff",
          background: "transparent",
          border: "2px solid #00f0ff",
          boxShadow:
            "0 0 18px rgba(0,240,255,0.5), inset 0 0 18px rgba(0,240,255,0.2)",
          cursor: "pointer",
        }}
      >
        PLAY AGAIN
      </button>
    </div>
  );
}
