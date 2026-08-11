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
