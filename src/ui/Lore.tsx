import { useEffect, useState } from "react";
import { useSettings } from "../game/settings";

const PAGES = [
  {
    tag: "ARCHIVE // THE ORIGIN GRID",
    text: "Before the collapse, there was the Grid: a simulation built to hold everything humanity ever made. Every structure, a vector. Every vector, an origin.",
  },
  {
    tag: "ORIGIN POINT // ( 0 , 0 , 0 )",
    text: "At the center of the Grid sits the origin point: VECTOR ZERO. It is where all geometry begins. Now it is where everything is falling back to.",
  },
  {
    tag: "ALERT // COLLAPSE DETECTED",
    text: "Corrupted nodes are dragging the Grid toward zero. Lines fold. Light bleeds out. The Sentinels, programs that once guarded the Grid, now defend the corruption.",
  },
  {
    tag: "DIRECTIVE // YOU ARE A VECTOR",
    text: "You are a Vector: an operative compiled to enter the Grid. Locate the corrupted node. Plant the Spike. Hold it until the sector resets.",
  },
  {
    tag: "MISSION // FIVE SECTORS",
    text: "Five sectors, each deeper and more unstable than the last. Three attempts before the Grid collapses for good. Reach the Zero Point. Reset the simulation.",
  },
];

function Cube({ small }: { small?: boolean }) {
  return (
    <div className={`cube${small ? " small" : ""}`}>
      {["f1", "f2", "f3", "f4", "f5", "f6"].map((f) => (
        <div key={f} className={`face ${f}`} />
      ))}
    </div>
  );
}

export default function Lore() {
  const lore = useSettings((s) => s.lore);
  const set = useSettings((s) => s.set);
  const [page, setPage] = useState(0);
  const [chars, setChars] = useState(0);
  const text = PAGES[page].text;

  // Typewriter effect
  useEffect(() => {
    if (!lore) return;
    setChars(0);
    const i = window.setInterval(
      () => setChars((c) => Math.min(text.length, c + 1)),
      24,
    );
    return () => clearInterval(i);
  }, [lore, page, text]);

  if (!lore) return null;

  const finish = () => {
    try {
      localStorage.setItem("vz_lore", "1");
    } catch {
      /* ignore */
    }
    setPage(0);
    set({ lore: false });
  };

  const next = () => {
    if (chars < text.length) setChars(text.length);
    else if (page < PAGES.length - 1) setPage(page + 1);
    else finish();
  };

  return (
    <div className="lore" onClick={next}>
      <div className="lore-grid" />
      <div className="lore-scene">
        <Cube />
        <Cube small />
      </div>

      <button
        className="lore-skip"
        onClick={(e) => {
          e.stopPropagation();
          finish();
        }}
      >
        SKIP
      </button>

      <div className="lore-box">
        <div className="lore-tag">{PAGES[page].tag}</div>
        <div className="lore-text">
          {text.slice(0, chars)}
          <span className="lore-cursor">█</span>
        </div>
        <div className="lore-hint">
          {page < PAGES.length - 1
            ? "TAP TO CONTINUE ▸"
            : "TAP TO ENTER THE GRID ▸"}
          <span style={{ marginLeft: 16, opacity: 0.6 }}>
            {page + 1} / {PAGES.length}
          </span>
        </div>
      </div>
    </div>
  );
}
