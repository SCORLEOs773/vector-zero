import { useSettings } from "../game/settings";
import { useGame } from "../game/store";
import type { Mode } from "../game/store";
import { initAudio, startMusic } from "../audio/audio";
import { startPlaying, isTouchDevice } from "../game/play";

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
        gridTemplateColumns: "110px 1fr 46px",
        alignItems: "center",
        gap: 12,
        fontSize: 12,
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
    desc: "5 SECTORS · FIND & PLANT · 3 LIVES",
  },
  { id: "hotzone", name: "HOT ZONES", desc: "HOLD THE MOVING ZONE · 100 PTS" },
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
    startPlaying();
  };

  const pick = (m: Mode) => {
    if (m !== useGame.getState().mode) useGame.getState().startMatch(m);
  };

  const touch = isTouchDevice();

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10,
        display: "flex",
        overflowY: "auto",
        touchAction: "pan-y",
        background:
          "radial-gradient(circle at center, rgba(10,14,26,0.82), rgba(5,7,14,0.96))",
      }}
    >
      <div
        style={{
          margin: "auto",
          padding: "20px 12px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 20,
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontSize: "clamp(36px, 9vw, 92px)",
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
            style={{
              marginTop: 8,
              fontSize: 12,
              letterSpacing: 6,
              opacity: 0.6,
            }}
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
                  padding: "10px 20px",
                  minWidth: 230,
                  cursor: "pointer",
                  color: on ? "#ff2fd6" : "#e8f6ff",
                  background: on ? "rgba(255,47,214,0.1)" : "transparent",
                  border: `2px solid ${on ? "#ff2fd6" : "rgba(232,246,255,0.25)"}`,
                  boxShadow: on ? "0 0 16px rgba(255,47,214,0.45)" : "none",
                }}
              >
                <div
                  style={{ fontSize: 15, fontWeight: 700, letterSpacing: 4 }}
                >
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

        <button
          onClick={() => set({ lore: true })}
          style={{
            padding: "6px 22px",
            fontSize: 12,
            letterSpacing: 4,
            color: "#ff2fd6",
            background: "transparent",
            border: "1px solid rgba(255,47,214,0.5)",
            cursor: "pointer",
          }}
        >
          ▸ LORE
        </button>

        {started && (
          <div style={{ fontSize: 11, letterSpacing: 2, opacity: 0.45 }}>
            SWITCHING MODE RESTARTS THE MATCH
          </div>
        )}

        <div style={{ display: "grid", gap: 10, width: "min(400px, 90vw)" }}>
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
            fontSize: 11,
            opacity: 0.45,
            letterSpacing: 2,
            textAlign: "center",
            lineHeight: 1.8,
            maxWidth: 520,
          }}
        >
          {touch
            ? "LEFT THUMB: MOVE · RIGHT THUMB: LOOK · FIRE: SHOOT (DRAG WHILE HOLDING TO AIM) · DASH / JUMP / AIM / RLD BUTTONS · PLANT APPEARS IN THE TARGET ZONE"
            : "WASD MOVE · SPACE JUMP · SHIFT DASH · MOUSE1 SHOOT · MOUSE2 AIM · R RELOAD · E PLANT · ESC PAUSE"}
        </div>
      </div>
    </div>
  );
}
