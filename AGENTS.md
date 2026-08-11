# Project rules

A browser only 2D virtual office. Users walk pixel avatars around a map and
automatically get proximity audio and video with people near them.

## Current phase
Phase 1. Do not build anything from later phases.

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
