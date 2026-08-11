# Phase 6 — Map Editor and Interactive Objects

<aside>
🔒

Do not start this phase until your team has actually used the space at least twice on their own. This phase is where scope creep kills projects. It is here because you asked for a light editor, and because live rearranging is genuinely delightful, but it is worth nothing if nobody is using the office in the first place.

</aside>

**Goal of this phase:** rearrange the office from inside the browser, live, while people are standing in it. No Tiled, no redeploy.

**Effort:** 15 to 25 hours.

## P6.1 Server side map storage

**Goal:** the map lives on the server, not in a static file.

**Files:** `party/server.ts`, `src/game/MainScene.ts`

**Instructions:**

- Use the PartyKit Durable Object storage API to persist a map document under a single key.
- The document shape: `{ mapVersion: number, baseMap: "office", objects: PlacedObject[], zones: ZoneDef[] }`.
- **Do not store the whole Tiled tilemap on the server.** The base map JSON stays a static file loaded from `public/assets/maps/office.json`. The server stores only the **overlay**: furniture placed by the editor, zones, and interactive objects. This keeps the stored document small, keeps the base level design in Tiled where it belongs, and keeps you inside free tier storage limits easily.
- On first run with no stored document, seed it from the zones already authored in the Tiled map so nothing is lost.
- Include the map document in the `welcome` message so a joining client has it immediately.
- Increment `mapVersion` on every save. Clients ignore any update with a version lower than or equal to the one they already have, which prevents out of order updates rewinding the map.

**Acceptance test:** save something, restart the PartyKit dev server, rejoin, and confirm your change survived.

**Commit:** `feat: persist map overlay in durable object storage`

## P6.2 Editor mode

**Goal:** a distinct mode where clicking edits the world instead of doing nothing.

**Files:** `src/ui/Editor.tsx`, `src/game/MainScene.ts`, `src/state/store.ts`

**Instructions:**

- A toolbar button, host only, toggling `editMode` in the store.
- In edit mode: show a grid overlay aligned to `TILE_SIZE`, show a palette panel on the left, and change the cursor.
- **Movement keys stay active in edit mode.** You need to walk to the part of the office you are editing. Do not build a separate free flying camera in v1, it is more work and less intuitive.
- Give the whole screen a subtle coloured border and a persistent "Editing" pill so you never forget which mode you are in.
- Everyone else keeps using the space normally while you edit. **Editing must never block anyone.**

**Acceptance test:** toggle in and out. The grid appears and disappears. Nothing else changes behaviour.

**Commit:** `feat: add editor mode toggle`

## P6.3 Place and move furniture

**Goal:** drag a desk out of a palette and drop it in the room.

**Files:** `src/ui/Editor.tsx`, `src/game/MainScene.ts`

**Instructions:**

- The palette is a scrollable grid of thumbnails from your tileset, grouped into categories such as desks, chairs, plants, decor, walls. Define this list as a static array in a single file, roughly 30 to 50 items. **Do not try to auto generate the palette from the tileset.** Hand curating 40 items takes twenty minutes and produces a far better result.
- Click a palette item to arm it, then click in the world to place it. **Snap to the tile grid** using `Math.floor(x / TILE_SIZE) * TILE_SIZE`.
- Show a translucent preview sprite following the cursor before placing.
- Each placed object is `{ id, tileKey, x, y, rotation, collides }`.
- Click an existing placed object to select it. Selected objects show a highlight outline and a small floating control bar with rotate, toggle collision, duplicate, and delete.
- Drag a selected object to move it. Delete key and Backspace both delete.
- **Ctrl+Z undoes the last placement.** Keep an in memory stack of the last 20 operations. This is not optional. Editors without undo are unusable and people will not experiment without it.
- Escape disarms the current tool and deselects.

**Acceptance test:** place ten items, move some, rotate some, delete some, undo five times. Everything behaves as expected and objects snap cleanly to the grid.

**Commit:** `feat: add furniture placement tools`

## P6.4 Zone drawing

**Goal:** create a private meeting room by dragging a rectangle.

**Files:** `src/ui/Editor.tsx`, `src/game/zones.ts`

**Instructions:**

- A zone tool in the palette. Click and drag to draw a rectangle, snapped to the tile grid.
- On release, prompt for a name. Generate the `zoneId` as a slug of that name.
- Render existing zones in edit mode as translucent coloured rectangles with the name labelled in the corner. Assign each zone a different hue so overlapping mistakes are visible.
- Selected zones can be resized by dragging their corners, moved, renamed, or deleted.
- **Warn on overlapping zones** at draw time, because `zoneAt` returns only the first match and overlaps behave unpredictably.
- Zones update `zoneAt` live, which means proximity audio changes the moment you finish drawing. Test this deliberately.

**Acceptance test:** draw a zone around two people who are currently talking to a third person outside it. The third person must immediately be cut off.

**Commit:** `feat: add zone drawing tool`

## P6.5 Interactive objects

**Goal:** a whiteboard on the wall that actually opens a whiteboard.

**Files:** `src/ui/Editor.tsx`, `src/ui/ObjectPanel.tsx`, `src/game/MainScene.ts`

**Instructions:**

- An interactive object is a placed object with extra fields: `{ interactive: true, label: string, url: string, iconKey: string }`.
- In the editor, placing one opens a small form for the label and the URL.
- In normal mode, walking within 2 tiles of one shows a floating prompt reading "Press E to open Whiteboard".
- Pressing `E` opens a large panel over the game containing an iframe of that URL. Escape closes it.
- **Many sites block being embedded in an iframe** using `X-Frame-Options` or CSP headers. Notion, Google Docs, Figma and Excalidraw mostly work. Many others show a blank frame. **Detect a load failure and fall back to an "Open in new tab" button** rather than showing an empty white box.
- Set `sandbox` and `referrerpolicy` attributes on the iframe.
- Keep the game running behind the panel. Audio must continue while someone is looking at a whiteboard. Do not pause the scene.

**Acceptance test:** place a whiteboard pointing at an Excalidraw room, walk up, press E, draw something, and confirm you can still hear the person standing next to you.

**Commit:** `feat: add interactive objects`

## P6.6 Live sync

**Goal:** everyone sees your edits appear as you make them.

**Files:** `party/server.ts`, `src/game/MainScene.ts`

**Instructions:**

- The editor sends `{ t: "mapSave", doc }` to the server. **Debounce this by roughly 500 milliseconds.** Sending on every drag frame will hammer your free tier writes.
- The server validates the sender is the host, increments `mapVersion`, persists, and broadcasts `{ t: "mapUpdate", doc }` to everyone.
- Clients receiving `mapUpdate` apply the new overlay by diffing against what they have: add new objects, remove missing ones, update changed ones. **Do not destroy and rebuild the entire scene.** A full rebuild causes a visible flash and can drop the player's own state.
- Rebuild the collision map when objects with `collides` change.
- **Handle the case where someone is standing where a wall just appeared.** The simplest safe rule: on collision rebuild, if the local player is inside a solid tile, nudge them to the nearest free tile. Without this, someone gets permanently stuck inside a desk and has to refresh.
- Show a brief toast to everyone reading "Ankit is rearranging the office" so sudden changes are not confusing.

**Acceptance test:** two tabs, edit in one, watch furniture appear in the other within a second with no flash. Place a wall directly on top of the other player and confirm they get nudged out instead of trapped.

**Commit:** `feat: live map sync across clients`

## P6.7 Map management

**Goal:** you cannot destroy the office with one bad click.

**Files:** `party/server.ts`, `src/ui/Editor.tsx`

**Instructions:**

- **Export:** a button downloading the map document as JSON. This is your backup and it costs you fifteen minutes to build.
- **Import:** upload a JSON file to replace the current overlay, with a confirmation dialog.
- **Revision history:** keep the last 10 saved versions in storage, each with a timestamp and the name of who saved it. Offer a restore button for each. Cap it at 10 and drop the oldest so storage stays bounded.
- **Reset to default:** clears the overlay back to the seeded state, behind a typed confirmation.

**Why this is a real ticket and not paranoia:** the first time you accidentally delete half the furniture and have no way back, you will stop using the editor entirely. Undo covers the current session. This covers everything else.

**Acceptance test:** export, deliberately wreck the map, then restore from a revision. Everything comes back exactly.

**Commit:** `feat: add map export import and revisions`

## Phase 6 done checklist

- [ ]  Map overlay persists across server restarts
- [ ]  Furniture places, moves, rotates and deletes on a snapped grid
- [ ]  Undo works for the last 20 operations
- [ ]  Zones can be drawn, resized, renamed and deleted, and affect audio immediately
- [ ]  Interactive objects open, with a fallback when the site blocks iframes
- [ ]  Audio keeps working while an object panel is open
- [ ]  Edits appear for everyone within a second with no flash
- [ ]  Nobody can get trapped inside newly placed walls
- [ ]  Export, import and revision restore all work
- [ ]  Zero console errors
- [ ]  `NOTES.md` updated

## You are done

At this point you have built, alone, with no prior coding experience, a real time multiplayer virtual office with spatial audio, video, screen sharing, private rooms and a live map editor, on free infrastructure.

What you do next depends entirely on what the last few months told you:

- **Your team uses it daily.** Harden it. Multiple spaces, real accounts, persistent chat, mobile viewing. Then decide whether it is a product.
- **Your team liked it but drifted off.** Find the one moment that worked and build a much smaller thing around only that.
- **Nobody used it.** You still learned realtime systems, WebRTC, game loops and shipping. That was always the more valuable outcome. Write the retrospective and pick the next thing.

Whichever it is, write it down in the parent plan. A build plan with no honest ending teaches you nothing the second time around.