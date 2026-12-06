<div align="center">

# VECTOR ZERO

### `( 0 , 0 , 0 )` — THE SIMULATION IS COLLAPSING

**A free, stylized, neon tactical FPS that runs entirely in your browser.**
No downloads. No installs. No paid assets. No backend.

![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-WebGL-black?logo=threedotjs)
![Rapier](https://img.shields.io/badge/Physics-Rapier%20(WASM)-ff2fd6)
![Vite](https://img.shields.io/badge/Vite-build-646cff?logo=vite&logoColor=white)
![Cost](https://img.shields.io/badge/Assets%20cost-%240-00f0ff)

</div>

---

## Table of contents

1. [What is Vector Zero?](#what-is-vector-zero)
2. [Lore](#lore)
3. [Game modes](#game-modes)
4. [Controls](#controls)
5. [Tech stack](#tech-stack)
6. [Architecture](#architecture)
7. [The cool engineering](#the-cool-engineering)
8. [Problems we hit and how we solved them](#problems-we-hit-and-how-we-solved-them)
9. [Difficulty curve](#difficulty-curve)
10. [Project structure](#project-structure)
11. [Getting started](#getting-started)
12. [Deploying](#deploying)
13. [Roadmap](#roadmap)
14. [Credits and legal](#credits-and-legal)

---

## What is Vector Zero?

Vector Zero is a first-person shooter with a clean, stylized, neon look: bold team colors, glowing edges, bloom, flat-shaded geometry and a gradient sky. It is inspired by the *genre* of modern tactical hero shooters, but every character, ability, map, sound and line of lore here is original.

Everything is built with free and open-source tools, and **every sound effect and music track is generated in code**, so there are no audio files, no model files and no licenses to track.

**Highlights**

- Full first-person movement, jumping and dashing on a physics engine
- Hitscan weapon with recoil, muzzle flash, spread, headshots and **aim-down-sights**
- Bots with vision cones, reaction time, **A\* pathfinding**, squad-style attack limiting and fair respawns
- Two modes: **Deathmatch** and **Spike Rush** (a 5-sector plant-and-defend campaign)
- **Procedural audio**: synthwave music loop, gunshots, footsteps, beeps and booms, all synthesized with the Web Audio API
- **Touch controls** with a floating joystick, look zone and fire-while-aiming
- Animated **lore cinematic** and in-world lore geometry

---

## Lore

> *Before the collapse, there was the Grid: a simulation built to hold everything humanity ever made. Every structure, a vector. Every vector, an origin.*

At the center of the Grid sits the origin point, **VECTOR ZERO** `( 0 , 0 , 0 )`. It is where all geometry begins, and now it is where everything is falling back to.

**Corrupted nodes** are dragging the Grid toward zero. Lines fold. Light bleeds out. The **Sentinels**, programs that once guarded the Grid, now defend the corruption.

You are a **Vector**: an operative compiled to enter the Grid. Locate the corrupted node. Plant the **Spike**. Hold it until the sector resets.

**Five sectors**, each deeper and more unstable than the last:

| # | Sector | Feel |
|---|--------|------|
| 1 | BOOT PLANE | Gentle. The Grid still mostly works. |
| 2 | WIREFRAME DEPTHS | Geometry starts to show through. |
| 3 | NULL CORRIDOR | The Sentinels get organized. |
| 4 | FRACTAL CORE | Reinforcements arrive faster. |
| 5 | ZERO POINT | The origin itself. Brutal. |

You get **three attempts** before the Grid collapses for good.

**Lore in the visuals:** the gradient sky and glowing horizon, a distant neon skyline, slowly rotating wireframe polyhedra (the Grid's raw vectors showing through), and a giant **XYZ origin gizmo** hanging over the arena. The menu opens with a typewriter lore cinematic over a scrolling perspective grid and spinning wireframe cubes, built in pure CSS 3D.

---

## Game modes

### Deathmatch
First to **20 kills** or the best score when the **3:00** clock ends. Bots respawn at fresh random spots.

### Spike Rush
A 5-sector campaign. You are the attacker.

1. **Prep (6s):** the sector name and objective appear. Everyone is frozen.
2. **Find and plant:** a **randomly placed corrupted node** appears each attempt. Follow the on-screen arrow and distance readout (a light beam also marks it on sectors 1 to 3). Stand inside the ring and **hold to plant for 3 seconds** before the timer runs out, or you lose the attempt.
3. **Defend:** after the plant, a **fuse** starts. Every Sentinel runs to the spike to defuse it, and extra reinforcements **spawn around the spike**. Hold them off until it detonates.
4. **Clear the sector:** *only* a successful detonation clears a sector. Killing all the bots does **not**, because Sentinels keep respawning.
5. **Lose** an attempt if you die before planting, the plant timer expires, or the spike is defused. Three failed attempts ends the run.

---

## Controls

### Desktop

| Input | Action |
|-------|--------|
| `W A S D` | Move |
| `Mouse` | Look |
| `Left click` (hold) | Shoot, full auto |
| `Right click` (hold) | Aim down sights (small zoom, tighter spread) |
| `Space` | Jump |
| `Shift` | Dash (6s cooldown) |
| `R` | Reload |
| `E` (hold) | Plant the spike inside the node |
| `Esc` | Pause |

### Mobile (landscape)

| Input | Action |
|-------|--------|
| Left thumb, anywhere on left side | Floating joystick: move |
| Right thumb, anywhere on right side | Look |
| `FIRE` | Shoot. **Drag while holding it to aim and shoot at once.** |
| `AIM` / `DASH` / `JUMP` / `RLD` | Aim toggle, dash, jump, reload |
| `PLANT` | Appears inside the node |
| `II` | Pause |

Add `?touch` to the URL to test touch controls on desktop.

---

## Tech stack

Everything below is free and open source.

| Area | Tool |
|------|------|
| Language | **TypeScript** |
| UI and app shell | **React** + **Vite** |
| 3D rendering | **Three.js** via **React Three Fiber** and **drei** |
| Physics | **Rapier** (WASM) via `@react-three/rapier` |
| Post-processing | **postprocessing** (Bloom, Vignette) |
| State | **Zustand** |
| Audio | **Web Audio API** (fully synthesized) |
| Shaders | Custom **GLSL** sky shader |
| Hosting | **Cloudflare Pages** (static, no backend required) |
| Source control | **Git** and **GitHub** |

---

## Architecture

The most important design rule: **React renders the UI, but the game loop lives outside React state.** Per-frame data never goes through `useState`, because re-rendering at 60 fps would be far too slow.

```mermaid
flowchart LR
    subgraph React UI
      Menu --- HUD --- Results --- Lore --- Touch[TouchControls]
    end
    subgraph Zustand
      Store[(game store<br/>score, hp, phase, difficulty)]
      Settings[(settings store)]
    end
    subgraph Game loop - useFrame
      Player --- Weapon --- Bots --- Spike[SpikeSystem] --- Timer[MatchTimer]
    end
    Shared[(shared.ts / play.ts<br/>mutable per-frame state)]

    UI-->Store
    Store-->UI
    Game-->Store
    Game<-->Shared
    Touch-->Shared
```

- **`store.ts`** holds slow, UI-relevant state (ammo, score, phase, timers) and the rules (damage, rounds, difficulty).
- **`shared.ts` / `play.ts`** hold fast, mutable per-frame state (`playerPos`, `botPositions`, input flags) as plain objects that systems read and write without triggering renders.
- Each system (`Player`, `Weapon`, `Bot`, `SpikeSystem`, `MatchTimer`) is a small component that runs in `useFrame` and renders nothing or a few meshes.

Spike Rush follows a simple state machine:

```mermaid
stateDiagram-v2
    [*] --> freeze
    freeze --> live: prep timer ends
    live --> planted: spike planted
    live --> roundEnd: time up / player dies
    planted --> roundEnd: detonates / defused
    roundEnd --> freeze: next sector or retry
    roundEnd --> [*]: 5 sectors cleared or 3 losses
```

---

## The cool engineering

### A\* pathfinding for the bots
Early bots walked in straight lines and got stuck on walls, so they never reached the spike. We replaced that with real **A\* pathfinding**:

- The 100×100 arena is rasterized into a **50×50 grid** of 2-unit cells, with cells near cover marked blocked once at startup.
- **8-directional movement** with diagonal cost `1.414`, and **no corner cutting** through walls.
- **Octile-distance heuristic** (`dx + dz - 0.586 * min(dx, dz)`), which is exact for 8-way grids.
- A hand-written **binary min-heap** as the open set, so searches stay fast with many bots.
- **`nearestFree()`** snaps a start or goal that falls inside a wall to the closest walkable cell.
- Bots **re-path on a timer (about 1s) or when the goal moves**, instead of every frame, to keep the cost low.
- Local steering on top: **separation** so bots don't stack into a blob, and `pushOutOfBlocks` to slide along walls.

### Line of sight with the slab method
Bots need to know if a wall blocks their view. `hasLineOfSight` tests the segment between eye and target against every block using the **slab method** (ray versus axis-aligned box), with no physics engine calls and no raycasts against meshes.

### Bot perception, not omniscience
Bots are deliberately not all-knowing:
- A **view cone** (dot-product test) plus a short 360° "close range" sense
- **Sight range** and a **notice timer** that builds while they see you, and grows with distance
- They head for your **last known position**, not your live one, and give up after a few seconds
- A **spot-and-react delay** before the first shot, and accuracy that falls off with distance

### Engagement slots (anti-swarm)
Groups of bots used to rush you all at once. A small **token system** (`tryEngage` / `releaseEngage`) allows only a few bots (2 to 3 by sector) to actively attack. The rest watch, flank toward your last known position, or head for the spike, then step in when a slot frees up.

### Fair random spawns
Respawning bots must never pop up in front of you. `pickBotSpawn` samples random candidate points and picks one that is **far enough from you, out of your line of sight, not inside cover and not crowded by other bots**, with a scored fallback if no ideal point exists. After the plant, spawns are sampled in a **ring around the spike**. New bots also play a short **materialize animation** and **cannot fire for about 1.4 seconds**.

### Hitscan shooting with spread and headshots
Shots are **raycasts** from the camera. Hip-fire adds random **spread** that shrinks as you aim. Meshes are tagged with `userData` (`targetId`, `part: 'head'`, `noHit`), and a parent-walking helper finds the tag, so a headshot is a one-shot kill and body shots take several.

### Aim down sights
Right click or the AIM button lerps the camera **FOV from 75° to 56°** (a mild zoom, not a sniper scope), slides the gun to center, reduces movement speed and tightens bullet spread.

### Reliable ground check
Jumping uses a **short downward Rapier raycast** from the player capsule, ignoring the player's own body, instead of checking vertical speed.

### Procedural audio, zero files
- Every sound is built from **oscillators and filtered noise buffers** with exponential gain envelopes.
- The synthwave music loop uses a **look-ahead scheduler**: a 50 ms timer queues notes about 200 ms ahead on the audio clock, so timing stays tight even when the main thread hiccups.
- Separate **master / SFX / music buses**, with the music **ducked** while paused.
- The spike beep **accelerates** as the fuse burns down.

### Stylized neon rendering
- Custom **GLSL gradient sky** with a cyan horizon glow, locked to the camera so you can never reach its edge
- **Bloom** plus **vignette**, `toneMapped={false}` on emissive materials so neon stays bright
- Neon **edge outlines** on every block, a distant **instanced-style skyline**, drifting **sparkle particles**, **fog** and a two-tone light rig (cool key light, magenta rim light)
- **Procedural humanoid** bots (legs swing as they run, glowing chest core, visor, shoulder pads, rifle) built from boxes, so no model files are needed

### Difficulty as a single function
`difficultyFor(level)` maps a sector (1 to 5) to every tuning value at once with a normalized `t`: bot count, reinforcement count, respawn delays, damage, fire rate, reaction time, sight, speed, accuracy, plant time, fuse time and defuse time.

### Touch controls that actually work
- **Pointer Events** with `setPointerCapture`, so every finger is tracked independently
- A **floating joystick** that spawns under the left thumb, with a dead-zone and smooth rescaling
- A **look zone** on the right, and **drag-while-holding-FIRE** so you can aim and shoot with one thumb
- **Fullscreen and landscape lock** requests, a **rotate-your-device** overlay and **auto-pause** when the tab goes to the background

---

## Problems we hit and how we solved them

| Problem | Cause | Solution |
|---------|-------|----------|
| Holding Space made the player climb into the air | "Vertical speed near 0" is also true at the top of a jump | Proper ground check with a downward **Rapier raycast** |
| Game kept running behind the menu | The render loop never stopped | `frameloop` set to `demand` while paused, and every system gated by `isPlaying()` |
| Dragging a slider started the game | drei's `PointerLockControls` locks on any click | Gave it a selector that matches nothing, so only **PLAY / RESUME** locks the mouse |
| Timer dropped 2 seconds on page load | Scene frames rendered during init were counted | Timer only ticks while **actually playing** (pointer locked or touch play) |
| Bots saw you from across the map and swarmed | Huge vision cone, no reaction time, all chased live position | **View cone, sight range, notice timer, last-known-position and engagement slots** |
| Bots never reached the spike | Straight-line movement got stuck on walls | **A\* pathfinding** on a grid |
| Killing all bots ended the sector | "All dead = win" rule | Removed. Bots respawn, and **only detonation** clears a sector |
| Bots spawned in the same places and killed hidden players | Fixed spawn points | **Randomized, line-of-sight-aware spawn picker** plus spawn grace |
| Phone controls felt impossible | Look and move were on the wrong thumbs, no fire-while-aiming | **Standard layout**: left thumb moves, right thumb looks, fire-and-drag |
| Stale-import crash after a big refactor | A replaced module no longer exported old constants | `grep` for removed names to find leftover files |
| Console warnings (Clock, Rapier params, PCFSoftShadowMap) | Upstream libraries and a removed shadow type | Harmless upstream warnings, plus `shadows="percentage"` |

---

## Difficulty curve

Spike Rush sector 1 to 5:

| Stat | Sector 1 | Sector 5 |
|------|:--------:|:--------:|
| Starting defenders | 3 | 7 |
| Post-plant reinforcements | +2 | +5 |
| Respawn delay (pre-plant) | 16s | 8s |
| Respawn delay (post-plant) | 6s | 2.5s |
| Bot damage per hit | 6 | 12 |
| Time between shots | 1.1s | 0.65s |
| Reaction time | 0.7s | 0.35s |
| Sight range | 26 | 40 |
| Move speed | 1.0× | 1.3× |
| Simultaneous attackers | 2 | 3 |
| Time to plant | 120s | 80s |
| Fuse | 40s | 30s |
| Defuse time | 6s | 4s |

---

## Project structure

```
vector-zero/
├── index.html
├── public/
└── src/
    ├── main.tsx              # entry point
    ├── App.tsx               # layout, pointer-lock / visibility listeners
    ├── index.css             # global styles, HUD effects, lore cinematic
    ├── audio/
    │   └── audio.ts          # Web Audio synth: SFX + music scheduler
    ├── game/
    │   ├── Game.tsx          # Canvas, lights, post-processing, scene
    │   ├── World.tsx         # arena blocks, floor, grid (exports BLOCKS)
    │   ├── Player.tsx        # movement, jump, dash, spawn teleport
    │   ├── Weapon.tsx        # shooting, recoil, ADS, spread, impacts
    │   ├── Bots.tsx          # picks bot homes per mode and sector
    │   ├── Bot.tsx           # perception, A* movement, combat, respawn
    │   ├── Humanoid.tsx      # procedural animated bot model
    │   ├── SpikeSystem.tsx   # planting, defusing, beeping, nav arrow
    │   ├── SiteMarker.tsx    # node ring and light beam
    │   ├── MatchTimer.tsx    # pause-aware clock
    │   ├── Sky.tsx           # GLSL gradient sky
    │   ├── Skyline.tsx       # distant neon towers
    │   ├── Origin.tsx        # wireframe shapes and XYZ gizmo
    │   ├── TouchLook.tsx     # camera control for touch play
    │   ├── store.ts          # game state, rules, difficultyFor()
    │   ├── settings.ts       # menu and audio settings
    │   ├── shared.ts         # LOS, A*, spawn picker, bot tokens
    │   ├── play.ts           # unified "is playing" + touch input
    │   └── useKeys.ts        # keyboard state
    └── ui/
        ├── Menu.tsx          # title, mode select, sliders
        ├── Hud.tsx           # health, ammo, timer, objective, nav arrow
        ├── Results.tsx       # end-of-match stats
        ├── Lore.tsx          # typewriter lore cinematic
        ├── Crosshair.tsx
        └── TouchControls.tsx # joystick, look zone, buttons
```

---

## Getting started

**Requirements:** Node.js 20 or newer, and Git.

```bash
git clone https://github.com/YOURNAME/vector-zero.git
cd vector-zero
npm install
npm run dev
```

Open the URL it prints (usually `http://localhost:5173`).

**Test on your phone** (same Wi-Fi):

```bash
npm run dev -- --host
```

Then open the "Network" URL on your phone.

**Production build:**

```bash
npm run build
npm run preview
```

---

## Deploying

Vector Zero is a static site with **no backend**, so it hosts for free on **Cloudflare Pages**:

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- Connect the GitHub repo, and every push to `main` redeploys automatically.

---

## Roadmap

- [x] First-person controller with physics
- [x] Weapon, recoil, headshots, aim-down-sights
- [x] Procedural audio and music
- [x] Bots with perception and A\* pathfinding
- [x] Deathmatch and Spike Rush (5 sectors, 3 lives)
- [x] Lore cinematic and in-world lore geometry
- [x] Touch controls
- [ ] **Hot Zones** mode (relocating capture zone)
- [ ] More abilities (flash, smoke) with cooldown HUD
- [ ] Free `.glb` character models (Quaternius / Mixamo)
- [ ] Multiple maps
- [ ] Graphics quality settings
- [ ] Online multiplayer with Cloudflare Workers and Durable Objects
- [ ] Leaderboards

---

## Credits and legal

- Built with [Three.js](https://threejs.org), [React Three Fiber](https://docs.pmnd.rs/react-three-fiber), [drei](https://github.com/pmndrs/drei), [Rapier](https://rapier.rs), [postprocessing](https://github.com/pmndrs/postprocessing), [Zustand](https://github.com/pmndrs/zustand), [React](https://react.dev) and [Vite](https://vitejs.dev).
- All audio is generated at runtime. There are no third-party sound files.
- All characters, abilities, maps, names and lore are original to this project. Vector Zero is inspired by the general tactical-shooter genre and is **not affiliated with or endorsed by** any other game or studio.

Add a `LICENSE` file of your choice (MIT is a common option) before accepting contributions.

<div align="center">

**`( 0 , 0 , 0 )` — RESET THE SIMULATION.**

</div>