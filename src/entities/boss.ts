import Phaser from 'phaser';
import { UNIT_PX } from '@/config/constants';
import type { BossInfoRow } from '@/data/types';
import type { Player } from './player';

/**
 * Boss 엔티티 — 챕터당 1체.
 *
 * 상태 머신:
 *   Petrified (석화) — 처음부터 맵 상단에 존재. 이동/공격 X. 회색 틴트.
 *   Awakened  (각성) — 플레이어가 처음 데미지를 가하는 순간 전환.
 *
 * Awakened 상태에서:
 *   - 플레이어가 chase_range 안 → 추격, atk_range 안 → 정지하고 atk_speed 주기로 공격
 *   - 플레이어가 chase_range 밖 → 정지 + 매초 max HP × recovery_rate% 회복
 */
export type BossState = 'petrified' | 'awakened';

export class Boss extends Phaser.Physics.Arcade.Sprite {
  readonly info: BossInfoRow;
  readonly hpMax: number;
  hp: number;
  readonly atk: number;
  readonly speedPx: number;
  readonly attackRangePx: number;
  readonly attackIntervalMs: number;
  readonly chaseRangePx: number;
  /** HP 회복량 (per second, absolute) */
  readonly recoveryPerSec: number;

  bossState: BossState = 'petrified';
  attackCooldown = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    info: BossInfoRow,
    hpMul: number,
    atkMul: number
  ) {
    super(scene, x, y, 'boss_circle');
    this.info = info;
    this.hpMax = Math.max(1, Math.floor(info.base_hp * hpMul));
    this.hp = this.hpMax;
    this.atk = Math.max(1, Math.floor(info.base_atk * atkMul));
    this.speedPx = info.move_speed * UNIT_PX;
    this.attackRangePx = info.atk_range * UNIT_PX;
    this.attackIntervalMs = (1 / Math.max(0.01, info.atk_speed)) * 1000;
    this.chaseRangePx = info.chase_range * UNIT_PX;
    this.recoveryPerSec = (info.recovery_rate / 100) * this.hpMax;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    const radius = 70;
    body.setCircle(radius);
    body.setOffset(this.width / 2 - radius, this.height / 2 - radius);
    body.setImmovable(true);
    this.setDepth(22);

    // 석화 상태 비주얼 (회색)
    this.setTint(0x666666);
  }

  takeDamage(amount: number): void {
    if (this.bossState === 'petrified') {
      this.bossState = 'awakened';
      this.clearTint();
    }
    this.hp = Math.max(0, this.hp - amount);
  }

  isDead(): boolean {
    return this.hp <= 0;
  }

  /**
   * @returns true 면 이번 tick 에 플레이어에게 atk 만큼 데미지를 줘야 함.
   */
  tickAi(deltaMs: number, player: Player): boolean {
    if (this.bossState === 'petrified') {
      this.setVelocity(0, 0);
      return false;
    }

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const distSq = dx * dx + dy * dy;
    const chaseSq = this.chaseRangePx * this.chaseRangePx;

    // 추격 범위 밖 → 정지 + 회복
    if (distSq > chaseSq) {
      this.setVelocity(0, 0);
      const heal = (this.recoveryPerSec * deltaMs) / 1000;
      this.hp = Math.min(this.hpMax, this.hp + heal);
      this.attackCooldown = 0;
      return false;
    }

    const dist = Math.sqrt(distSq) || 1;
    if (dist > this.attackRangePx) {
      // 추격
      this.setVelocity(
        (dx / dist) * this.speedPx,
        (dy / dist) * this.speedPx
      );
      this.attackCooldown = 0;
      return false;
    }

    // 사거리 안 → 정지 + 공격 타이머
    this.setVelocity(0, 0);
    this.attackCooldown -= deltaMs;
    if (this.attackCooldown <= 0) {
      this.attackCooldown += this.attackIntervalMs;
      return true;
    }
    return false;
  }
}
