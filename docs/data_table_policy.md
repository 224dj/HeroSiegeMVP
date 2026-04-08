# HeroSiege 데이터 테이블 정책

## 테이블 행 구조
- 1번 행: 주석 (설명용, 파싱하지 않음)
- 2번 행: 컬럼명
- 3번 행: 데이터형 (int, string, long, float, enum:EnumType)
- 4번 행부터: 실제 데이터

## 컬럼명 규칙
- 컬럼명이 `#`으로 시작하면 해당 컬럼은 파싱 시 읽지 않는다 (주석 컬럼).

## 행 무시 규칙
- 1번 열에 `#IGNORE_ROW` 컬럼을 둔다.
- 해당 컬럼에 `true`가 입력된 행은 파싱 시 무시된다.

## 파일 형식
- 모든 데이터 테이블은 하나의 Google Sheets 스프레드시트로 통합 작성한다.
- 각 시스템별 테이블은 별도의 시트로 분리한다.

## 시트 명칭 규칙
- 시트 이름은 카멜케이스(CamelCase)로 작성한다.
- 예: MonsterInfo, GoldInfo, WeaponInfo

## 컬럼 명칭 규칙
- 컬럼 이름은 스네이크 케이스(snake_case)로 작성한다.
- 예: monster_id, drop_gold_min, weapon_grade

## 밸런스 수치 정책
- 초기 기획 단계에서는 모든 밸런스 관련 수치를 임시값으로 작성한다.
- 임시값은 시스템 구조와 스케일링 방향을 파악할 수 있는 수준으로 입력한다.

---

## Enum 정의

### MonsterGrade
| Name | Value | 설명 |
|------|-------|------|
| Normal | 0 | 일반 몬스터 |
| Elite | 1 | 정예 몬스터 (강화 스펙) |
| MiniBoss | 2 | 미니보스 (특수 패턴) |

### WeaponGrade
| Name | Value | 설명 |
|------|-------|------|
| Common | 0 | 일반 등급 |
| Uncommon | 1 | 고급 등급 |
| Rare | 2 | 희귀 등급 |
| Epic | 3 | 영웅 등급 |
| Legendary | 4 | 전설 등급 |

### BonusType
| Name | Value | 설명 |
|------|-------|------|
| None | 0 | 부가 효과 없음 |
| AtkUp | 1 | 공격력 증가 |
| Lifesteal | 2 | 흡혈 (데미지의 n% 회복) |
| GoldCapUp | 3 | 골드 보유량 증가 (%) |

### TurretType
| Name | Value | 설명 |
|------|-------|------|
| MachineGun | 0 | 기관총 (빠른 연사, 낮은 단발 데미지) |
| Cannon | 1 | 대포 (느린 연사, 높은 단발 데미지, 범위 공격) |

### UpgradeType
| Name | Value | 설명 |
|------|-------|------|
| Stat | 0 | 스테이터스 강화 |
| WeaponDraw | 1 | 무기 뽑기 확률 강화 |
| Turret | 2 | 포탑 강화 |
| BaseHp | 3 | 기지 체력 강화 |

### StatType
| Name | Value | 설명 |
|------|-------|------|
| MaxHp | 0 | 최대 체력 |
| Atk | 1 | 공격력 |
| AtkSpeed | 2 | 공격 속도 |
| MoveSpeed | 3 | 이동 속도 |
| GoldCollectRange | 4 | 골드 수집 범위 |
| GoldCarryMax | 5 | 골드 최대 보유량 |

### SpawnType
| Name | Value | 설명 |
|------|-------|------|
| Random | 0 | 가중치 기반 랜덤 스폰 (페이즈 동안 반복) |
| Fixed | 1 | 특정 시간에 확정 등장 |
| Repeat | 2 | 이후 계속 반복 스폰 (마지막 페이즈) |

### PermEffectType
| Name | Value | 설명 |
|------|-------|------|
| HpUp | 0 | 체력 증가 (%) |
| GoldCapUp | 1 | 골드 보유량 증가 (%) |
| MoveSpeedUp | 2 | 이동 속도 증가 (%) |
| AtkUp | 3 | 공격력 증가 (%) |
| AtkSpeedUp | 4 | 공격 속도 증가 (%) |
| GoldCollectRangeUp | 5 | 골드 수집 범위 증가 (%) |
| StartGoldUp | 6 | 시작 골드 지급 |

### IapType
| Name | Value | 설명 |
|------|-------|------|
| PermCurrency | 0 | 영구 강화 재화 패키지 |
| StarterPack | 1 | 스타터 패키지 |
| SpecialOffer | 2 | 특가 패키지 |

### RewardType
| Name | Value | 설명 |
|------|-------|------|
| PermCurrency | 0 | 영구 강화 재화 |
| Gold | 1 | 인게임 골드 |
| Revive | 2 | 부활 |
| GoldCapBuff | 3 | 골드 보유량 일시 증가 |
| RewardDouble | 4 | 보상 2배 |

### AdType
| Name | Value | 설명 |
|------|-------|------|
| Rewarded | 0 | 리워드 광고 |
| Interstitial | 1 | 전면 광고 |

---

## 시트별 컬럼 정의

### ■ MonsterInfo
몬스터 기본 정보

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| monster_id | int | 몬스터 고유 ID |
| monster_name | string | 몬스터 이름 (표시용) |
| monster_grade | enum:MonsterGrade | 몬스터 등급 |
| base_hp | int | 기본 체력 (챕터 배율 적용 전) |
| base_atk | int | 기본 공격력 (챕터 배율 적용 전) |
| move_speed | float | 이동 속도 (units/sec) |
| atk_speed | float | 공격 속도 (회/sec) |
| atk_range | float | 공격 사거리 |
| drop_gold_min / drop_gold_max | int | 골드 드랍 최소/최대량 |

### ■ GoldInfo
챕터별 골드 보유량/수집 범위/흡수 속도

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| chapter_id | int | 챕터 ID |
| gold_carry_max | int | 골드 최대 보유량 |
| gold_collect_range | float | 골드 자동 수집 범위 |
| gold_collect_speed | float | 골드 흡수 속도 (units/sec) |

### ■ WeaponInfo
무기 기본 정보

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| weapon_id | int | 무기 고유 ID |
| weapon_name | string | 무기 이름 |
| weapon_grade | enum:WeaponGrade | 무기 등급 |
| atk | int | 무기 기본 공격력 |
| atk_speed | float | 공격 속도 (회/sec) |
| atk_range | float | 공격 사거리 |
| projectile_speed | float | 투사체 속도 (0이면 근접) |
| draw_weight | int | 뽑기 가중치 (등급 내 선택 시) |

### ■ WeaponDraw
무기 뽑기 강화 단계별 비용 및 등급 가중치

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| draw_level | int | 뽑기 강화 단계 |
| draw_cost | int | 뽑기 1회 비용 (골드) |
| grade_weight_common ~ grade_weight_legendary | int | 각 등급별 가중치 |

### ■ WeaponBonusCount
등급별 부가 효과(옵션) 부여 개수

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| weapon_grade | enum:WeaponGrade | 무기 등급 |
| bonus_count | int | 해당 등급에 부여되는 옵션 개수 |

### ■ WeaponBonusPool
등급별 출현 가능 옵션 종류 및 확률

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| pool_id | int | 고유 인덱스 |
| weapon_grade | enum:WeaponGrade | 장비 등급 |
| bonus_type | enum:BonusType | 옵션 종류 |
| weight | int | 출현 확률 가중치 |
| min_value / max_value | float | 옵션 수치 범위 (min~max 랜덤) |

### ■ TurretInfo
포탑 기본 정보

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| turret_id | int | 포탑 ID (1: 왼쪽, 2: 오른쪽) |
| turret_name | string | 포탑 이름 |
| turret_type | enum:TurretType | 포탑 유형 |
| base_atk | int | 기본 공격력 |
| base_atk_speed | float | 기본 공격 속도 |
| base_atk_range | float | 기본 공격 사거리 |

### ■ TurretUpgrade
포탑 강화 단계별 비용 및 증가량

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| turret_id | int | 포탑 ID |
| upgrade_level | int | 강화 단계 |
| upgrade_cost | int | 강화 비용 (골드) |
| atk_add / atk_speed_add / atk_range_add | int/float | 강화 시 증가량 |

### ■ UpgradeInfo
인게임 강화 항목 정의

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| upgrade_id | int | 강화 항목 ID |
| upgrade_type | enum:UpgradeType | 강화 유형 |
| upgrade_name | string | 강화 항목 이름 |
| stat_type | enum:StatType | 스테이터스 종류 (Stat 유형일 때만) |
| value_per_level | float | 레벨당 증가 수치 |
| max_level | int | 최대 강화 레벨 |
| base_cost | int | 1레벨 강화 비용 |
| cost_increase | int | 레벨당 비용 증가량 |

### ■ ChapterUpgradeLimit
챕터별 인게임 강화 시작/최대 레벨 제한

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| chapter_id | int | 챕터 ID |
| upgrade_id | int | 강화 항목 ID |
| start_level | int | 챕터 진입 시 시작 강화도 |
| max_level | int | 해당 챕터에서의 최대 강화도 |

### ■ BossInfo
보스 기본 정보

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| boss_id | int | 보스 고유 ID |
| boss_name | string | 보스 이름 |
| base_hp | int | 기본 체력 (보스 배율 적용 전) |
| base_atk | int | 기본 공격력 (보스 배율 적용 전) |
| move_speed | float | 이동 속도 |
| atk_speed | float | 공격 속도 |
| atk_range | float | 공격 사거리 |
| chase_range | float | 추격 범위 (이탈 시 회복 시작) |
| recovery_rate | float | 이탈 시 초당 회복 비율 (최대 HP 대비 %) |

### ■ ChapterInfo
챕터 기본 정보

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| chapter_id | int | 챕터 고유 ID |
| chapter_name | string | 챕터 이름 |
| unlock_condition | string | 해금 조건 |
| base_hp | int | 기지 초기 체력 |
| boss_id | int | 해당 챕터 보스 ID (BossInfo 참조) |
| enemy_hp_mult / enemy_atk_mult | float | 챕터 적 HP/ATK 배율 |
| boss_hp_mult / boss_atk_mult | float | 챕터 보스 HP/ATK 배율 |
| clear_reward_perm_currency | int | 클리어 시 영구 강화 재화 보상 |

### ■ DifficultyPhase
챕터 내 시간 경과에 따른 스폰 구성/난이도 페이즈

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| chapter_id | int | 챕터 ID |
| phase | int | 페이즈 번호 |
| trigger_time | float | 해당 페이즈 시작 시간 (초) |
| spawn_type | enum:SpawnType | Random / Fixed / Repeat |
| spawn_interval | float | 스폰 간격 (초). Random/Repeat 시 사용 |
| spawn_count_min / spawn_count_max | int | 회당 스폰 수 최소/최대 |
| monster_id | int | 몬스터 ID (MonsterInfo 참조) |
| weight | int | 스폰 가중치 (Random/Repeat 시 사용) |
| hp_mult / atk_mult | float | 해당 페이즈 적 HP/ATK 추가 배율 |

### ■ PermanentUpgrade
영구 강화 순차 해금 목록

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| perm_id | int | 영구 강화 ID (순서 = 해금 순서) |
| perm_name | string | 영구 강화 이름 |
| effect_type | enum:PermEffectType | 효과 종류 |
| effect_value | float | 효과 수치 (% 또는 절대값) |
| cost | int | 해금 비용 (영구 강화 재화) |

### ■ BmIap
IAP 상품 정의

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| iap_id | int | IAP 상품 ID |
| iap_name | string | 상품 이름 |
| iap_type | enum:IapType | 상품 유형 |
| price_usd | float | 가격 (USD) |
| reward_type | enum:RewardType | 보상 종류 |
| reward_amount | int | 보상 수량 |
| bonus_text | string | 보너스 표기 텍스트 |

### ■ BmAd
광고 지점 정의

| 컬럼명 | 데이터형 | 설명 |
|--------|----------|------|
| ad_id | int | 광고 지점 ID |
| ad_name | string | 광고 지점 이름 |
| ad_type | enum:AdType | 광고 유형 |
| reward_type | enum:RewardType | 보상 종류 |
| reward_value | string | 보상 수치/설명 |
| daily_limit | int | 일일 시청 제한 횟수 |
