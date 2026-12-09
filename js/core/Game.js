import { CONFIG } from "../data/config.js";
import { getCharacterById } from "../data/characters.js";
import { clamp, formatTime } from "../utils/math.js";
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

    this.state = "menu";
    this.selectedCharacterId = "unemployed";
    this.lastTimestamp = 0;
    this.rafId = null;

    this.run = null;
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

    this.run = {
      elapsed: 0,
      kills: 0,
      xp: 0,
      xpToNext: 10,
      level: 1,
      player: {
        x: CONFIG.WORLD_WIDTH / 2,
        y: CONFIG.WORLD_HEIGHT / 2,
        radius: 22,
        facingX: 1,
        hp: character.stats.maxHp,
        maxHp: character.stats.maxHp,
        moveSpeed: character.stats.moveSpeed,
        color: character.color,
        walkCycle: 0
      }
    };

    this.camera.follow(this.run.player.x, this.run.player.y);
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
    this.state = "menu";
    this.input.resetJoystick();
    this.screenManager.showScreen("menu");
  }

  update(dt) {
    if (!this.run) {
      return;
    }

    this.run.elapsed += dt;
    const player = this.run.player;
    const move = this.input.getMoveVector();

    if (move.x !== 0 || move.y !== 0) {
      player.x = clamp(
        player.x + move.x * player.moveSpeed * dt,
        player.radius,
        CONFIG.WORLD_WIDTH - player.radius
      );
      player.y = clamp(
        player.y + move.y * player.moveSpeed * dt,
        player.radius,
        CONFIG.WORLD_HEIGHT - player.radius
      );
      if (Math.abs(move.x) > 0.05) {
        player.facingX = move.x >= 0 ? 1 : -1;
      }
      player.walkCycle += dt * 12;
    } else {
      player.walkCycle = 0;
    }

    this.camera.follow(player.x, player.y);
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
    this.hudRefs.currency.textContent = String(this.storage.getCurrency());
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
    this.renderRuinedCityBackground(ctx);

    if (!this.run) {
      return;
    }

    this.renderPlayer(ctx, this.run.player);
  }

  renderRuinedCityBackground(ctx) {
    ctx.fillStyle = "#262b36";
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

    const tileSize = 120;
    const offsetX = -(this.camera.x % tileSize);
    const offsetY = -(this.camera.y % tileSize);

    ctx.strokeStyle = "#313847";
    ctx.lineWidth = 2;

    for (let x = offsetX; x < CONFIG.CANVAS_WIDTH; x += tileSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CONFIG.CANVAS_HEIGHT);
      ctx.stroke();
    }

    for (let y = offsetY; y < CONFIG.CANVAS_HEIGHT; y += tileSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CONFIG.CANVAS_WIDTH, y);
      ctx.stroke();
    }

    // 전장 외곽선 표시
    ctx.save();
    ctx.translate(-this.camera.x, -this.camera.y);
    ctx.strokeStyle = "#ef476f";
    ctx.lineWidth = 6;
    ctx.strokeRect(0, 0, CONFIG.WORLD_WIDTH, CONFIG.WORLD_HEIGHT);
    ctx.restore();
  }

  renderPlayer(ctx, player) {
    const screenX = player.x - this.camera.x;
    const screenY = player.y - this.camera.y;
    const bob = Math.sin(player.walkCycle) * 3;

    ctx.save();
    ctx.translate(screenX, screenY);

    // 그림자
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(0, player.radius + 2, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 몸체 (브로타토풍 굵은 외곽선)
    ctx.fillStyle = player.color;
    ctx.strokeStyle = "#090b10";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, bob, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 눈
    const eyeOffsetX = player.facingX * 6;
    ctx.fillStyle = "#090b10";
    ctx.beginPath();
    ctx.arc(eyeOffsetX - 5, bob - 3, 3.2, 0, Math.PI * 2);
    ctx.arc(eyeOffsetX + 5, bob - 3, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
