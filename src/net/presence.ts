import { PlayerState, ServerMessage } from "../shared/types";
import { useAppStore } from "../state/store";

export class PresenceManager {
  public players = new Map<string, PlayerState>();
  public myId: string | null = null;

  public handleMessage(msg: ServerMessage) {
    switch (msg.t) {
      case "welcome": {
        this.myId = msg.youId;
        useAppStore.getState().setMyId(msg.youId);
        this.players.clear();
        msg.players.forEach((p) => this.players.set(p.id, p));
        break;
      }
      case "joined": {
        this.players.set(msg.player.id, msg.player);
        break;
      }
      case "left": {
        this.players.delete(msg.id);
        break;
      }
      case "tick": {
        msg.players.forEach((p) => {
          this.players.set(p.id, p);
        });
        break;
      }
    }
  }

  public getMe(): PlayerState | null {
    if (!this.myId) return null;
    return this.players.get(this.myId) || null;
  }

  public getOthers(): PlayerState[] {
    if (!this.myId) return Array.from(this.players.values());
    return Array.from(this.players.values()).filter((p) => p.id !== this.myId);
  }
}

export const presence = new PresenceManager();
