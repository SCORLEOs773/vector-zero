import { create } from "zustand";

type SettingsState = {
  started: boolean; // has the player pressed PLAY at least once
  locked: boolean; // actively playing (mouse locked, or touch play)
  lore: boolean; // lore screen showing
  sensitivity: number;
  master: number;
  sfx: number;
  music: number;
  set: (patch: Partial<Omit<SettingsState, "set">>) => void;
};

function loreSeen() {
  try {
    return localStorage.getItem("vz_lore") === "1";
  } catch {
    return false;
  }
}

export const useSettings = create<SettingsState>((set) => ({
  started: false,
  locked: false,
  lore: !loreSeen(),
  sensitivity: 1,
  master: 0.8,
  sfx: 0.8,
  music: 0.5,
  set: (patch) => set(patch),
}));
