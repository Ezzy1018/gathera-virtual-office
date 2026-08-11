import Phaser from "phaser";
import { LocalPlayer } from "./LocalPlayer";
import { RemotePlayer } from "./RemotePlayer";
import { presence } from "../net/presence";
import { connectSocket, onSocketMessage, sendSocketMessage } from "../net/socket";
import { loadZonesFromMap, zoneAt } from "./zones";
import { distanceInTiles } from "../media/proximity";
import { peerManager } from "../media/PeerManager";
import { useAppStore, UiPlayer } from "../state/store";
import { POSITION_SEND_HZ, UI_SYNC_HZ } from "../shared/config";
import { ServerMessage } from "../shared/types";

export class MainScene extends Phaser.Scene {
  public player?: LocalPlayer;
  public map?: Phaser.Tilemaps.Tilemap;
  public groundLayer?: Phaser.Tilemaps.TilemapLayer;
  public wallsLayer?: Phaser.Tilemaps.TilemapLayer;
  public aboveLayer?: Phaser.Tilemaps.TilemapLayer;

  private remotePlayers = new Map<string, RemotePlayer>();
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<string, Phaser.Input.Keyboard.Key>;

  private moveTimer = 0;
  private uiSyncTimer = 0;
  private unsubscribeSocket?: () => void;

  private lastSentPos = { x: -1, y: -1, dir: "down", moving: false };

  constructor() {
    super("main");
  }

  preload() {
    this.load.tilemapTiledJSON("office", "/assets/maps/office.json");
    this.load.image("tiles", "/assets/tilesets/office.png");

    for (let i = 1; i <= 6; i++) {
      this.load.spritesheet(`char${i}`, `/assets/characters/char${i}.png`, {
        frameWidth: 32,
        frameHeight: 32,
      });
    }
  }

  create() {
    this.map = this.make.tilemap({ key: "office" });
    const tileset = this.map.addTilesetImage("office", "tiles");

    if (!tileset) {
      console.error("Failed to load tileset 'office'");
      return;
    }

    this.groundLayer = this.map.createLayer("ground", tileset, 0, 0) || undefined;
    this.wallsLayer = this.map.createLayer("walls", tileset, 0, 0) || undefined;
    this.aboveLayer = this.map.createLayer("above", tileset, 0, 0) || undefined;

    if (this.groundLayer) this.groundLayer.setDepth(0);
    if (this.wallsLayer) {
      this.wallsLayer.setDepth(1);
      this.wallsLayer.setCollisionByProperty({ collides: true });
    }
    if (this.aboveLayer) this.aboveLayer.setDepth(20);

    // Load private room zones from object layer
    loadZonesFromMap(this.map);

    // Spawn point
    let spawnX = 25 * 32;
    let spawnY = 20 * 32;
    const objectLayer = this.map.getObjectLayer("objects");
    if (objectLayer) {
      const spawnObj = objectLayer.objects.find((obj) => obj.name === "spawn");
      if (spawnObj) {
        spawnX = spawnObj.x || spawnX;
        spawnY = spawnObj.y || spawnY;
      }
    }

    this.player = new LocalPlayer(this, spawnX, spawnY, 1);

    if (this.wallsLayer) {
      this.physics.add.collider(this.player.sprite, this.wallsLayer);
    }

    this.cameras.main.startFollow(this.player.sprite, true, 0.1, 0.1);
    this.cameras.main.setBounds(0, 0, this.map.widthInPixels, this.map.heightInPixels);
    this.cameras.main.setZoom(2);

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
    }

    // Subscribe to PartyKit WebSocket messages
    this.unsubscribeSocket = onSocketMessage((msg) => this.handleServerMessage(msg));
    connectSocket("Guest Player", 1);
  }

  private handleServerMessage(msg: ServerMessage) {
    presence.handleMessage(msg);

    switch (msg.t) {
      case "welcome": {
        // Destroy existing remote sprites
        this.remotePlayers.forEach((rp) => rp.destroy());
        this.remotePlayers.clear();

        msg.players.forEach((p) => {
          if (p.id !== presence.myId && !this.remotePlayers.has(p.id)) {
            this.remotePlayers.set(p.id, new RemotePlayer(this, p));
          }
        });
        break;
      }
      case "joined": {
        if (msg.player.id !== presence.myId && !this.remotePlayers.has(msg.player.id)) {
          this.remotePlayers.set(msg.player.id, new RemotePlayer(this, msg.player));
        }
        break;
      }
      case "left": {
        const rp = this.remotePlayers.get(msg.id);
        if (rp) {
          rp.destroy();
          this.remotePlayers.delete(msg.id);
        }
        break;
      }
      case "reaction": {
        if (msg.fromId === presence.myId && this.player) {
          // Show reaction over self
          const reactionText = this.add.text(this.player.sprite.x, this.player.sprite.y - 36, msg.emoji, {
            fontSize: "20px",
          });
          reactionText.setOrigin(0.5, 0.5);
          reactionText.setDepth(100);
          this.tweens.add({
            targets: reactionText,
            y: this.player.sprite.y - 60,
            alpha: 0,
            duration: 1800,
            ease: "Cubic.out",
            onComplete: () => reactionText.destroy(),
          });
        } else {
          const rp = this.remotePlayers.get(msg.fromId);
          if (rp) {
            rp.showReaction(msg.emoji);
          }
        }
        break;
      }
      case "chat": {
        useAppStore.getState().incrementUnreadChat();
        break;
      }
    }
  }

  update(time: number, delta: number) {
    if (this.player && this.cursors && this.wasd) {
      this.player.update(this.cursors, this.wasd);

      // Throttled position send at 10Hz (100ms)
      this.moveTimer += delta;
      if (this.moveTimer >= 1000 / POSITION_SEND_HZ) {
        this.moveTimer = 0;
        const curX = Math.round(this.player.sprite.x);
        const curY = Math.round(this.player.sprite.y);
        const curDir = this.player.lastDir;
        const body = this.player.sprite.body as Phaser.Physics.Arcade.Body;
        const moving = body ? body.velocity.length() > 0 : false;

        if (
          curX !== this.lastSentPos.x ||
          curY !== this.lastSentPos.y ||
          curDir !== this.lastSentPos.dir ||
          moving !== this.lastSentPos.moving
        ) {
          this.lastSentPos = { x: curX, y: curY, dir: curDir, moving };
          sendSocketMessage({
            t: "move",
            x: curX,
            y: curY,
            dir: curDir,
            moving,
          });
        }
      }

      // UI Store sync at 5Hz (200ms)
      this.uiSyncTimer += delta;
      if (this.uiSyncTimer >= 1000 / UI_SYNC_HZ) {
        this.uiSyncTimer = 0;
        this.syncStoreUi();
      }
    }

    // Update remote interpolated player sprites
    this.remotePlayers.forEach((rp) => rp.update());

    // Update WebRTC peer volumes each animation frame
    peerManager.updateVolumes();
  }

  private syncStoreUi() {
    const me = presence.getMe();
    if (!me && this.player) {
      // Fallback local state mock
      const localX = Math.round(this.player.sprite.x);
      const localY = Math.round(this.player.sprite.y);
      useAppStore.getState().setCurrentZone(zoneAt(localX, localY));
      return;
    }

    if (me && this.player) {
      me.x = Math.round(this.player.sprite.x);
      me.y = Math.round(this.player.sprite.y);
      useAppStore.getState().setCurrentZone(zoneAt(me.x, me.y));

      const uiPlayers: UiPlayer[] = [];
      presence.getOthers().forEach((them) => {
        const d = distanceInTiles(me, them);
        uiPlayers.push({
          id: them.id,
          name: them.name,
          avatarId: them.avatarId || 1,
          distanceTiles: d,
          muted: them.muted,
          cam: them.cam,
          ghost: them.ghost,
          handRaised: them.handRaised,
          isHost: them.isHost,
        });
      });
      useAppStore.getState().setPlayers(uiPlayers);
    }
  }

  destroy() {
    if (this.unsubscribeSocket) this.unsubscribeSocket();
  }
}
