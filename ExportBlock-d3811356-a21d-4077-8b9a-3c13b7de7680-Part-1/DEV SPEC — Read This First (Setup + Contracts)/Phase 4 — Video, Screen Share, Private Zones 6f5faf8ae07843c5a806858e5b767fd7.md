# Phase 4 — Video, Screen Share, Private Zones

**Goal of this phase:** see the people you are talking to, share your screen with them, and have real private rooms.

Audio was the hard part and it is behind you. Video rides on the peer connections you already built.

**Effort:** 12 to 18 hours.

## P4.1 Read zones from the map

**Goal:** a function that answers "which room is this point in".

**Files:** `src/game/zones.ts`, `src/media/proximity.ts`

**Instructions:**

- On scene creation, read the `objects` object layer from the Tiled map. Collect every object named `zone` into an array of `{ zoneId, x, y, width, height }`, reading `zoneId` from its custom properties.
- Export `zoneAt(x, y): string | null` which returns the `zoneId` of the first rectangle containing that point, or null.
- **Replace the stub from P3.3 with this real implementation.** The call sites in `proximity.ts` and `volume.ts` already exist and should not need changing. If they do need changing, P3.3 was implemented wrong.
- **Test the point against the avatar's feet, not the sprite centre.** Use roughly `y + 12`. Otherwise you count as being in a room while your feet are still in the corridor, which feels wrong and looks like a bug.
- Handle overlapping zones by returning the first match and log a warning, since overlapping zones are a map authoring mistake.

**Acceptance test:** add the current zone id to the debug overlay. Walk into a meeting room and watch it change from null to `meeting-room-1`. Walk out and watch it return to null. The transition should happen exactly at the doorway.

**Commit:** `feat: read zones from tiled map`

## P4.2 Verify the zone override

**Goal:** prove that rooms are genuinely private.

**Files:** none, this is a test ticket

**Instructions:** no new code. The logic already exists from P3.3. This ticket exists because **this is a privacy guarantee and privacy guarantees get tested deliberately, not assumed.**

Run these four scenarios with two tabs and confirm each one:

1. **Both inside the same room.** Connected, full volume regardless of how far apart they stand inside it.
2. **One inside, one directly outside the wall, one tile away.** **Not connected. Zero audio.** This is the one that matters.
3. **Both in different rooms.** Not connected.
4. **Both outside all rooms.** Normal distance rules apply.

If scenario 2 leaks any audio at all, stop and fix `shouldConnect`. Almost certainly a model has implemented zones as an addition to distance instead of a replacement for it.

**Acceptance test:** all four scenarios behave exactly as described.

**Commit:** `test: verify zone privacy override`

## P4.3 Zone entry feedback

**Goal:** people know when they are in a private room.

**Files:** `src/ui/Toolbar.tsx`, `src/state/store.ts`, `src/game/MainScene.ts`

**Instructions:**

- Push the current zone id into the zustand store whenever it changes, not on a timer.
- Show a small pill near the top of the screen reading something like "Private: Meeting Room 1" whenever you are inside a zone.
- Add a subtle visual treatment to the room itself, for example a slightly tinted floor overlay, so the boundary is visible before you cross it.
- Play a very short, very quiet sound on entering and leaving a zone. Keep it subtle. If it is annoying after the tenth time, it is too loud.

**Why this matters:** a private room that gives no signal that it is private is a trust problem. People need to know when they are on the record and when they are not.

**Acceptance test:** the pill appears and disappears exactly as your feet cross the doorway.

**Commit:** `feat: add zone entry feedback`

## P4.4 Add video tracks

**Goal:** camera video flowing to your current bubble.

**Files:** `src/media/localMedia.ts`, `src/media/PeerConnection.ts`

**The trap to avoid:** adding and removing tracks triggers renegotiation, a full offer and answer exchange. Doing that every time someone toggles their camera causes a storm of renegotiations that will break your connections.

**The fix, reserve the slot upfront:**

- At peer connection creation, call `addTransceiver("video", { direction: "sendrecv" })` **even when the camera is off.** This reserves a video slot in the very first negotiation.
- When the camera turns on, get the video track and call `sender.replaceTrack(videoTrack)` on that existing transceiver. **`replaceTrack` does not require renegotiation.** This one detail is the difference between video that works and video that intermittently breaks everything.
- When the camera turns off, call `replaceTrack(null)` and stop the local track so the camera light goes off. People care about the camera light.
- Extend `getLocalAudio` into `getLocalVideo` using `VIDEO_CONSTRAINTS` from config. 320 by 240 at 20 frames per second is deliberate. Full HD video times 4 peers will melt a laptop and buys you nothing at the size these tiles render.
- Broadcast `{ t: "flags", cam: true/false }` so others can show the right state.

**Acceptance test:** toggle your camera on and off ten times in a row while connected. Audio must never drop and the connection must never renegotiate visibly. Check `chrome://webrtc-internals` to confirm you are not seeing repeated offer and answer cycles.

**Commit:** `feat: add video with pre negotiated transceiver`

## P4.5 Video tiles

**Goal:** a clean strip of faces for whoever is in your bubble.

**Files:** `src/ui/VideoTiles.tsx`, `src/state/store.ts`

**Instructions:**

- A horizontal strip of tiles floating at the top of the screen, above the canvas.
- Show at most `MAX_VIDEO_TILES`, which is 4. When more people are in the bubble, **sort by distance and show the closest four.** The others show as small avatar chips with names.
- Each tile: the video element, the person's name, a muted icon when relevant, and a speaking indicator.
- If someone's camera is off, show their pixel avatar portrait on a solid colour background instead of a black rectangle. Black rectangles look broken.
- **Your own tile, if you show one, must be muted and mirrored.** Muted or you hear yourself echo. Mirrored because unmirrored self view is deeply unsettling.
- Animate tiles in and out with a short fade and scale. People appearing and vanishing instantly feels jarring.
- **Never recreate the video element when the store updates.** Key each tile by peer id and only assign `srcObject` once, in a `useEffect` keyed on the stream. Recreating the element restarts the video and causes flicker.

**Acceptance test:** walk into a group of five with cameras on. Exactly four tiles show, and they are the four closest. Walking around changes which four, smoothly.

**Commit:** `feat: add video tile strip`

## P4.6 Speaking indicator

**Goal:** know who is talking without staring at mouths.

**Files:** `src/media/PeerConnection.ts`, `src/ui/VideoTiles.tsx`, `src/game/RemotePlayer.ts`

**Instructions:**

- For each incoming audio stream, create a Web Audio `AnalyserNode` and read the volume level roughly 10 times a second.
- If the level is above a small threshold for more than about 200 milliseconds, mark that person as speaking. Add a short trailing delay before marking them silent so the indicator does not strobe between words.
- Show it two places: a ring around their video tile, and a subtle pulse on their avatar in the world.
- Do the same for your own microphone so people can confirm they are being picked up. **This is the single best fix for "can you hear me", because people can see their own level.**
- Use one shared `AudioContext` for the whole app. Creating one per peer will hit browser limits.

**Acceptance test:** speak and watch your own indicator light up. Have someone else speak and watch theirs. No strobing between words.

**Commit:** `feat: add speaking indicators`

## P4.7 Screen share

**Goal:** share a window with the people near you.

**Files:** `src/media/localMedia.ts`, `src/media/PeerConnection.ts`, `src/ui/VideoTiles.tsx`, `src/ui/Toolbar.tsx`

**Instructions:**

- A screen share button calls `navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })`.
- Reserve a **second** video transceiver at connection time, exactly like P4.4, dedicated to the screen. Two video slots per connection: camera and screen. This keeps them independent.
- `replaceTrack` the screen track onto that second transceiver.
- **Listen for the track's `ended` event.** Chrome shows its own "Stop sharing" bar, and if you only listen to your own button, the app thinks sharing is still active after the user stops it from Chrome's bar.
- When someone is sharing, their content takes over as a large panel and the face tiles shrink to a small row beside it.
- Show a clear "You are sharing your screen" indicator. People forget.
- Only one person can share at a time in v1. If someone else starts, the previous share stops. Keep this simple.

**Acceptance test:** share a window, confirm the other person sees it, stop from Chrome's own bar, and confirm the app correctly returns to normal.

**Commit:** `feat: add screen sharing`

## Phase 4 done checklist

- [ ]  Someone one tile outside a meeting room wall hears absolutely nothing
- [ ]  All four zone scenarios from P4.2 pass
- [ ]  The zone pill appears and disappears at the doorway
- [ ]  Camera toggles ten times without ever dropping audio
- [ ]  At most four video tiles show, always the closest four
- [ ]  Camera off shows an avatar portrait, not a black box
- [ ]  Speaking indicators work for you and for others
- [ ]  Screen share works, and stopping from Chrome's bar is handled
- [ ]  CPU stays reasonable with four video streams
- [ ]  Zero console errors
- [ ]  `NOTES.md` updated