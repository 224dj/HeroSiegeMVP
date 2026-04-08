/**
 * 시트별 행(row) 인터페이스.
 *
 * 컬럼명은 시트와 동일한 snake_case 를 사용한다.
 * (Apps Script 서버 응답이 그대로 매핑되도록.)
 *
 * data_table_policy.md 의 컬럼 정의를 그대로 따른다.
 */

import type {
  AdType,
  BonusType,
  IapType,
  MonsterGrade,
  PermEffectType,
  RewardType,
  SpawnType,
  StatType,
  TurretType,
  UpgradeType,
  WeaponGrade
} from './enums';

// ───────── MonsterInfo ─────────
export interface MonsterInfoRow {
  monster_id: number;
  monster_name: string;
  monster_grade: MonsterGrade;
  base_hp: number;
  base_atk: number;
  move_speed: number;
  atk_speed: number;
  atk_range: number;
  drop_gold_min: number;
  drop_gold_max: number;
}

// ───────── GoldInfo ─────────
export interface GoldInfoRow {
  chapter_id: number;
  gold_carry_max: number;
  gold_collect_range: number;
  gold_collect_speed: number;
}

// ───────── WeaponInfo ─────────
export interface WeaponInfoRow {
  weapon_id: number;
  weapon_name: string;
  weapon_grade: WeaponGrade;
  atk: number;
  atk_speed: number;
  atk_range: number;
  projectile_speed: number;
  draw_weight: number;
}

// ───────── WeaponDraw ─────────
export interface WeaponDrawRow {
  draw_level: number;
  draw_cost: number;
  grade_weight_common: number;
  grade_weight_uncommon: number;
  grade_weight_rare: number;
  grade_weight_epic: number;
  grade_weight_legendary: number;
}

// ───────── WeaponBonusCount ─────────
export interface WeaponBonusCountRow {
  weapon_grade: WeaponGrade;
  bonus_count: number;
}

// ───────── WeaponBonusPool ─────────
export interface WeaponBonusPoolRow {
  pool_id: number;
  weapon_grade: WeaponGrade;
  bonus_type: BonusType;
  weight: number;
  min_value: number;
  max_value: number;
}

// ───────── TurretInfo ─────────
export interface TurretInfoRow {
  turret_id: number;
  turret_name: string;
  turret_type: TurretType;
  base_atk: number;
  base_atk_speed: number;
  base_atk_range: number;
}

// ───────── TurretUpgrade ─────────
export interface TurretUpgradeRow {
  turret_id: number;
  upgrade_level: number;
  upgrade_cost: number;
  atk_add: number;
  atk_speed_add: number;
  atk_range_add: number;
}

// ───────── UpgradeInfo ─────────
export interface UpgradeInfoRow {
  upgrade_id: number;
  upgrade_type: UpgradeType;
  upgrade_name: string;
  stat_type: StatType | null;
  value_per_level: number;
  max_level: number;
  base_cost: number;
  cost_increase: number;
}

// ───────── ChapterUpgradeLimit ─────────
export interface ChapterUpgradeLimitRow {
  chapter_id: number;
  upgrade_id: number;
  start_level: number;
  max_level: number;
}

// ───────── BossInfo ─────────
export interface BossInfoRow {
  boss_id: number;
  boss_name: string;
  base_hp: number;
  base_atk: number;
  move_speed: number;
  atk_speed: number;
  atk_range: number;
  chase_range: number;
  recovery_rate: number;
}

// ───────── ChapterInfo ─────────
export interface ChapterInfoRow {
  chapter_id: number;
  chapter_name: string;
  unlock_condition: string;
  base_hp: number;
  boss_id: number;
  enemy_hp_mult: number;
  enemy_atk_mult: number;
  boss_hp_mult: number;
  boss_atk_mult: number;
  clear_reward_perm_currency: number;
}

// ───────── DifficultyPhase ─────────
export interface DifficultyPhaseRow {
  chapter_id: number;
  phase: number;
  trigger_time: number;
  spawn_type: SpawnType;
  spawn_interval: number;
  spawn_count_min: number;
  spawn_count_max: number;
  monster_id: number;
  weight: number;
  hp_mult: number;
  atk_mult: number;
}

// ───────── PermanentUpgrade ─────────
export interface PermanentUpgradeRow {
  perm_id: number;
  perm_name: string;
  effect_type: PermEffectType;
  effect_value: number;
  cost: number;
}

// ───────── BmIap ─────────
export interface BmIapRow {
  iap_id: number;
  iap_name: string;
  iap_type: IapType;
  price_usd: number;
  reward_type: RewardType;
  reward_amount: number;
  bonus_text: string;
}

// ───────── BmAd ─────────
export interface BmAdRow {
  ad_id: number;
  ad_name: string;
  ad_type: AdType;
  reward_type: RewardType;
  reward_value: string;
  daily_limit: number;
}

// ───────── 시트 전체 매핑 ─────────
export interface SheetMap {
  MonsterInfo: MonsterInfoRow;
  GoldInfo: GoldInfoRow;
  WeaponInfo: WeaponInfoRow;
  WeaponDraw: WeaponDrawRow;
  WeaponBonusCount: WeaponBonusCountRow;
  WeaponBonusPool: WeaponBonusPoolRow;
  TurretInfo: TurretInfoRow;
  TurretUpgrade: TurretUpgradeRow;
  UpgradeInfo: UpgradeInfoRow;
  ChapterUpgradeLimit: ChapterUpgradeLimitRow;
  BossInfo: BossInfoRow;
  ChapterInfo: ChapterInfoRow;
  DifficultyPhase: DifficultyPhaseRow;
  PermanentUpgrade: PermanentUpgradeRow;
  BmIap: BmIapRow;
  BmAd: BmAdRow;
}

export type SheetName = keyof SheetMap;

/** Apps Script 응답 한 시트의 raw 형태 */
export interface RawSheet {
  columns: string[];
  types: string[];
  rows: Record<string, unknown>[];
}

/** sheets.json 파일 구조 (build-tables.mjs 가 출력) */
export interface SheetBundle {
  generatedAt: string;
  source: string;
  sheets: Record<string, RawSheet>;
}
