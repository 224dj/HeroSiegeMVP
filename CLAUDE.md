# HeroSiege MVP - Claude Code 프로젝트 지침

## 프로젝트 개요
- **프로젝트명**: HeroSiege (가제)
- **기반 IP**: 7DayZ
- **장르**: 캐주얼 액션 디펜스 + 로그라이크 성장
- **플랫폼**: 웹 (MVP) → 추후 모바일
- **엔진**: Phaser 3 (2D)
- **화면 모드**: 세로(Portrait), 탑다운 뷰
- **기준 해상도**: 1080 x 1920 (9:16)

## 기술 스택
- **게임 엔진**: Phaser 3
- **언어**: TypeScript
- **빌드**: Vite
- **데이터 소스**: Google Sheets API (스프레드시트에서 실시간 로딩)

## 데이터 로딩 방식
- 모든 게임 데이터는 Google Sheets에서 Apps Script Web App을 통해 JSON으로 로딩한다.
- 데이터 API URL (Apps Script Web App):
  `https://script.google.com/macros/s/AKfycbwRujuzBgR8f4XqQAo00l5hc3tcPwM6fbUdqLiiKMODgQ86PuHBga9yjwDCno5s32WDTw/exec`
- 호출 방식:
  - `GET {URL}` → 모든 시트 데이터 일괄 반환
  - `GET {URL}?sheet=MonsterInfo` → 특정 시트만 반환
- 응답 형식: `{ ok, sheets: { [SheetName]: { columns, types, rows: [...] } } }`
- 각 행은 컬럼명을 키로 하는 JSON 객체이며, 데이터형(int/float/bool/enum:*/string)에 따라 서버에서 자동 캐스팅된다.
- 데이터 로딩은 게임 시작 시 Boot/Preload Scene에서 일괄 수행한다.
- Apps Script 소스: `docs/apps_script.gs` 참조.
- 스프레드시트의 행 구조:
  - 1번 행: 주석 (파싱하지 않음)
  - 2번 행: 컬럼명 (snake_case)
  - 3번 행: 데이터형 (int, string, float, enum:EnumType)
  - 4번 행부터: 실제 데이터
  - 1번 열이 `#IGNORE_ROW`이고 값이 `true`인 행은 무시
  - 컬럼명이 `#`으로 시작하면 해당 컬럼은 무시

## 시트 목록 및 역할

| 시트명 | 역할 |
|--------|------|
| MonsterInfo | 몬스터 기본 스펙 (base 값) |
| GoldInfo | 챕터별 골드 보유량/수집 범위/흡수 속도 |
| WeaponInfo | 무기 기본 스펙 |
| WeaponDraw | 무기 뽑기 강화 단계별 비용/등급 가중치 |
| WeaponBonusCount | 등급별 부가 효과(옵션) 부여 개수 |
| WeaponBonusPool | 등급별 출현 가능 옵션 종류/확률/수치 범위 |
| TurretInfo | 포탑 기본 스펙 |
| TurretUpgrade | 포탑 강화 단계별 비용/증가량 |
| UpgradeInfo | 인게임 강화 항목 정의 |
| ChapterUpgradeLimit | 챕터별 인게임 강화 시작/최대 레벨 제한 |
| BossInfo | 보스 기본 스펙 (base 값) |
| ChapterInfo | 챕터 기본 정보 (해금, 기지HP, 적/보스 배율, 보상) |
| DifficultyPhase | 챕터 내 페이즈별 스폰 구성/난이도 (레벨 디자인) |
| PermanentUpgrade | 영구 강화 순차 해금 목록 |
| BmIap | IAP 상품 정의 (MVP에서는 미구현) |
| BmAd | 광고 지점 정의 (MVP에서는 미구현) |

## 핵심 게임 루프
```
[인게임]
챕터 진입 → 적이 기지를 향해 끊임없이 돌진
→ 플레이어가 포탑 2체와 함께 적 처치
→ 적 처치 시 골드 드랍, 플레이어가 수집 (최대 보유량 제한)
→ 기지로 돌아가 골드 소모하여 강화 (무기 뽑기 / 스탯 / 포탑 / 기지 체력)
→ 충분히 성장 후 보스 방향으로 전진
→ 보스 처치 = 챕터 클리어

[아웃게임]
챕터 클리어 → 영구 강화 재화 획득
→ 영구 강화 해금 (순차)
→ 다음 챕터 해금
→ 새 챕터 진입 (인게임 강화 리셋, 영구 강화 유지)
```

## 맵 레이아웃
```
[맵 상단] 보스 위치 (석화 상태)
[그 아래] 적 스폰 지점
[중앙]   전투 공간 (적이 끊임없이 남하)
[맵 하단] 기지 (포탑 2체 고정), 플레이어 시작 위치
```

## 스펙 계산 공식
- 적 최종 HP = `MonsterInfo.base_hp × ChapterInfo.enemy_hp_mult × DifficultyPhase.hp_mult`
- 적 최종 ATK = `MonsterInfo.base_atk × ChapterInfo.enemy_atk_mult × DifficultyPhase.atk_mult`
- 보스 최종 HP = `BossInfo.base_hp × ChapterInfo.boss_hp_mult`
- 보스 최종 ATK = `BossInfo.base_atk × ChapterInfo.boss_atk_mult`
- 무기 데미지 = `(WeaponInfo.atk + 옵션 AtkUp) × (1 + 플레이어 ATK 강화 보정)`
- 강화 비용 = `UpgradeInfo.base_cost + UpgradeInfo.cost_increase × (현재 레벨 - 1)`

## MVP 범위
MVP에서는 다음을 구현한다:
- [x] 드래그 이동
- [x] 자동 공격 (무기 6슬롯)
- [x] 적 스폰 (DifficultyPhase 기반)
- [x] 골드 드랍/수집/보유량 제한
- [x] 기지 강화 UI (무기 뽑기, 스탯, 포탑, 기지 체력)
- [x] 포탑 자동 공격
- [x] 보스 석화/각성/추격/회복
- [x] 챕터 클리어/다음 챕터 해금
- [x] 영구 강화

MVP에서 제외:
- [ ] IAP / 광고 시스템
- [ ] 사운드 / 이펙트
- [ ] 튜토리얼
- [ ] 세이브/로드 (localStorage로 간이 구현 가능)

## 코딩 규칙
- TypeScript strict 모드 사용
- 파일명: kebab-case (예: `monster-info.ts`, `difficulty-phase.ts`)
- 클래스명: PascalCase (예: `MonsterManager`, `GoldSystem`)
- 상수: UPPER_SNAKE_CASE
- 게임 데이터 모델은 `src/data/` 폴더에 정의
- 씬(Scene)은 `src/scenes/` 폴더에 정의
- 게임 시스템(매니저)은 `src/systems/` 폴더에 정의
- UI 컴포넌트는 `src/ui/` 폴더에 정의

## 상세 기획 문서 위치
- 전체 게임 기획: `docs/game_design.md`
- 데이터 테이블 정책: `docs/data_table_policy.md`
