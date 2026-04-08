import Phaser from 'phaser';
import { UNIT_PX } from '@/config/constants';
import type { MonsterInfoRow } from '@/data/types';
import type { MonsterGrade } from '@/data/enums';

/**
 * Monster 엔티티
 *
 * 스폰 후 baseTarget 좌표를 향해 직선 이동하다가 atk_range 에 들어오면 멈추고
 * 1/atk_speed 초마다 기지에 atk 만큼 데미지.
 *
 * 데미지 부여는 GameScene 이 이 객체의 status 를 보고 처리한다.
 * (preUpdate 에서 직접 RunState 를 건드리지 않음 → 책임 분리)
 */
export class Monster extends Phaser.Physics.Arcade.Sprite {
  readonly info: MonsterInfoRow;
  readonly hpMax: number;
  hp: number;
  readonly atk: number;
  readonly speedPx: number;
  readonly attackRangePx: number;
  readonly attackIntervalMs: number;
  readonly goldDropMin: number;
  readonly goldDropMax: number;

  /** 다음 공격까지 남은 ms */
  attackCooldown = 0;

  /** 기지 좌표(상수) */
  private baseTarget: Phaser.Math.Vector2;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    info: MonsterInfoRow,
    hpMul: number,
    atkMul: number,
    baseTarget: Phaser.Math.Vector2
  ) {
    const texKey = textureKeyForGrade(info.monster_grade);
    super(scene, x, y, texKey);
    this.info = info;
    this.hpMax = Math.max(1, Math.floor(info.base_hp * hpMul));
    this.hp = this.hpMax;
    this.atk = Math.max(1, Math.floor(info.base_atk * atkMul));
    this.speedPx = info.move_speed * UNIT_PX;
    this.attackRangePx = info.atk_range * UNIT_PX;
    this.attackIntervalMs = (1 / Math.max(0.01, info.atk_speed)) * 1000;
    this.goldDropMin = info.drop_gold_min;
    this.goldDropMax = info.drop_gold_max;
    this.baseTarget = baseTarget;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    const radius = radiusForGrade(info.monster_grade);
    body.setCircle(radius);
    body.setOffset(this.width / 2 - radius, this.height / 2 - radius);
    this.setDepth(20);
  }

  /** 기지 데미지를 주려는 시점이면 true 반환하고 cooldown 리셋 */
  tickAi(deltaMs: number): boolean {
    const dx = this.baseTarget.x - this.x;
    const dy = this.baseTarget.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist > this.attackRangePx) {
      this.setVelocity((dx / dist) * this.speedPx, (dy / dist) * this.speedPx);
      this.attackCooldown = 0;
      return false;
    }

    // 사거리 내 → 정지 + 공격 타이머
    this.setVelocity(0, 0);
    this.attackCooldown -= deltaMs;
    if (this.attackCooldown <= 0) {
      this.attackCooldown += this.attackIntervalMs;
      return true;
    }
    return false;
  }

  takeDamage(amount: number): void {
    this.hp = Math.max(0, this.hp - amount);
  }

  isDead(): boolean {
    return this.hp <= 0;
  }

  rollGoldDrop(): number {
    const lo = Math.min(this.goldDropMin, this.goldDropMax);
    const hi = Math.max(this.goldDropMin, this.goldDropMax);
    if (hi <= lo) return lo;
    return lo + Math.floor(Math.random() * (hi - lo + 1));
  }
}

export function textureKeyForGrade(grade: MonsterGrade): string {
  switch (grade) {
    case 'Elite':
      return 'monster_elite';
    case 'MiniBoss':
      return 'monster_miniboss';
    case 'Normal':
    default:
      return 'monster_normal';
  }
}

function radiusForGrade(grade: MonsterGrade): number {
  switch (grade) {
    case 'Elite':
      return 26;
    case 'MiniBoss':
      return 36;
    case 'Normal':
    default:
      return 22;
  }
}
