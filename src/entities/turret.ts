import Phaser from 'phaser';
import type { TurretInfoRow } from '@/data/types';

/**
 * Turret 엔티티
 *
 * 기지에 고정 배치되는 자동 공격 포탑.
 * 위치/스탯은 RunState 가 관리하고, 이 객체는 위치/쿨다운만 들고 있다.
 * (실제 사격은 TurretSystem 이 통제)
 */
export class Turret extends Phaser.GameObjects.Sprite {
  readonly info: TurretInfoRow;
  cooldown = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, info: TurretInfoRow) {
    super(scene, x, y, 'turret');
    this.info = info;
    scene.add.existing(this);
    this.setDepth(15);
  }
}
