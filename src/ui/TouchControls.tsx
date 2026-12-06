import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useSettings } from "../game/settings";
import { useGame } from "../game/store";
import { input } from "../game/shared";
import { touch, stopPlaying, isTouchDevice } from "../game/play";

const STICK_R = 56;
const DEADZONE = 0.12;
const LOOK_SENS = 0.0048;

function look(dx: number, dy: number) {
  const sens = useSettings.getState().sensitivity * (input.ads ? 0.7 : 1);
  touch.yaw -= dx * LOOK_SENS * sens;
  touch.pitch = Math.max(
    -1.45,
    Math.min(1.45, touch.pitch - dy * LOOK_SENS * sens),
  );
}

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
};

type BtnProps = {
  label: string;
  size: number;
  pos: CSSProperties;
  color?: string;
  on?: boolean;
  onDown: () => void;
  onUp?: () => void;
  onMove?: (dx: number, dy: number) => void; // lets a held button also steer the camera
};

function Btn({
  label,
  size,
  pos,
  color = "#00f0ff",
  on,
  onDown,
  onUp,
  onMove,
}: BtnProps) {
  const last = useRef<{ x: number; y: number } | null>(null);
  return (
    <div
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        last.current = { x: e.clientX, y: e.clientY };
        onDown();
      }}
      onPointerMove={(e) => {
        const l = last.current;
        if (!l || !onMove) return;
        onMove(e.clientX - l.x, e.clientY - l.y);
        l.x = e.clientX;
        l.y = e.clientY;
      }}
      onPointerUp={() => {
        last.current = null;
        onUp?.();
      }}
      onPointerCancel={() => {
        last.current = null;
        onUp?.();
      }}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        ...base,
        ...pos,
        width: size,
        height: size,
        border: `2px solid ${color}`,
        color: on ? "#0a0e1a" : color,
        background: on ? color : "rgba(10,14,26,0.45)",
        boxShadow: `0 0 12px ${color}55`,
      }}
    >
      {label}
    </div>
  );
}

// Left thumb: a floating joystick that appears wherever you touch the left side
function MoveZone() {
  const baseEl = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const cur = useRef<{ id: number; ox: number; oy: number } | null>(null);

  const reset = () => {
    cur.current = null;
    touch.moveX = 0;
    touch.moveY = 0;
    const b = baseEl.current;
    if (b) {
      b.style.left = "48px";
      b.style.top = "auto";
      b.style.bottom = "34px";
      b.style.opacity = "0.55";
    }
    if (knob.current) knob.current.style.transform = "translate(0px, 0px)";
  };

  const update = (x: number, y: number) => {
    const c = cur.current;
    if (!c) return;
    let dx = x - c.ox;
    let dy = y - c.oy;
    const len = Math.hypot(dx, dy);
    if (len > STICK_R) {
      dx = (dx / len) * STICK_R;
      dy = (dy / len) * STICK_R;
    }
    const mag = Math.min(1, len / STICK_R);
    if (mag < DEADZONE) {
      touch.moveX = 0;
      touch.moveY = 0;
    } else {
      const k = (mag - DEADZONE) / (1 - DEADZONE) / mag;
      touch.moveX = (dx / STICK_R) * k * (len > STICK_R ? 1 : 1);
      touch.moveY = (dy / STICK_R) * k;
    }
    if (knob.current)
      knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
  };

  return (
    <div
      onPointerDown={(e) => {
        if (cur.current) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        cur.current = { id: e.pointerId, ox: e.clientX, oy: e.clientY };
        const b = baseEl.current;
        if (b) {
          b.style.left = `${e.clientX - 65}px`;
          b.style.top = `${e.clientY - 65}px`;
          b.style.bottom = "auto";
          b.style.opacity = "1";
        }
      }}
      onPointerMove={(e) => {
        if (cur.current && e.pointerId === cur.current.id)
          update(e.clientX, e.clientY);
      }}
      onPointerUp={reset}
      onPointerCancel={reset}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        position: "fixed",
        left: 0,
        top: 0,
        width: "45%",
        height: "100%",
        zIndex: 5,
        touchAction: "none",
      }}
    >
      <div
        ref={baseEl}
        style={{
          position: "fixed",
          left: 48,
          bottom: 34,
          width: 130,
          height: 130,
          borderRadius: "50%",
          border: "2px solid rgba(0,240,255,0.6)",
          background: "rgba(10,14,26,0.35)",
          boxShadow: "0 0 14px rgba(0,240,255,0.25)",
          opacity: 0.55,
          pointerEvents: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          ref={knob}
          style={{
            width: 54,
            height: 54,
            borderRadius: "50%",
            background: "rgba(0,240,255,0.35)",
            border: "2px solid #00f0ff",
            boxShadow: "0 0 14px #00f0ff",
          }}
        />
      </div>
    </div>
  );
}

// Right thumb: drag anywhere on the right side to look around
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
        look(e.clientX - c.x, e.clientY - c.y);
        c.x = e.clientX;
        c.y = e.clientY;
      }}
      onPointerUp={() => (cur.current = null)}
      onPointerCancel={() => (cur.current = null)}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        position: "fixed",
        left: "45%",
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
      <MoveZone />
      <LookZone />

      {/* FIRE: big button under the right thumb. Drag while holding it to aim and shoot together. */}
      <Btn
        label="FIRE"
        size={88}
        color="#ff2fd6"
        pos={{ right: 26, bottom: 28 }}
        onDown={() => (touch.fire = true)}
        onUp={() => (touch.fire = false)}
        onMove={look}
      />
      <Btn
        label="AIM"
        size={54}
        on={ads}
        pos={{ right: 126, bottom: 34 }}
        onDown={() => {
          input.ads = !input.ads;
          setAds(input.ads);
        }}
      />
      <Btn
        label="DASH"
        size={54}
        color="#7a5cff"
        pos={{ right: 122, bottom: 100 }}
        onDown={() => (touch.dash = true)}
      />
      <Btn
        label="JUMP"
        size={54}
        pos={{ right: 36, bottom: 130 }}
        onDown={() => (touch.jump = true)}
        onUp={() => (touch.jump = false)}
      />
      <Btn
        label="RLD"
        size={46}
        pos={{ right: 112, bottom: 166 }}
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
