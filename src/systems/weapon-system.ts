import Phaser from 'phaser';
import { UNIT_PX } from '@/config/constants';
import { Monster } from '@/entities/monster';
import { Player } from '@/entities/player';
import { Projectile } from '@/entities/projectile';
import type { RunState, ActiveWeapon } from '@/state/run-state';

/**
 * WeaponSystem
 *
 * 매 프레임 RunState.weapons 를 돌면서:
 *  1) 쿨다운을 차감
 *  2) 사거리 내 가장 가까운 적을 찾는다
 *  3) 발사
 *
 * - 근접 무기 (projectile_speed == 0): 즉발 데미지
 * - 원거리 무기                       : Projectile 인스턴스 생성
 *
 * 사망 처리는 GameScene.onMonsterKilled() 가 통합 담당.
 */
export interface WeaponSystemDeps {
  scene: Phaser.Scene;
  player: Player;
  runState: RunState;
  monstersGroup: Phaser.Physics.Arcade.Group;
  projectilesGroup: Phaser.Physics.Arcade.Group;
  /** 근접 무기 명중 시 호출 (즉발). 사망 처리는 호출자가 본다. */
  onMonsterDamaged: (monster: Monster, damage: number) => void;
}

export class WeaponSystem {
  private readonly deps: WeaponSystemDeps;

  constructor(deps: WeaponSystemDeps) {
    this.deps = deps;
  }

  update(deltaMs: number): void {
    const { runState, player } = this.deps;
    for (const weapon of runState.weapons) {
      weapon.cooldown -= deltaMs;
      if (weapon.cooldown > 0) continue;

      const target = this.findClosestInRange(weapon);
      if (!target) {
        // 적 없음 → cooldown 을 0 에 고정해 즉시 다음 프레임에 재시도
        weapon.cooldown = 0;
        continue;
      }

      this.fire(weapon, player.x, player.y, target);
      weapon.cooldown = runState.computeWeaponInterval(weapon);
    }
  }

  private findClosestInRange(weapon: ActiveWeapon): Monster | null {
    const { player, monstersGroup } = this.deps;
    const rangePx = weapon.data.atk_range * UNIT_PX;
    const rangeSq = rangePx * rangePx;

    let best: Monster | null = null;
    let bestDist = Number.POSITIVE_INFINITY;

    const children = monstersGroup.getChildren();
    for (const child of children) {
      const m = child as Monster;
      if (!m || !m.active || m.isDead()) continue;
      const dx = m.x - player.x;
      const dy = m.y - player.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= rangeSq && distSq < bestDist) {
        best = m;
        bestDist = distSq;
      }
    }
    return best;
  }

  private fire(
    weapon: ActiveWeapon,
    fromX: number,
    fromY: number,
    target: Monster
  ): void {
    const { runState, scene, projectilesGroup, onMonsterDamaged } = this.deps;
    const damage = runState.computeWeaponDamage(weapon);
    const lifestealRatio = runState.computeWeaponLifesteal(weapon);
    const speed = weapon.data.projectile_speed * UNIT_PX;

    if (speed <= 0) {
      // 즉발 (근접)
      target.takeDamage(damage);
      onMonsterDamaged(target, damage);
      if (lifestealRatio > 0) {
        this.deps.player.heal(Math.max(1, Math.floor(damage * lifestealRatio)));
      }
      return;
    }

    const angle = Math.atan2(target.y - fromY, target.x - fromX);
    const rangePx = weapon.data.atk_range * UNIT_PX;
    const proj = new Projectile(
      scene,
      fromX,
      fromY,
      angle,
      speed,
      damage,
      rangePx,
      lifestealRatio
    );
    projectilesGroup.add(proj);
  }
}
