import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as RPE } from "react";
import { useSettings } from "../game/settings";
import { useGame } from "../game/store";
import { input } from "../game/shared";
import { touch, stopPlaying, isTouchDevice } from "../game/play";

const STICK_R = 52;
const LOOK_SENS = 0.0042;

const base: CSSProperties = {
  position: "fixed",
  zIndex: 6,
  touchAction: "none",
  userSelect: "none",
  WebkitUserSelect: "none",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "50%",
  fontWeight: 700,
  fontSize: 11,
  letterSpacing: 1,
  color: "#e8f6ff",
  background: "rgba(10,14,26,0.45)",
  border: "2px solid rgba(0,240,255,0.55)",
  boxShadow: "0 0 12px rgba(0,240,255,0.25)",
};

type BtnProps = {
  label: string;
  size: number;
  pos: CSSProperties;
  color?: string;
  on?: boolean;
  onDown: () => void;
  onUp?: () => void;
};

function Btn({
  label,
  size,
  pos,
  color = "#00f0ff",
  on,
  onDown,
  onUp,
}: BtnProps) {
  return (
    <div
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        onDown();
      }}
      onPointerUp={() => onUp?.()}
      onPointerCancel={() => onUp?.()}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        ...base,
        ...pos,
        width: size,
        height: size,
        borderColor: color,
        color: on ? "#0a0e1a" : color,
        background: on ? color : "rgba(10,14,26,0.45)",
        boxShadow: `0 0 12px ${color}55`,
      }}
    >
      {label}
    </div>
  );
}

// Right thumb: movement joystick
function Stick() {
  const knob = useRef<HTMLDivElement>(null);
  const id = useRef<number | null>(null);
  const origin = useRef({ x: 0, y: 0 });

  const update = (e: RPE) => {
    let dx = e.clientX - origin.current.x;
    let dy = e.clientY - origin.current.y;
    const len = Math.hypot(dx, dy);
    if (len > STICK_R) {
      dx = (dx / len) * STICK_R;
      dy = (dy / len) * STICK_R;
    }
    touch.moveX = dx / STICK_R;
    touch.moveY = dy / STICK_R;
    if (knob.current)
      knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
  };

  const release = () => {
    id.current = null;
    touch.moveX = 0;
    touch.moveY = 0;
    if (knob.current) knob.current.style.transform = "translate(0px, 0px)";
  };

  return (
    <div
      onPointerDown={(e) => {
        e.preventDefault();
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        const r = e.currentTarget.getBoundingClientRect();
        origin.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        update(e);
      }}
      onPointerMove={(e) => {
        if (e.pointerId === id.current) update(e);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      style={{ ...base, right: 22, bottom: 20, width: 140, height: 140 }}
    >
      <div
        ref={knob}
        style={{
          width: 58,
          height: 58,
          borderRadius: "50%",
          background: "rgba(0,240,255,0.35)",
          border: "2px solid #00f0ff",
          boxShadow: "0 0 14px #00f0ff",
        }}
      />
    </div>
  );
}

// Left thumb: camera look (drag anywhere on the left side)
function LookZone() {
  const cur = useRef<{ id: number; x: number; y: number } | null>(null);

  return (
    <div
      onPointerDown={(e) => {
        if (cur.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        cur.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        const c = cur.current;
        if (!c || e.pointerId !== c.id) return;
        const sens = useSettings.getState().sensitivity;
        touch.yaw -= (e.clientX - c.x) * LOOK_SENS * sens;
        touch.pitch = Math.max(
          -1.45,
          Math.min(1.45, touch.pitch - (e.clientY - c.y) * LOOK_SENS * sens),
        );
        c.x = e.clientX;
        c.y = e.clientY;
      }}
      onPointerUp={() => (cur.current = null)}
      onPointerCancel={() => (cur.current = null)}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        position: "fixed",
        left: 0,
        top: 0,
        width: "55%",
        height: "100%",
        zIndex: 5,
        touchAction: "none",
      }}
    />
  );
}

export default function TouchControls() {
  const locked = useSettings((s) => s.locked);
  const mode = useGame((s) => s.mode);
  const phase = useGame((s) => s.phase);
  const inSite = useGame((s) => s.inSite);
  const [touchDevice] = useState(isTouchDevice);
  const [ads, setAds] = useState(false);
  const lastTap = useRef(0);

  // Release everything whenever we leave play
  useEffect(() => {
    if (!locked) {
      touch.moveX = touch.moveY = 0;
      touch.fire = touch.jump = touch.dash = touch.plant = false;
      input.ads = false;
      setAds(false);
    }
  }, [locked]);

  if (!touchDevice || !locked) return null;

  return (
    <>
      <LookZone />
      <Stick />

      {/* Fire, above the right thumb. Double-tap to dash. */}
      <Btn
        label="FIRE"
        size={78}
        color="#ff2fd6"
        pos={{ right: 40, bottom: 172 }}
        onDown={() => {
          const n = performance.now();
          if (n - lastTap.current < 300) touch.dash = true;
          lastTap.current = n;
          touch.fire = true;
        }}
        onUp={() => (touch.fire = false)}
      />
      <Btn
        label="JUMP"
        size={54}
        pos={{ right: 134, bottom: 196 }}
        onDown={() => (touch.jump = true)}
        onUp={() => (touch.jump = false)}
      />
      <Btn
        label="AIM"
        size={54}
        on={ads}
        pos={{ right: 176, bottom: 126 }}
        onDown={() => {
          input.ads = !input.ads;
          setAds(input.ads);
        }}
      />
      <Btn
        label="RELOAD"
        size={54}
        pos={{ left: 24, bottom: 128 }}
        onDown={() => useGame.getState().reload()}
      />

      {/* Plant button only appears inside the target zone */}
      {mode === "spike" && phase === "live" && inSite && (
        <Btn
          label="PLANT"
          size={92}
          color="#ffd23f"
          pos={{ left: "50%", bottom: 84, marginLeft: -46 }}
          onDown={() => (touch.plant = true)}
          onUp={() => (touch.plant = false)}
        />
      )}

      <Btn
        label="II"
        size={40}
        pos={{ left: 12, top: 12 }}
        onDown={() => stopPlaying()}
      />
    </>
  );
}
