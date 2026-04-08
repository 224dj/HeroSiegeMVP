import { GameData } from '@/data/game-data';
import type { ActiveBonus } from '@/state/run-state';
import type { RunState } from '@/state/run-state';
import type { WeaponInfoRow } from '@/data/types';
import type { WeaponGrade } from '@/data/enums';

/**
 * 무기 뽑기 결과
 */
export interface DrawResult {
  ok: boolean;
  reason?: string;
  weapon?: WeaponInfoRow;
  bonuses?: ActiveBonus[];
  cost?: number;
  rolledGrade?: WeaponGrade;
}

/**
 * 무기 뽑기 1회 수행:
 *  1) 현재 draw_level 의 draw_cost 만큼 골드 차감
 *  2) WeaponDraw 행의 등급별 가중치로 등급 추첨
 *  3) 해당 등급의 무기 중 draw_weight 로 개별 무기 추첨
 *  4) 등급별 bonus_count 만큼 WeaponBonusPool 에서 옵션 추첨
 */
export function drawWeapon(runState: RunState): DrawResult {
  const drawLevel = runState.getDrawLevel();
  const drawRow = GameData.getWeaponDraw(drawLevel) ?? GameData.getWeaponDraw(1);
  if (!drawRow) {
    return { ok: false, reason: 'WeaponDraw 데이터 없음' };
  }

  const cost = drawRow.draw_cost;
  if (runState.gold < cost) {
    return { ok: false, reason: '골드 부족', cost };
  }
  if (!runState.spendGold(cost)) {
    return { ok: false, reason: '골드 차감 실패', cost };
  }

  // 등급 추첨
  const gradeWeights: { grade: WeaponGrade; w: number }[] = [
    { grade: 'Common', w: drawRow.grade_weight_common },
    { grade: 'Uncommon', w: drawRow.grade_weight_uncommon },
    { grade: 'Rare', w: drawRow.grade_weight_rare },
    { grade: 'Epic', w: drawRow.grade_weight_epic },
    { grade: 'Legendary', w: drawRow.grade_weight_legendary }
  ];
  const totalGW = gradeWeights.reduce((s, x) => s + Math.max(0, x.w), 0);
  let chosenGrade: WeaponGrade = 'Common';
  if (totalGW > 0) {
    let r = Math.random() * totalGW;
    for (const x of gradeWeights) {
      r -= Math.max(0, x.w);
      if (r <= 0) {
        chosenGrade = x.grade;
        break;
      }
    }
  }

  // 등급 내 무기 추첨
  const candidates = GameData.weapons.filter(
    (w) => w.weapon_grade === chosenGrade
  );
  if (candidates.length === 0) {
    // 폴백: 등급 무관 첫 무기
    if (GameData.weapons.length === 0) {
      return { ok: false, reason: '무기 풀 비어있음', cost };
    }
    return {
      ok: true,
      weapon: GameData.weapons[0]!,
      bonuses: [],
      cost,
      rolledGrade: chosenGrade
    };
  }
  const totalCW = candidates.reduce((s, w) => s + Math.max(1, w.draw_weight), 0);
  let r2 = Math.random() * totalCW;
  let chosenWeapon = candidates[0]!;
  for (const w of candidates) {
    r2 -= Math.max(1, w.draw_weight);
    if (r2 <= 0) {
      chosenWeapon = w;
      break;
    }
  }

  // 보너스 옵션 롤
  const bonusCount = GameData.getBonusCountForGrade(chosenGrade);
  const bonuses: ActiveBonus[] = [];
  if (bonusCount > 0) {
    const pool = GameData.getBonusPoolForGrade(chosenGrade);
    if (pool.length > 0) {
      for (let i = 0; i < bonusCount; i++) {
        const totalP = pool.reduce((s, p) => s + Math.max(1, p.weight), 0);
        let rp = Math.random() * totalP;
        let chosenP = pool[0]!;
        for (const p of pool) {
          rp -= Math.max(1, p.weight);
          if (rp <= 0) {
            chosenP = p;
            break;
          }
        }
        const value =
          chosenP.min_value +
          Math.random() * Math.max(0, chosenP.max_value - chosenP.min_value);
        bonuses.push({
          type: chosenP.bonus_type,
          value: Math.round(value * 10) / 10
        });
      }
    }
  }

  return {
    ok: true,
    weapon: chosenWeapon,
    bonuses,
    cost,
    rolledGrade: chosenGrade
  };
}
