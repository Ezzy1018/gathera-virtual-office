import type * as Party from "partykit/server";
import type { PlayerState, ClientMessage, ServerMessage } from "../src/shared/types";
import { MAX_CHAT_LENGTH } from "../src/shared/config";

export default class Server implements Party.Server {
  constructor(readonly room: Party.Room) {}

  players = new Map<string, PlayerState>();
  lastSeen = new Map<string, number>();

  onConnect(conn: Party.Connection, ctx: Party.ConnectionContext) {
    console.log(`Connected: ${conn.id}`);
  }

  onClose(conn: Party.Connection) {
    this.removePlayer(conn.id);
  }

  onError(conn: Party.Connection, err: Error) {
    this.removePlayer(conn.id);
  }

  removePlayer(id: string) {
    if (this.players.has(id)) {
      this.players.delete(id);
      this.lastSeen.delete(id);
      const msg: ServerMessage = { t: "left", id };
      this.room.broadcast(JSON.stringify(msg));
    }
  }

  onMessage(message: string, sender: Party.Connection) {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(message as string);
    } catch {
      return;
    }

    this.lastSeen.set(sender.id, Date.now());

    switch (msg.t) {
      case "join": {
        const isHost = this.players.size === 0;
        const player: PlayerState = {
          id: sender.id,
          name: msg.name || "Guest",
          avatarId: msg.avatarId || 1,
          x: 25 * 32, // Default spawn x
          y: 20 * 32, // Default spawn y
          dir: "down",
          moving: false,
          ghost: false,
          muted: true,
          cam: false,
          isHost,
          handRaised: false,
          reaction: null,
        };
        this.players.set(sender.id, player);

        const welcomeMsg: ServerMessage = {
          t: "welcome",
          youId: sender.id,
          players: Array.from(this.players.values()),
        };
        sender.send(JSON.stringify(welcomeMsg));

        const joinedMsg: ServerMessage = { t: "joined", player };
        this.room.broadcast(JSON.stringify(joinedMsg), [sender.id]);
        break;
      }
      case "move": {
        const p = this.players.get(sender.id);
        if (p) {
          p.x = msg.x;
          p.y = msg.y;
          p.dir = msg.dir;
          p.moving = msg.moving;
        }
        break;
      }
      case "ping": {
        break;
      }
      case "flags": {
        const p = this.players.get(sender.id);
        if (p) {
          if (msg.ghost !== undefined) p.ghost = msg.ghost;
          if (msg.muted !== undefined) p.muted = msg.muted;
          if (msg.cam !== undefined) p.cam = msg.cam;
          if (msg.handRaised !== undefined) p.handRaised = msg.handRaised;
        }
        break;
      }
      case "reaction": {
        const p = this.players.get(sender.id);
        if (p) {
          p.reaction = { emoji: msg.emoji, ts: Date.now() };
          const reactionMsg: ServerMessage = {
            t: "reaction",
            fromId: sender.id,
            emoji: msg.emoji,
            ts: Date.now(),
          };
          this.room.broadcast(JSON.stringify(reactionMsg));
        }
        break;
      }
      case "signal": {
        const signalMsg: ServerMessage = {
          t: "signal",
          from: sender.id,
          data: msg.data,
        };
        const target = this.room.getConnection(msg.to);
        if (target) {
          target.send(JSON.stringify(signalMsg));
        }
        break;
      }
      case "chat": {
        const senderPlayer = this.players.get(sender.id);
        const text = msg.text.slice(0, MAX_CHAT_LENGTH);
        const chatMsg: ServerMessage = {
          t: "chat",
          fromId: sender.id,
          fromName: senderPlayer ? senderPlayer.name : "Guest",
          scope: msg.scope,
          text,
          ts: Date.now(),
        };
        this.room.broadcast(JSON.stringify(chatMsg));
        break;
      }
      case "host": {
        const senderPlayer = this.players.get(sender.id);
        if (!senderPlayer || !senderPlayer.isHost) break;
        const targetConn = this.room.getConnection(msg.target);
        if (!targetConn) break;

        if (msg.action === "mute") {
          const forceMuteMsg: ServerMessage = { t: "forceMute" };
          targetConn.send(JSON.stringify(forceMuteMsg));
          const tp = this.players.get(msg.target);
          if (tp) tp.muted = true;
        } else if (msg.action === "kick") {
          const kickedMsg: ServerMessage = { t: "kicked" };
          targetConn.send(JSON.stringify(kickedMsg));
          this.removePlayer(msg.target);
        }
        break;
      }
    }
  }
}
