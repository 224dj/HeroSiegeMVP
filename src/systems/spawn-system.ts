import Phaser from 'phaser';
import { GameData } from '@/data/game-data';
import type { DifficultyPhaseRow } from '@/data/types';

/**
 * SpawnSystem
 *
 * DifficultyPhase 시트 기반의 챕터 적 스폰 컨트롤러.
 *
 * 페이즈는 phase 번호로 그룹핑되며, 같은 phase 안에서는 여러 row 가
 * 가중치(weight) 기반으로 각각 다른 monster_id 를 갖는다.
 *
 * - Random : 해당 phase 가 활성인 동안 spawn_interval 마다 1회 그룹 스폰
 * - Fixed  : 해당 phase 가 활성이 되는 순간 1회 그룹 스폰
 * - Repeat : (대개 마지막 phase) 활성 이후 영원히 spawn_interval 마다 그룹 스폰
 *
 * "활성 phase" = 현재 시간(elapsed) ≥ trigger_time 인 phase 중 가장 큰 번호
 */
export class SpawnSystem {
  private readonly startTimeMs: number;
  private readonly phasesByNumber: Map<number, DifficultyPhaseRow[]>;
  private readonly sortedPhaseNums: number[];

  /** phase 번호 → 다음 스폰 예정 시각(ms, scene clock 기준). Random/Repeat 용 */
  private readonly nextSpawnAt: Map<number, number> = new Map();
  /** Fixed 가 이미 발사된 phase 번호 */
  private readonly firedFixed: Set<number> = new Set();

  constructor(scene: Phaser.Scene, chapterId: number) {
    this.startTimeMs = scene.time.now;

    const phases = GameData.getDifficultyPhases(chapterId);
    this.phasesByNumber = new Map();
    for (const p of phases) {
      const arr = this.phasesByNumber.get(p.phase) ?? [];
      arr.push(p);
      this.phasesByNumber.set(p.phase, arr);
    }
    this.sortedPhaseNums = [...this.phasesByNumber.keys()].sort(
      (a, b) => a - b
    );
  }

  /** 매 프레임 호출. row 가 골라지면 onSpawn(row) 호출. */
  update(
    nowMs: number,
    onSpawn: (row: DifficultyPhaseRow) => void
  ): void {
    const elapsedSec = (nowMs - this.startTimeMs) / 1000;

    // 활성 phase 결정
    let activePhase = -1;
    for (const num of this.sortedPhaseNums) {
      const group = this.phasesByNumber.get(num);
      if (!group || group.length === 0) continue;
      if (group[0]!.trigger_time <= elapsedSec) {
        activePhase = num;
      } else {
        break;
      }
    }
    if (activePhase < 0) return;

    const group = this.phasesByNumber.get(activePhase);
    if (!group || group.length === 0) return;

    const head = group[0]!;
    const spawnType = head.spawn_type;

    if (spawnType === 'Fixed') {
      if (this.firedFixed.has(activePhase)) return;
      this.firedFixed.add(activePhase);
      this.spawnGroup(group, onSpawn);
      return;
    }

    // Random / Repeat
    const intervalMs = Math.max(100, head.spawn_interval * 1000);
    let next = this.nextSpawnAt.get(activePhase);
    if (next === undefined) {
      // 첫 등장: 활성 진입 직후 바로 한 번 + 간격마다
      next = nowMs;
      this.nextSpawnAt.set(activePhase, next);
    }
    if (nowMs >= next) {
      this.spawnGroup(group, onSpawn);
      this.nextSpawnAt.set(activePhase, nowMs + intervalMs);
    }
  }

  private spawnGroup(
    group: DifficultyPhaseRow[],
    onSpawn: (row: DifficultyPhaseRow) => void
  ): void {
    const chosen = this.pickWeighted(group);
    if (!chosen) return;
    const lo = Math.max(1, chosen.spawn_count_min);
    const hi = Math.max(lo, chosen.spawn_count_max);
    const count = lo + Math.floor(Math.random() * (hi - lo + 1));
    for (let i = 0; i < count; i++) onSpawn(chosen);
  }

  private pickWeighted(
    group: DifficultyPhaseRow[]
  ): DifficultyPhaseRow | undefined {
    if (group.length === 1) return group[0];
    const totalWeight = group.reduce(
      (s, r) => s + Math.max(1, r.weight),
      0
    );
    let r = Math.random() * totalWeight;
    for (const row of group) {
      r -= Math.max(1, row.weight);
      if (r <= 0) return row;
    }
    return group[group.length - 1];
  }
}
