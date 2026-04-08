/**
 * RunState
 *
 * 현재 챕터 1회 도전(런)의 상태. 챕터 진입 시 새로 생성된다.
 *  - 골드 보유량 / 최대치
 *  - 기지 HP
 *  - 인게임 강화 레벨 (upgrade_id → level)
 *  - 보유 무기 (최대 6)
 *
 * 영구 강화 효과는 Meta 에서 가져와 derived 스탯 계산 시 합산.
 */

import { GameData } from '@/data/game-data';
import type { ChapterInfoRow, GoldInfoRow, WeaponInfoRow } from '@/data/types';
import { weaponGradeRank, type BonusType, type StatType } from '@/data/enums';
import { Meta } from './meta-state';

export interface ActiveBonus {
  type: BonusType;
  value: number;
}

export interface ActiveWeapon {
  uid: number; // 인스턴스 식별자
  data: WeaponInfoRow;
  bonuses: ActiveBonus[];
  cooldown: number; // ms 남은 쿨다운
  acquiredAt: number; // 획득 시각 (ms)
}

const PLAYER_BASE_MAX_HP = 100;
const PLAYER_BASE_MOVE_SPEED = 5; // units/sec
const MAX_WEAPON_SLOTS = 6;

export class RunState {
  readonly chapterId: number;
  readonly chapter: ChapterInfoRow;
  readonly goldInfo: GoldInfoRow;

  baseHpMax: number;
  baseHp: number;

  gold: number;

  /** upgrade_id → 현재 레벨 */
  upgradeLevels: Map<number, number>;

  weapons: ActiveWeapon[] = [];
  private weaponUidSeq = 0;

  /** turret_id → 강화 레벨 (0 = base 만) */
  turretLevels: Map<number, number>;

  constructor(chapterId: number) {
    const chapter = GameData.getChapter(chapterId);
    if (!chapter) {
      throw new Error(`[RunState] Unknown chapter: ${chapterId}`);
    }
    this.chapter = chapter;
    this.chapterId = chapterId;

    this.goldInfo =
      GameData.getGoldInfo(chapterId) ??
      ({
        chapter_id: chapterId,
        gold_carry_max: 100,
        gold_collect_range: 3,
        gold_collect_speed: 6
      } as GoldInfoRow);

    this.baseHpMax = chapter.base_hp;
    this.baseHp = this.baseHpMax;

    this.gold = 0;

    // 강화 시작 레벨 적용
    this.upgradeLevels = new Map();
    for (const limit of GameData.getChapterUpgradeLimits(chapterId)) {
      this.upgradeLevels.set(limit.upgrade_id, limit.start_level);
    }

    // BaseHp 시작 강화 적용 (start_level > 0 인 경우)
    for (const u of GameData.upgrades) {
      if (u.upgrade_type !== 'BaseHp') continue;
      const lv = this.upgradeLevels.get(u.upgrade_id) ?? 0;
      if (lv > 0) {
        this.baseHpMax += u.value_per_level * lv;
        this.baseHp = this.baseHpMax;
      }
    }

    // 포탑 레벨 0 으로 시작
    this.turretLevels = new Map();
    for (const t of GameData.turrets) {
      this.turretLevels.set(t.turret_id, 0);
    }
  }

  // ─────────── 골드 ───────────
  get goldMax(): number {
    // GoldInfo + 영구 강화 + 인게임 GoldCarryMax 강화 + 무기 GoldCapUp 보너스
    const baseMax = this.goldInfo.gold_carry_max;
    const permPct = this.permPct('GoldCapUp');
    const statBonus = this.statUpgradeFlat('GoldCarryMax');
    const weaponPct = this.weaponBonusSum('GoldCapUp') / 100;
    return Math.floor(baseMax * (1 + permPct + weaponPct) + statBonus);
  }

  /** 받을 수 있는 만큼만 더하고 실제 받은 양을 반환 */
  addGold(amount: number): number {
    if (amount <= 0) return 0;
    const room = Math.max(0, this.goldMax - this.gold);
    const taken = Math.min(amount, room);
    this.gold += taken;
    return taken;
  }

  /** 골드 차감, 부족하면 false */
  spendGold(amount: number): boolean {
    if (amount <= 0) return true;
    if (this.gold < amount) return false;
    this.gold -= amount;
    return true;
  }

  // ─────────── 기지 ───────────
  damageBase(amount: number): void {
    this.baseHp = Math.max(0, this.baseHp - amount);
  }

  get isBaseDead(): boolean {
    return this.baseHp <= 0;
  }

  // ─────────── 무기 ───────────
  addWeapon(weapon: WeaponInfoRow, bonuses: ActiveBonus[] = []): ActiveWeapon {
    const w: ActiveWeapon = {
      uid: ++this.weaponUidSeq,
      data: weapon,
      bonuses,
      cooldown: 0,
      acquiredAt: Date.now()
    };
    if (this.weapons.length < MAX_WEAPON_SLOTS) {
      this.weapons.push(w);
    } else {
      // 가장 낮은 등급(동률이면 가장 오래된 것) 교체
      this.weapons.sort((a, b) => {
        const ga = weaponGradeRank(a.data.weapon_grade);
        const gb = weaponGradeRank(b.data.weapon_grade);
        if (ga !== gb) return ga - gb;
        return a.acquiredAt - b.acquiredAt;
      });
      this.weapons[0] = w;
    }
    return w;
  }

  // ─────────── 플레이어 derived 스탯 ───────────
  get playerMaxHp(): number {
    const permPct = this.permPct('HpUp');
    const statFlat = this.statUpgradeFlat('MaxHp');
    return Math.floor(PLAYER_BASE_MAX_HP * (1 + permPct) + statFlat);
  }

  get playerMoveSpeedUnits(): number {
    const permPct = this.permPct('MoveSpeedUp');
    const statFlat = this.statUpgradeFlat('MoveSpeed');
    return PLAYER_BASE_MOVE_SPEED * (1 + permPct) + statFlat;
  }

  get playerAtkMul(): number {
    return 1 + this.permPct('AtkUp') + this.statUpgradePct('Atk');
  }

  get playerAtkSpeedMul(): number {
    return 1 + this.permPct('AtkSpeedUp') + this.statUpgradePct('AtkSpeed');
  }

  get goldCollectRangeUnits(): number {
    const permPct = this.permPct('GoldCollectRangeUp');
    const statFlat = this.statUpgradeFlat('GoldCollectRange');
    return this.goldInfo.gold_collect_range * (1 + permPct) + statFlat;
  }

  get goldCollectSpeedUnits(): number {
    return this.goldInfo.gold_collect_speed;
  }

  // ─────────── 무기 데미지 계산 ───────────
  computeWeaponDamage(weapon: ActiveWeapon): number {
    const atkUp = this.weaponBonusSumOne(weapon, 'AtkUp');
    return Math.max(1, Math.floor((weapon.data.atk + atkUp) * this.playerAtkMul));
  }

  computeWeaponInterval(weapon: ActiveWeapon): number {
    const baseInterval = 1 / Math.max(0.01, weapon.data.atk_speed);
    return (baseInterval / Math.max(0.01, this.playerAtkSpeedMul)) * 1000;
  }

  computeWeaponLifesteal(weapon: ActiveWeapon): number {
    return this.weaponBonusSumOne(weapon, 'Lifesteal') / 100;
  }

  // ─────────── 인게임 강화 헬퍼 ───────────
  getUpgradeLevel(upgradeId: number): number {
    return this.upgradeLevels.get(upgradeId) ?? 0;
  }

  /** Stat 타입의 인게임 강화로 인한 누적 % (예: ATK 5레벨 ×3% = 0.15) */
  private statUpgradePct(stat: StatType): number {
    let total = 0;
    for (const u of GameData.upgrades) {
      if (u.upgrade_type !== 'Stat') continue;
      if (u.stat_type !== stat) continue;
      const lv = this.getUpgradeLevel(u.upgrade_id);
      // value_per_level이 1보다 작으면 비율, 크면 절대값으로 가정
      if (u.value_per_level < 1) total += lv * u.value_per_level;
    }
    return total;
  }

  private statUpgradeFlat(stat: StatType): number {
    let total = 0;
    for (const u of GameData.upgrades) {
      if (u.upgrade_type !== 'Stat') continue;
      if (u.stat_type !== stat) continue;
      const lv = this.getUpgradeLevel(u.upgrade_id);
      if (u.value_per_level >= 1) total += lv * u.value_per_level;
    }
    return total;
  }

  // ─────────── 영구 강화 헬퍼 ───────────
  private permPct(effect: string): number {
    let total = 0;
    for (const permId of Meta.permUpgrades) {
      const p = GameData.permanentUpgrades.find((u) => u.perm_id === permId);
      if (!p) continue;
      if (p.effect_type === effect) total += p.effect_value / 100;
    }
    return total;
  }

  // ─────────── 무기 보너스 헬퍼 ───────────
  private weaponBonusSum(type: BonusType): number {
    let total = 0;
    for (const w of this.weapons) {
      total += this.weaponBonusSumOne(w, type);
    }
    return total;
  }

  private weaponBonusSumOne(weapon: ActiveWeapon, type: BonusType): number {
    let total = 0;
    for (const b of weapon.bonuses) {
      if (b.type === type) total += b.value;
    }
    return total;
  }

  // ─────────── 포탑 ───────────
  getTurretLevel(turretId: number): number {
    return this.turretLevels.get(turretId) ?? 0;
  }

  computeTurretStats(turretId: number): {
    atk: number;
    atkSpeed: number;
    range: number;
  } {
    const info = GameData.getTurret(turretId);
    if (!info) return { atk: 1, atkSpeed: 1, range: 3 };
    let atk = info.base_atk;
    let atkSpeed = info.base_atk_speed;
    let range = info.base_atk_range;
    const level = this.getTurretLevel(turretId);
    const upgrades = GameData.getTurretUpgrades(turretId);
    for (const u of upgrades) {
      if (u.upgrade_level <= level) {
        atk += u.atk_add;
        atkSpeed += u.atk_speed_add;
        range += u.atk_range_add;
      }
    }
    return { atk, atkSpeed, range };
  }

  getTurretNextUpgradeCost(turretId: number): number | null {
    const upgrades = GameData.getTurretUpgrades(turretId);
    const next = upgrades.find(
      (u) => u.upgrade_level === this.getTurretLevel(turretId) + 1
    );
    return next?.upgrade_cost ?? null;
  }

  upgradeTurret(turretId: number): boolean {
    const cost = this.getTurretNextUpgradeCost(turretId);
    if (cost === null) return false;
    if (!this.spendGold(cost)) return false;
    this.turretLevels.set(turretId, this.getTurretLevel(turretId) + 1);
    return true;
  }

  // ─────────── 무기 뽑기 레벨 ───────────
  /** 현재 적용되는 draw_level (1 부터 시작) */
  getDrawLevel(): number {
    let maxLevel = 0;
    for (const u of GameData.upgrades) {
      if (u.upgrade_type !== 'WeaponDraw') continue;
      const lv = this.getUpgradeLevel(u.upgrade_id);
      if (lv > maxLevel) maxLevel = lv;
    }
    return Math.max(1, maxLevel + 1);
  }

  // ─────────── 일반 강화 (Stat / WeaponDraw / BaseHp) ───────────
  getUpgradeMaxLevel(upgradeId: number): number {
    const u = GameData.getUpgrade(upgradeId);
    if (!u) return 0;
    const limit = GameData.chapterUpgradeLimits.find(
      (l) => l.chapter_id === this.chapterId && l.upgrade_id === upgradeId
    );
    if (limit && limit.max_level > 0) {
      return Math.min(u.max_level, limit.max_level);
    }
    return u.max_level;
  }

  getUpgradeNextCost(upgradeId: number): number | null {
    const u = GameData.getUpgrade(upgradeId);
    if (!u) return null;
    const currentLv = this.getUpgradeLevel(upgradeId);
    if (currentLv >= this.getUpgradeMaxLevel(upgradeId)) return null;
    return u.base_cost + u.cost_increase * currentLv;
  }

  /** Stat / WeaponDraw / BaseHp 모두 처리. BaseHp 의 경우 최대 HP 도 즉시 증가. */
  upgradeStat(upgradeId: number): boolean {
    const u = GameData.getUpgrade(upgradeId);
    if (!u) return false;
    const cost = this.getUpgradeNextCost(upgradeId);
    if (cost === null) return false;
    if (!this.spendGold(cost)) return false;
    this.upgradeLevels.set(upgradeId, this.getUpgradeLevel(upgradeId) + 1);

    if (u.upgrade_type === 'BaseHp') {
      const add = u.value_per_level;
      this.baseHpMax += add;
      this.baseHp += add;
    }
    return true;
  }
}

