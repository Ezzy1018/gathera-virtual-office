# Phase 1 — The World (Single Player)

**Goal of this phase:** a pixel office you can walk around, alone, with collision and a following camera.

**There is no networking in this phase. None.** If a model tries to add WebSockets here, stop it. This is a single player game until Phase 2.

**Effort:** 8 to 12 hours, and most of that is the map, not the code.

## P1.1 Get the art assets

**Goal:** a tileset image and six character sprite sheets sitting in `public/assets/`.

**By hand, no model needed:**

1. Go to `kenney.nl/assets` and download the **Tiny Town** or **Roguelike Modern City** pack. These are CC0, meaning free with no attribution required.
2. For a Gather like office look specifically, the **Modern Interiors** pack by LimeZu on [itch.io](http://itch.io) is the closest match. It costs a small amount and it is worth it.
3. Put the tileset PNG at `public/assets/tilesets/office.png`.
4. Put six character sprite sheets at `public/assets/characters/char1.png` through `char6.png`.

**What a character sheet must look like:** a grid where each row is one facing direction and each column is one animation frame. The standard layout is 4 rows in the order down, left, right, up, and 3 columns per row. Each cell 32 by 32 pixels. Write down the exact frame width, frame height, and which row is which direction, because the next ticket needs those numbers.

**Acceptance test:** the files exist and open correctly in an image viewer.

**Commit:** `chore: add tileset and character assets`

## P1.2 Build the office map in Tiled

**Goal:** `public/assets/maps/office.json`, a real office layout.

**By hand in Tiled. This is design work, which is your actual skill, so enjoy it.**

1. New map. Orthogonal. Tile size 32 by 32. Map size 50 by 40 tiles is a good starting office.
2. Import `office.png` as a tileset.
3. Create these layers, **named exactly like this because the code looks them up by name**:

| Layer name | Type | What goes in it |
| --- | --- | --- |
| `ground` | Tile layer | Floors, carpets, rugs. Nothing blocks movement. |
| `walls` | Tile layer | Walls, desks, plants, anything solid. |
| `above` | Tile layer | Things drawn on top of the avatar, like the upper half of tall plants or door frames. |
| `objects` | Object layer | Spawn point and zones. Details below. |
1. In the tileset editor, select every tile that should block movement and add a custom boolean property named `collides` set to true. This is how the code knows what is solid.
2. In the `objects` layer, draw one point object named `spawn`. That is where new people appear.
3. Draw rectangle objects for each private room. Name each one `zone` and give each a custom string property named `zoneId` with a unique value like `meeting-room-1`, `focus-pod`, `kitchen`. You will not use these until Phase 4, but authoring them now saves you a second pass.
4. Design an actual office: an open floor with desks, two or three meeting rooms with doors, a kitchen corner, and a lounge. Leave corridors at least 2 tiles wide or walking feels cramped.
5. File, Export As, JSON, save to `public/assets/maps/office.json`.

**Acceptance test:** open the JSON in a text editor and confirm you can see four layers with the exact names above.

**Commit:** `feat: add office map`

## P1.3 Mount Phaser inside React

**Goal:** a Phaser canvas rendering inside the React app, filling the window.

**Files:** `src/game/PhaserGame.tsx`, `src/game/MainScene.ts`, `src/App.tsx`

**Instructions:**

- `MainScene.ts` exports a class extending `Phaser.Scene` with the key `"main"`. For now it just sets a background colour in `create()`.
- `PhaserGame.tsx` is a React component with a `useRef` on a div. In a `useEffect` that runs once, create the Phaser game with `type: Phaser.AUTO`, `parent` set to that div, `scale.mode: Phaser.Scale.RESIZE`, `physics: { default: "arcade" }`, `pixelArt: true`, and the scene list containing `MainScene`.
- **Critical:** the `useEffect` must return a cleanup function calling `game.destroy(true)`. Without this, React Strict Mode in development creates two Phaser games stacked on top of each other and you will lose an hour wondering why everything is doubled.
- `App.tsx` renders `<PhaserGame />` inside a full screen div.
- Set `pixelArt: true` in the config. Without it, the browser smooths your pixel art into mush.

**Acceptance test:** a full window canvas of your chosen background colour, no console errors, and resizing the browser resizes the canvas.

**Commit:** `feat: mount phaser canvas in react`

## P1.4 Load and render the map

**Goal:** the office is visible on screen.

**Files:** `src/game/MainScene.ts`

**Instructions:**

- In `preload()`, load the map with `this.load.tilemapTiledJSON("office", "/assets/maps/office.json")` and the tileset image with `this.load.image("tiles", "/assets/tilesets/office.png")`.
- In `create()`, build the map, add the tileset, and create the three tile layers in this exact draw order: `ground`, then `walls`, then `above`.
- Set `groundLayer.setDepth(0)`, `wallsLayer.setDepth(1)`, `aboveLayer.setDepth(20)`. The high depth on `above` is what lets your avatar walk behind tall objects later.
- Call `wallsLayer.setCollisionByProperty({ collides: true })`.
- Set the world bounds to the map's pixel width and height.
- Store the layers as class properties so later tickets can use them.

**Acceptance test:** your office renders on screen. If you see a black screen, the tileset name inside the Tiled JSON does not match what you passed to `addTilesetImage`. Open the JSON, find the tileset's `name` field, and use that exact string.

**Commit:** `feat: render tiled map in phaser`

## P1.5 Add the player avatar with animations

**Goal:** a character standing on the spawn point with four directional walk animations defined.

**Files:** `src/game/LocalPlayer.ts`, `src/game/MainScene.ts`

**Instructions:**

- In `preload()`, load the sprite sheet with `this.load.spritesheet("char1", "/assets/characters/char1.png", { frameWidth: 32, frameHeight: 32 })`. Use the real numbers you noted in P1.1.
- In `create()`, define eight animations named `char1-idle-down`, `char1-walk-down`, and the same for `left`, `right`, `up`. Walk animations use the three frames of that row at a frame rate of 8 and `repeat: -1`. Idle animations are the single middle frame of that row.
- `LocalPlayer.ts` exports a class wrapping a `Phaser.Physics.Arcade.Sprite`. Its constructor takes the scene, x, y, and avatarId. It sets `setCollideWorldBounds(true)`.
- **Set the physics body smaller than the sprite.** Use roughly `body.setSize(18, 14)` and `body.setOffset(7, 18)`. The body should cover only the character's feet, not the whole 32 by 32 box. This is what makes walking around furniture feel natural instead of like the character is wearing a huge invisible box.
- Read the spawn point from the `objects` layer by finding the object named `spawn` and use its x and y.

**Acceptance test:** the character appears on the spawn point, facing down, idle.

**Commit:** `feat: add local player sprite with animations`

## P1.6 Movement and collision

**Goal:** arrow keys and WASD move the character, walls stop it, the correct animation plays.

**Files:** `src/game/LocalPlayer.ts`, `src/game/MainScene.ts`

**Instructions:**

- Create cursor keys and WASD keys in `create()`.
- In the scene's `update()`, call the player's own `update()` method.
- In the player update: compute a velocity vector from the keys. Set velocity to `PLAYER_SPEED` from config. **Normalise diagonal movement** by calling `body.velocity.normalize().scale(PLAYER_SPEED)`, otherwise walking diagonally is 1.41 times faster than walking straight and it feels wrong.
- Direction priority when two keys are held: last pressed wins for the facing direction. Keep a `lastDir` property.
- Play the walk animation when velocity is non zero, the idle animation when it is zero.
- Add `this.physics.add.collider(player.sprite, wallsLayer)` in `create()`.

**Acceptance test:** walk in all eight directions. You cannot pass through walls or desks. Diagonal is the same speed as straight. The animation matches the direction you are facing.

**Commit:** `feat: add player movement and wall collision`

## P1.7 Camera and depth sorting

**Goal:** the camera follows you smoothly, and you walk behind tall objects correctly.

**Files:** `src/game/MainScene.ts`

**Instructions:**

- `this.cameras.main.startFollow(player.sprite, true, 0.1, 0.1)`. The two numbers are lerp smoothing, which stops the camera snapping harshly.
- `this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels)` so the camera never shows empty space past the map edge.
- `this.cameras.main.setZoom(2)`. At 32 pixel tiles on a modern screen, unzoomed looks tiny.
- **Depth sorting:** in the scene update, set `player.sprite.setDepth(10 + player.sprite.y / 1000)`. This puts the player between the walls layer at depth 1 and the above layer at depth 20, and the tiny y based offset means characters lower on the screen draw in front of characters higher up. This one line is what makes a 2D world read as having depth.

**Acceptance test:** the camera follows you without judder, stops at the map edges, and walking up behind a tall plant partially hides you.

**Commit:** `feat: add camera follow and depth sorting`

## P1.8 The feel pass

**Goal:** movement that feels good rather than merely functional.

**This ticket has no code instructions.** It is you, walking around for twenty minutes, adjusting numbers in `config.ts` and nowhere else.

Things to tune and judge by feel:

- **`PLAYER_SPEED`.** Too slow feels like wading. Too fast feels twitchy and makes proximity audio flicker later. Somewhere between 140 and 200 is usually right.
- **Camera zoom.** Higher zoom feels more intimate but shows less of the room. Try 1.75, 2, and 2.5.
- **Camera lerp.** Lower numbers are smoother but laggier.
- **Animation frame rate.** If the walk cycle looks like the character is running on ice, the frame rate does not match the movement speed.
- **The collision body.** Walk into every corner of the map. If you snag on things that look walkable, shrink the body.

**Acceptance test:** you catch yourself walking around the empty office for longer than the task requires. That is the signal.

**Commit:** `tune: movement feel pass`

## Phase 1 done checklist

- [ ]  The office map renders correctly with all layers
- [ ]  The character walks in eight directions at consistent speed
- [ ]  Walls, desks and furniture block movement
- [ ]  The correct walk and idle animation plays for each direction
- [ ]  The camera follows smoothly and respects map bounds
- [ ]  You draw behind tall objects and in front of things below you
- [ ]  Zero console errors
- [ ]  Deployed and working on the live Cloudflare URL
- [ ]  `NOTES.md` updated with what each new file does