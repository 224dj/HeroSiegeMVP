/**
 * 시트의 enum 타입 정의.
 *
 * Apps Script 서버는 enum 값을 "Name" 문자열 형태로 그대로 반환한다.
 * (예: monster_grade = "Normal" / "Elite" / "MiniBoss")
 *
 * 따라서 게임 코드에서는 string literal union 타입을 사용해
 * 컴파일타임 안전성을 확보한다.
 */

export type MonsterGrade = 'Normal' | 'Elite' | 'MiniBoss';

export type WeaponGrade = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';

export const WEAPON_GRADE_ORDER: readonly WeaponGrade[] = [
  'Common',
  'Uncommon',
  'Rare',
  'Epic',
  'Legendary'
] as const;

/** 등급 → 정수 (낮을수록 약함) */
export function weaponGradeRank(grade: WeaponGrade): number {
  return WEAPON_GRADE_ORDER.indexOf(grade);
}

export type BonusType = 'None' | 'AtkUp' | 'Lifesteal' | 'GoldCapUp';

export type TurretType = 'MachineGun' | 'Cannon';

export type UpgradeType = 'Stat' | 'WeaponDraw' | 'Turret' | 'BaseHp';

export type StatType =
  | 'MaxHp'
  | 'Atk'
  | 'AtkSpeed'
  | 'MoveSpeed'
  | 'GoldCollectRange'
  | 'GoldCarryMax';

export type SpawnType = 'Random' | 'Fixed' | 'Repeat';

export type PermEffectType =
  | 'HpUp'
  | 'GoldCapUp'
  | 'MoveSpeedUp'
  | 'AtkUp'
  | 'AtkSpeedUp'
  | 'GoldCollectRangeUp'
  | 'StartGoldUp';

export type IapType = 'PermCurrency' | 'StarterPack' | 'SpecialOffer';

export type RewardType =
  | 'PermCurrency'
  | 'Gold'
  | 'Revive'
  | 'GoldCapBuff'
  | 'RewardDouble';

export type AdType = 'Rewarded' | 'Interstitial';
