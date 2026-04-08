import Phaser from 'phaser';

/**
 * 플레이어 기지 (맵 하단 고정 건물)
 *
 * 충돌 박스 + 비주얼만 책임. HP 는 RunState.baseHp 가 진실 소스.
 * 포탑 2체는 별도 엔티티(Phase 4 이후)로 부착.
 */
export class BaseBuilding extends Phaser.Physics.Arcade.Sprite {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'base_building');
    scene.add.existing(this);
    scene.physics.add.existing(this, true); // static body
    this.setDepth(10);
  }

  /** 기지 중심 좌표 (벡터로 반환) */
  asTarget(): Phaser.Math.Vector2 {
    return new Phaser.Math.Vector2(this.x, this.y);
  }
}
