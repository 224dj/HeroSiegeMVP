import Phaser from 'phaser';

/**
 * 버추얼 조이스틱 (XP히어로 식)
 *
 * 화면 어디든 손가락(또는 마우스)을 대면 그 위치에 조이스틱이 생기고
 * 손가락이 움직이는 만큼 방향 벡터를 반환한다. 떼면 사라짐.
 *
 * vector.x / vector.y 는 -1 ~ 1 범위.
 */
export class Joystick {
  readonly scene: Phaser.Scene;
  readonly vector = new Phaser.Math.Vector2(0, 0);

  private base: Phaser.GameObjects.Arc;
  private thumb: Phaser.GameObjects.Arc;
  private active = false;
  private pointerId = -1;

  private readonly baseRadius = 110;
  private readonly thumbRadius = 60;
  private readonly maxRadius = 90;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    this.base = scene.add
      .circle(0, 0, this.baseRadius, 0xffffff, 0.15)
      .setStrokeStyle(4, 0xffffff, 0.45)
      .setScrollFactor(0)
      .setDepth(1000)
      .setVisible(false);

    this.thumb = scene.add
      .circle(0, 0, this.thumbRadius, 0xffffff, 0.55)
      .setStrokeStyle(3, 0xffffff, 0.8)
      .setScrollFactor(0)
      .setDepth(1001)
      .setVisible(false);

    scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown, this);
    scene.input.on(Phaser.Input.Events.POINTER_MOVE, this.onPointerMove, this);
    scene.input.on(Phaser.Input.Events.POINTER_UP, this.onPointerUp, this);
    scene.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.onPointerUp, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy());
    scene.events.once(Phaser.Scenes.Events.DESTROY, () => this.destroy());
  }

  /** -1~1 단위 벡터 (대각선 1보다 작음) */
  getVector(): Phaser.Math.Vector2 {
    return this.vector;
  }

  isActive(): boolean {
    return this.active;
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.active) return;
    this.active = true;
    this.pointerId = pointer.id;
    this.base.setPosition(pointer.x, pointer.y).setVisible(true);
    this.thumb.setPosition(pointer.x, pointer.y).setVisible(true);
    this.vector.set(0, 0);
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.active || pointer.id !== this.pointerId) return;
    const dx = pointer.x - this.base.x;
    const dy = pointer.y - this.base.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, this.maxRadius);
    if (dist === 0) {
      this.thumb.setPosition(this.base.x, this.base.y);
      this.vector.set(0, 0);
      return;
    }
    const nx = dx / dist;
    const ny = dy / dist;
    this.thumb.setPosition(
      this.base.x + nx * clamped,
      this.base.y + ny * clamped
    );
    const mag = clamped / this.maxRadius;
    this.vector.set(nx * mag, ny * mag);
  }

  private onPointerUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id !== this.pointerId) return;
    this.active = false;
    this.pointerId = -1;
    this.base.setVisible(false);
    this.thumb.setVisible(false);
    this.vector.set(0, 0);
  }

  destroy(): void {
    this.scene.input.off(
      Phaser.Input.Events.POINTER_DOWN,
      this.onPointerDown,
      this
    );
    this.scene.input.off(
      Phaser.Input.Events.POINTER_MOVE,
      this.onPointerMove,
      this
    );
    this.scene.input.off(
      Phaser.Input.Events.POINTER_UP,
      this.onPointerUp,
      this
    );
    this.scene.input.off(
      Phaser.Input.Events.POINTER_UP_OUTSIDE,
      this.onPointerUp,
      this
    );
    this.base.destroy();
    this.thumb.destroy();
  }
}
