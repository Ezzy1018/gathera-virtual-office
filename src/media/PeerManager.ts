import { PeerConnection } from "./PeerConnection";
import { presence } from "../net/presence";
import { shouldConnect } from "./proximity";
import { volumeFor } from "./volume";
import { sendSocketMessage, onSocketMessage } from "../net/socket";
import { getStream } from "./localMedia";
import { MAX_PEERS, TEARDOWN_GRACE_MS } from "../shared/config";
import { SignalData, ServerMessage } from "../shared/types";

export class PeerManager {
  public peers = new Map<string, PeerConnection>();
  private teardownTimers = new Map<string, any>();
  private evalTimer: any = null;
  private unsubscribeSocket?: () => void;

  constructor() {
    this.unsubscribeSocket = onSocketMessage((msg) => this.handleSocketMessage(msg));
  }

  public start() {
    if (this.evalTimer) clearInterval(this.evalTimer);
    // Evaluate proximity at 5Hz (every 200ms)
    this.evalTimer = setInterval(() => this.evaluateProximity(), 200);
  }

  public stop() {
    if (this.evalTimer) clearInterval(this.evalTimer);
    this.teardownTimers.forEach((timer) => clearTimeout(timer));
    this.teardownTimers.clear();
    this.peers.forEach((peer) => peer.destroy());
    this.peers.clear();
  }

  private handleSocketMessage(msg: ServerMessage) {
    if (msg.t === "signal") {
      let peer = this.peers.get(msg.from);
      if (!peer) {
        // Create peer if they offered first
        const me = presence.getMe();
        if (me) {
          peer = this.createPeer(msg.from, me.id);
        }
      }
      if (peer) {
        peer.handleSignal(msg.data);
      }
    } else if (msg.t === "left") {
      this.destroyPeer(msg.id);
    }
  }

  private evaluateProximity() {
    const me = presence.getMe();
    if (!me) return;

    const activePeerIds = new Set<string>();

    presence.getOthers().forEach((them) => {
      activePeerIds.add(them.id);
      const isConnected = this.peers.has(them.id);
      const wantConnect = shouldConnect(me, them, isConnected);

      if (wantConnect) {
        // Cancel pending teardown timer if present
        if (this.teardownTimers.has(them.id)) {
          clearTimeout(this.teardownTimers.get(them.id));
          this.teardownTimers.delete(them.id);
        }

        if (!isConnected) {
          if (this.peers.size < MAX_PEERS) {
            const peer = this.createPeer(them.id, me.id);
            peer.start();
          }
        }
      } else if (isConnected && !this.teardownTimers.has(them.id)) {
        // Schedule teardown grace period
        const timer = setTimeout(() => {
          this.destroyPeer(them.id);
          this.teardownTimers.delete(them.id);
        }, TEARDOWN_GRACE_MS);
        this.teardownTimers.set(them.id, timer);
      }
    });

    // Destroy peers for players who left entirely
    this.peers.forEach((_, peerId) => {
      if (!activePeerIds.has(peerId)) {
        this.destroyPeer(peerId);
      }
    });
  }

  private createPeer(peerId: string, myId: string): PeerConnection {
    const peer = new PeerConnection(
      peerId,
      myId,
      (data: SignalData) => {
        sendSocketMessage({ t: "signal", to: peerId, data });
      },
      getStream()
    );
    this.peers.set(peerId, peer);
    return peer;
  }

  private destroyPeer(peerId: string) {
    if (this.teardownTimers.has(peerId)) {
      clearTimeout(this.teardownTimers.get(peerId));
      this.teardownTimers.delete(peerId);
    }
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.destroy();
      this.peers.delete(peerId);
    }
  }

  // Called every animation frame in Phaser update() loop
  public updateVolumes() {
    const me = presence.getMe();
    if (!me) return;

    this.peers.forEach((peer, peerId) => {
      const them = presence.players.get(peerId);
      if (them) {
        const v = volumeFor(me, them);
        peer.setVolume(v);
      }
    });
  }

  public destroy() {
    this.stop();
    if (this.unsubscribeSocket) this.unsubscribeSocket();
  }
}

export const peerManager = new PeerManager();
