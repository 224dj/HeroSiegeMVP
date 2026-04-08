import Phaser from 'phaser';
import { GameData } from '@/data/game-data';
import { Meta } from '@/state/meta-state';
import { GAME_HEIGHT, GAME_WIDTH } from '@/config/constants';

/**
 * ChapterSelectScene
 *
 * - 챕터 리스트 표시 (해금된 챕터만 클릭 가능)
 * - 상단에 영구 재화 / 영구 강화 진행도 표시
 * - 디버그용 [UNLOCK ALL] 버튼 (?debug=1 일 때만)
 */
export class ChapterSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ChapterSelectScene' });
  }

  create(): void {
    const cx = GAME_WIDTH / 2;

    this.cameras.main.setBackgroundColor('#0a0d14');

    this.add
      .text(cx, 100, 'Chapter Select', {
        fontFamily: 'sans-serif',
        fontSize: '56px',
        color: '#ffffff'
      })
      .setOrigin(0.5);

    // 영구 재화 표시
    this.add
      .text(
        cx,
        180,
        `영구 재화: ${Meta.permCurrency}     해금: ${Meta.permUpgrades.size}/${GameData.permanentUpgrades.length}`,
        {
          fontFamily: 'sans-serif',
          fontSize: '26px',
          color: '#ffd24a'
        }
      )
      .setOrigin(0.5);

    // 영구 강화 진입 버튼
    const permBtn = this.add
      .text(cx, 224, '✦ 영구 강화 ✦', {
        fontFamily: 'sans-serif',
        fontSize: '24px',
        color: '#ffffff',
        backgroundColor: '#5d3a8a',
        padding: { x: 18, y: 6 }
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    permBtn.on('pointerdown', () => this.scene.start('PermanentUpgradeScene'));

    const chapters = [...GameData.chapters].sort(
      (a, b) => a.chapter_id - b.chapter_id
    );

    let y = 280;
    const rowHeight = 130;
    const rowWidth = GAME_WIDTH - 160;

    chapters.forEach((ch) => {
      const isUnlocked = Meta.isChapterUnlocked(ch.chapter_id);
      const fillColor = isUnlocked ? 0x1d2433 : 0x141821;
      const strokeColor = isUnlocked ? 0x3a4a66 : 0x222a36;
      const titleColor = isUnlocked ? '#ffffff' : '#555555';
      const subColor = isUnlocked ? '#9fb3d1' : '#3a4655';

      const bg = this.add
        .rectangle(cx, y, rowWidth, rowHeight - 20, fillColor)
        .setStrokeStyle(2, strokeColor);

      if (isUnlocked) {
        bg.setInteractive({ useHandCursor: true });
        bg.on('pointerdown', () => {
          this.scene.start('GameScene', { chapterId: ch.chapter_id });
        });
      }

      const lockMark = isUnlocked ? '' : '🔒 ';
      const title = `${lockMark}${ch.chapter_id}. ${ch.chapter_name}`;
      const sub =
        `보스: ${GameData.getBoss(ch.boss_id)?.boss_name ?? '?'}  ` +
        `| 기지HP ${ch.base_hp}  ` +
        `| 보상 ${ch.clear_reward_perm_currency}`;

      this.add
        .text(cx - rowWidth / 2 + 30, y - 22, title, {
          fontFamily: 'sans-serif',
          fontSize: '36px',
          color: titleColor
        })
        .setOrigin(0, 0.5);
      this.add
        .text(cx - rowWidth / 2 + 30, y + 22, sub, {
          fontFamily: 'sans-serif',
          fontSize: '22px',
          color: subColor
        })
        .setOrigin(0, 0.5);

      y += rowHeight;
      if (y > GAME_HEIGHT - 200) return;
    });

    // 디버그 버튼 (?debug=1)
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('debug') === '1' || params.get('debug') === 'true') {
        const debugBtn = this.add
          .text(GAME_WIDTH - 40, GAME_HEIGHT - 60, '[DEBUG] UNLOCK ALL', {
            fontFamily: 'monospace',
            fontSize: '20px',
            color: '#88ff88',
            backgroundColor: '#222a3a',
            padding: { x: 12, y: 6 }
          })
          .setOrigin(1, 0.5)
          .setInteractive({ useHandCursor: true });
        debugBtn.on('pointerdown', () => {
          Meta.unlockAll();
          this.scene.restart();
        });
      }
    }
  }
}
