# DEV SPEC — Read This First (Setup + Contracts)

<aside>
📌

This is the master spec. Every phase page depends on the constants and types defined here. Do not let any model invent its own names for these things.

</aside>

## 0. How to use this document

The work is split into 7 phases. Each phase is its own page, listed at the bottom. Each phase contains numbered tickets. A ticket is one bounded unit of work that a model can complete in a single session and that you can test in under a minute.

**The loop, repeated for every ticket:**

1. Open a fresh chat in Cursor.
2. Paste the prompt template below, filled in with the ticket.
3. Let the model write the code.
4. Run the acceptance test written in the ticket.
5. If it passes, `git add -A` then `git commit -m "<the commit message in the ticket>"`.
6. If it fails, paste the exact console error back. After three failed attempts, `git reset --hard HEAD` and start the ticket over with a differently worded prompt.
7. Move to the next ticket. Never skip ahead.

### The prompt template

Copy this exactly, every time. The first four lines are what stop a cheap model from wandering off and rewriting your project.

```
You are working on an existing TypeScript project. Read AGENTS.md in the repo root before doing anything.

RULES:
- Only modify the files listed under FILES below. Do not touch any other file.
- Do not refactor, rename, or "improve" existing code that is not part of this ticket.
- Do not add new npm dependencies unless the ticket explicitly names them.
- Use the exact constant names from src/shared/config.ts and the exact type names from src/shared/types.ts. Do not invent new names for existing concepts.
- Write plain, obvious code. No clever abstractions. No premature generalisation.
- If something in the ticket is ambiguous, ask me before writing code.

TICKET: <paste ticket id and title>

GOAL:
<paste the ticket goal>

FILES:
<paste the file list>

INSTRUCTIONS:
<paste the full instructions>

ACCEPTANCE TEST:
<paste the acceptance test>

When you are done, tell me in one short paragraph what you changed and exactly what I should click or type to verify it.
```

### Rules that apply to every single ticket

- **Never run two tickets in one chat session.** Context bleed is how models start editing files they should not touch.
- **Commit after every green acceptance test.** No exceptions. This is your only real safety net.
- **Keep two browser windows open all day**, one normal and one incognito. Multiplayer bugs only exist with multiple players.
- **Keep the Chrome DevTools console open.** When something breaks, the answer is almost always already printed there. Copy the error text, do not paraphrase it.

## 1. Environment setup

Do these once, before Phase 0. Every step is a real thing you type or click.

1. **Install Node.js.** Go to [nodejs.org](http://nodejs.org), download the LTS version, install it. Then open Terminal and run `node -v`. You should see something like `v22.x.x`. If you see "command not found", the install did not work, redo it.
2. **Install Git.** On Mac, run `git --version` in Terminal. If it is missing it will prompt you to install developer tools, accept. On Windows, download from [git-scm.com](http://git-scm.com).
3. **Install Cursor.** [cursor.com](http://cursor.com), download, install, sign in.
4. **Install Google Chrome.** This project is Chrome only. Do not test in Safari.
5. **Create a GitHub account** at [github.com](http://github.com) if you do not have one.
6. **Create a Cloudflare account** at [dash.cloudflare.com](http://dash.cloudflare.com). Free plan. You will need to add a card later for TURN in Phase 3, but nothing charges you inside the free allowance.
7. **Install Tiled**, the map editor, from [mapeditor.org](http://mapeditor.org). Free.

That is the whole toolchain. Nothing else gets installed globally.

## 2. Repository structure

This is the exact shape of the project. Create these folders in Phase 0 and never reorganise them. When a ticket says "edit `src/media/PeerManager.ts`", it means this file and no other.

```
gather-clone/
├─ AGENTS.md                 project rules, read by the model every session
├─ NOTES.md                  your own plain English notes
├─ package.json
├─ index.html
├─ vite.config.ts
├─ tsconfig.json
├─ partykit.json
├─ public/
│  └─ assets/
│     ├─ tilesets/office.png
│     ├─ maps/office.json
│     └─ characters/char1.png ... char6.png
├─ party/
│  └─ server.ts              the PartyKit room, runs on Cloudflare
└─ src/
   ├─ main.tsx               React entry point
   ├─ App.tsx                top level layout, decides onboarding vs game
   ├─ shared/
   │  ├─ types.ts            message protocol, shared by client and server
   │  └─ config.ts           every tunable number in the project
   ├─ game/
   │  ├─ PhaserGame.tsx      React component that mounts and unmounts Phaser
   │  ├─ MainScene.ts        the Phaser scene, owns the map and all sprites
   │  ├─ LocalPlayer.ts      your own avatar, keyboard input
   │  ├─ RemotePlayer.ts     other people's avatars, interpolated
   │  └─ zones.ts            reads zone rectangles from the map
   ├─ net/
   │  ├─ socket.ts           the single WebSocket connection
   │  └─ presence.ts         roster of who is in the room
   ├─ media/
   │  ├─ localMedia.ts       microphone and camera access
   │  ├─ PeerConnection.ts   one WebRTC connection to one person
   │  ├─ PeerManager.ts      decides who to connect to and when
   │  ├─ proximity.ts        the distance and zone rules
   │  └─ volume.ts           the distance to volume curve
   ├─ state/
   │  └─ store.ts            zustand store, the bridge between Phaser and React
   └─ ui/
      ├─ Onboarding.tsx
      ├─ Toolbar.tsx
      ├─ VideoTiles.tsx
      ├─ ChatPanel.tsx
      ├─ ParticipantList.tsx
      └─ DebugOverlay.tsx
```

### The one architectural rule that matters

**Phaser owns the canvas. React owns everything floating on top of it. They never render each other.**

Phaser runs at 60 frames per second. React must not. If you connect Phaser's update loop directly to React state, the app will render 60 times a second and the browser will melt.

The bridge is `src/state/store.ts`. Phaser writes into it, but **at most 5 times per second**, and only the small amount of data the UI actually needs, which is the list of who is nearby and how far away. Everything else stays inside Phaser.

## 3. src/shared/config.ts

Create this file in Phase 0 exactly as written. Every later ticket refers to these names. Tuning the product later means editing numbers here and nowhere else.

```tsx
// src/shared/config.ts

// World
export const TILE_SIZE = 32               // pixels per tile
export const PLAYER_SPEED = 160           // pixels per second

// Networking
export const POSITION_SEND_HZ = 10        // how often the client sends its position
export const SERVER_TICK_HZ = 10          // how often the server broadcasts everyone
export const HEARTBEAT_MS = 5000          // client pings this often
export const EVICT_MS = 15000             // server removes a silent player after this
export const UI_SYNC_HZ = 5               // how often Phaser pushes data to React

// Proximity, measured in tiles
export const BUBBLE_ENTER_TILES = 4       // get this close and you connect
export const BUBBLE_EXIT_TILES = 6        // move this far and you disconnect
export const TEARDOWN_GRACE_MS = 1500     // wait this long before actually closing a peer

// Volume falloff, measured in tiles
export const FULL_VOLUME_TILES = 2        // full volume at or inside this distance
export const SILENCE_TILES = 6            // silent at or beyond this distance

// Limits
export const MAX_PEERS = 6                // hard cap on simultaneous peer connections
export const MAX_VIDEO_TILES = 4          // hard cap on visible video tiles
export const MAX_CHAT_LENGTH = 500

// Media constraints
export const AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
}

export const VIDEO_CONSTRAINTS: MediaTrackConstraints = {
  width: { ideal: 320 },
  height: { ideal: 240 },
  frameRate: { ideal: 20, max: 24 },
}
```

<aside>
💡

Why enter is 4 tiles and exit is 6: if both numbers were the same, standing exactly on the boundary would connect and disconnect you dozens of times a second. Two different thresholds is called hysteresis, and it is the difference between a product that feels solid and one that feels haunted.

</aside>

## 4. src/shared/types.ts

This is the complete network protocol. The client and the PartyKit server both import from this file, which means they can never disagree about message shapes. Create it exactly as written.

```tsx
// src/shared/types.ts

export type Dir = "up" | "down" | "left" | "right"

export type PlayerState = {
  id: string          // assigned by the server, never by the client
  name: string
  avatarId: number    // 1 to 6
  x: number           // world pixels, not tiles
  y: number
  dir: Dir
  moving: boolean
  ghost: boolean      // ghost mode, invisible to proximity
  muted: boolean
  cam: boolean        // camera currently on
  isHost: boolean
}

export type SignalData =
  | { kind: "offer"; sdp: string }
  | { kind: "answer"; sdp: string }
  | { kind: "ice"; candidate: RTCIceCandidateInit }

// Messages the browser sends to the server
export type ClientMessage =
  | { t: "join"; name: string; avatarId: number }
  | { t: "move"; x: number; y: number; dir: Dir; moving: boolean }
  | { t: "ping" }
  | { t: "chat"; scope: "room" | "nearby"; text: string }
  | { t: "signal"; to: string; data: SignalData }
  | { t: "flags"; ghost?: boolean; muted?: boolean; cam?: boolean }
  | { t: "host"; action: "mute" | "kick"; target: string }
  | { t: "mapSave"; map: unknown }

// Messages the server sends to the browser
export type ServerMessage =
  | { t: "welcome"; youId: string; players: PlayerState[] }
  | { t: "tick"; players: PlayerState[] }
  | { t: "joined"; player: PlayerState }
  | { t: "left"; id: string }
  | {
      t: "chat"
      fromId: string
      fromName: string
      scope: "room" | "nearby"
      text: string
      ts: number
    }
  | { t: "signal"; from: string; data: SignalData }
  | { t: "forceMute" }
  | { t: "kicked" }
  | { t: "mapUpdate"; map: unknown }
```

## 5. The three core algorithms

Every model that touches this project must implement these exactly. Getting any of them subtly wrong produces a product that works in the demo and falls apart in real use.

### 5.1 Should these two people be connected

Lives in `src/media/proximity.ts`. Runs on every client independently. The server has no opinion about proximity.

```tsx
function shouldConnect(
  me: PlayerState,
  them: PlayerState,
  alreadyConnected: boolean,
): boolean {
  // Ghost mode wins over everything
  if (me.ghost || them.ghost) return false

  const myZone = zoneAt(me.x, me.y)      // string id, or null
  const theirZone = zoneAt(them.x, them.y)

  // Zones override distance completely. This is a privacy rule, not a nicety.
  if (myZone !== null || theirZone !== null) {
    return myZone === theirZone
  }

  const d = distanceInTiles(me, them)
  // Hysteresis: the threshold depends on whether we are already connected
  const threshold = alreadyConnected ? BUBBLE_EXIT_TILES : BUBBLE_ENTER_TILES
  return d <= threshold
}

function distanceInTiles(a: PlayerState, b: PlayerState): number {
  const dx = (a.x - b.x) / TILE_SIZE
  const dy = (a.y - b.y) / TILE_SIZE
  return Math.sqrt(dx * dx + dy * dy)
}
```

**Read the zone rule again.** If you are inside a meeting room and someone stands one tile away on the other side of the wall, they hear nothing. If either person is in any zone, distance stops mattering entirely and only zone identity counts. A model that implements zones as "a bonus, in addition to distance" has built a privacy leak.

### 5.2 How loud should they be

Lives in `src/media/volume.ts`. Called every animation frame for every connected peer.

```tsx
function volumeFor(me: PlayerState, them: PlayerState): number {
  const myZone = zoneAt(me.x, me.y)
  const theirZone = zoneAt(them.x, them.y)

  // Inside a shared zone everyone is at full volume, distance does not matter
  if (myZone !== null && myZone === theirZone) return 1

  const d = distanceInTiles(me, them)
  if (d <= FULL_VOLUME_TILES) return 1
  if (d >= SILENCE_TILES) return 0

  // Normalise to 0..1 across the falloff band, then curve it
  const t = (d - FULL_VOLUME_TILES) / (SILENCE_TILES - FULL_VOLUME_TILES)
  // Cosine curve. Softer and more natural than a straight line.
  return (Math.cos(t * Math.PI) + 1) / 2
}
```

Apply the result with `audioElement.volume = volumeFor(me, them)`. Clamp it between 0 and 1 before assigning, because the browser throws if you hand it anything outside that range.

### 5.3 Who makes the offer

When two people both decide to connect at the same instant, both send an offer, both get confused, and the connection fails. This is called glare and it is the number one cause of "it works sometimes".

The fix is a rule both sides can compute without talking:

```tsx
// The peer with the lexicographically smaller id creates the offer.
// The other one waits and answers. Both sides run this and always agree.
const iAmTheCaller = myId < theirId
```

No negotiation about who negotiates. Just compare two strings.

## 6. [AGENTS.md](http://AGENTS.md), to create in Phase 0

This file lives in your repo root and is the single most valuable thing you will write. Every model session reads it. Paste this in and update the "Current phase" line as you go.

```markdown
# Project rules

A browser only 2D virtual office. Users walk pixel avatars around a map and
automatically get proximity audio and video with people near them.

## Current phase
Phase 0. Do not build anything from later phases.

## Stack, do not change any of this
- Vite, React 18, TypeScript
- Phaser 3 for the 2D world
- PartyKit on Cloudflare Durable Objects for realtime state and signalling
- Plain WebRTC peer to peer mesh for media. THERE IS NO SFU. Do not add one.
- zustand for shared UI state
- Cloudflare Pages for hosting

## Hard rules
- Phaser owns the canvas. React owns the DOM overlay. They never render each other.
- Phaser pushes to the zustand store at most 5 times per second, never per frame.
- All tunable numbers live in src/shared/config.ts. Never hardcode a number
  that already has a constant.
- All network messages use the types in src/shared/types.ts. Never invent a
  new message shape without adding it there first.
- Proximity is computed on the client. The server never decides who hears whom.
- Zone membership overrides distance completely.
- Every peer connection uses hysteresis: connect at BUBBLE_ENTER_TILES,
  disconnect at BUBBLE_EXIT_TILES.
- No new npm packages unless the ticket names them.
- Plain obvious code. No clever abstractions.

## Known traps
- Bubble flapping on the boundary. Solved by hysteresis plus TEARDOWN_GRACE_MS.
- Glare. The peer with the smaller id always creates the offer.
- Ghost peers when a laptop lid closes. Solved by heartbeat plus server eviction.
- Echo. Always pass AUDIO_CONSTRAINTS to getUserMedia. Join muted by default.
```

## 7. The universal acceptance checklist

Before you mark *any* phase complete, all of these must be true. If one is false, the phase is not done, no matter how good the demo looked.

- [ ]  `npm run build` completes with zero TypeScript errors.
- [ ]  The Chrome console has zero red errors during normal use.
- [ ]  The deployed URL works, not just [localhost](http://localhost).
- [ ]  Two browsers, one normal and one incognito, both behave correctly.
- [ ]  Refreshing the page recovers cleanly with no duplicate avatars left behind.
- [ ]  Closing a tab removes that person from everyone else's screen within 15 seconds.
- [ ]  `NOTES.md` describes every file added during the phase, in your own words.
- [ ]  Everything is committed and pushed.

## 8. Troubleshooting, the ten things that will actually happen

| Symptom | Almost certainly | Fix |
| --- | --- | --- |
| Blank white page | A JavaScript error on load | Open console, read the first red line, that is the one that matters |
| Avatar walks through walls | Collision property not set on the tileset, or the wrong layer name | In Tiled, check the `collides` property is on the tiles, and the layer is named exactly `walls` |
| Other avatars teleport instead of gliding | Interpolation missing, rendering raw network positions | Implement the interpolation buffer from ticket P2.5 |
| Browser fans spin up, everything lags | React re rendering every frame | Phaser must push to zustand at UI_SYNC_HZ, not in the update loop |
| Audio connects then instantly drops | Missing hysteresis, or missing grace period | Verify enter and exit thresholds are different numbers |
| Terrible echo | Constraints not applied, or someone on speakers | Confirm AUDIO_CONSTRAINTS is passed, ask them to use headphones |
| Works on [localhost](http://localhost), fails between two real networks | No TURN configured | Complete ticket P3.7, this is not optional |
| Peer stuck in `connecting` forever | Glare, both sides offered | Enforce the smaller id rule from section 5.3 |
| Someone's avatar frozen forever | Heartbeat or eviction missing | Complete ticket P2.2 |
| Camera permission never asked | Not on HTTPS or [localhost](http://localhost) | Browsers block media on plain HTTP, deploy properly or use [localhost](http://localhost) |

## 9. Phase index

Work them in order. Do not start a phase until the previous one passes its checklist.

| Phase | What you get at the end | Rough effort |
| --- | --- | --- |
| Phase 0 | An empty app deployed on a real URL | 3 to 5 hours |
| Phase 1 | A single player pixel office you can walk around | 8 to 12 hours |
| Phase 2 | Multiple people walking around together | 10 to 15 hours |
| Phase 3 | Proximity audio. The actual product. | 20 to 35 hours |
| Phase 4 | Video, screen share, private rooms | 12 to 18 hours |
| Phase 5 | Onboarding, chat, controls, polish | 12 to 18 hours |
| Phase 6 | The drag and drop map editor and interactive objects | 15 to 25 hours |

Phase pages are the sub pages of this document.

[Phase 0 — Foundation](DEV%20SPEC%20%E2%80%94%20Read%20This%20First%20(Setup%20+%20Contracts)/Phase%200%20%E2%80%94%20Foundation%20783cfe894b9a42faa46e5c617b8eccea.md)

[Phase 1 — The World (Single Player)](DEV%20SPEC%20%E2%80%94%20Read%20This%20First%20(Setup%20+%20Contracts)/Phase%201%20%E2%80%94%20The%20World%20(Single%20Player)%20270741fe2d69410c991c3532df1ccd05.md)

[Phase 2 — Multiplayer Presence](DEV%20SPEC%20%E2%80%94%20Read%20This%20First%20(Setup%20+%20Contracts)/Phase%202%20%E2%80%94%20Multiplayer%20Presence%206743d15678fc4518aba9868ff0451a1c.md)

[Phase 4 — Video, Screen Share, Private Zones](DEV%20SPEC%20%E2%80%94%20Read%20This%20First%20(Setup%20+%20Contracts)/Phase%204%20%E2%80%94%20Video,%20Screen%20Share,%20Private%20Zones%206f5faf8ae07843c5a806858e5b767fd7.md)

[Phase 3 — Proximity Audio (The Real Product)](DEV%20SPEC%20%E2%80%94%20Read%20This%20First%20(Setup%20+%20Contracts)/Phase%203%20%E2%80%94%20Proximity%20Audio%20(The%20Real%20Product)%205404524528c243509b8f35c58122d919.md)

[Phase 6 — Map Editor and Interactive Objects](DEV%20SPEC%20%E2%80%94%20Read%20This%20First%20(Setup%20+%20Contracts)/Phase%206%20%E2%80%94%20Map%20Editor%20and%20Interactive%20Objects%202fa9513b102748fcaf7b090eda5b4e0a.md)

[Phase 5 — Product Layer (Make It Usable)](DEV%20SPEC%20%E2%80%94%20Read%20This%20First%20(Setup%20+%20Contracts)/Phase%205%20%E2%80%94%20Product%20Layer%20(Make%20It%20Usable)%200bc8e94b1e8045219151b520d8499049.md)