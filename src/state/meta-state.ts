/**
 * MetaState
 *
 * 챕터 간 영구 진행도. localStorage로 저장.
 *  - 해금된 챕터 목록
 *  - 보유한 영구 강화 재화
 *  - 해금한 영구 강화(perm_id) 목록
 *
 * 디버그 모드(URL ?debug=1)에서는 reset / unlockAll 같은 헬퍼를 콘솔에 노출.
 */

import { GameData } from '@/data/game-data';
import { DEBUG_MODE } from '@/config/constants';

interface MetaSnapshot {
  version: number;
  unlockedChapters: number[];
  permCurrency: number;
  permUpgrades: number[];
}

const STORAGE_KEY = 'herosiege:meta:v1';
const SNAPSHOT_VERSION = 1;

class MetaStateClass {
  unlockedChapters: Set<number> = new Set();
  permCurrency = 0;
  permUpgrades: Set<number> = new Set();

  constructor() {
    this.load();
    // 항상 1챕터는 해금
    this.unlockedChapters.add(1);
    this.save();

    if (DEBUG_MODE && typeof window !== 'undefined') {
      // 디버그 콘솔 노출
      (window as unknown as { Meta: MetaStateClass }).Meta = this;
      // eslint-disable-next-line no-console
      console.log('[Meta] debug mode — window.Meta available');
    }
  }

  // ─────────── 챕터 ───────────
  isChapterUnlocked(id: number): boolean {
    return this.unlockedChapters.has(id);
  }

  unlockChapter(id: number): void {
    if (this.unlockedChapters.has(id)) return;
    this.unlockedChapters.add(id);
    this.save();
  }

  // ─────────── 영구 재화 ───────────
  addPermCurrency(amount: number): void {
    if (amount === 0) return;
    this.permCurrency = Math.max(0, this.permCurrency + amount);
    this.save();
  }

  // ─────────── 영구 강화 ───────────
  isPermUpgradeUnlocked(permId: number): boolean {
    return this.permUpgrades.has(permId);
  }

  unlockPermUpgrade(permId: number): boolean {
    const upg = GameData.permanentUpgrades.find((p) => p.perm_id === permId);
    if (!upg) return false;
    if (this.permUpgrades.has(permId)) return false;
    if (this.permCurrency < upg.cost) return false;
    this.permCurrency -= upg.cost;
    this.permUpgrades.add(permId);
    this.save();
    return true;
  }

  /** 다음으로 해금 가능한 perm_id (순차) */
  getNextPermId(): number | undefined {
    const sorted = [...GameData.permanentUpgrades].sort(
      (a, b) => a.perm_id - b.perm_id
    );
    for (const p of sorted) {
      if (!this.permUpgrades.has(p.perm_id)) return p.perm_id;
    }
    return undefined;
  }

  // ─────────── 디버그 ───────────
  reset(): void {
    this.unlockedChapters = new Set([1]);
    this.permCurrency = 0;
    this.permUpgrades = new Set();
    this.save();
  }

  unlockAll(): void {
    for (const ch of GameData.chapters) this.unlockedChapters.add(ch.chapter_id);
    this.permCurrency += 9999;
    for (const p of GameData.permanentUpgrades) this.permUpgrades.add(p.perm_id);
    this.save();
  }

  // ─────────── 저장/로딩 ───────────
  private load(): void {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const data = JSON.parse(raw) as MetaSnapshot;
      if (!data || data.version !== SNAPSHOT_VERSION) return;
      this.unlockedChapters = new Set(data.unlockedChapters ?? []);
      this.permCurrency = data.permCurrency ?? 0;
      this.permUpgrades = new Set(data.permUpgrades ?? []);
    } catch {
      // ignore
    }
  }

  private save(): void {
    if (typeof localStorage === 'undefined') return;
    const snap: MetaSnapshot = {
      version: SNAPSHOT_VERSION,
      unlockedChapters: [...this.unlockedChapters],
      permCurrency: this.permCurrency,
      permUpgrades: [...this.permUpgrades]
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
    } catch {
      // quota exceeded etc
    }
  }
}

export const Meta = new MetaStateClass();
