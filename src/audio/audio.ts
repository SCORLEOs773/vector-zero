// All sounds are synthesized with the Web Audio API: no files, no licenses.

let ctx: AudioContext | null = null;
let masterGain: GainNode;
let sfxGain: GainNode;
let musicGain: GainNode;
let noiseBuf: AudioBuffer;

const vol = { master: 0.8, sfx: 0.8, music: 0.5, duck: false };

function applyVolumes() {
  if (!ctx) return;
  const t = ctx.currentTime;
  masterGain.gain.setTargetAtTime(vol.master, t, 0.05);
  sfxGain.gain.setTargetAtTime(vol.sfx, t, 0.05);
  musicGain.gain.setTargetAtTime(
    vol.music * 0.35 * (vol.duck ? 0.4 : 1),
    t,
    0.1,
  );
}

export function setVolumes(v: {
  master: number;
  sfx: number;
  music: number;
  duck: boolean;
}) {
  Object.assign(vol, v);
  applyVolumes();
}

// Must be called from a user gesture (a click) because of browser autoplay rules
export function initAudio() {
  if (!ctx) {
    ctx = new AudioContext();
    masterGain = ctx.createGain();
    sfxGain = ctx.createGain();
    musicGain = ctx.createGain();
    sfxGain.connect(masterGain);
    musicGain.connect(masterGain);
    masterGain.connect(ctx.destination);

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    applyVolumes();
  }
  if (ctx.state === "suspended") void ctx.resume();
}

/* ---------- building blocks ---------- */

function tone(
  dest: AudioNode,
  t: number,
  type: OscillatorType,
  f0: number,
  f1: number,
  dur: number,
  peak: number,
) {
  const c = ctx!;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(dest);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(
  dest: AudioNode,
  t: number,
  dur: number,
  filterType: BiquadFilterType,
  freq: number,
  peak: number,
  q = 1,
) {
  const c = ctx!;
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const f = c.createBiquadFilter();
  f.type = filterType;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  g.connect(dest);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

/* ---------- sound effects ---------- */

export function playShot() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const p = 0.9 + Math.random() * 0.25; // slight pitch variation
  noise(sfxGain, t, 0.12, "bandpass", 2500 * p, 0.5, 0.8);
  tone(sfxGain, t, "square", 900 * p, 120, 0.1, 0.18);
  tone(sfxGain, t, "sine", 160 * p, 45, 0.15, 0.55);
}

export function playHit(kill: boolean, head: boolean) {
  if (!ctx) return;
  const t = ctx.currentTime;
  if (kill) {
    tone(sfxGain, t, "triangle", 880, 880, 0.12, 0.35);
    tone(sfxGain, t + 0.08, "triangle", 1320, 1320, 0.25, 0.35);
  } else if (head) {
    tone(sfxGain, t, "sine", 2200, 2600, 0.12, 0.4);
  } else {
    tone(sfxGain, t, "sine", 1200, 1500, 0.06, 0.3);
  }
}

export function playReload() {
  if (!ctx) return;
  const t = ctx.currentTime;
  noise(sfxGain, t + 0.05, 0.05, "highpass", 3000, 0.3);
  tone(sfxGain, t + 0.05, "square", 300, 200, 0.05, 0.12);
  noise(sfxGain, t + 0.55, 0.06, "highpass", 1800, 0.35);
  tone(sfxGain, t + 0.55, "square", 180, 90, 0.08, 0.2);
  tone(sfxGain, t + 0.95, "sawtooth", 400, 900, 0.18, 0.1); // "ready" chirp
}

export function playStep() {
  if (!ctx) return;
  const t = ctx.currentTime;
  noise(sfxGain, t, 0.08, "lowpass", 350 + Math.random() * 150, 0.35);
}

export function playJump() {
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(sfxGain, t, "sine", 220, 440, 0.12, 0.15);
}

export function playEnemyShot(dist: number) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const g = Math.max(0.1, 1 - dist / 40); // quieter when far away
  noise(sfxGain, t, 0.1, "bandpass", 1400, 0.35 * g, 0.8);
  tone(sfxGain, t, "sawtooth", 520, 90, 0.12, 0.2 * g);
}

export function playHurt() {
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(sfxGain, t, "sawtooth", 200, 70, 0.22, 0.4);
}

export function playDeath() {
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(sfxGain, t, "sine", 320, 35, 0.9, 0.6);
  tone(sfxGain, t, "sawtooth", 160, 30, 0.9, 0.2);
}

export function playDash() {
  if (!ctx) return;
  const t = ctx.currentTime;
  noise(sfxGain, t, 0.22, "bandpass", 1200, 0.5, 0.6);
  tone(sfxGain, t, "sawtooth", 150, 600, 0.18, 0.18);
}

export function playMatchEnd() {
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(sfxGain, t, "triangle", 523, 523, 0.25, 0.35);
  tone(sfxGain, t + 0.18, "triangle", 659, 659, 0.25, 0.35);
  tone(sfxGain, t + 0.36, "triangle", 784, 784, 0.5, 0.35);
}

export function playBeep(high = false) {
  if (!ctx) return;
  const f = high ? 1760 : 1320;
  tone(sfxGain, ctx.currentTime, "square", f, f, 0.08, 0.2);
}

export function playBoom() {
  if (!ctx) return;
  const t = ctx.currentTime;
  noise(sfxGain, t, 1.2, "lowpass", 500, 1.0, 0.5);
  tone(sfxGain, t, "sine", 120, 25, 1.2, 0.9);
}

export function playRoundEnd(win: boolean) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const notes = win ? [523, 659, 784] : [392, 330, 262];
  notes.forEach((f, i) =>
    tone(sfxGain, t + i * 0.15, "triangle", f, f, 0.3, 0.35),
  );
}

/* ---------- music: a small synthwave loop ---------- */

const BPM = 100;
const STEP = 60 / BPM / 2; // eighth note
const BASS = [55, 43.65, 65.41, 49]; // A F C G
const CHORDS = [
  [220, 261.63, 329.63],
  [174.61, 220, 261.63],
  [261.63, 329.63, 392],
  [196, 246.94, 293.66],
];
const ARP = [0, 1, 2, 1, 0, 1, 2, 1];

let step = 0;
let nextTime = 0;
let timer: number | null = null;

function scheduleStep(s: number, t: number) {
  const bar = Math.floor(s / 8) % 4;
  const i = s % 8;

  // bass
  tone(musicGain, t, "sawtooth", BASS[bar], BASS[bar], STEP * 0.9, 0.35);
  // arpeggio
  tone(
    musicGain,
    t,
    "square",
    CHORDS[bar][ARP[i]] * 2,
    CHORDS[bar][ARP[i]] * 2,
    STEP * 0.8,
    0.07,
  );
  // kick on every beat
  if (i % 2 === 0) tone(musicGain, t, "sine", 140, 40, 0.18, 0.9);
  // snare/clap on 2 and 4
  if (i === 2 || i === 6)
    noise(musicGain, t, 0.15, "bandpass", 1800, 0.45, 0.7);
  // hi-hat on the off-beats
  if (i % 2 === 1) noise(musicGain, t, 0.04, "highpass", 7000, 0.2);
}

function scheduler() {
  if (!ctx) return;
  while (nextTime < ctx.currentTime + 0.2) {
    scheduleStep(step, nextTime);
    nextTime += STEP;
    step++;
  }
}

export function startMusic() {
  if (!ctx || timer !== null) return;
  step = 0;
  nextTime = ctx.currentTime + 0.1;
  timer = window.setInterval(scheduler, 50);
}

export function stopMusic() {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
}
