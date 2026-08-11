# Phase 3 — Proximity Audio (The Real Product)

<aside>
🔥

This phase will take as long as Phases 0, 1 and 2 combined. That is normal. WebRTC is hard for professional engineers too. Work the tickets in order and do not skip P3.9, the debug overlay, because you cannot debug audio you cannot see.

</aside>

**Goal of this phase:** walk toward someone and hear them fade in. Walk away and hear them fade out. Across two real networks, with no echo and no dropouts.

**Effort:** 20 to 35 hours.

## Before you start: how WebRTC actually works

Read this once. Every ticket below makes more sense afterwards, and a model will produce better code if you can tell when it is confusing these steps.

To connect two browsers directly, four things must happen in order:

1. **Get your media.** `getUserMedia` gives you a microphone stream. Requires HTTPS or [localhost](http://localhost).
2. **Exchange descriptions.** One side creates an **offer**, a text blob describing what it can send. The other replies with an **answer**. These travel over your existing WebSocket. This is called signalling, and your PartyKit server is already the signalling server.
3. **Exchange network candidates.** Each browser discovers possible network routes to itself, called **ICE candidates**, and sends them to the other side, also over the WebSocket. A **STUN** server tells a browser its own public address. A **TURN** server relays traffic when a direct route is impossible.
4. **Media flows.** Once a route is agreed, audio flows browser to browser, never touching your server.

**The thing that trips everyone up:** steps 2 and 3 happen at the same time, not one after the other. Candidates start arriving before the answer does. Your code must handle candidates that arrive early by queueing them.

## P3.1 Microphone access

**Goal:** a working microphone stream with the correct constraints.

**Files:** `src/media/localMedia.ts`

**Instructions:**

- Export `async function getLocalAudio(): Promise<MediaStream>`.
- Call `navigator.mediaDevices.getUserMedia({ audio: AUDIO_CONSTRAINTS, video: false })` using the constant from config. **Never write the constraint object inline.** Those three flags are echo cancellation, noise suppression and auto gain control, and forgetting them is how you get a feedback nightmare.
- Cache the stream at module level. Calling `getUserMedia` twice creates two microphone captures and the second one often fails.
- Handle these errors explicitly and return a clear message for each:
    - `NotAllowedError`: the user denied permission.
    - `NotFoundError`: no microphone exists on this device.
    - `NotReadableError`: another app has the microphone locked, usually Zoom or Teams still running.
- Export `setMuted(muted: boolean)` which sets `enabled` on the audio track. **Mute by disabling the track, never by stopping it.** Stopping a track kills the capture and unmuting later requires renegotiating every peer connection.
- Export `getStream()` returning the cached stream or null.

**Acceptance test:** call `getLocalAudio()` from the console. Chrome shows the permission prompt and the tab shows a recording indicator. Call `setMuted(true)` and confirm the track's `enabled` becomes false.

**Commit:** `feat: add local microphone capture`

## P3.2 A minimal permission gate

**Goal:** ask for the microphone deliberately instead of ambushing people with a browser popup.

**Files:** `src/ui/Onboarding.tsx`, `src/App.tsx`

**Instructions:**

- A simple centred card before the game loads. A line of text explaining why the microphone is needed, and one button saying "Enable microphone and join".
- Only call `getLocalAudio()` when that button is clicked. **Never call it on page load.** A permission prompt with no context gets denied, and once denied it is painful to recover.
- On success, hide the card and mount the game.
- On failure, show the specific error message from P3.1 with a retry button.
- Keep this ugly for now. The real onboarding is Phase 5. Do not spend design time here.

**Acceptance test:** load the page. No prompt appears until you click. Deny permission and confirm you get a readable error, not a blank screen.

**Commit:** `feat: add microphone permission gate`

## P3.3 The proximity rules

**Goal:** pure functions that decide who should be connected and how loud they should be.

**Files:** `src/media/proximity.ts`, `src/media/volume.ts`

**Instructions:**

- Implement `distanceInTiles`, `shouldConnect` and `volumeFor` exactly as written in section 5 of the spec hub page. Copy the logic precisely.
- For now, `zoneAt(x, y)` should be a stub that always returns `null`. Zones arrive in Phase 4. Leave the call sites in place so nothing needs rewiring later.
- **These must be pure functions.** No side effects, no reading global state, no touching Phaser or the DOM. They take numbers in and return numbers or booleans out. That property is what makes them testable and is why they live in their own files.

**Acceptance test:** from the console, verify by hand:

- `shouldConnect` with two players 3 tiles apart and `alreadyConnected: false` returns true.
- The same pair 5 tiles apart with `alreadyConnected: false` returns false, but with `alreadyConnected: true` returns true. **This asymmetry is the hysteresis and it is the whole point. If both return the same answer, the implementation is wrong.**
- `volumeFor` returns 1 at 1 tile, 0 at 7 tiles, and something between 0.4 and 0.6 at 4 tiles.

**Commit:** `feat: add proximity and volume rules`

## P3.4 One peer connection

**Goal:** a class that manages exactly one WebRTC connection to exactly one person.

**Files:** `src/media/PeerConnection.ts`

**This is the hardest single file in the project. Give it its own session and do not rush it.**

**Instructions:**

- The class takes `peerId`, `myId`, a `sendSignal(data: SignalData)` callback, and the local `MediaStream`.
- Compute `this.isCaller = myId < peerId`. The smaller id always creates the offer. This is the glare fix from section 5.3.
- Create the `RTCPeerConnection` with the ICE servers from P3.6. Start with Google's public STUN, `stun:stun.l.google.com:19302`, then add TURN in P3.6.
- **Add the audio track immediately at construction time** with `addTrack`. Do not wait for negotiation.
- Wire these handlers:
    - `onicecandidate`: when the event has a candidate, send it as `{ kind: "ice", candidate }`.
    - `ontrack`: create an `HTMLAudioElement`, set `srcObject` to the incoming stream, set `autoplay = true`, and append it to the document body hidden. Store a reference so volume can be set later. **Start it at volume 0** and let the volume loop raise it, otherwise the first moment of connection blasts at full volume.
    - `onconnectionstatechange`: log the state. If it becomes `failed`, call `restartIce()` once. If it fails again, destroy and let PeerManager recreate it.
- Method `start()`: if `isCaller`, create an offer, set it as local description, send it. If not the caller, do nothing and wait.
- Method `handleSignal(data)`:
    - `offer`: set remote description, create answer, set local description, send answer.
    - `answer`: set remote description.
    - `ice`: if a remote description already exists, `addIceCandidate` immediately. **If it does not exist yet, push the candidate into a pending array and flush that array as soon as the remote description is set.** Skipping this queue is the single most common reason a connection silently never completes.
- Method `setVolume(v)`: clamp between 0 and 1 and assign to the audio element.
- Method `destroy()`: remove the audio element from the DOM, set `srcObject` to null, close the peer connection, clear all handlers. **Leaking audio elements means you keep hearing people who walked away.**

**Acceptance test:** temporarily hardcode a connection between two tabs with no proximity logic at all. You should hear each other. Check `pc.connectionState` reads `connected` in both consoles. Do not proceed until this works.

**Commit:** `feat: add peer connection wrapper`

## P3.5 The peer manager

**Goal:** automatically create and destroy peer connections as people walk around.

**Files:** `src/media/PeerManager.ts`

**Instructions:**

- Keep `Map<string, PeerConnection>` of active peers and `Map<string, number>` of pending teardown timers.
- Run an evaluation loop on a `setInterval` at 5 times a second. **Not every frame.** Peer management is expensive and 5 Hz is plenty.
- On each evaluation:
    1. Get the current player list and my own position from presence.
    2. For each other player, call `shouldConnect(me, them, this.peers.has(them.id))`.
    3. **If it says connect and no peer exists:** check `this.peers.size < MAX_PEERS` first. If under the cap, create a `PeerConnection` and call `start()`. If at the cap, skip and log a warning.
    4. **If it says connect and a teardown timer is pending for that peer:** cancel the timer. They walked back. This is the case that makes walking past someone feel natural instead of jarring.
    5. **If it says disconnect and a peer exists with no pending timer:** start a `setTimeout` for `TEARDOWN_GRACE_MS`. Only when it fires do you actually destroy the connection.
    6. For every player who has left the room entirely, destroy immediately with no grace period.
- Separately, in the **Phaser update loop**, call `setVolume(volumeFor(me, them))` on every active peer. Volume runs every frame because it is cheap and needs to be smooth. Connection management runs at 5 Hz because it is expensive.
- Route incoming `signal` messages from the socket to the matching peer's `handleSignal`. If a signal arrives for a peer that does not exist yet, **create the peer connection then**, because they decided to connect a moment before you did.

**Acceptance test:** two tabs. Walk toward each other. Audio connects around 4 tiles. Walk apart. Audio survives past 4 tiles and only drops past 6. Stand exactly on the boundary and wobble back and forth for thirty seconds. **The connection must not flap even once.**

**Commit:** `feat: add proximity driven peer manager`

## P3.6 TURN servers

**Goal:** connections that work between real networks, not just your wifi.

**Files:** `party/server.ts`, `src/media/PeerConnection.ts`

<aside>
🚨

Skipping this ticket is the most common way this kind of project dies. Everything works perfectly on your laptop, then fails for half your team, and you have no idea why. Roughly one connection in five needs a TURN relay.

</aside>

**Setup by hand, in the Cloudflare dashboard:**

1. Go to **Realtime**, then **TURN**, then create a new TURN key. You will need a card on file. Nothing charges you inside the free allowance of 1000 GB per month, and you will use a tiny fraction of that.
2. Note the Turn Token ID and the API token.

**Instructions:**

- **Never put the TURN API token in frontend code.** Anything in your React bundle is public. Put it in the PartyKit server as a secret using `npx partykit env add`.
- Add an HTTP route to the PartyKit server, `GET /ice`, which calls the Cloudflare API to mint short lived credentials, valid for around an hour, and returns the resulting `iceServers` array.
- On the client, fetch that endpoint once at startup and cache the result. Pass the returned array into every `RTCPeerConnection`.
- Keep Google's public STUN in the list as well. STUN is free and handles the majority of connections without ever touching TURN.

**Acceptance test:** the real one. Put one laptop on mobile hotspot and another on home wifi and confirm audio works. Then, to prove TURN itself works, open `chrome://webrtc-internals`, find your connection, and look at the selected candidate pair. If either side shows `relay`, TURN is doing its job.

**Commit:** `feat: add cloudflare turn with short lived credentials`

## P3.7 Mute

**Goal:** a mute button that actually works and that everyone can see.

**Files:** `src/ui/Toolbar.tsx`, `src/media/localMedia.ts`, `src/game/RemotePlayer.ts`

**Instructions:**

- A fixed toolbar at the bottom centre of the screen with a microphone button.
- Clicking it calls `setMuted` and sends `{ t: "flags", muted }` to the server so everyone else knows.
- **Everyone joins muted by default.** Not negotiable. An unmuted join into a room of eight people is how you get a screaming feedback loop on day one.
- Show a small microphone off icon above the avatar of anyone who is muted.
- Bind the spacebar as push to talk: held means unmuted, released means muted again. Bind `M` as a mute toggle. **Make sure neither key fires while a chat input is focused**, or typing the letter m will mute you mid sentence.

**Acceptance test:** mute in one tab and confirm the other tab both stops hearing you and shows the muted icon. Hold space and confirm you are heard only while held.

**Commit:** `feat: add mute control and push to talk`

## P3.8 The bubble ring

**Goal:** make the invisible audio logic visible.

**Files:** `src/game/MainScene.ts`, `src/game/RemotePlayer.ts`

**Instructions:**

- Draw a soft translucent circle on the ground under any avatar you are currently connected to, at a depth just above the ground layer and below the avatars.
- Set its alpha proportional to the current volume for that peer. Louder means more visible.
- Optionally draw a very faint circle around your own avatar at `BUBBLE_ENTER_TILES` radius so people learn the range intuitively.
- Use a `Phaser.GameObjects.Graphics` object, or a pre made soft circle PNG, which performs better.

**Why this ticket is not cosmetic:** proximity audio is confusing the first time you experience it. People do not know why they can suddenly hear someone. The ring teaches the mechanic in about two seconds and removes the need for any explanation. It is also your best debugging tool, because you can see connection state at a glance.

**Acceptance test:** rings appear and fade in sync with what you hear.

**Commit:** `feat: add proximity bubble ring`

## P3.9 The audio debug overlay

**Goal:** see the entire audio system state on screen at once.

**Files:** `src/ui/DebugOverlay.tsx`

**Instructions:** extend the overlay from P2.8 so that for every other person it shows a row with: name, distance in tiles to one decimal, whether a peer connection exists, the `connectionState`, the `iceConnectionState`, the current volume to two decimals, and whether a teardown timer is pending.

Also show a global count of active peers against `MAX_PEERS`.

**Do not treat this as optional.** Every hour you spend on this overlay saves you three hours of guessing later. When someone says "I could not hear Priya", this panel tells you instantly whether the problem was proximity, signalling, ICE, or volume.

**Acceptance test:** walk around and watch every value update live and match what you hear.

**Commit:** `feat: expand debug overlay with webrtc state`

## P3.10 The multi person stress test

**Goal:** proof it survives real humans.

**Instructions:** get four or more real people, on four different networks, into the space for twenty minutes. Ask them to move around, form groups, split, walk past each other, mute and unmute, refresh, and close their laptops.

**Log every single problem before fixing anything.** Fixing as you go means you stop testing.

Things to specifically watch for:

- CPU usage in Chrome's task manager. Above roughly 60 percent means the mesh is straining and `MAX_PEERS` needs lowering.
- Anyone who could not hear someone else, and whether it was one directional.
- Any audio that persisted after someone walked away, which means a leaked audio element.
- Any echo, and whether that person was on speakers.

**Acceptance test:** four people, twenty minutes, zero unexplained audio failures.

**Commit:** `test: multi person audio stress test`

## Phase 3 troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Nothing connects, no errors at all | Signals not routed to the right peer | Log every signal in and out on both sides and compare the ids |
| `connectionState` stuck on `connecting` | ICE candidates arriving before the remote description | Implement the pending candidate queue in P3.4 |
| Works on one wifi, fails between networks | No TURN | Complete P3.6 properly |
| Both sides create offers | Glare | Enforce `myId < peerId` for the caller role |
| Audio continues after someone leaves | Leaked audio element | Remove the element from the DOM in `destroy()`, not just close the connection |
| Painful echo | Constraints missing, or speakers | Verify `AUDIO_CONSTRAINTS`, ask for headphones |
| Connects then instantly disconnects | Hysteresis or grace period missing | Confirm enter and exit are different numbers and the timer exists |
| Laptop fan screaming | Too many peers | Lower `MAX_PEERS`, verify volume updates are not creating objects each frame |
| First moment of audio is deafening | Audio element starting at volume 1 | Start every audio element at 0 and let the volume loop raise it |

## Phase 3 done checklist

- [ ]  Audio connects automatically at 4 tiles and drops at 6
- [ ]  Volume fades smoothly rather than switching on and off
- [ ]  No flapping when standing on the boundary
- [ ]  Walking briefly out of range and back does not tear down the connection
- [ ]  Works between at least two genuinely different networks
- [ ]  TURN is configured and verifiable in `chrome://webrtc-internals`
- [ ]  Everyone joins muted, and mute state is visible to others
- [ ]  Push to talk works and does not fire while typing
- [ ]  No audio persists after someone walks away or leaves
- [ ]  Tested with four or more real people
- [ ]  Zero console errors
- [ ]  `NOTES.md` updated

<aside>
🎉

When this checklist is done, you have built the actual product. Everything after this is making it pleasant. Tell someone. This is the milestone worth celebrating.

</aside>