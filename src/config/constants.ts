/**
 * 게임 전역 상수.
 *
 * - 화면: 1080 x 1920 (9:16 세로)
 * - 1 unit = 32 px (시트의 move_speed/atk_range 등은 unit/sec, unit 단위)
 * - 맵 세로 길이 = 화면의 4배 → 1080 x 7680
 */

export const GAME_WIDTH = 1080;
export const GAME_HEIGHT = 1920;

/** 시트의 1 unit이 몇 px 인지.
 *  몬스터/플레이어 move_speed (시트값 1.5~5)와 atk_range (1~4)를
 *  모바일 세로 화면에서 자연스러운 속도/거리로 변환하기 위해 64로 잡는다.
 *  - 좀비 워커 2 u/s × 64 = 128 px/s → 화면(1920px) 통과 ~15초
 *  - 플레이어 5 u/s × 64 = 320 px/s → 화면 통과 ~6초
 *  - atk_range 1.5 u × 64 = 96 px → 캐릭터 한 칸 거리
 */
export const UNIT_PX = 64;

/** 맵 세로 길이 배수 (화면 높이의 N배) */
export const MAP_HEIGHT_MULT = 4;
export const MAP_WIDTH = GAME_WIDTH;
export const MAP_HEIGHT = GAME_HEIGHT * MAP_HEIGHT_MULT;

/** 좌표계 정의:
 *  - 맵의 (0, 0) = 좌상단
 *  - 보스 위치    = 맵 상단 (y ≈ 0)
 *  - 적 스폰 라인 = 보스 바로 아래
 *  - 기지         = 맵 하단 (y ≈ MAP_HEIGHT)
 *  - 플레이어 시작 = 기지 중앙
 */
export const BOSS_SPAWN_Y = 200;
export const ENEMY_SPAWN_Y = 500;
export const BASE_CENTER_X = MAP_WIDTH / 2;
export const BASE_CENTER_Y = MAP_HEIGHT - 400;

/** unit → px 변환 헬퍼 */
export const u = (units: number): number => units * UNIT_PX;

/** 디버그 모드 (URL 파라미터 ?debug=1) */
export const DEBUG_MODE = (() => {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('debug') === '1' || params.get('debug') === 'true';
})();
