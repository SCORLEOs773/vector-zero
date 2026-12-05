import { useGame, MAG_SIZE } from "../game/store";

export default function Hud() {
  const ammo = useGame((s) => s.ammo);
  const reloading = useGame((s) => s.reloading);
  const score = useGame((s) => s.score);
  const hitAt = useGame((s) => s.hitAt);
  const hitWasKill = useGame((s) => s.hitWasKill);

  return (
    <>
      {/* Hit marker: the key restarts the animation on every hit */}
      {hitAt > 0 && (
        <div key={hitAt} className={`hit-marker${hitWasKill ? " kill" : ""}`} />
      )}

      {/* Score */}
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
      </div>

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
    </>
  );
}
