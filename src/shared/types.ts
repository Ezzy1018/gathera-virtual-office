// src/shared/types.ts

export type Dir = "up" | "down" | "left" | "right";

export type PlayerState = {
  id: string;          // assigned by the server, never by the client
  name: string;
  avatarId: number;    // 1 to 6
  x: number;           // world pixels, not tiles
  y: number;
  dir: Dir;
  moving: boolean;
  ghost: boolean;      // ghost mode, invisible to proximity
  muted: boolean;
  cam: boolean;        // camera currently on
  isHost: boolean;
  handRaised?: boolean;
  reaction?: { emoji: string; ts: number } | null;
};

export type SignalData =
  | { kind: "offer"; sdp: string }
  | { kind: "answer"; sdp: string }
  | { kind: "ice"; candidate: RTCIceCandidateInit };

// Messages the browser sends to the server
export type ClientMessage =
  | { t: "join"; name: string; avatarId: number }
  | { t: "move"; x: number; y: number; dir: Dir; moving: boolean }
  | { t: "ping" }
  | { t: "chat"; scope: "room" | "nearby"; text: string }
  | { t: "signal"; to: string; data: SignalData }
  | { t: "flags"; ghost?: boolean; muted?: boolean; cam?: boolean; handRaised?: boolean }
  | { t: "reaction"; emoji: string }
  | { t: "host"; action: "mute" | "kick"; target: string }
  | { t: "mapSave"; map: unknown };

// Messages the server sends to the browser
export type ServerMessage =
  | { t: "welcome"; youId: string; players: PlayerState[] }
  | { t: "tick"; players: PlayerState[] }
  | { t: "joined"; player: PlayerState }
  | { t: "left"; id: string }
  | {
      t: "chat";
      fromId: string;
      fromName: string;
      scope: "room" | "nearby";
      text: string;
      ts: number;
    }
  | { t: "signal"; from: string; data: SignalData }
  | { t: "reaction"; fromId: string; emoji: string; ts: number }
  | { t: "forceMute" }
  | { t: "kicked" }
  | { t: "mapUpdate"; map: unknown };
