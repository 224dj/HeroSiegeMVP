import Phaser from 'phaser';
import { GameData } from '@/data/game-data';
import {
  BASE_CENTER_X,
  BASE_CENTER_Y,
  BOSS_SPAWN_Y,
  ENEMY_SPAWN_Y,
  MAP_HEIGHT,
  MAP_WIDTH,
  UNIT_PX
} from '@/config/constants';
import { RunState } from '@/state/run-state';
import { Meta } from '@/state/meta-state';
import { Joystick } from '@/ui/joystick';
import { Hud } from '@/ui/hud';
import { Player } from '@/entities/player';
import { Monster } from '@/entities/monster';
import { BaseBuilding } from '@/entities/base-building';
import { Projectile } from '@/entities/projectile';
import { GoldDrop } from '@/entities/gold-drop';
import { Boss } from '@/entities/boss';
import { SpawnSystem } from '@/systems/spawn-system';
import { WeaponSystem } from '@/systems/weapon-system';
import { TurretSystem } from '@/systems/turret-system';
import { UpgradePanel } from '@/ui/upgrade-panel';
import type { DifficultyPhaseRow } from '@/data/types';

interface GameSceneData {
  chapterId: number;
}

/**
 * GameScene (Phase 1-3 통합)
 *
 * 책임:
 *  - 월드/카메라 셋업 (1080×7680, 플레이어 추적)
 *  - 엔티티 그룹 (monster / projectile / gold)
 *  - RunState / Joystick / HUD / SpawnSystem / WeaponSystem 와이어링
 *  - update() 루프: 입력, 스폰, 몬스터 AI, 무기, 골드 자석, 기지 데미지
 *  - 사망 처리 (몬스터 → 골드 드랍 / 플레이어 → 기지 리스폰 / 기지 → 게임 오버)
 */
export class GameScene extends Phaser.Scene {
  private chapterId = 1;

  // 핵심 객체
  private runState!: RunState;
  private player!: Player;
  private joystick!: Joystick;
  private hud!: Hud;
  private spawnSystem!: SpawnSystem;
  private weaponSystem!: WeaponSystem;
  private turretSystem!: TurretSystem;
  private upgradePanel!: UpgradePanel;
  private boss?: Boss;
  private chapterCleared = false;

  // 그룹
  private monstersGroup!: Phaser.Physics.Arcade.Group;
  private projectilesGroup!: Phaser.Physics.Arcade.Group;
  private goldDropsGroup!: Phaser.Physics.Arcade.Group;

  constructor() {
    super({ key: 'GameScene' });
  }

  init(data: GameSceneData): void {
    this.chapterId = data?.chapterId ?? 1;
  }

  create(): void {
    // ─── 월드/카메라 ───
    this.physics.world.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT);
    this.cameras.main.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT);
    this.cameras.main.setBackgroundColor('#0a0d14');

    this.drawWorldBackground();

    // ─── RunState ───
    this.runState = new RunState(this.chapterId);

    // ─── 기지 ───
    new BaseBuilding(this, BASE_CENTER_X, BASE_CENTER_Y);

    // ─── 플레이어 ───
    this.player = new Player(
      this,
      BASE_CENTER_X,
      BASE_CENTER_Y - 120,
      this.runState
    );
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

    // ─── 그룹 ───
    this.monstersGroup = this.physics.add.group({
      classType: Monster,
      runChildUpdate: false
    });
    this.projectilesGroup = this.physics.add.group({
      classType: Projectile,
      runChildUpdate: false
    });
    this.goldDropsGroup = this.physics.add.group({
      classType: GoldDrop,
      runChildUpdate: false
    });

    // ─── 충돌/오버랩 ───
    this.physics.add.overlap(
      this.projectilesGroup,
      this.monstersGroup,
      this.onProjectileHitMonster as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );

    this.physics.add.overlap(
      this.player,
      this.goldDropsGroup,
      this.onPlayerTouchGold as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );

    // ─── 시작 무기 (Phase 1-3): 가장 낮은 ID 의 Common 무기 2개 ───
    const commons = GameData.weapons
      .filter((w) => w.weapon_grade === 'Common')
      .sort((a, b) => a.weapon_id - b.weapon_id)
      .slice(0, 2);
    if (commons.length === 0 && GameData.weapons.length > 0) {
      // 폴백: 그냥 첫 무기
      this.runState.addWeapon(GameData.weapons[0]!);
    } else {
      for (const w of commons) this.runState.addWeapon(w);
    }

    // ─── UI ───
    this.joystick = new Joystick(this);
    this.hud = new Hud(this, this.runState);

    // ─── 시스템 ───
    this.spawnSystem = new SpawnSystem(this, this.chapterId);
    this.weaponSystem = new WeaponSystem({
      scene: this,
      player: this.player,
      runState: this.runState,
      monstersGroup: this.monstersGroup,
      projectilesGroup: this.projectilesGroup,
      onMonsterDamaged: (m, _dmg) => {
        if (m.isDead()) this.handleMonsterKilled(m);
      }
    });
    this.turretSystem = new TurretSystem({
      scene: this,
      runState: this.runState,
      monstersGroup: this.monstersGroup,
      projectilesGroup: this.projectilesGroup,
      baseX: BASE_CENTER_X,
      baseY: BASE_CENTER_Y
    });

    // ─── 강화 패널 ───
    this.upgradePanel = new UpgradePanel(this, this.runState);

    // ─── 보스 ───
    this.spawnBoss();

    // 디버그: 스페이스바로 즉시 보스에 접근하기 위해 ESC 로 종료 가능하게
    this.input.keyboard?.on('keydown-ESC', () => {
      this.scene.start('ChapterSelectScene');
    });
  }

  override update(time: number, deltaMs: number): void {
    if (this.runState.isBaseDead || this.chapterCleared) {
      this.player.setVelocity(0, 0);
      return;
    }

    // 플레이어 이동
    this.player.applyMove(this.joystick.getVector());

    // 스폰
    this.spawnSystem.update(time, (row) => this.spawnMonsterFromRow(row));

    // 몬스터 AI + 기지 데미지
    this.tickMonsters(deltaMs);

    // 무기 자동 공격
    this.weaponSystem.update(deltaMs);

    // 포탑 자동 공격
    this.turretSystem.update(deltaMs);

    // 보스 AI
    this.tickBoss(deltaMs);

    // 강화 패널: 기지 근처 자동 표시 / 멀어지면 자동 닫힘
    this.tickUpgradePanel();

    // 발사체 수명
    this.tickProjectiles(deltaMs);

    // 골드 자석
    this.tickGoldMagnet(deltaMs);

    // 플레이어 사망 → 기지 중앙 리스폰
    if (this.player.isDead()) {
      this.player.respawnAt(BASE_CENTER_X, BASE_CENTER_Y - 120);
    }

    // HUD
    this.hud.setPlayerHp(this.player.hp, this.player.hpMax);
    this.hud.update();
  }

  // ─────────── 월드 배경 ───────────
  private drawWorldBackground(): void {
    const g = this.add.graphics();
    g.setDepth(0);
    g.fillStyle(0x0a0d14, 1);
    g.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    // 가로 라인
    g.lineStyle(1, 0x1c2638, 1);
    for (let y = 0; y <= MAP_HEIGHT; y += 200) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(MAP_WIDTH, y);
      g.strokePath();
    }
    // 세로 라인
    for (let x = 0; x <= MAP_WIDTH; x += 200) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, MAP_HEIGHT);
      g.strokePath();
    }
    // 보스 영역 표시 (상단)
    g.fillStyle(0x2a1010, 0.4);
    g.fillRect(0, 0, MAP_WIDTH, 350);
    // 기지 영역 표시 (하단)
    g.fillStyle(0x102a30, 0.4);
    g.fillRect(0, MAP_HEIGHT - 600, MAP_WIDTH, 600);
  }

  // ─────────── 스폰 ───────────
  private spawnMonsterFromRow(row: DifficultyPhaseRow): void {
    const info = GameData.getMonster(row.monster_id);
    if (!info) return;

    const x = Phaser.Math.Between(80, MAP_WIDTH - 80);
    const y = ENEMY_SPAWN_Y + Phaser.Math.Between(-60, 60);

    const baseTarget = new Phaser.Math.Vector2(BASE_CENTER_X, BASE_CENTER_Y);

    const chapterEnemyHpMul = this.runState.chapter.enemy_hp_mult;
    const chapterEnemyAtkMul = this.runState.chapter.enemy_atk_mult;
    const finalHpMul = chapterEnemyHpMul * (row.hp_mult || 1);
    const finalAtkMul = chapterEnemyAtkMul * (row.atk_mult || 1);

    const m = new Monster(
      this,
      x,
      y,
      info,
      finalHpMul,
      finalAtkMul,
      baseTarget
    );
    this.monstersGroup.add(m);
  }

  // ─────────── 몬스터 AI tick ───────────
  private tickMonsters(deltaMs: number): void {
    const list = this.monstersGroup.getChildren();
    for (const child of list) {
      const m = child as Monster;
      if (!m.active) continue;
      const willAttackBase = m.tickAi(deltaMs);
      if (willAttackBase) {
        this.runState.damageBase(m.atk);
        if (this.runState.isBaseDead) {
          this.handleGameOver();
          return;
        }
      }
    }
  }

  // ─────────── 발사체 tick ───────────
  private tickProjectiles(deltaMs: number): void {
    const list = this.projectilesGroup.getChildren();
    for (const child of list) {
      const p = child as Projectile;
      if (!p.active) continue;
      if (p.tick(deltaMs)) {
        p.destroy();
      }
    }
  }

  // ─────────── 골드 자석 tick ───────────
  private tickGoldMagnet(deltaMs: number): void {
    const range = this.runState.goldCollectRangeUnits * UNIT_PX;
    const speedPx = this.runState.goldCollectSpeedUnits * UNIT_PX;
    const rangeSq = range * range;
    const dt = deltaMs / 1000;

    const list = this.goldDropsGroup.getChildren();
    for (const child of list) {
      const g = child as GoldDrop;
      if (!g.active) continue;

      const dx = this.player.x - g.x;
      const dy = this.player.y - g.y;
      const distSq = dx * dx + dy * dy;

      // 가득 찼으면 자석 OFF
      if (this.runState.gold >= this.runState.goldMax) {
        g.collecting = false;
        const body = g.body as Phaser.Physics.Arcade.Body;
        body.setVelocity(body.velocity.x * 0.9, body.velocity.y * 0.9);
        continue;
      }

      if (distSq <= rangeSq || g.collecting) {
        g.collecting = true;
        const dist = Math.sqrt(distSq) || 1;
        const nx = dx / dist;
        const ny = dy / dist;
        // 가속해서 끌려옴
        const newVx = nx * speedPx;
        const newVy = ny * speedPx;
        const body = g.body as Phaser.Physics.Arcade.Body;
        body.setVelocity(newVx, newVy);
        g.x += nx * speedPx * dt * 0.5;
        g.y += ny * speedPx * dt * 0.5;
      }
    }
  }

  // ─────────── 보스 ───────────
  private spawnBoss(): void {
    const bossInfo = GameData.getBoss(this.runState.chapter.boss_id);
    if (!bossInfo) {
      // eslint-disable-next-line no-console
      console.warn(
        `[GameScene] Boss not found for boss_id=${this.runState.chapter.boss_id}`
      );
      return;
    }
    const boss = new Boss(
      this,
      MAP_WIDTH / 2,
      BOSS_SPAWN_Y,
      bossInfo,
      this.runState.chapter.boss_hp_mult,
      this.runState.chapter.boss_atk_mult
    );
    this.boss = boss;

    // 발사체 ↔ 보스 오버랩
    this.physics.add.overlap(
      this.projectilesGroup,
      boss,
      this
        .onProjectileHitBoss as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );
  }

  private tickBoss(deltaMs: number): void {
    const boss = this.boss;
    if (!boss || !boss.active) return;
    const willAttack = boss.tickAi(deltaMs, this.player);
    if (willAttack) {
      this.player.takeDamage(boss.atk);
    }
    if (boss.isDead()) {
      this.handleBossKilled();
    }
  }

  private onProjectileHitBoss = (
    projObj: Phaser.GameObjects.GameObject,
    bossObj: Phaser.GameObjects.GameObject
  ): void => {
    const proj = projObj as Projectile;
    const boss = bossObj as Boss;
    if (!proj.active || !boss.active || boss.isDead()) return;
    boss.takeDamage(proj.damage);
    if (proj.lifesteal > 0) {
      this.player.heal(Math.max(1, Math.floor(proj.damage * proj.lifesteal)));
    }
    proj.destroy();
    if (boss.isDead()) {
      this.handleBossKilled();
    }
  };

  private handleBossKilled(): void {
    if (this.chapterCleared) return;
    this.chapterCleared = true;

    // 보상 + 해금
    const reward = this.runState.chapter.clear_reward_perm_currency;
    Meta.addPermCurrency(reward);
    Meta.unlockChapter(this.runState.chapterId + 1);

    if (this.boss) {
      this.boss.destroy();
      this.boss = undefined;
    }

    // 결과 씬으로
    this.time.delayedCall(400, () => {
      this.scene.start('ResultScene', {
        result: 'win',
        chapterId: this.runState.chapterId,
        reward
      });
    });
  }

  // ─────────── 강화 패널 자동 표시/숨김 ───────────
  private tickUpgradePanel(): void {
    const dx = this.player.x - BASE_CENTER_X;
    const dy = this.player.y - BASE_CENTER_Y;
    const distSq = dx * dx + dy * dy;
    const SHOW_DIST_SQ = 280 * 280;
    const HIDE_DIST_SQ = 380 * 380;

    if (!this.upgradePanel.isVisible() && distSq < SHOW_DIST_SQ) {
      this.upgradePanel.show();
    } else if (this.upgradePanel.isVisible() && distSq > HIDE_DIST_SQ) {
      this.upgradePanel.hide();
    }

    this.upgradePanel.tick();
  }

  // ─────────── 충돌 핸들러 ───────────
  private onProjectileHitMonster = (
    projObj: Phaser.GameObjects.GameObject,
    monsterObj: Phaser.GameObjects.GameObject
  ): void => {
    const proj = projObj as Projectile;
    const monster = monsterObj as Monster;
    if (!proj.active || !monster.active || monster.isDead()) return;

    monster.takeDamage(proj.damage);
    if (proj.lifesteal > 0) {
      this.player.heal(Math.max(1, Math.floor(proj.damage * proj.lifesteal)));
    }
    proj.destroy();

    if (monster.isDead()) this.handleMonsterKilled(monster);
  };

  private onPlayerTouchGold = (
    _playerObj: Phaser.GameObjects.GameObject,
    goldObj: Phaser.GameObjects.GameObject
  ): void => {
    const drop = goldObj as GoldDrop;
    if (!drop.active) return;
    const taken = this.runState.addGold(drop.amount);
    if (taken > 0) drop.destroy();
  };

  // ─────────── 사망 처리 ───────────
  private handleMonsterKilled(monster: Monster): void {
    const dropAmt = monster.rollGoldDrop();
    const x = monster.x;
    const y = monster.y;
    monster.destroy();

    if (dropAmt > 0) {
      const drop = new GoldDrop(this, x, y, dropAmt);
      this.goldDropsGroup.add(drop);
    }
  }

  // ─────────── 게임 오버 ───────────
  private handleGameOver(): void {
    this.time.delayedCall(400, () => {
      this.scene.start('ResultScene', {
        result: 'lose',
        chapterId: this.runState.chapterId
      });
    });
  }
}
