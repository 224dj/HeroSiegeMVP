/**
 * GameData
 *
 * 빌드 시점에 생성된 src/data/sheets.json 을 import 하여
 * 게임 전역에서 사용할 수 있는 타입 안전한 데이터 싱글톤을 제공한다.
 *
 * 사용 예:
 *   import { GameData } from '@/data/game-data';
 *   const monster = GameData.getMonster(1001);
 *   const phases  = GameData.getDifficultyPhases(1);
 */

import sheetsBundleRaw from './sheets.json';
import type {
  BossInfoRow,
  ChapterInfoRow,
  ChapterUpgradeLimitRow,
  DifficultyPhaseRow,
  GoldInfoRow,
  MonsterInfoRow,
  PermanentUpgradeRow,
  SheetBundle,
  SheetMap,
  SheetName,
  TurretInfoRow,
  TurretUpgradeRow,
  UpgradeInfoRow,
  WeaponBonusCountRow,
  WeaponBonusPoolRow,
  WeaponDrawRow,
  WeaponInfoRow
} from './types';
import type { WeaponGrade } from './enums';

// JSON import 는 unknown으로 받고 우리가 정의한 타입으로 단언한다.
const sheetsBundle = sheetsBundleRaw as unknown as SheetBundle;

/** 시트 이름으로 행 배열을 꺼내며, 누락 시 명확한 에러를 던진다. */
function rowsOf<K extends SheetName>(name: K): SheetMap[K][] {
  const sheet = sheetsBundle.sheets[name];
  if (!sheet) {
    throw new Error(`[GameData] Missing sheet in sheets.json: ${name}`);
  }
  return sheet.rows as unknown as SheetMap[K][];
}

class GameDataClass {
  // 원본 행 배열 (필요 시 직접 접근)
  readonly monsters: readonly MonsterInfoRow[];
  readonly goldInfos: readonly GoldInfoRow[];
  readonly weapons: readonly WeaponInfoRow[];
  readonly weaponDraws: readonly WeaponDrawRow[];
  readonly weaponBonusCounts: readonly WeaponBonusCountRow[];
  readonly weaponBonusPools: readonly WeaponBonusPoolRow[];
  readonly turrets: readonly TurretInfoRow[];
  readonly turretUpgrades: readonly TurretUpgradeRow[];
  readonly upgrades: readonly UpgradeInfoRow[];
  readonly chapterUpgradeLimits: readonly ChapterUpgradeLimitRow[];
  readonly bosses: readonly BossInfoRow[];
  readonly chapters: readonly ChapterInfoRow[];
  readonly difficultyPhases: readonly DifficultyPhaseRow[];
  readonly permanentUpgrades: readonly PermanentUpgradeRow[];

  // 빠른 조회용 인덱스 맵
  private readonly monsterById: Map<number, MonsterInfoRow>;
  private readonly weaponById: Map<number, WeaponInfoRow>;
  private readonly bossById: Map<number, BossInfoRow>;
  private readonly chapterById: Map<number, ChapterInfoRow>;
  private readonly goldByChapter: Map<number, GoldInfoRow>;
  private readonly turretById: Map<number, TurretInfoRow>;
  private readonly upgradeById: Map<number, UpgradeInfoRow>;
  private readonly weaponBonusCountByGrade: Map<WeaponGrade, number>;

  constructor() {
    this.monsters = rowsOf('MonsterInfo');
    this.goldInfos = rowsOf('GoldInfo');
    this.weapons = rowsOf('WeaponInfo');
    this.weaponDraws = rowsOf('WeaponDraw');
    this.weaponBonusCounts = rowsOf('WeaponBonusCount');
    this.weaponBonusPools = rowsOf('WeaponBonusPool');
    this.turrets = rowsOf('TurretInfo');
    this.turretUpgrades = rowsOf('TurretUpgrade');
    this.upgrades = rowsOf('UpgradeInfo');
    this.chapterUpgradeLimits = rowsOf('ChapterUpgradeLimit');
    this.bosses = rowsOf('BossInfo');
    this.chapters = rowsOf('ChapterInfo');
    this.difficultyPhases = rowsOf('DifficultyPhase');
    this.permanentUpgrades = rowsOf('PermanentUpgrade');

    this.monsterById = new Map(this.monsters.map((r) => [r.monster_id, r]));
    this.weaponById = new Map(this.weapons.map((r) => [r.weapon_id, r]));
    this.bossById = new Map(this.bosses.map((r) => [r.boss_id, r]));
    this.chapterById = new Map(this.chapters.map((r) => [r.chapter_id, r]));
    this.goldByChapter = new Map(this.goldInfos.map((r) => [r.chapter_id, r]));
    this.turretById = new Map(this.turrets.map((r) => [r.turret_id, r]));
    this.upgradeById = new Map(this.upgrades.map((r) => [r.upgrade_id, r]));
    this.weaponBonusCountByGrade = new Map(
      this.weaponBonusCounts.map((r) => [r.weapon_grade, r.bonus_count])
    );
  }

  // ─────── 조회 헬퍼 ───────
  getMonster(id: number): MonsterInfoRow | undefined {
    return this.monsterById.get(id);
  }
  getWeapon(id: number): WeaponInfoRow | undefined {
    return this.weaponById.get(id);
  }
  getBoss(id: number): BossInfoRow | undefined {
    return this.bossById.get(id);
  }
  getChapter(id: number): ChapterInfoRow | undefined {
    return this.chapterById.get(id);
  }
  getGoldInfo(chapterId: number): GoldInfoRow | undefined {
    return this.goldByChapter.get(chapterId);
  }
  getTurret(id: number): TurretInfoRow | undefined {
    return this.turretById.get(id);
  }
  getUpgrade(id: number): UpgradeInfoRow | undefined {
    return this.upgradeById.get(id);
  }
  getBonusCountForGrade(grade: WeaponGrade): number {
    return this.weaponBonusCountByGrade.get(grade) ?? 0;
  }

  /** 챕터의 모든 페이즈를 trigger_time 오름차순으로 반환 */
  getDifficultyPhases(chapterId: number): DifficultyPhaseRow[] {
    return this.difficultyPhases
      .filter((p) => p.chapter_id === chapterId)
      .sort((a, b) => a.trigger_time - b.trigger_time || a.phase - b.phase);
  }

  /** 챕터의 강화 제한 목록 */
  getChapterUpgradeLimits(chapterId: number): ChapterUpgradeLimitRow[] {
    return this.chapterUpgradeLimits.filter((r) => r.chapter_id === chapterId);
  }

  /** 등급의 보너스 풀 (옵션 종류와 가중치) */
  getBonusPoolForGrade(grade: WeaponGrade): WeaponBonusPoolRow[] {
    return this.weaponBonusPools.filter((r) => r.weapon_grade === grade);
  }

  /** 포탑의 강화 데이터 (level 오름차순) */
  getTurretUpgrades(turretId: number): TurretUpgradeRow[] {
    return this.turretUpgrades
      .filter((r) => r.turret_id === turretId)
      .sort((a, b) => a.upgrade_level - b.upgrade_level);
  }

  /** 무기 뽑기 강화 단계 정보 */
  getWeaponDraw(level: number): WeaponDrawRow | undefined {
    return this.weaponDraws.find((r) => r.draw_level === level);
  }

  /** 메타데이터 (디버그용) */
  getMeta(): { generatedAt: string; source: string } {
    return {
      generatedAt: sheetsBundle.generatedAt,
      source: sheetsBundle.source
    };
  }
}

/** 전역 GameData 싱글톤 */
export const GameData = new GameDataClass();
