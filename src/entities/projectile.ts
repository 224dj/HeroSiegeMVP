import Phaser from 'phaser';

/**
 * 무기 발사체
 *
 * 일정 속도로 직진. 사거리(범위) 또는 수명(ms)을 초과하면 자동 소멸.
 * GameScene 의 충돌 핸들러가 monster 와 충돌 시 데미지 적용 후 destroy.
 *
 * 근접 무기(projectile_speed = 0)는 즉발이라 별도 처리(스폰 없이 데미지).
 */
export class Projectile extends Phaser.Physics.Arcade.Sprite {
  damage: number;
  lifesteal: number; // 0 ~ 1
  remainingMs: number;
  maxRangePx: number;
  startX: number;
  startY: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    angle: number,
    speedPx: number,
    damage: number,
    rangePx: number,
    lifesteal: number
  ) {
    super(scene, x, y, 'projectile');
    this.damage = damage;
    this.lifesteal = lifesteal;
    this.maxRangePx = rangePx;
    this.startX = x;
    this.startY = y;

    // 수명: 사거리/속도 + 약간 여유
    this.remainingMs = ((rangePx / Math.max(1, speedPx)) * 1000) + 100;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(8);
    body.setOffset(this.width / 2 - 8, this.height / 2 - 8);
    this.setDepth(40);

    this.setVelocity(Math.cos(angle) * speedPx, Math.sin(angle) * speedPx);
  }

  /** 수명 차감 → 만료 시 true */
  tick(deltaMs: number): boolean {
    this.remainingMs -= deltaMs;
    if (this.remainingMs <= 0) return true;
    const dx = this.x - this.startX;
    const dy = this.y - this.startY;
    if (dx * dx + dy * dy > this.maxRangePx * this.maxRangePx) return true;
    return false;
  }
}
