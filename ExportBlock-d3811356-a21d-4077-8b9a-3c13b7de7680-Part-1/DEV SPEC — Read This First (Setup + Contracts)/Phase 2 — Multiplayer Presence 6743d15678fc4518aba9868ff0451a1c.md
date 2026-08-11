# Phase 2 — Multiplayer Presence

**Goal of this phase:** several people walking around the same office at the same time, smoothly, with clean join and leave.

**Still no audio or video.** Media is Phase 3. Getting presence rock solid first means that when audio breaks later, you know it is the audio and not the plumbing.

**Effort:** 10 to 15 hours.

## P2.1 The room server

**Goal:** a PartyKit server that keeps a roster of players and broadcasts everyone's positions on a tick.

**Files:** `party/server.ts`

**Instructions:**

- Import `PlayerState`, `ClientMessage` and `ServerMessage` from `src/shared/types.ts`. Import `SERVER_TICK_HZ`, `EVICT_MS` from `src/shared/config.ts`. The server and client share these files deliberately.
- Keep a `Map<string, PlayerState>` of players, keyed by connection id. Also keep a `Map<string, number>` of last seen timestamps.
- On `onMessage`, parse the JSON and switch on `msg.t`:
    - `join`: create a `PlayerState` using the connection id as the player id, the name and avatarId from the message, the spawn coordinates, `dir: "down"`, everything else false. Set `isHost` to true only if this is the first player in the room. Send a `welcome` message back to just this connection containing their id and the full player list. Broadcast a `joined` message to everyone else.
    - `move`: update that player's x, y, dir, moving. Do not broadcast immediately, the tick handles it.
    - `ping`: update last seen. Nothing else.
    - `flags`: update ghost, muted, cam on that player if present in the message.
    - `signal`: forward it to the single connection whose id equals `msg.to`, wrapped as `{ t: "signal", from: senderId, data: msg.data }`. **The server must never inspect or modify the signal payload.** It is a dumb pipe.
    - `chat`: broadcast to everyone as a `chat` server message with the sender's name and a timestamp. Truncate text to `MAX_CHAT_LENGTH`.
- Every message also updates that connection's last seen timestamp.
- On `onClose` and `onError`, remove the player and broadcast `left`.
- Set up a repeating alarm or interval at `SERVER_TICK_HZ` that broadcasts `{ t: "tick", players: [...] }`. **Skip the broadcast entirely if nothing changed since the last tick.** Idle rooms should cost nothing.

**Acceptance test:** connect from two browser tabs, watch the server console log both joins, and see tick messages arriving in the browser console.

**Commit:** `feat: add room server with roster and tick`

## P2.2 Heartbeat and eviction

**Goal:** people whose laptop lid closed disappear instead of standing frozen forever.

**Files:** `party/server.ts`, `src/net/socket.ts`

**Instructions:**

- Client side, once connected, `setInterval` sending `{ t: "ping" }` every `HEARTBEAT_MS`. Clear the interval on disconnect.
- Server side, on every tick, check every player's last seen time. If it is older than `EVICT_MS`, remove them from the roster, broadcast `left`, and close their connection.
- Log evictions to the server console so you can see them happening.

**Why this is a separate ticket:** WebSocket close events are unreliable. A laptop lid closing, a phone sleeping, or wifi dying often produces no close event at all. Without heartbeats, that person's avatar stands in your office indefinitely. This has killed more virtual world demos than any other single bug.

**Acceptance test:** open two tabs, join both, then force quit one tab's process or turn off wifi on a second device. Within 15 seconds their avatar must vanish from the other screen.

**Commit:** `feat: add heartbeat and server side eviction`

## P2.3 The client socket

**Goal:** one connection, typed messages, automatic reconnect.

**Files:** `src/net/socket.ts`

**Instructions:**

- Use `PartySocket` from the `partysocket` package. It handles reconnection with backoff for you, which is why it is in the dependency list.
- Read the host from `import.meta.env.VITE_PARTYKIT_HOST`. The room name is hardcoded to `"office"` for now.
- Export a small module with: `connect(name, avatarId)`, `send(msg: ClientMessage)`, and `onMessage(handler: (msg: ServerMessage) => void)`.
- **Type the send function to only accept `ClientMessage`.** That single line of typing prevents an entire category of bug where the client sends a shape the server does not understand.
- Keep a module level list of handlers so both Phaser and React can subscribe.
- On reconnect, resend the `join` message automatically.

**Acceptance test:** connect, kill the PartyKit dev server, restart it, and watch the client reconnect on its own within a few seconds.

**Commit:** `feat: add typed client socket with reconnect`

## P2.4 Send your position

**Goal:** your movement reaches the server, efficiently.

**Files:** `src/game/MainScene.ts`, `src/game/LocalPlayer.ts`

**Instructions:**

- In the scene update, throttle to `POSITION_SEND_HZ` using an accumulated delta timer. **Do not send on every frame.** 60 sends per second per person will blow through free tier limits and gains you nothing.
- Only send if x, y, dir or moving actually changed since the last send. A person standing still should generate zero network traffic.
- Round x and y to whole numbers before sending. Sub pixel precision over the wire is wasted bytes.

**Acceptance test:** in Chrome DevTools, Network tab, WS, click the connection and watch the messages. Standing still should produce only pings. Walking should produce roughly 10 move messages a second.

**Commit:** `feat: throttled position broadcasting`

## P2.5 Remote players with interpolation

**Goal:** other people glide smoothly instead of teleporting.

**Files:** `src/game/RemotePlayer.ts`, `src/game/MainScene.ts`

**This is the most important ticket in the phase. Read it carefully.**

**The problem:** positions arrive 10 times a second, but the screen redraws 60 times a second. If you set the sprite position directly from the network, the avatar jumps in 6 frame steps and looks broken.

**The fix, interpolation with a render delay:**

- `RemotePlayer.ts` holds a small buffer of the last few `{ x, y, dir, moving, timestamp }` snapshots received.
- Render the avatar at a deliberate delay behind real time, roughly 100 milliseconds, which is one tick interval. So instead of drawing where they are now, you draw where they were 100 milliseconds ago, which you already know for certain.
- Every frame, find the two buffered snapshots that bracket `now minus 100ms`, and linearly interpolate between them. `Phaser.Math.Linear(a.x, b.x, t)`.
- If the buffer runs dry because their connection stalled, hold the last known position rather than snapping or extrapolating.
- Play walk or idle animation based on the `moving` flag of the snapshot being rendered.
- Apply the same depth sorting formula as the local player.

**Do not use physics bodies for remote players.** They are visual only. Collision is computed locally by each person for their own avatar. Giving remote players physics bodies causes people to push each other around and creates desync.

**Acceptance test:** two browser windows side by side. Walk in one. The avatar in the other must glide continuously with no visible stepping. Watch it closely for 30 seconds. If you see any stutter, the interpolation is wrong.

**Commit:** `feat: remote players with interpolated movement`

## P2.6 Roster management in the scene

**Goal:** joins and leaves add and remove sprites cleanly, with no ghosts and no duplicates.

**Files:** `src/game/MainScene.ts`, `src/net/presence.ts`

**Instructions:**

- `presence.ts` holds a `Map<string, PlayerState>` of everyone including yourself, plus `myId`.
- On `welcome`, set `myId` and populate the map, creating a `RemotePlayer` for everyone except yourself.
- On `joined`, create a `RemotePlayer` if one does not already exist for that id. **Guard against duplicates**, because a reconnect can deliver a join you already have.
- On `left`, destroy the sprite and its name label, then delete from the map.
- On `tick`, push snapshots into each remote player's buffer. If a tick contains an id you have no sprite for, create it. If you have a sprite for an id not in the tick, destroy it. The tick is the source of truth and this reconciliation self heals any missed message.
- On socket disconnect, destroy every remote player. On reconnect they come back from the fresh `welcome`.

**Acceptance test:** join with three tabs, refresh one repeatedly, close another. No duplicate avatars ever appear. No frozen avatars remain.

**Commit:** `feat: roster reconciliation for remote players`

## P2.7 Name labels

**Goal:** you can tell who is who.

**Files:** `src/game/RemotePlayer.ts`, `src/game/LocalPlayer.ts`

**Instructions:**

- Add a `Phaser.GameObjects.Text` above each avatar, roughly 22 pixels above the sprite origin, horizontally centred.
- Font size around 10 with a dark stroke of 3 pixels so it stays readable on any background.
- Update the label position every frame to follow the sprite.
- Set the label depth to the sprite depth plus 1.
- Your own label should be visually distinct, for example a subtly different colour, so you can find yourself instantly in a crowd.
- **Set `resolution: 2` on the text object**, otherwise text renders blurry inside a zoomed pixel art camera.

**Acceptance test:** names sit above the right heads, stay readable while moving, and do not lag behind the sprite.

**Commit:** `feat: add name labels above avatars`

## P2.8 The zustand bridge

**Goal:** React can show a participant list without Phaser destroying performance.

**Files:** `src/state/store.ts`, `src/game/MainScene.ts`, `src/ui/DebugOverlay.tsx`

**Instructions:**

- `store.ts` is a zustand store holding `myId`, `players` as an array of `{ id, name, distanceTiles }`, and `connectionStatus`.
- In the Phaser update loop, accumulate a timer and push to the store at `UI_SYNC_HZ`, which is 5 times a second. **Never in the per frame path.**
- Only push the minimal data the UI needs. Do not put sprite objects or raw Phaser references in the store.
- Build `DebugOverlay.tsx`, a small fixed position panel in a corner showing connection status, your id, and a list of everyone with their distance in tiles to one decimal place. Toggle it with the backtick key.

**Why the debug overlay matters:** in Phase 3 you will be debugging invisible audio logic. Being able to see live distances on screen turns an hour of guessing into a ten second glance. Build it now while it is cheap.

**Acceptance test:** the overlay shows live distances that change as you walk. Open Chrome's Performance tab and record five seconds. React should render around 5 times per second, not 60.

**Commit:** `feat: add zustand bridge and debug overlay`

## P2.9 The real network test

**Goal:** proof that it works outside your laptop.

**Instructions:**

- Push everything. Deploy the PartyKit server with `npm run party:deploy`.
- Send the live Cloudflare Pages URL to a friend or open it on your phone's hotspot on a second laptop.
- Both of you walk around for five minutes.

**What to watch for:** lag spikes, avatars that stutter, anyone who fails to appear, anyone who stays after leaving. Note every glitch and fix it before moving on. [**Localhost](http://Localhost) lies to you.** It has zero latency and zero packet loss, and neither of those is true of the real world.

**Acceptance test:** two people on genuinely different networks walk around together for five minutes with no visible problems.

**Commit:** `test: verified cross network presence`

## Phase 2 done checklist

- [ ]  Multiple people appear and move smoothly with no stuttering
- [ ]  Joining, leaving and refreshing all behave correctly
- [ ]  Closing a laptop lid removes that person within 15 seconds
- [ ]  Standing still generates no move traffic
- [ ]  The debug overlay shows accurate live distances
- [ ]  React renders at 5 per second, not 60
- [ ]  Verified working between two different physical networks
- [ ]  Zero console errors
- [ ]  `NOTES.md` updated

<aside>
⚠️

Do not start Phase 3 until every box above is ticked. Adding WebRTC on top of shaky presence means every future bug has two possible causes, and you will not be able to tell them apart.

</aside>