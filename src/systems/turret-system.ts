import Phaser from 'phaser';
import { GameData } from '@/data/game-data';
import { UNIT_PX } from '@/config/constants';
import { Turret } from '@/entities/turret';
import { Monster } from '@/entities/monster';
import { Projectile } from '@/entities/projectile';
import type { RunState } from '@/state/run-state';

/**
 * TurretSystem
 *
 * - GameData.turrets 를 기준으로 기지 좌우에 포탑 2체 자동 배치
 * - 매 프레임 RunState.computeTurretStats(id) 로 현재 강화 반영된 스탯 사용
 * - 사거리 내 가장 가까운 적을 자동 사격 (Projectile 생성)
 */
export interface TurretSystemDeps {
  scene: Phaser.Scene;
  runState: RunState;
  monstersGroup: Phaser.Physics.Arcade.Group;
  projectilesGroup: Phaser.Physics.Arcade.Group;
  baseX: number;
  baseY: number;
}

const TURRET_GAP_X = 130;
const TURRET_OFFSET_Y = -90;

export class TurretSystem {
  private readonly deps: TurretSystemDeps;
  private readonly turrets: Turret[] = [];

  constructor(deps: TurretSystemDeps) {
    this.deps = deps;
    this.spawnTurrets();
  }

  private spawnTurrets(): void {
    const sorted = [...GameData.turrets].sort((a, b) => a.turret_id - b.turret_id);
    sorted.forEach((info, i) => {
      const x =
        sorted.length === 1
          ? this.deps.baseX
          : i === 0
            ? this.deps.baseX - TURRET_GAP_X
            : this.deps.baseX + TURRET_GAP_X;
      const y = this.deps.baseY + TURRET_OFFSET_Y;
      const t = new Turret(this.deps.scene, x, y, info);
      this.turrets.push(t);
    });
  }

  update(deltaMs: number): void {
    for (const turret of this.turrets) {
      turret.cooldown -= deltaMs;
      if (turret.cooldown > 0) continue;

      const stats = this.deps.runState.computeTurretStats(turret.info.turret_id);
      const rangePx = stats.range * UNIT_PX;
      const target = this.findClosestInRange(turret, rangePx);
      if (!target) {
        turret.cooldown = 0;
        continue;
      }
      this.fire(turret, target, stats.atk, rangePx);
      turret.cooldown = (1 / Math.max(0.01, stats.atkSpeed)) * 1000;
    }
  }

  private findClosestInRange(turret: Turret, rangePx: number): Monster | null {
    const rangeSq = rangePx * rangePx;
    let best: Monster | null = null;
    let bestDist = Number.POSITIVE_INFINITY;
    const list = this.deps.monstersGroup.getChildren();
    for (const child of list) {
      const m = child as Monster;
      if (!m.active || m.isDead()) continue;
      const dx = m.x - turret.x;
      const dy = m.y - turret.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= rangeSq && distSq < bestDist) {
        best = m;
        bestDist = distSq;
      }
    }
    return best;
  }

  private fire(
    turret: Turret,
    target: Monster,
    damage: number,
    rangePx: number
  ): void {
    const angle = Math.atan2(target.y - turret.y, target.x - turret.x);
    // 포탑 종류별로 발사체 속도 차등
    const projectileSpeed = turret.info.turret_type === 'Cannon' ? 600 : 1000;
    const proj = new Projectile(
      this.deps.scene,
      turret.x,
      turret.y,
      angle,
      projectileSpeed,
      damage,
      rangePx,
      0
    );
    this.deps.projectilesGroup.add(proj);
  }
}
