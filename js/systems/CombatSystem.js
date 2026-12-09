import { getWeaponById, getWeaponLevelStats } from "../data/weapons.js";
import { FloatingText, Particle, RingEffect, SlashEffect } from "../entities/Effect.js";
import { GroundZone, Projectile } from "../entities/Projectile.js";
import { circlesOverlap, distanceSq, normalizeAngle, normalizeVector } from "../utils/math.js";

export class CombatSystem {
  constructor() {
    this.orbitHitCooldowns = new Map();
  }

  reset() {
    this.orbitHitCooldowns.clear();
  }

  findNearestEnemy(x, y, maxRange, enemies) {
    let best = null;
    let bestDistSq = maxRange * maxRange;
    for (const enemy of enemies) {
      if (enemy.dead) continue;
      const dSq = distanceSq(x, y, enemy.x, enemy.y);
      if (dSq <= bestDistSq) {
        bestDistSq = dSq;
        best = enemy;
      }
    }
    return best;
  }

  findRandomEnemyInRange(x, y, maxRange, enemies) {
    const maxDistSq = maxRange * maxRange;
    const candidates = enemies.filter(
      (enemy) => !enemy.dead && distanceSq(x, y, enemy.x, enemy.y) <= maxDistSq
    );
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  spawnHitEffects(effects, x, y, damage, color = "#ffffff", isPlayerHit = false) {
    effects.push(
      new FloatingText({
        x: x + (Math.random() - 0.5) * 14,
        y: y - 16,
        text: isPlayerHit ? `-${damage}` : `${damage}`,
        color: isPlayerHit ? "#ef476f" : color,
        size: isPlayerHit ? 18 : 15
      })
    );

    const count = isPlayerHit ? 6 : 4;
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 110;
      effects.push(
        new Particle({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 3 + Math.random() * 2,
          color: isPlayerHit ? "#ef476f" : color,
          life: 0.25 + Math.random() * 0.15
        })
      );
    }
  }

  damageEnemy(enemy, rawDamage, knockbackDist, sourceX, sourceY, effects, color = "#fff") {
    const dir = normalizeVector(enemy.x - sourceX, enemy.y - sourceY);
    const dmg = Math.max(1, Math.round(rawDamage));
    enemy.applyHit(dmg, dir.x * (knockbackDist * 0.12), dir.y * (knockbackDist * 0.12));
    this.spawnHitEffects(effects, enemy.x, enemy.y, dmg, color, false);
  }

  updateWeapons(dt, player, enemies, projectiles, groundZones, effects, onWeaponFire) {
    const playerStats = player.computeStats();

    // 캐릭터 자동 발동형 특수 능력 (예: 백수의 아드레날린 충격파)
    if (player.character.specialAbility) {
      player.specialTimer -= dt;
      if (player.specialTimer <= 0) {
        player.specialTimer = player.character.specialAbility.cooldown;
        const pulseRange = 140;
        effects.push(new RingEffect({ x: player.x, y: player.y, maxRadius: pulseRange, color: "#ffbe3b", duration: 0.3 }));
        for (const enemy of enemies) {
          if (enemy.dead) continue;
          if (distanceSq(player.x, player.y, enemy.x, enemy.y) <= pulseRange * pulseRange) {
            this.damageEnemy(enemy, 14 * playerStats.attackMultiplier, 260, player.x, player.y, effects, "#ffbe3b");
          }
        }
      }
    }

    // 궤도 무기 쿨타임 맵 정리
    for (const [key, timer] of this.orbitHitCooldowns.entries()) {
      if (timer - dt <= 0) {
        this.orbitHitCooldowns.delete(key);
      } else {
        this.orbitHitCooldowns.set(key, timer - dt);
      }
    }

    for (const slot of player.weapons) {
      const def = getWeaponById(slot.id);
      const wStats = getWeaponLevelStats(slot.id, slot.level);
      if (!def || !wStats) continue;

      const damage = wStats.damage * playerStats.attackMultiplier;

      // 궤도형(회전 톱날)은 상시 회전 및 접촉 판정
      if (def.type === "orbit") {
        slot.orbitAngle += wStats.orbitSpeed * dt;
        const count = wStats.bladeCount;
        for (let i = 0; i < count; i += 1) {
          const angle = slot.orbitAngle + (Math.PI * 2 * i) / count;
          const bx = player.x + Math.cos(angle) * wStats.orbitRadius;
          const by = player.y + Math.sin(angle) * wStats.orbitRadius;

          for (const enemy of enemies) {
            if (enemy.dead) continue;
            if (circlesOverlap(bx, by, wStats.bladeRadius, enemy.x, enemy.y, enemy.radius)) {
              const hitKey = `${slot.id}_${i}_${enemy.uid}`;
              if (!this.orbitHitCooldowns.has(hitKey)) {
                this.orbitHitCooldowns.set(hitKey, wStats.cooldown);
                this.damageEnemy(enemy, damage, wStats.knockback, player.x, player.y, effects, "#e2e8f0");
                if (onWeaponFire) onWeaponFire("hit");
              }
            }
          }
        }
        continue;
      }

      slot.cooldownTimer -= dt;
      if (slot.cooldownTimer > 0) continue;

      const effectiveCooldown = Math.max(0.18, wStats.cooldown / playerStats.attackSpeed);

      if (def.type === "melee_arc") {
        const target = this.findNearestEnemy(player.x, player.y, wStats.range + 45, enemies);
        if (!target) continue;

        slot.cooldownTimer = effectiveCooldown;
        const aimAngle = Math.atan2(target.y - player.y, target.x - player.x);
        effects.push(
          new SlashEffect({
            x: player.x,
            y: player.y,
            angle: aimAngle,
            arcAngle: wStats.arcAngle,
            range: wStats.range,
            color: def.color
          })
        );

        for (const enemy of enemies) {
          if (enemy.dead) continue;
          const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
          if (dist <= wStats.range + enemy.radius) {
            const angleToEnemy = Math.atan2(enemy.y - player.y, enemy.x - player.x);
            if (Math.abs(normalizeAngle(angleToEnemy - aimAngle)) <= wStats.arcAngle / 2 + 0.2) {
              this.damageEnemy(enemy, damage, wStats.knockback, player.x, player.y, effects, def.color);
            }
          }
        }
        if (onWeaponFire) onWeaponFire("swing");
        continue;
      }

      if (def.type === "projectile") {
        const target = this.findNearestEnemy(player.x, player.y, wStats.range, enemies);
        if (!target) continue;

        slot.cooldownTimer = effectiveCooldown;
        const baseAngle = Math.atan2(target.y - player.y, target.x - player.x);
        const count = wStats.projectileCount;
        const spread = 0.14;
        for (let i = 0; i < count; i += 1) {
          const offset = (i - (count - 1) / 2) * spread;
          const angle = baseAngle + offset;
          projectiles.push(
            new Projectile({
              x: player.x,
              y: player.y,
              vx: Math.cos(angle) * wStats.projectileSpeed,
              vy: Math.sin(angle) * wStats.projectileSpeed,
              radius: 6,
              damage,
              knockback: wStats.knockback,
              color: def.color,
              pierce: wStats.pierce,
              life: wStats.range / wStats.projectileSpeed + 0.1,
              shape: "circle"
            })
          );
        }
        if (onWeaponFire) onWeaponFire("shoot");
        continue;
      }

      if (def.type === "piercing_throw") {
        const target = this.findRandomEnemyInRange(player.x, player.y, wStats.range, enemies);
        if (!target) continue;

        slot.cooldownTimer = effectiveCooldown;
        const baseAngle = Math.atan2(target.y - player.y, target.x - player.x);
        const count = wStats.projectileCount;
        for (let i = 0; i < count; i += 1) {
          const offset = (i - (count - 1) / 2) * 0.25;
          const angle = baseAngle + offset;
          projectiles.push(
            new Projectile({
              x: player.x,
              y: player.y,
              vx: Math.cos(angle) * wStats.projectileSpeed,
              vy: Math.sin(angle) * wStats.projectileSpeed,
              radius: 13,
              damage,
              knockback: wStats.knockback,
              color: def.color,
              pierce: wStats.pierce,
              life: 1.15,
              spin: 12,
              shape: "wrench"
            })
          );
        }
        if (onWeaponFire) onWeaponFire("throw");
        continue;
      }

      if (def.type === "ground_zone") {
        const target = this.findRandomEnemyInRange(player.x, player.y, wStats.range, enemies);
        if (!target) continue;

        slot.cooldownTimer = effectiveCooldown;
        const count = wStats.projectileCount;
        for (let i = 0; i < count; i += 1) {
          const picked = i === 0 ? target : this.findRandomEnemyInRange(player.x, player.y, wStats.range, enemies) || target;
          const tx = picked.x + (Math.random() - 0.5) * 40;
          const ty = picked.y + (Math.random() - 0.5) * 40;
          const dx = tx - player.x;
          const dy = ty - player.y;
          const travelTime = 0.42;

          projectiles.push(
            new Projectile({
              x: player.x,
              y: player.y,
              vx: dx / travelTime,
              vy: dy / travelTime,
              radius: 9,
              damage: 0,
              color: def.color,
              pierce: 99,
              life: travelTime,
              spin: 9,
              shape: "bottle",
              onExpire: (zx, zy) => {
                effects.push(new RingEffect({ x: zx, y: zy, maxRadius: wStats.zoneRadius, color: "#fb923c", duration: 0.25 }));
                groundZones.push(
                  new GroundZone({
                    x: zx,
                    y: zy,
                    radius: wStats.zoneRadius,
                    damage,
                    duration: wStats.zoneDuration,
                    tickInterval: wStats.tickInterval,
                    color: def.color
                  })
                );
              }
            })
          );
        }
        if (onWeaponFire) onWeaponFire("throw");
        continue;
      }

      if (def.type === "aura_pulse") {
        const nearby = this.findNearestEnemy(player.x, player.y, wStats.range, enemies);
        if (!nearby) continue;

        slot.cooldownTimer = effectiveCooldown;
        effects.push(new RingEffect({ x: player.x, y: player.y, maxRadius: wStats.range, color: def.color, duration: 0.3 }));
        for (const enemy of enemies) {
          if (enemy.dead) continue;
          if (distanceSq(player.x, player.y, enemy.x, enemy.y) <= (wStats.range + enemy.radius) ** 2) {
            enemy.applySlow(wStats.slowFactor, wStats.slowDuration);
            this.damageEnemy(enemy, damage, wStats.knockback, player.x, player.y, effects, def.color);
          }
        }
        if (onWeaponFire) onWeaponFire("shock");
      }
    }
  }

  updateProjectilesAndZones(dt, player, enemies, projectiles, groundZones, effects, onPlayerDamaged) {
    for (const proj of projectiles) {
      proj.update(dt);
      if (proj.dead) continue;

      if (proj.isEnemy) {
        if (circlesOverlap(proj.x, proj.y, proj.radius, player.x, player.y, player.radius)) {
          proj.dead = true;
          const dealt = player.takeDamage(proj.damage);
          if (dealt > 0) {
            this.spawnHitEffects(effects, player.x, player.y, dealt, "#ef476f", true);
            if (onPlayerDamaged) onPlayerDamaged(dealt);
          }
        }
      } else if (proj.damage > 0) {
        for (const enemy of enemies) {
          if (enemy.dead || proj.hitEnemySet.has(enemy)) continue;
          if (circlesOverlap(proj.x, proj.y, proj.radius, enemy.x, enemy.y, enemy.radius)) {
            proj.hitEnemySet.add(enemy);
            this.damageEnemy(enemy, proj.damage, proj.knockback, proj.x, proj.y, effects, proj.color);
            proj.pierce -= 1;
            if (proj.pierce <= 0) {
              proj.dead = true;
              break;
            }
          }
        }
      }
    }

    for (const zone of groundZones) {
      zone.update(dt);
      if (zone.dead) continue;
      if (zone.tickTimer <= 0) {
        zone.tickTimer = zone.tickInterval;
        for (const enemy of enemies) {
          if (enemy.dead) continue;
          if (circlesOverlap(zone.x, zone.y, zone.radius, enemy.x, enemy.y, enemy.radius)) {
            this.damageEnemy(enemy, zone.damage, 15, zone.x, zone.y, effects, "#fb923c");
          }
        }
      }
    }

    // 적과 플레이어 직접 접촉 피해
    for (const enemy of enemies) {
      if (enemy.dead) continue;
      if (circlesOverlap(player.x, player.y, player.radius - 2, enemy.x, enemy.y, enemy.radius - 2)) {
        const dealt = player.takeDamage(enemy.damage);
        if (dealt > 0) {
          this.spawnHitEffects(effects, player.x, player.y, dealt, "#ef476f", true);
          if (onPlayerDamaged) onPlayerDamaged(dealt);
        }
      }
    }
  }
}
