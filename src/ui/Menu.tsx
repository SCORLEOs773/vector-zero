import { useSettings } from "../game/settings";
import { initAudio, startMusic } from "../audio/audio";
import { useGame } from "../game/store";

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

export default function Menu() {
  const { locked, started, sensitivity, master, sfx, music, set } =
    useSettings();

  const matchOver = useGame((s) => s.matchOver);
  if (locked || matchOver) return null;

  const play = () => {
    initAudio();
    startMusic();
    set({ started: true });
    const canvas = document.querySelector("canvas");
    if (canvas)
      void Promise.resolve(canvas.requestPointerLock()).catch(() => {});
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
        gap: 28,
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
        RELOAD · ESC PAUSE
      </div>
    </div>
  );
}
