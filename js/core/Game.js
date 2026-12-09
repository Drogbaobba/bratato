import { CONFIG } from "../data/config.js";
import { getCharacterById } from "../data/characters.js";
import { Player } from "../entities/Player.js";
import { Projectile } from "../entities/Projectile.js";
import { RingEffect } from "../entities/Effect.js";
import { CombatSystem } from "../systems/CombatSystem.js";
import { RenderSystem } from "../systems/RenderSystem.js";
import { SpawnSystem } from "../systems/SpawnSystem.js";
import { circlesOverlap, clamp, formatTime } from "../utils/math.js";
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
    this.renderSystem = new RenderSystem();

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

    this.hudRefs = {
      hpFill: document.getElementById("hud-hp-fill"),
      hpText: document.getElementById("hud-hp-text"),
      xpFill: document.getElementById("hud-xp-fill"),
      level: document.getElementById("hud-level"),
      timer: document.getElementById("hud-timer"),
      kills: document.getElementById("hud-kills"),
      currency: document.getElementById("hud-currency")
    };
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
      xpToNext: 10,
      level: 1,
      player
    };

    this.enemies = [];
    this.projectiles = [];
    this.groundZones = [];
    this.pickups = [];
    this.effects = [];
    this.shakeTimer = 0;

    this.camera.follow(player.x, player.y);
    this.state = "playing";
    this.screenManager.showScreen("playing");
    this.updateHud();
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
    this.state = "menu";
    this.input.resetJoystick();
    this.screenManager.showScreen("menu");
  }

  update(dt) {
    if (!this.run) {
      return;
    }

    const player = this.run.player;
    this.run.elapsed += dt;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // 1. 플레이어 이동 및 카메라 추적
    player.update(dt, this.input.getMoveVector());
    this.camera.follow(player.x, player.y);

    // 2. 적 생성 및 추적/패턴 AI
    this.spawnSystem.update(dt, this.run.elapsed, player, this.enemies);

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

    // 3. 자동 공격 및 투사체/장판/충돌 판정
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

    // 4. 적 사망 정리 및 이펙트 갱신
    const aliveEnemies = [];
    for (const enemy of this.enemies) {
      if (enemy.dead) {
        this.run.kills += 1;
      } else {
        aliveEnemies.push(enemy);
      }
    }
    this.enemies = aliveEnemies;
    this.projectiles = this.projectiles.filter((p) => !p.dead);
    this.groundZones = this.groundZones.filter((z) => !z.dead);

    for (const fx of this.effects) {
      fx.update(dt);
    }
    this.effects = this.effects.filter((fx) => !fx.dead);

    if (player.hp <= 0) {
      this.quitToMenu();
      return;
    }

    this.updateHud();
  }

  updateHud() {
    if (!this.run) {
      return;
    }
    const { player, elapsed, kills, level, xp, xpToNext } = this.run;
    const hpPercent = clamp((player.hp / player.maxHp) * 100, 0, 100);
    const xpPercent = clamp((xp / xpToNext) * 100, 0, 100);

    this.hudRefs.hpFill.style.width = `${hpPercent}%`;
    this.hudRefs.hpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
    this.hudRefs.xpFill.style.width = `${xpPercent}%`;
    this.hudRefs.level.textContent = `LV ${level}`;
    this.hudRefs.timer.textContent = formatTime(elapsed);
    this.hudRefs.kills.textContent = String(kills);
    this.hudRefs.currency.textContent = String(this.storage.getCurrency() + this.run.earnedCurrency);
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
