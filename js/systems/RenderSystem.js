import { CONFIG } from "../data/config.js";
import { getWeaponLevelStats } from "../data/weapons.js";

export class RenderSystem {
  render(ctx, camera, state) {
    ctx.clearRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

    ctx.save();
    if (state.shakeTimer > 0) {
      const mag = 5 * (state.shakeTimer / 0.2);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    this.renderRuinedCityBackground(ctx, camera);

    if (state.run) {
      this.renderGroundZones(ctx, camera, state.groundZones);
      this.renderPickups(ctx, camera, state.pickups);
      this.renderEnemies(ctx, camera, state.enemies);
      this.renderPlayer(ctx, camera, state.run.player);
      this.renderOrbitWeapons(ctx, camera, state.run.player);
      this.renderProjectiles(ctx, camera, state.projectiles);
      this.renderEffects(ctx, camera, state.effects);
    }

    ctx.restore();
  }

  renderRuinedCityBackground(ctx, camera) {
    // 어두운 아스팔트 바닥 (전투 가독성 확보)
    ctx.fillStyle = "#232834";
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

    const tileSize = 140;
    const startX = Math.floor(camera.x / tileSize) * tileSize;
    const startY = Math.floor(camera.y / tileSize) * tileSize;

    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    // 콘크리트 보도블록/아스팔트 격자 및 단순한 폐허 잔해 데칼
    for (let x = startX; x < camera.x + CONFIG.CANVAS_WIDTH + tileSize; x += tileSize) {
      for (let y = startY; y < camera.y + CONFIG.CANVAS_HEIGHT + tileSize; y += tileSize) {
        if (x < 0 || y < 0 || x >= CONFIG.WORLD_WIDTH || y >= CONFIG.WORLD_HEIGHT) continue;

        const hash = Math.abs(((x * 73856093) ^ (y * 19349663)) % 100);
        ctx.strokeStyle = "#2d3342";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, tileSize, tileSize);

        // 도로 중앙선 느낌의 단순 표시 (일부 타일)
        if (hash < 12) {
          ctx.fillStyle = "rgba(255, 190, 59, 0.08)";
          ctx.fillRect(x + 20, y + tileSize / 2 - 4, 46, 8);
        } else if (hash >= 12 && hash < 20) {
          // 단순 균열/잔해 점
          ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
          ctx.beginPath();
          ctx.arc(x + 65, y + 60, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 전장 외곽 경계선
    ctx.strokeStyle = "#ef476f";
    ctx.lineWidth = 8;
    ctx.strokeRect(0, 0, CONFIG.WORLD_WIDTH, CONFIG.WORLD_HEIGHT);
    ctx.restore();
  }

  renderGroundZones(ctx, camera, zones) {
    for (const zone of zones) {
      const sx = zone.x - camera.x;
      const sy = zone.y - camera.y;
      const alpha = Math.min(0.42, (zone.life / zone.maxLife) * 0.55);

      ctx.save();
      ctx.fillStyle = `rgba(251, 113, 133, ${alpha})`;
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, zone.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  renderPickups(ctx, camera, pickups) {
    for (const item of pickups) {
      const sx = item.x - camera.x;
      const sy = item.y - camera.y + Math.sin(item.bobPhase) * 3;
      ctx.save();
      ctx.translate(sx, sy);

      ctx.strokeStyle = "#090b10";
      ctx.lineWidth = 3;

      if (item.kind === "xp") {
        ctx.fillStyle = item.value >= 15 ? "#a855f7" : "#38bdf8";
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(7, 0);
        ctx.lineTo(0, 8);
        ctx.lineTo(-7, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (item.kind === "currency") {
        ctx.fillStyle = "#ffbe3b";
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (item.kind === "heal") {
        ctx.fillStyle = "#34d399";
        ctx.fillRect(-9, -9, 18, 18);
        ctx.strokeRect(-9, -9, 18, 18);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-5, -2, 10, 4);
        ctx.fillRect(-2, -5, 4, 10);
      } else {
        // 무기 / 패시브 / 보스 상자 드롭
        ctx.fillStyle = item.kind === "boss_chest" ? "#fbbf24" : "#f472b6";
        ctx.beginPath();
        ctx.roundRect(-12, -12, 24, 24, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#090b10";
        ctx.font = "bold 13px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.kind === "boss_chest" ? "★" : "+", 0, 1);
      }

      ctx.restore();
    }
  }

  renderEnemies(ctx, camera, enemies) {
    for (const enemy of enemies) {
      const sx = enemy.x - camera.x;
      const sy = enemy.y - camera.y;
      if (sx < -80 || sy < -80 || sx > CONFIG.CANVAS_WIDTH + 80 || sy > CONFIG.CANVAS_HEIGHT + 80) {
        continue;
      }

      const bob = Math.sin(enemy.walkCycle) * 2.5;
      ctx.save();
      ctx.translate(sx, sy);

      // 보스 돌진 예고선
      if (enemy.chargeState === "telegraph") {
        ctx.strokeStyle = "rgba(239, 71, 111, 0.75)";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(enemy.chargeDirX * 260, enemy.chargeDirY * 260);
        ctx.stroke();
      }

      // 자폭 점멸 경고 원
      if (enemy.bomberFuse >= 0) {
        ctx.fillStyle = "rgba(239, 71, 111, 0.25)";
        ctx.beginPath();
        ctx.arc(0, 0, enemy.def.explodeRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 그림자
      ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
      ctx.beginPath();
      ctx.ellipse(0, enemy.radius + 2, enemy.radius * 0.85, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // 몸체 (브로타토풍 굵은 외곽선 + 피격 흰색 플래시)
      const isFlashing = enemy.flashTimer > 0 || (enemy.bomberFuse >= 0 && Math.floor(enemy.bomberFuse * 16) % 2 === 0);
      ctx.fillStyle = isFlashing ? "#ffffff" : enemy.color;
      ctx.strokeStyle = "#090b10";
      ctx.lineWidth = enemy.category === "boss" || enemy.category === "miniboss" ? 5 : 3.5;

      if (enemy.def.faction === "고장 난 기계") {
        const size = enemy.radius * 1.75;
        ctx.beginPath();
        ctx.roundRect(-size / 2, -size / 2 + bob, size, size, 8);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, bob, enemy.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 눈/표정
      const ex = enemy.facingX * (enemy.radius * 0.24);
      ctx.fillStyle = enemy.eyeColor;
      ctx.beginPath();
      ctx.arc(ex - enemy.radius * 0.22, bob - 3, Math.max(2.6, enemy.radius * 0.14), 0, Math.PI * 2);
      ctx.arc(ex + enemy.radius * 0.22, bob - 3, Math.max(2.6, enemy.radius * 0.14), 0, Math.PI * 2);
      ctx.fill();

      // 일반 적 체력 감소 시 미니 체력바
      if (enemy.hp < enemy.maxHp && enemy.category !== "boss" && enemy.category !== "miniboss") {
        const barW = enemy.radius * 1.8;
        ctx.fillStyle = "#090b10";
        ctx.fillRect(-barW / 2, -enemy.radius - 11, barW, 5);
        ctx.fillStyle = "#ef476f";
        ctx.fillRect(-barW / 2 + 1, -enemy.radius - 10, (barW - 2) * (enemy.hp / enemy.maxHp), 3);
      }

      ctx.restore();
    }
  }

  renderPlayer(ctx, camera, player) {
    const sx = player.x - camera.x;
    const sy = player.y - camera.y;
    const bob = Math.sin(player.walkCycle) * 3;

    ctx.save();
    ctx.translate(sx, sy);

    // 그림자
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(0, player.radius + 3, 19, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 몸체
    ctx.fillStyle = player.flashTimer > 0 ? "#ffffff" : player.character.color;
    ctx.strokeStyle = "#090b10";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, bob, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 머리띠/디테일 (개성 강조)
    ctx.fillStyle = "#ef476f";
    ctx.fillRect(-player.radius + 3, bob - 10, (player.radius - 3) * 2, 5);

    // 눈
    const ex = player.facingX * 6;
    ctx.fillStyle = "#090b10";
    ctx.beginPath();
    ctx.arc(ex - 5, bob - 1, 3.3, 0, Math.PI * 2);
    ctx.arc(ex + 5, bob - 1, 3.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  renderOrbitWeapons(ctx, camera, player) {
    for (const slot of player.weapons) {
      if (slot.id !== "sawblade") continue;
      const wStats = getWeaponLevelStats(slot.id, slot.level);
      if (!wStats) continue;

      for (let i = 0; i < wStats.bladeCount; i += 1) {
        const angle = slot.orbitAngle + (Math.PI * 2 * i) / wStats.bladeCount;
        const bx = player.x + Math.cos(angle) * wStats.orbitRadius - camera.x;
        const by = player.y + Math.sin(angle) * wStats.orbitRadius - camera.y;

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(slot.orbitAngle * 4);
        ctx.fillStyle = "#e2e8f0";
        ctx.strokeStyle = "#090b10";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, wStats.bladeRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ef476f";
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  renderProjectiles(ctx, camera, projectiles) {
    for (const proj of projectiles) {
      const sx = proj.x - camera.x;
      const sy = proj.y - camera.y;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(proj.angle);
      ctx.fillStyle = proj.color;
      ctx.strokeStyle = "#090b10";
      ctx.lineWidth = 3;

      if (proj.shape === "wrench") {
        ctx.fillRect(-12, -4, 24, 8);
        ctx.strokeRect(-12, -4, 24, 8);
      } else if (proj.shape === "bottle") {
        ctx.fillRect(-6, -8, 12, 16);
        ctx.strokeRect(-6, -8, 12, 16);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  renderEffects(ctx, camera, effects) {
    for (const fx of effects) {
      const sx = fx.x - camera.x;
      const sy = fx.y - camera.y;
      const ratio = Math.max(0, fx.life / fx.maxLife);

      ctx.save();
      ctx.globalAlpha = ratio;

      if (fx.kind === "slash") {
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 14 * ratio;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(sx, sy, fx.range * 0.78, fx.angle - fx.arcAngle / 2, fx.angle + fx.arcAngle / 2);
        ctx.stroke();
      } else if (fx.kind === "ring") {
        const radius = fx.maxRadius * (1 - ratio * 0.65);
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 6 * ratio;
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.kind === "particle") {
        ctx.fillStyle = fx.color;
        ctx.beginPath();
        ctx.arc(sx, sy, fx.radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.kind === "text") {
        ctx.font = `900 ${fx.size}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.strokeStyle = "#090b10";
        ctx.lineWidth = 4;
        ctx.strokeText(fx.text, sx, sy);
        ctx.fillStyle = fx.color;
        ctx.fillText(fx.text, sx, sy);
      }

      ctx.restore();
    }
  }
}
