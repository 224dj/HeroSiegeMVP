import Phaser from 'phaser';
import { GameData } from '@/data/game-data';
import { Meta } from '@/state/meta-state';
import { GAME_HEIGHT, GAME_WIDTH } from '@/config/constants';

/**
 * PermanentUpgradeScene
 *
 * 챕터 선택 화면에서 진입.
 * 영구 강화는 perm_id 순서대로 순차 해금된다 (1부터).
 * - 이미 해금됨    : 활성화 표시
 * - 다음 해금 대상 : 비용 + [해금] 버튼 (재화 충분하면 활성)
 * - 이후           : 자물쇠
 */
export class PermanentUpgradeScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PermanentUpgradeScene' });
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    this.cameras.main.setBackgroundColor('#0a0d14');

    this.add
      .text(cx, 100, '영구 강화', {
        fontFamily: 'sans-serif',
        fontSize: '56px',
        color: '#ffffff'
      })
      .setOrigin(0.5);

    this.refresh();
  }

  private refresh(): void {
    // 기존 내용 클리어 (배경/타이틀 제외 위해 컨테이너 사용)
    if (this.contentContainer) this.contentContainer.destroy();
    this.contentContainer = this.add.container(0, 0);

    const cx = GAME_WIDTH / 2;

    // 영구 재화 표시
    const top = this.add
      .text(cx, 180, `보유 영구 재화 : ${Meta.permCurrency}`, {
        fontFamily: 'sans-serif',
        fontSize: '32px',
        color: '#ffd24a'
      })
      .setOrigin(0.5);
    this.contentContainer.add(top);

    const sorted = [...GameData.permanentUpgrades].sort(
      (a, b) => a.perm_id - b.perm_id
    );
    const nextId = Meta.getNextPermId();

    let y = 260;
    const rowH = 110;
    const rowW = GAME_WIDTH - 120;

    for (const p of sorted) {
      const isUnlocked = Meta.isPermUpgradeUnlocked(p.perm_id);
      const isNext = !isUnlocked && p.perm_id === nextId;
      const isLocked = !isUnlocked && !isNext;

      const fillColor = isUnlocked ? 0x18402a : isNext ? 0x2a2a18 : 0x141821;
      const strokeColor = isUnlocked ? 0x66dd88 : isNext ? 0xffd76b : 0x222a36;
      const titleColor = isLocked ? '#444a55' : '#ffffff';
      const subColor = isLocked ? '#2a3340' : '#9fb3d1';

      const rowBg = this.add
        .rectangle(cx, y, rowW, rowH - 16, fillColor)
        .setStrokeStyle(2, strokeColor);
      this.contentContainer.add(rowBg);

      const status = isUnlocked ? '✓ ' : isLocked ? '🔒 ' : '';
      const title = `${status}${p.perm_id}. ${p.perm_name}`;
      const sub = `${p.effect_type}  +${p.effect_value}${p.effect_value < 100 ? '%' : ''}`;

      const titleText = this.add
        .text(cx - rowW / 2 + 30, y - 22, title, {
          fontFamily: 'sans-serif',
          fontSize: '28px',
          color: titleColor
        })
        .setOrigin(0, 0.5);
      const subText = this.add
        .text(cx - rowW / 2 + 30, y + 20, sub, {
          fontFamily: 'sans-serif',
          fontSize: '20px',
          color: subColor
        })
        .setOrigin(0, 0.5);
      this.contentContainer.add([titleText, subText]);

      // 비용/버튼
      if (isNext) {
        const canAfford = Meta.permCurrency >= p.cost;
        const btnColor = canAfford ? 0x4a8a4a : 0x553a3a;
        const btnBg = this.add
          .rectangle(cx + rowW / 2 - 130, y, 220, 64, btnColor)
          .setStrokeStyle(2, 0xffffff, 0.6);
        const btnText = this.add
          .text(cx + rowW / 2 - 130, y, `${p.cost} 재화`, {
            fontFamily: 'sans-serif',
            fontSize: '24px',
            color: '#ffffff'
          })
          .setOrigin(0.5);
        this.contentContainer.add([btnBg, btnText]);
        if (canAfford) {
          btnBg.setInteractive({ useHandCursor: true });
          btnBg.on('pointerdown', () => {
            if (Meta.unlockPermUpgrade(p.perm_id)) this.refresh();
          });
        }
      }

      y += rowH;
      if (y > GAME_HEIGHT - 200) break;
    }

    // 뒤로 버튼
    const back = this.add
      .text(cx, GAME_HEIGHT - 100, '← 챕터 선택으로', {
        fontFamily: 'sans-serif',
        fontSize: '32px',
        color: '#ffd76b',
        backgroundColor: '#222a3a',
        padding: { x: 24, y: 12 }
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    back.on('pointerdown', () => this.scene.start('ChapterSelectScene'));
    this.contentContainer.add(back);
  }

  private contentContainer!: Phaser.GameObjects.Container;
}
