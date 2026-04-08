import Phaser from 'phaser';
import { GameData } from '@/data/game-data';
import { Meta } from '@/state/meta-state';
import { DEBUG_MODE, GAME_HEIGHT, GAME_WIDTH } from '@/config/constants';

/**
 * BootScene
 *
 * 1) GameData (sheets.json import)
 * 2) Meta state (localStorage)
 * 3) 런타임 도형 텍스처 생성 (player, monster, projectile, gold, base, turret)
 * 4) Tap → ChapterSelectScene
 *
 * 디버그 모드(?debug=1)에서는 데이터 요약을 화면에 띄운다.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    // 런타임 텍스처 생성 (가장 먼저)
    this.generateRuntimeTextures();

    // Meta 싱글톤 강제 초기화 (lazy 임포트 강제)
    void Meta;

    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    // 타이틀
    this.add
      .text(cx, cy - 200, 'HeroSiege MVP', {
        fontFamily: 'sans-serif',
        fontSize: '64px',
        color: '#ffffff'
      })
      .setOrigin(0.5);

    this.add
      .text(cx, cy - 120, 'Boot — loading data...', {
        fontFamily: 'sans-serif',
        fontSize: '28px',
        color: '#7fbfff'
      })
      .setOrigin(0.5);

    // 데이터 검증
    const errors = this.verifyData();
    if (errors.length > 0) {
      this.add
        .text(cx, cy, '⚠ Data Load Failed', {
          fontFamily: 'sans-serif',
          fontSize: '40px',
          color: '#ff6060'
        })
        .setOrigin(0.5);
      this.add
        .text(cx, cy + 80, errors.join('\n'), {
          fontFamily: 'sans-serif',
          fontSize: '22px',
          color: '#ffaaaa',
          align: 'center'
        })
        .setOrigin(0.5);
      return;
    }

    if (DEBUG_MODE) {
      const meta = GameData.getMeta();
      const summary = [
        `chapters: ${GameData.chapters.length}`,
        `monsters: ${GameData.monsters.length}`,
        `weapons: ${GameData.weapons.length}`,
        `bosses: ${GameData.bosses.length}`,
        `phases: ${GameData.difficultyPhases.length}`,
        `perm upgrades: ${GameData.permanentUpgrades.length}`,
        '',
        `built: ${meta.generatedAt}`
      ].join('\n');
      this.add
        .text(cx, cy + 40, summary, {
          fontFamily: 'monospace',
          fontSize: '24px',
          color: '#aaffaa',
          align: 'center'
        })
        .setOrigin(0.5);
    }

    this.add
      .text(cx, GAME_HEIGHT - 200, 'Tap to continue', {
        fontFamily: 'sans-serif',
        fontSize: '36px',
        color: '#ffffff'
      })
      .setOrigin(0.5);

    this.input.once('pointerdown', () => {
      this.scene.start('ChapterSelectScene');
    });

    // eslint-disable-next-line no-console
    console.log('[BootScene] data loaded:', GameData.getMeta());
  }

  // ─────────── 데이터 검증 ───────────
  private verifyData(): string[] {
    const errors: string[] = [];
    if (GameData.chapters.length === 0) errors.push('ChapterInfo is empty');
    if (GameData.monsters.length === 0) errors.push('MonsterInfo is empty');
    if (GameData.weapons.length === 0) errors.push('WeaponInfo is empty');
    if (GameData.bosses.length === 0) errors.push('BossInfo is empty');
    if (GameData.difficultyPhases.length === 0)
      errors.push('DifficultyPhase is empty');
    return errors;
  }

  // ─────────── 런타임 텍스처 생성 ───────────
  private generateRuntimeTextures(): void {
    // Player (cyan ring)
    this.makeCircleTexture('player_circle', 32, 0x6bd1ff, 0xffffff);

    // Monsters by grade
    this.makeCircleTexture('monster_normal', 26, 0xff6b6b, 0x661111);
    this.makeCircleTexture('monster_elite', 30, 0xffaa44, 0x663300);
    this.makeCircleTexture('monster_miniboss', 40, 0xff44ff, 0x440044);

    // Boss
    this.makeCircleTexture('boss_circle', 80, 0xb83a8a, 0x4a0a3a);

    // Combat
    this.makeCircleTexture('projectile', 10, 0xfff2a0, 0xffffff);
    this.makeCircleTexture('gold_drop', 14, 0xffd24a, 0xffffff);

    // Buildings
    this.makeRectTexture('base_building', 280, 140, 0x4a5a72, 0x9bb4d6);
    this.makeRectTexture('turret', 64, 64, 0x88aacc, 0xddeeff);

    // 1×1 white pixel for tinting / generic shapes
    this.makeRectTexture('pixel', 4, 4, 0xffffff, 0xffffff);
  }

  private makeCircleTexture(
    key: string,
    radius: number,
    fill: number,
    stroke: number
  ): void {
    if (this.textures.exists(key)) return;
    const g = this.add.graphics({ x: 0, y: 0 });
    g.fillStyle(fill, 1);
    g.fillCircle(radius, radius, radius);
    g.lineStyle(3, stroke, 1);
    g.strokeCircle(radius, radius, radius - 1);
    g.generateTexture(key, radius * 2, radius * 2);
    g.destroy();
  }

  private makeRectTexture(
    key: string,
    w: number,
    h: number,
    fill: number,
    stroke: number
  ): void {
    if (this.textures.exists(key)) return;
    const g = this.add.graphics({ x: 0, y: 0 });
    g.fillStyle(fill, 1);
    g.fillRect(0, 0, w, h);
    g.lineStyle(3, stroke, 1);
    g.strokeRect(1, 1, w - 2, h - 2);
    g.generateTexture(key, w, h);
    g.destroy();
  }
}
