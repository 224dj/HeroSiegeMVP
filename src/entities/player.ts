import Phaser from 'phaser';
import { UNIT_PX } from '@/config/constants';
import type { RunState } from '@/state/run-state';

/**
 * Player 엔티티 (Phase 1-3)
 *
 * - 조이스틱 입력에 따라 이동
 * - HP / 골드는 RunState 가 정답값을 들고 있고 Player 는 그 표시 + 위치만 책임
 * - 무기 인스턴스(자동 공격)는 weapon-system 이 별도로 관리하며 공격 시 player.x / player.y 사용
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  hp: number;
  hpMax: number;
  private runState: RunState;

  constructor(scene: Phaser.Scene, x: number, y: number, runState: RunState) {
    super(scene, x, y, 'player_circle');
    this.runState = runState;
    this.hpMax = runState.playerMaxHp;
    this.hp = this.hpMax;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(28, -28 + this.width / 2, -28 + this.height / 2);
    body.setCollideWorldBounds(true);
    this.setDepth(30);
  }

  /** 조이스틱 -1~1 벡터 + 델타(ms) → 속도 적용 */
  applyMove(vector: Phaser.Math.Vector2): void {
    const speedPx = this.runState.playerMoveSpeedUnits * UNIT_PX;
    this.setVelocity(vector.x * speedPx, vector.y * speedPx);
  }

  takeDamage(amount: number): void {
    this.hp = Math.max(0, this.hp - amount);
  }

  heal(amount: number): void {
    this.hp = Math.min(this.hpMax, this.hp + amount);
  }

  isDead(): boolean {
    return this.hp <= 0;
  }

  /** 기지 중앙으로 리스폰 (HP 풀회복) */
  respawnAt(x: number, y: number): void {
    this.hp = this.hpMax;
    this.setPosition(x, y);
    this.setVelocity(0, 0);
  }
}
