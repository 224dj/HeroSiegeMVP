import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '@/config/constants';
import type { RunState } from '@/state/run-state';

/**
 * 인게임 HUD (스크롤 영향 없음)
 *  - 좌상단: 챕터명
 *  - 상단:   기지 HP 바
 *  - 좌하단: 플레이어 HP 바
 *  - 중앙하단: 골드 / 최대골드
 *  - 좌측: 무기 슬롯 6칸
 */
export class Hud {
  private runState: RunState;

  private playerHpText: Phaser.GameObjects.Text;
  private playerHpBarFill: Phaser.GameObjects.Rectangle;
  private baseHpText: Phaser.GameObjects.Text;
  private baseHpBarFill: Phaser.GameObjects.Rectangle;
  private goldText: Phaser.GameObjects.Text;

  private weaponSlotBgs: Phaser.GameObjects.Rectangle[] = [];
  private weaponSlotTexts: Phaser.GameObjects.Text[] = [];

  private playerHp = 100;
  private playerHpMax = 100;

  constructor(scene: Phaser.Scene, runState: RunState) {
    this.runState = runState;
    this.playerHpMax = runState.playerMaxHp;
    this.playerHp = this.playerHpMax;

    const depth = 900;

    // Chapter title
    scene.add
      .text(40, 30, `Chapter ${runState.chapterId}. ${runState.chapter.chapter_name}`, {
        fontFamily: 'sans-serif',
        fontSize: '32px',
        color: '#ffffff'
      })
      .setScrollFactor(0)
      .setDepth(depth);

    // Base HP bar (top)
    scene.add
      .rectangle(GAME_WIDTH / 2, 110, 700, 28, 0x222933)
      .setStrokeStyle(2, 0x88aacc)
      .setScrollFactor(0)
      .setDepth(depth);
    this.baseHpBarFill = scene.add
      .rectangle(GAME_WIDTH / 2 - 350, 110, 700, 24, 0x66ddff)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(depth + 1);
    this.baseHpText = scene.add
      .text(GAME_WIDTH / 2, 110, '', {
        fontFamily: 'sans-serif',
        fontSize: '20px',
        color: '#ffffff'
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(depth + 2);

    // Player HP bar (bottom-left)
    scene.add
      .rectangle(40, GAME_HEIGHT - 80, 360, 28, 0x331616)
      .setOrigin(0, 0.5)
      .setStrokeStyle(2, 0xff8888)
      .setScrollFactor(0)
      .setDepth(depth);
    this.playerHpBarFill = scene.add
      .rectangle(42, GAME_HEIGHT - 80, 356, 24, 0xff5555)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(depth + 1);
    this.playerHpText = scene.add
      .text(50, GAME_HEIGHT - 80, '', {
        fontFamily: 'sans-serif',
        fontSize: '20px',
        color: '#ffffff'
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(depth + 2);

    // Gold (bottom-center)
    this.goldText = scene.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 80, '', {
        fontFamily: 'sans-serif',
        fontSize: '36px',
        color: '#ffd24a',
        stroke: '#000000',
        strokeThickness: 4
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(depth + 1);

    // Weapon slots (left side)
    const slotSize = 80;
    const slotGap = 12;
    const slotsTop = 200;
    for (let i = 0; i < 6; i++) {
      const y = slotsTop + i * (slotSize + slotGap) + slotSize / 2;
      const bg = scene.add
        .rectangle(40 + slotSize / 2, y, slotSize, slotSize, 0x1a2231)
        .setStrokeStyle(2, 0x445566)
        .setScrollFactor(0)
        .setDepth(depth);
      const txt = scene.add
        .text(40 + slotSize / 2, y, '', {
          fontFamily: 'sans-serif',
          fontSize: '14px',
          color: '#ffffff',
          align: 'center',
          wordWrap: { width: slotSize - 8 }
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(depth + 1);
      this.weaponSlotBgs.push(bg);
      this.weaponSlotTexts.push(txt);
    }
  }

  setPlayerHp(hp: number, max: number): void {
    this.playerHp = hp;
    this.playerHpMax = max;
  }

  update(): void {
    // Base HP
    const baseFrac = Math.max(
      0,
      Math.min(1, this.runState.baseHp / this.runState.baseHpMax)
    );
    this.baseHpBarFill.width = 700 * baseFrac;
    this.baseHpText.setText(
      `BASE  ${this.runState.baseHp} / ${this.runState.baseHpMax}`
    );

    // Player HP
    const pFrac = Math.max(0, Math.min(1, this.playerHp / this.playerHpMax));
    this.playerHpBarFill.width = 356 * pFrac;
    this.playerHpText.setText(`HP  ${this.playerHp} / ${this.playerHpMax}`);

    // Gold
    this.goldText.setText(`${this.runState.gold} / ${this.runState.goldMax}`);

    // Weapon slots
    for (let i = 0; i < 6; i++) {
      const w = this.runState.weapons[i];
      if (w) {
        this.weaponSlotBgs[i].setStrokeStyle(2, gradeColor(w.data.weapon_grade));
        this.weaponSlotTexts[i].setText(w.data.weapon_name);
      } else {
        this.weaponSlotBgs[i].setStrokeStyle(2, 0x445566);
        this.weaponSlotTexts[i].setText('');
      }
    }
  }
}

function gradeColor(grade: string): number {
  switch (grade) {
    case 'Common':
      return 0xaaaaaa;
    case 'Uncommon':
      return 0x66ee66;
    case 'Rare':
      return 0x55aaff;
    case 'Epic':
      return 0xcc66ff;
    case 'Legendary':
      return 0xffaa33;
    default:
      return 0xffffff;
  }
}

// referenced via runState
export type _UsedRunState = RunState;
