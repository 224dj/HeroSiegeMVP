import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '@/config/constants';
import { GameData } from '@/data/game-data';
import { Meta } from '@/state/meta-state';

export interface ResultSceneData {
  result: 'win' | 'lose';
  chapterId: number;
  reward?: number;
}

/**
 * ResultScene
 *
 * 챕터 종료 시 표시. 승리/패배 분기 및 다음 액션 버튼 노출.
 *  - 승리: 보상 영구 재화 표시 + 다음 챕터로 / 챕터 선택으로
 *  - 패배: 재도전 / 챕터 선택으로
 *
 * 보상 지급 / 다음 챕터 해금은 GameScene 에서 이미 처리되며, 이 씬은 표시만 책임진다.
 */
export class ResultScene extends Phaser.Scene {
  private params: ResultSceneData = { result: 'win', chapterId: 1 };

  constructor() {
    super({ key: 'ResultScene' });
  }

  init(data: ResultSceneData): void {
    this.params = data ?? { result: 'win', chapterId: 1 };
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    this.cameras.main.setBackgroundColor('#0a0d14');

    const win = this.params.result === 'win';
    const chapter = GameData.getChapter(this.params.chapterId);

    this.add
      .text(cx, cy - 320, win ? 'CHAPTER CLEAR' : 'GAME OVER', {
        fontFamily: 'sans-serif',
        fontSize: '88px',
        color: win ? '#88ff88' : '#ff5555'
      })
      .setOrigin(0.5);

    this.add
      .text(
        cx,
        cy - 200,
        chapter ? `Ch ${chapter.chapter_id}. ${chapter.chapter_name}` : '',
        {
          fontFamily: 'sans-serif',
          fontSize: '36px',
          color: '#ffffff'
        }
      )
      .setOrigin(0.5);

    if (win) {
      const reward = this.params.reward ?? 0;
      this.add
        .text(cx, cy - 80, `+ ${reward} 영구 재화`, {
          fontFamily: 'sans-serif',
          fontSize: '44px',
          color: '#ffd24a'
        })
        .setOrigin(0.5);

      this.add
        .text(cx, cy - 20, `보유 영구 재화 : ${Meta.permCurrency}`, {
          fontFamily: 'sans-serif',
          fontSize: '24px',
          color: '#9fb3d1'
        })
        .setOrigin(0.5);
    } else {
      this.add
        .text(cx, cy - 60, '기지가 무너졌습니다', {
          fontFamily: 'sans-serif',
          fontSize: '32px',
          color: '#ffaaaa'
        })
        .setOrigin(0.5);
    }

    // 버튼들
    const btnY1 = cy + 160;
    const btnY2 = cy + 280;

    if (win) {
      const nextId = this.params.chapterId + 1;
      const hasNext = GameData.getChapter(nextId) !== undefined;
      if (hasNext) {
        this.makeButton(cx, btnY1, '다음 챕터', '#5dca5d', () => {
          this.scene.start('GameScene', { chapterId: nextId });
        });
      } else {
        this.makeButton(cx, btnY1, '다시 도전', '#5d8aca', () => {
          this.scene.start('GameScene', { chapterId: this.params.chapterId });
        });
      }
    } else {
      this.makeButton(cx, btnY1, '재도전', '#5d8aca', () => {
        this.scene.start('GameScene', { chapterId: this.params.chapterId });
      });
    }

    this.makeButton(cx, btnY2, '챕터 선택', '#3a4a66', () => {
      this.scene.start('ChapterSelectScene');
    });
  }

  private makeButton(
    x: number,
    y: number,
    text: string,
    colorHex: string,
    onClick: () => void
  ): void {
    const btn = this.add
      .text(x, y, text, {
        fontFamily: 'sans-serif',
        fontSize: '40px',
        color: '#ffffff',
        backgroundColor: colorHex,
        padding: { x: 60, y: 18 }
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    btn.on('pointerdown', onClick);
  }
}
