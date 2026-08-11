# What each file does

- `AGENTS.md`: Project constraints, stack definitions, and rules for coding subagents.
- `NOTES.md`: Plain-English breakdown of each repository file and its purpose.
- `partykit.json`: Configuration mapping room entry points for the PartyKit server on Cloudflare Durable Objects.
- `party/server.ts`: PartyKit realtime room server implementing client roster, message relaying, and 10Hz position tick broadcasts.
- `src/shared/config.ts`: Central registry of world metrics, timing intervals, proximity thresholds, volume falloff curves, and media constraints.
- `src/shared/types.ts`: TypeScript contracts for player state, WebRTC signal payloads, client-to-server messages, and server-to-client broadcasts.
- `src/game/PhaserGame.tsx`: React wrapper component managing Phaser 3 lifecycle, mounting canvas into a container, and performing unmount cleanup.
- `src/game/MainScene.ts`: Core Phaser 3 scene managing map rendering, layer depth sorting, Arcade physics colliders, and player updates.
- `src/game/LocalPlayer.ts`: Physics sprite wrapper for local player avatar with WASD/arrow key input, diagonal normalization, collision box tuning, and 4-way animations.
