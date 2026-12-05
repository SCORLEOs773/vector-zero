export default function Crosshair() {
  const line = {
    position: "absolute" as const,
    background: "#00f0ff",
    boxShadow: "0 0 6px #00f0ff",
  };

  return (
    <div
      style={{
        position: "fixed",
        top: "50%",
        left: "50%",
        width: 0,
        height: 0,
        pointerEvents: "none",
      }}
    >
      <div style={{ ...line, width: 2, height: 8, left: -1, top: -14 }} />
      <div style={{ ...line, width: 2, height: 8, left: -1, top: 6 }} />
      <div style={{ ...line, width: 8, height: 2, left: -14, top: -1 }} />
      <div style={{ ...line, width: 8, height: 2, left: 6, top: -1 }} />
    </div>
  );
}
