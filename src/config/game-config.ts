import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './constants';
import { BootScene } from '@/scenes/boot-scene';
import { ChapterSelectScene } from '@/scenes/chapter-select-scene';
import { GameScene } from '@/scenes/game-scene';
import { ResultScene } from '@/scenes/result-scene';
import { PermanentUpgradeScene } from '@/scenes/permanent-upgrade-scene';

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-root',
  backgroundColor: '#0d0f14',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false
    }
  },
  input: {
    activePointers: 3
  },
  render: {
    antialias: true,
    pixelArt: false
  },
  scene: [
    BootScene,
    ChapterSelectScene,
    GameScene,
    ResultScene,
    PermanentUpgradeScene
  ]
};
