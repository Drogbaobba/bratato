import { CONFIG } from "../data/config.js";
import { getCharacterById } from "../data/characters.js";
import { RingEffect } from "../entities/Effect.js";
import { Player } from "../entities/Player.js";
import { Projectile } from "../entities/Projectile.js";
import { CombatSystem } from "../systems/CombatSystem.js";
import { DropSystem } from "../systems/DropSystem.js";
import { ProgressionSystem } from "../systems/ProgressionSystem.js";
import { RenderSystem } from "../systems/RenderSystem.js";
import { SpawnSystem } from "../systems/SpawnSystem.js";
import { HudRenderer } from "../ui/HudRenderer.js";
import { LevelUpModal } from "../ui/LevelUpModal.js";
import { circlesOverlap } from "../utils/math.js";
import { Camera } from "./Camera.js";

export class Game {
  constructor({ canvas, input, storage, screenManager }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.input = input;
    this.storage = storage;
    this.screenManager = screenManager;

    this.camera = new Camera(
      CONFIG.CANVAS_WIDTH,
      CONFIG.CANVAS_HEIGHT,
      CONFIG.WORLD_WIDTH,
      CONFIG.WORLD_HEIGHT
    );

    this.spawnSystem = new SpawnSystem();
    this.combatSystem = new CombatSystem();
    this.dropSystem = new DropSystem();
    this.progressionSystem = new ProgressionSystem();
    this.renderSystem = new RenderSystem();
    this.hudRenderer = new HudRenderer();
    this.levelUpModal = new LevelUpModal(
      document.getElementById("levelup-choices"),
      document.getElementById("levelup-subtitle")
    );

    this.state = "menu";
    this.selectedCharacterId = "unemployed";
    this.lastTimestamp = 0;
    this.rafId = null;

    this.run = null;
    this.enemies = [];
    this.projectiles = [];
    this.groundZones = [];
    this.pickups = [];
    this.effects = [];
    this.shakeTimer = 0;
    this.pendingLevelUps = 0;
  }

  startLoop() {
    this.lastTimestamp = performance.now();
    const tick = (now) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(rawDt, CONFIG.MAX_DELTA_SECONDS);

      if (this.state === "playing") {
        this.update(dt);
      }
      this.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  startRun(characterId) {
    const character = getCharacterById(characterId || this.selectedCharacterId);
    this.selectedCharacterId = character.id;

    this.spawnSystem.reset();
    this.combatSystem.reset();

    const player = new Player(character, {});
    this.run = {
      elapsed: 0,
      kills: 0,
      earnedCurrency: 0,
      xp: 0,
      xpToNext: this.progressionSystem.getXpNeededForLevel(1),
      level: 1,
      player
    };

    this.enemies = [];
    this.projectiles = [];
    this.groundZones = [];
    this.pickups = [];
    this.effects = [];
    this.shakeTimer = 0;
    this.pendingLevelUps = 0;

    this.camera.follow(player.x, player.y);
    this.state = "playing";
    this.screenManager.showScreen("playing");
    this.hudRenderer.showBanner("폐허가 된 도시 — 생존을 시작하세요!", "wave");
    this.hudRenderer.update(this.run, this.storage.getCurrency(), this.enemies);
  }

  pause() {
    if (this.state !== "playing") {
      return;
    }
    this.state = "paused";
    this.input.resetJoystick();
    this.screenManager.showScreen("pause");
  }

  resume() {
    if (this.state !== "paused") {
      return;
    }
    this.state = "playing";
    this.screenManager.showScreen("playing");
  }

  quitToMenu() {
    this.run = null;
    this.enemies = [];
    this.projectiles = [];
    this.groundZones = [];
    this.pickups = [];
    this.effects = [];
    this.pendingLevelUps = 0;
    this.state = "menu";
    this.input.resetJoystick();
    this.screenManager.showScreen("menu");
  }

  checkLevelUpQueue() {
    if (!this.run) return;
    while (this.run.xp >= this.run.xpToNext) {
      this.run.xp -= this.run.xpToNext;
      this.run.level += 1;
      this.run.xpToNext = this.progressionSystem.getXpNeededForLevel(this.run.level);
      this.pendingLevelUps += 1;
    }

    if (this.pendingLevelUps > 0 && this.state === "playing") {
      this.openNextLevelUpModal();
    }
  }

  openNextLevelUpModal() {
    if (!this.run || this.pendingLevelUps <= 0) {
      this.state = "playing";
      this.screenManager.showScreen("playing");
      return;
    }

    this.pendingLevelUps -= 1;
    this.state = "levelup";
    this.input.resetJoystick();
    const choices = this.progressionSystem.generateLevelUpChoices(this.run.player);
    this.levelUpModal.render(this.run.level, choices, (choice) => {
      this.progressionSystem.applyChoice(choice, this.run, this.storage);
      this.hudRenderer.update(this.run, this.storage.getCurrency(), this.enemies);
      this.openNextLevelUpModal();
    });
    this.screenManager.showScreen("levelup");
  }

  finishRun(outcome) {
    if (!this.run) return;
    // 임시 저장 반영(결과 화면은 다음 단계에서 연결)
    this.storage.data.currency += this.run.earnedCurrency;
    this.storage.save();
    this.quitToMenu();
  }

  update(dt) {
    if (!this.run) {
      return;
    }

    const player = this.run.player;
    this.run.elapsed += dt;
    this.hudRenderer.tickBanner(dt);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // 1. 플레이어 이동 및 카메라 추적
    player.update(dt, this.input.getMoveVector());
    this.camera.follow(player.x, player.y);

    // 2. 적 생성, 웨이브 및 보스 타임라인
    this.spawnSystem.update(dt, this.run.elapsed, player, this.enemies, (msg, type) => {
      this.hudRenderer.showBanner(msg, type);
    });

    const enemyCallbacks = {
      spawnEnemyProjectile: (x, y, angle, speed, damage, color, radius = 6) => {
        this.projectiles.push(
          new Projectile({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius,
            damage,
            color,
            isEnemy: true,
            life: 2.5
          })
        );
      },
      triggerBombExplosion: (x, y, radius, damage) => {
        this.effects.push(new RingEffect({ x, y, maxRadius: radius, color: "#bef264", duration: 0.35 }));
        if (circlesOverlap(x, y, radius, player.x, player.y, player.radius)) {
          const dealt = player.takeDamage(damage);
          if (dealt > 0) {
            this.combatSystem.spawnHitEffects(this.effects, player.x, player.y, dealt, "#ef476f", true);
            this.shakeTimer = 0.2;
          }
        }
      }
    };

    for (const enemy of this.enemies) {
      enemy.update(dt, player, enemyCallbacks);
    }

    // 3. 자동 공격 및 판정
    this.combatSystem.updateWeapons(
      dt,
      player,
      this.enemies,
      this.projectiles,
      this.groundZones,
      this.effects
    );
    this.combatSystem.updateProjectilesAndZones(
      dt,
      player,
      this.enemies,
      this.projectiles,
      this.groundZones,
      this.effects,
      () => {
        this.shakeTimer = 0.16;
      }
    );

    // 4. 적 사망 처리 및 아이템 드롭
    let finalBossKilled = false;
    const aliveEnemies = [];
    for (const enemy of this.enemies) {
      if (enemy.dead) {
        this.run.kills += 1;
        if (enemy.category === "boss") {
          this.run.earnedCurrency += enemy.def.currencyAmount || 80;
          finalBossKilled = true;
        } else {
          this.dropSystem.spawnEnemyDrops(enemy, this.pickups, this.storage.data.unlockedWeapons);
        }
      } else {
        aliveEnemies.push(enemy);
      }
    }
    this.enemies = aliveEnemies;
    this.projectiles = this.projectiles.filter((p) => !p.dead);
    this.groundZones = this.groundZones.filter((z) => !z.dead);

    if (finalBossKilled) {
      this.finishRun("clear");
      return;
    }

    // 5. 바닥 아이템 자석 및 자동 획득
    const stats = player.computeStats();
    for (const item of this.pickups) {
      const collected = item.update(dt, player, stats.pickupRange);
      if (collected) {
        this.dropSystem.collectPickup(
          item,
          this.run,
          this.storage,
          this.effects,
          () => this.checkLevelUpQueue()
        );
      }
    }
    this.pickups = this.pickups.filter((p) => !p.dead);

    // 6. 이펙트 갱신
    for (const fx of this.effects) {
      fx.update(dt);
    }
    this.effects = this.effects.filter((fx) => !fx.dead);

    if (player.hp <= 0) {
      this.finishRun("death");
      return;
    }

    this.hudRenderer.update(this.run, this.storage.getCurrency(), this.enemies);
  }

  render() {
    this.renderSystem.render(this.ctx, this.camera, {
      run: this.run,
      enemies: this.enemies,
      projectiles: this.projectiles,
      groundZones: this.groundZones,
      pickups: this.pickups,
      effects: this.effects,
      shakeTimer: this.shakeTimer
    });
  }
}
