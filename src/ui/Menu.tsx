import { useSettings } from "../game/settings";
import { useGame } from "../game/store";
import type { Mode } from "../game/store";
import { initAudio, startMusic } from "../audio/audio";

type SliderProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
};

function Slider({ label, value, min, max, step, onChange }: SliderProps) {
  return (
    <label
      style={{
        display: "grid",
        gridTemplateColumns: "120px 1fr 50px",
        alignItems: "center",
        gap: 12,
        fontSize: 13,
        letterSpacing: 2,
      }}
    >
      <span style={{ opacity: 0.7 }}>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ accentColor: "#00f0ff" }}
      />
      <span style={{ textAlign: "right", color: "#00f0ff" }}>
        {value.toFixed(2)}
      </span>
    </label>
  );
}

const MODES: { id: Mode; name: string; desc: string }[] = [
  { id: "deathmatch", name: "DEATHMATCH", desc: "FIRST TO 20 KILLS · 3:00" },
  {
    id: "spike",
    name: "SPIKE RUSH",
    desc: "PLANT THE SPIKE · FIRST TO 5 ROUNDS",
  },
];

export default function Menu() {
  const { locked, started, sensitivity, master, sfx, music, set } =
    useSettings();
  const matchOver = useGame((s) => s.matchOver);
  const mode = useGame((s) => s.mode);

  if (locked || matchOver) return null;

  const play = () => {
    initAudio();
    startMusic();
    set({ started: true });
    const canvas = document.querySelector("canvas");
    if (canvas)
      void Promise.resolve(canvas.requestPointerLock()).catch(() => {});
  };

  // Picking a different mode starts a fresh match in that mode
  const pick = (m: Mode) => {
    if (m !== useGame.getState().mode) useGame.getState().startMatch(m);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 24,
        background:
          "radial-gradient(circle at center, rgba(10,14,26,0.82), rgba(5,7,14,0.96))",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            fontSize: "clamp(40px, 9vw, 96px)",
            fontWeight: 800,
            letterSpacing: "0.18em",
            color: "#e8f6ff",
            textShadow: "0 0 24px #00f0ff, 0 0 60px #00f0ff",
          }}
        >
          VECTOR
          <span style={{ color: "#ff2fd6", textShadow: "0 0 24px #ff2fd6" }}>
            {" "}
            ZERO
          </span>
        </div>
        <div
          style={{ marginTop: 8, fontSize: 13, letterSpacing: 6, opacity: 0.6 }}
        >
          {started ? "PAUSED" : "THE SIMULATION IS COLLAPSING"}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        {MODES.map((m) => {
          const on = m.id === mode;
          return (
            <button
              key={m.id}
              onClick={() => pick(m.id)}
              style={{
                padding: "12px 22px",
                minWidth: 230,
                textAlign: "center",
                cursor: "pointer",
                color: on ? "#ff2fd6" : "#e8f6ff",
                background: on ? "rgba(255,47,214,0.1)" : "transparent",
                border: `2px solid ${on ? "#ff2fd6" : "rgba(232,246,255,0.25)"}`,
                boxShadow: on ? "0 0 16px rgba(255,47,214,0.45)" : "none",
              }}
            >
              <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: 4 }}>
                {m.name}
              </div>
              <div
                style={{
                  fontSize: 11,
                  letterSpacing: 2,
                  opacity: 0.65,
                  marginTop: 4,
                }}
              >
                {m.desc}
              </div>
            </button>
          );
        })}
      </div>

      <button
        onClick={play}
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
        {started ? "RESUME" : "PLAY"}
      </button>

      {started && (
        <div
          style={{
            fontSize: 11,
            letterSpacing: 2,
            opacity: 0.45,
            marginTop: -12,
          }}
        >
          SWITCHING MODE RESTARTS THE MATCH
        </div>
      )}

      <div style={{ display: "grid", gap: 12, width: "min(420px, 90vw)" }}>
        <Slider
          label="SENSITIVITY"
          value={sensitivity}
          min={0.2}
          max={3}
          step={0.05}
          onChange={(v) => set({ sensitivity: v })}
        />
        <Slider
          label="MASTER"
          value={master}
          min={0}
          max={1}
          step={0.05}
          onChange={(v) => set({ master: v })}
        />
        <Slider
          label="SFX"
          value={sfx}
          min={0}
          max={1}
          step={0.05}
          onChange={(v) => set({ sfx: v })}
        />
        <Slider
          label="MUSIC"
          value={music}
          min={0}
          max={1}
          step={0.05}
          onChange={(v) => set({ music: v })}
        />
      </div>

      <div
        style={{
          fontSize: 12,
          opacity: 0.45,
          letterSpacing: 2,
          textAlign: "center",
          lineHeight: 1.8,
        }}
      >
        WASD MOVE · SPACE JUMP · SHIFT DASH · MOUSE1 SHOOT · MOUSE2 AIM · R
        RELOAD · E PLANT · ESC PAUSE
      </div>
    </div>
  );
}
