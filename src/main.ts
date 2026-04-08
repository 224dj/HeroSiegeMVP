import Phaser from 'phaser';
import { gameConfig } from './config/game-config';

// 게임 진입점.
// HTML 의 #game-root 에 Phaser 캔버스가 마운트된다.
// 모든 시트 데이터는 빌드 시점에 src/data/sheets.json 으로 번들되며
// GameData 싱글톤 (src/data/game-data.ts) 을 통해 접근한다.

new Phaser.Game(gameConfig);
