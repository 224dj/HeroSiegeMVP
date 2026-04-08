import Phaser from 'phaser';

/**
 * 골드 드랍 오브젝트
 *
 * 적 사망 위치에 잔류. 플레이어가 수집 범위 안에 들어오면
 * gold-system 이 매 프레임 플레이어 쪽으로 끌어당긴다.
 * 플레이어와 닿으면 RunState.addGold 후 destroy.
 */
export class GoldDrop extends Phaser.Physics.Arcade.Sprite {
  amount: number;
  collecting = false;

  constructor(scene: Phaser.Scene, x: number, y: number, amount: number) {
    super(scene, x, y, 'gold_drop');
    this.amount = amount;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(10);
    body.setOffset(this.width / 2 - 10, this.height / 2 - 10);
    body.setVelocity(
      Phaser.Math.Between(-40, 40),
      Phaser.Math.Between(-40, 40)
    );
    body.setDrag(180, 180);
    this.setDepth(25);
  }
}
