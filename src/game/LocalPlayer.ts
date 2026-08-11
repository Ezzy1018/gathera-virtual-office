import Phaser from "phaser";
import { Dir } from "../shared/types";
import { PLAYER_SPEED } from "../shared/config";

export class LocalPlayer {
  public sprite: Phaser.Physics.Arcade.Sprite;
  public lastDir: Dir = "down";
  private avatarId: number;

  constructor(scene: Phaser.Scene, x: number, y: number, avatarId: number = 1) {
    this.avatarId = avatarId;
    const textureKey = `char${avatarId}`;

    this.sprite = scene.physics.add.sprite(x, y, textureKey, 1);
    this.sprite.setCollideWorldBounds(true);

    // Physics body covers avatar's feet only (18x14 offset 7,18)
    if (this.sprite.body) {
      this.sprite.body.setSize(18, 14);
      this.sprite.body.setOffset(7, 18);
    }

    this.initAnimations(scene, textureKey);
    this.sprite.play(`${textureKey}-idle-down`);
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

  public update(cursors: Phaser.Types.Input.Keyboard.CursorKeys, wasd: Record<string, Phaser.Input.Keyboard.Key>) {
    const keyLeft = cursors.left.isDown || wasd.A.isDown;
    const keyRight = cursors.right.isDown || wasd.D.isDown;
    const keyUp = cursors.up.isDown || wasd.W.isDown;
    const keyDown = cursors.down.isDown || wasd.S.isDown;

    let vx = 0;
    let vy = 0;

    if (keyLeft) vx -= 1;
    if (keyRight) vx += 1;
    if (keyUp) vy -= 1;
    if (keyDown) vy += 1;

    // Last pressed facing direction
    if (keyLeft && !keyRight) this.lastDir = "left";
    else if (keyRight && !keyLeft) this.lastDir = "right";
    if (keyUp && !keyDown) this.lastDir = "up";
    else if (keyDown && !keyUp) this.lastDir = "down";

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (!body) return;

    if (vx !== 0 || vy !== 0) {
      // Normalize diagonal speed to PLAYER_SPEED (160 px/s)
      const vec = new Phaser.Math.Vector2(vx, vy).normalize().scale(PLAYER_SPEED);
      body.setVelocity(vec.x, vec.y);

      const animKey = `char${this.avatarId}-walk-${this.lastDir}`;
      if (this.sprite.anims.currentAnim?.key !== animKey) {
        this.sprite.play(animKey, true);
      }
    } else {
      body.setVelocity(0, 0);
      const animKey = `char${this.avatarId}-idle-${this.lastDir}`;
      if (this.sprite.anims.currentAnim?.key !== animKey) {
        this.sprite.play(animKey, true);
      }
    }

    // Depth sorting formula: 10 + y / 1000
    this.sprite.setDepth(10 + this.sprite.y / 1000);
  }
}
