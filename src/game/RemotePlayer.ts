import Phaser from "phaser";
import { Dir, PlayerState } from "../shared/types";

export interface PositionSnapshot {
  x: number;
  y: number;
  dir: Dir;
  moving: boolean;
  timestamp: number;
}

export class RemotePlayer {
  public id: string;
  public sprite: Phaser.GameObjects.Sprite;
  public nameLabel: Phaser.GameObjects.Text;
  public handLabel?: Phaser.GameObjects.Text;
  private scene: Phaser.Scene;
  private avatarId: number;
  private buffer: PositionSnapshot[] = [];
  private lastDir: Dir = "down";

  constructor(scene: Phaser.Scene, state: PlayerState) {
    this.scene = scene;
    this.id = state.id;
    this.avatarId = state.avatarId || 1;
    const textureKey = `char${this.avatarId}`;

    this.sprite = scene.add.sprite(state.x, state.y, textureKey, 1);
    this.initAnimations(scene, textureKey);

    // Name label above avatar (resolution: 2 prevents pixel blur)
    this.nameLabel = scene.add.text(state.x, state.y - 22, state.name || "Guest", {
      fontSize: "11px",
      color: "#ffffff",
      stroke: "#0f172a",
      strokeThickness: 3,
    });
    this.nameLabel.setOrigin(0.5, 0.5);
    this.nameLabel.setResolution(2);

    this.pushSnapshot(state);
  }

  private initAnimations(scene: Phaser.Scene, key: string) {
    if (scene.anims.exists(`${key}-walk-down`)) return;

    const dirs: { dir: Dir; row: number }[] = [
      { dir: "down", row: 0 },
      { dir: "left", row: 1 },
      { dir: "right", row: 2 },
      { dir: "up", row: 3 },
    ];

    dirs.forEach(({ dir, row }) => {
      const startFrame = row * 3;
      scene.anims.create({
        key: `${key}-walk-${dir}`,
        frames: scene.anims.generateFrameNumbers(key, {
          start: startFrame,
          end: startFrame + 2,
        }),
        frameRate: 8,
        repeat: -1,
      });

      scene.anims.create({
        key: `${key}-idle-${dir}`,
        frames: [{ key, frame: startFrame + 1 }],
        frameRate: 1,
      });
    });
  }

  public pushSnapshot(state: PlayerState) {
    this.buffer.push({
      x: state.x,
      y: state.y,
      dir: state.dir,
      moving: state.moving,
      timestamp: Date.now(),
    });

    if (this.buffer.length > 20) {
      this.buffer.shift();
    }

    if (state.ghost) {
      this.sprite.setAlpha(0.4);
      this.nameLabel.setAlpha(0.6);
    } else {
      this.sprite.setAlpha(1.0);
      this.nameLabel.setAlpha(1.0);
    }
  }

  public showReaction(emoji: string) {
    const reactionText = this.scene.add.text(this.sprite.x, this.sprite.y - 36, emoji, {
      fontSize: "20px",
    });
    reactionText.setOrigin(0.5, 0.5);
    reactionText.setDepth(100);

    this.scene.tweens.add({
      targets: reactionText,
      y: this.sprite.y - 60,
      alpha: 0,
      duration: 1800,
      ease: "Cubic.out",
      onComplete: () => {
        reactionText.destroy();
      },
    });
  }

  public update() {
    if (this.buffer.length === 0) return;

    const renderTime = Date.now() - 100;
    let p0 = this.buffer[0];
    let p1 = this.buffer[this.buffer.length - 1];

    for (let i = 0; i < this.buffer.length - 1; i++) {
      if (this.buffer[i].timestamp <= renderTime && this.buffer[i + 1].timestamp >= renderTime) {
        p0 = this.buffer[i];
        p1 = this.buffer[i + 1];
        break;
      }
    }

    if (p0 === p1 || p1.timestamp === p0.timestamp) {
      this.sprite.setPosition(p0.x, p0.y);
      this.lastDir = p0.dir;
      this.playAnimation(p0.moving);
    } else {
      const t = (renderTime - p0.timestamp) / (p1.timestamp - p0.timestamp);
      const clampedT = Phaser.Math.Clamp(t, 0, 1);

      const targetX = Phaser.Math.Linear(p0.x, p1.x, clampedT);
      const targetY = Phaser.Math.Linear(p0.y, p1.y, clampedT);

      this.sprite.setPosition(targetX, targetY);
      this.lastDir = p1.dir;
      this.playAnimation(p1.moving);
    }

    this.nameLabel.setPosition(this.sprite.x, this.sprite.y - 22);

    const spriteDepth = 10 + this.sprite.y / 1000;
    this.sprite.setDepth(spriteDepth);
    this.nameLabel.setDepth(spriteDepth + 1);
  }

  private playAnimation(moving: boolean) {
    const key = `char${this.avatarId}`;
    const animKey = moving ? `${key}-walk-${this.lastDir}` : `${key}-idle-${this.lastDir}`;
    if (this.sprite.anims.currentAnim?.key !== animKey) {
      this.sprite.play(animKey, true);
    }
  }

  public destroy() {
    this.sprite.destroy();
    this.nameLabel.destroy();
    if (this.handLabel) this.handLabel.destroy();
  }
}
