import Phaser from 'phaser';
import { GameData } from '@/data/game-data';
import { GAME_HEIGHT, GAME_WIDTH } from '@/config/constants';
import type { RunState } from '@/state/run-state';
import type { UpgradeInfoRow } from '@/data/types';
import { drawWeapon } from '@/systems/weapon-draw';

type TabKey = 'draw' | 'stat' | 'turret' | 'base';

const PANEL_TOP = 880;
const PANEL_HEIGHT = GAME_HEIGHT - PANEL_TOP;
const TAB_BAR_HEIGHT = 80;
const HEADER_HEIGHT = 64; // gold display etc.
const CONTENT_TOP = PANEL_TOP + TAB_BAR_HEIGHT + HEADER_HEIGHT;
const ROW_HEIGHT = 90;
const ROW_GAP = 8;

/**
 * UpgradePanel — 기지 진입 시 자동 표시되는 강화 UI.
 *
 * 4개 탭: 무기뽑기 / 스탯 / 포탑 / 기지
 * - 게임은 일시정지하지 않는다 (적이 계속 옴)
 * - 골드 표시는 매 프레임 갱신, 버튼은 클릭 시 재구축
 */
export class UpgradePanel {
  private readonly scene: Phaser.Scene;
  private readonly runState: RunState;
  private readonly root: Phaser.GameObjects.Container;
  private readonly contentLayer: Phaser.GameObjects.Container;
  private readonly goldText: Phaser.GameObjects.Text;
  private readonly tabButtons: Map<
    TabKey,
    { bg: Phaser.GameObjects.Rectangle; text: Phaser.GameObjects.Text }
  > = new Map();

  private activeTab: TabKey = 'draw';
  private visible = false;
  private lastDrawSummary = '';
  private lastDrawColor = '#dfe7f5';

  constructor(scene: Phaser.Scene, runState: RunState) {
    this.scene = scene;
    this.runState = runState;

    this.root = scene.add.container(0, 0);
    this.root.setScrollFactor(0);
    this.root.setDepth(1500);

    // 화면 디밍
    const dim = scene.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.5)
      .setScrollFactor(0);
    this.root.add(dim);

    // 패널 바탕
    const panelBg = scene.add
      .rectangle(
        GAME_WIDTH / 2,
        PANEL_TOP + PANEL_HEIGHT / 2,
        GAME_WIDTH,
        PANEL_HEIGHT,
        0x0d1320
      )
      .setStrokeStyle(3, 0x6090c0)
      .setScrollFactor(0);
    this.root.add(panelBg);

    // 탭 바
    this.buildTabBar();

    // 골드 표시 (헤더)
    this.goldText = scene.add
      .text(GAME_WIDTH - 40, PANEL_TOP + TAB_BAR_HEIGHT + 16, '', {
        fontFamily: 'sans-serif',
        fontSize: '34px',
        color: '#ffd24a',
        stroke: '#000000',
        strokeThickness: 4
      })
      .setOrigin(1, 0)
      .setScrollFactor(0);
    this.root.add(this.goldText);

    // "기지에서 멀어지면 자동으로 닫힙니다" 안내
    const hint = scene.add
      .text(40, PANEL_TOP + TAB_BAR_HEIGHT + 22, '기지를 벗어나면 자동으로 닫힙니다', {
        fontFamily: 'sans-serif',
        fontSize: '20px',
        color: '#7a8a9f'
      })
      .setOrigin(0, 0)
      .setScrollFactor(0);
    this.root.add(hint);

    // 컨텐츠 레이어
    this.contentLayer = scene.add.container(0, 0).setScrollFactor(0);
    this.root.add(this.contentLayer);

    this.refresh();
    this.hide();
  }

  show(): void {
    if (this.visible) return;
    this.visible = true;
    this.root.setVisible(true);
    this.refresh();
  }

  hide(): void {
    if (!this.visible) return;
    this.visible = false;
    this.root.setVisible(false);
  }

  isVisible(): boolean {
    return this.visible;
  }

  /** 매 프레임: 골드 텍스트 갱신 */
  tick(): void {
    if (!this.visible) return;
    this.goldText.setText(`${this.runState.gold} / ${this.runState.goldMax} G`);
  }

  // ─────────── 탭 ───────────
  private buildTabBar(): void {
    const tabs: { key: TabKey; label: string }[] = [
      { key: 'draw', label: '무기 뽑기' },
      { key: 'stat', label: '스탯' },
      { key: 'turret', label: '포탑' },
      { key: 'base', label: '기지' }
    ];
    const tabW = GAME_WIDTH / tabs.length;
    tabs.forEach((tab, i) => {
      const cx = i * tabW + tabW / 2;
      const cy = PANEL_TOP + TAB_BAR_HEIGHT / 2;
      const bg = this.scene.add
        .rectangle(cx, cy, tabW - 6, TAB_BAR_HEIGHT - 8, 0x1d2533)
        .setStrokeStyle(2, 0x445566)
        .setScrollFactor(0)
        .setInteractive({ useHandCursor: true });
      const text = this.scene.add
        .text(cx, cy, tab.label, {
          fontFamily: 'sans-serif',
          fontSize: '26px',
          color: '#ffffff'
        })
        .setOrigin(0.5)
        .setScrollFactor(0);
      bg.on('pointerdown', () => this.setActiveTab(tab.key));
      this.root.add([bg, text]);
      this.tabButtons.set(tab.key, { bg, text });
    });
  }

  private setActiveTab(tab: TabKey): void {
    this.activeTab = tab;
    this.refresh();
  }

  private refresh(): void {
    // 탭 비주얼 업데이트
    for (const [key, { bg }] of this.tabButtons) {
      if (key === this.activeTab) {
        bg.setFillStyle(0x335580);
        bg.setStrokeStyle(3, 0x88ccff);
      } else {
        bg.setFillStyle(0x1d2533);
        bg.setStrokeStyle(2, 0x445566);
      }
    }

    // 컨텐츠 클리어 & 재구축
    this.contentLayer.removeAll(true);

    switch (this.activeTab) {
      case 'draw':
        this.buildDrawTab();
        break;
      case 'stat':
        this.buildStatTab();
        break;
      case 'turret':
        this.buildTurretTab();
        break;
      case 'base':
        this.buildBaseTab();
        break;
    }

    this.tick();
  }

  // ─────────── 무기 뽑기 탭 ───────────
  private buildDrawTab(): void {
    const drawLevel = this.runState.getDrawLevel();
    const drawRow =
      GameData.getWeaponDraw(drawLevel) ?? GameData.getWeaponDraw(1);
    const cost = drawRow?.draw_cost ?? 0;

    // 큰 DRAW 버튼
    const btnY = CONTENT_TOP + 80;
    const btnW = 760;
    const btnH = 150;
    const bg = this.scene.add
      .rectangle(GAME_WIDTH / 2, btnY, btnW, btnH, 0xc97e2c)
      .setStrokeStyle(4, 0xffd76b)
      .setScrollFactor(0);
    const label = this.scene.add
      .text(GAME_WIDTH / 2, btnY - 24, 'WEAPON DRAW', {
        fontFamily: 'sans-serif',
        fontSize: '44px',
        color: '#ffffff'
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    const sub = this.scene.add
      .text(GAME_WIDTH / 2, btnY + 30, `Lv ${drawLevel}  ·  ${cost} G`, {
        fontFamily: 'sans-serif',
        fontSize: '28px',
        color: '#fff5c8'
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerdown', () => this.onDrawClick());
    this.contentLayer.add([bg, label, sub]);

    // 결과 표시
    const result = this.scene.add
      .text(
        GAME_WIDTH / 2,
        btnY + 110,
        this.lastDrawSummary || '— 결과가 여기에 표시됩니다 —',
        {
          fontFamily: 'sans-serif',
          fontSize: '22px',
          color: this.lastDrawColor,
          align: 'center',
          wordWrap: { width: GAME_WIDTH - 80 }
        }
      )
      .setOrigin(0.5, 0)
      .setScrollFactor(0);
    this.contentLayer.add(result);

    // WeaponDraw 강화 행
    const upgrades = GameData.upgrades.filter(
      (u) => u.upgrade_type === 'WeaponDraw'
    );
    let rowY = btnY + 240;
    for (const u of upgrades) {
      this.addUpgradeRow(rowY, u);
      rowY += ROW_HEIGHT + ROW_GAP;
    }
  }

  private onDrawClick(): void {
    const result = drawWeapon(this.runState);
    if (!result.ok || !result.weapon) {
      this.lastDrawSummary = `❌ ${result.reason ?? '실패'}`;
      this.lastDrawColor = '#ff8888';
      this.refresh();
      return;
    }
    this.runState.addWeapon(result.weapon, result.bonuses ?? []);
    const bonusStr = (result.bonuses ?? [])
      .map((b) => `${b.type} ${b.value}`)
      .join(' · ');
    this.lastDrawSummary =
      `✓ [${result.weapon.weapon_grade}] ${result.weapon.weapon_name}` +
      (bonusStr ? `\n${bonusStr}` : '');
    this.lastDrawColor = gradeColorHex(result.weapon.weapon_grade);
    this.refresh();
  }

  // ─────────── 스탯 탭 ───────────
  private buildStatTab(): void {
    const upgrades = GameData.upgrades.filter((u) => u.upgrade_type === 'Stat');
    let rowY = CONTENT_TOP + ROW_HEIGHT / 2;
    for (const u of upgrades) {
      this.addUpgradeRow(rowY, u);
      rowY += ROW_HEIGHT + ROW_GAP;
      if (rowY > GAME_HEIGHT - ROW_HEIGHT) break;
    }
  }

  // ─────────── 포탑 탭 ───────────
  private buildTurretTab(): void {
    const turrets = [...GameData.turrets].sort(
      (a, b) => a.turret_id - b.turret_id
    );
    let rowY = CONTENT_TOP + ROW_HEIGHT / 2;
    for (const t of turrets) {
      const stats = this.runState.computeTurretStats(t.turret_id);
      const level = this.runState.getTurretLevel(t.turret_id);
      const cost = this.runState.getTurretNextUpgradeCost(t.turret_id);
      const isMax = cost === null;

      const rowBg = this.scene.add
        .rectangle(
          GAME_WIDTH / 2,
          rowY,
          GAME_WIDTH - 80,
          ROW_HEIGHT,
          0x141a26
        )
        .setStrokeStyle(2, 0x445566)
        .setScrollFactor(0);
      const title = this.scene.add
        .text(60, rowY - 24, `${t.turret_name}  Lv ${level}`, {
          fontFamily: 'sans-serif',
          fontSize: '26px',
          color: '#ffffff'
        })
        .setOrigin(0, 0.5)
        .setScrollFactor(0);
      const sub = this.scene.add
        .text(
          60,
          rowY + 8,
          `ATK ${stats.atk.toFixed(0)}  ·  AS ${stats.atkSpeed.toFixed(2)}  ·  RNG ${stats.range.toFixed(1)}u`,
          {
            fontFamily: 'sans-serif',
            fontSize: '20px',
            color: '#9fb3d1'
          }
        )
        .setOrigin(0, 0.5)
        .setScrollFactor(0);

      const btnText = isMax ? 'MAX' : `${cost} G`;
      const btnColor = isMax ? 0x444444 : 0x4a8a4a;
      const btnBg = this.scene.add
        .rectangle(GAME_WIDTH - 160, rowY, 240, 64, btnColor)
        .setStrokeStyle(2, 0xffffff, 0.6)
        .setScrollFactor(0);
      const btnLabel = this.scene.add
        .text(GAME_WIDTH - 160, rowY, btnText, {
          fontFamily: 'sans-serif',
          fontSize: '26px',
          color: '#ffffff'
        })
        .setOrigin(0.5)
        .setScrollFactor(0);
      if (!isMax) {
        btnBg.setInteractive({ useHandCursor: true });
        btnBg.on('pointerdown', () => {
          if (this.runState.upgradeTurret(t.turret_id)) this.refresh();
        });
      }
      this.contentLayer.add([rowBg, title, sub, btnBg, btnLabel]);

      rowY += ROW_HEIGHT + ROW_GAP;
    }
  }

  // ─────────── 기지 탭 ───────────
  private buildBaseTab(): void {
    let rowY = CONTENT_TOP + ROW_HEIGHT / 2;

    // 현재 기지 HP 정보
    const info = this.scene.add
      .text(
        GAME_WIDTH / 2,
        rowY - 60,
        `BASE HP  ${this.runState.baseHp} / ${this.runState.baseHpMax}`,
        {
          fontFamily: 'sans-serif',
          fontSize: '34px',
          color: '#88ddff'
        }
      )
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.contentLayer.add(info);

    rowY += 40;

    const upgrades = GameData.upgrades.filter(
      (u) => u.upgrade_type === 'BaseHp'
    );
    for (const u of upgrades) {
      this.addUpgradeRow(rowY, u);
      rowY += ROW_HEIGHT + ROW_GAP;
    }
  }

  // ─────────── 일반 강화 행 ───────────
  private addUpgradeRow(yPos: number, u: UpgradeInfoRow): void {
    const level = this.runState.getUpgradeLevel(u.upgrade_id);
    const max = this.runState.getUpgradeMaxLevel(u.upgrade_id);
    const cost = this.runState.getUpgradeNextCost(u.upgrade_id);
    const isMax = cost === null;

    const rowBg = this.scene.add
      .rectangle(GAME_WIDTH / 2, yPos, GAME_WIDTH - 80, ROW_HEIGHT, 0x141a26)
      .setStrokeStyle(1, 0x445566)
      .setScrollFactor(0);
    const title = this.scene.add
      .text(60, yPos - 22, u.upgrade_name, {
        fontFamily: 'sans-serif',
        fontSize: '26px',
        color: '#ffffff'
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0);
    const sub = this.scene.add
      .text(60, yPos + 12, `Lv ${level} / ${max}  ·  +${u.value_per_level}/lv`, {
        fontFamily: 'sans-serif',
        fontSize: '20px',
        color: '#9fb3d1'
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0);

    const btnText = isMax ? 'MAX' : `${cost} G`;
    const btnColor = isMax ? 0x444444 : 0x4a8a4a;
    const btnBg = this.scene.add
      .rectangle(GAME_WIDTH - 160, yPos, 240, 64, btnColor)
      .setStrokeStyle(2, 0xffffff, 0.6)
      .setScrollFactor(0);
    const btnLabel = this.scene.add
      .text(GAME_WIDTH - 160, yPos, btnText, {
        fontFamily: 'sans-serif',
        fontSize: '26px',
        color: '#ffffff'
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    if (!isMax) {
      btnBg.setInteractive({ useHandCursor: true });
      btnBg.on('pointerdown', () => {
        if (this.runState.upgradeStat(u.upgrade_id)) this.refresh();
      });
    }
    this.contentLayer.add([rowBg, title, sub, btnBg, btnLabel]);
  }
}

function gradeColorHex(grade: string): string {
  switch (grade) {
    case 'Common':
      return '#dddddd';
    case 'Uncommon':
      return '#88ee88';
    case 'Rare':
      return '#66bbff';
    case 'Epic':
      return '#cc88ff';
    case 'Legendary':
      return '#ffbb55';
    default:
      return '#ffffff';
  }
}
