import { normalizeVector } from "../utils/math.js";

let nextEnemyUid = 1;

export class Enemy {
  constructor(def, x, y, hpScale = 1, damageScale = 1, speedScale = 1) {
    this.uid = nextEnemyUid++;
    this.def = def;
    this.id = def.id;
    this.name = def.name;
    this.category = def.category;
    this.ai = def.ai;

    this.x = x;
    this.y = y;
    this.radius = def.radius;
    this.color = def.color;
    this.eyeColor = def.eyeColor;

    this.maxHp = Math.round(def.hp * hpScale);
    this.hp = this.maxHp;
    this.speed = def.speed * speedScale;
    this.damage = Math.round(def.damage * damageScale);
    this.damageScale = damageScale;

    this.vx = 0;
    this.vy = 0;
    this.facingX = 1;
    this.flashTimer = 0;
    this.slowTimer = 0;
    this.slowFactor = 1;
    this.walkCycle = Math.random() * Math.PI * 2;
    this.dead = false;

    // 원거리/특수/보스 패턴 상태
    this.attackTimer = def.shootCooldown ? def.shootCooldown * (0.6 + Math.random() * 0.4) : 1.5;
    this.patternIndex = 0;
    this.chargeState = "idle"; // idle | telegraph | charging
    this.chargeTimer = 0;
    this.chargeDirX = 0;
    this.chargeDirY = 0;
    this.bomberFuse = -1;
  }

  applyHit(damage, knockbackX = 0, knockbackY = 0) {
    this.hp -= damage;
    this.flashTimer = 0.1;
    const kbResist = this.category === "boss" ? 0.1 : this.category === "miniboss" ? 0.25 : 1;
    this.x += knockbackX * kbResist;
    this.y += knockbackY * kbResist;
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
    }
  }

  applySlow(factor, duration) {
    this.slowFactor = Math.min(this.slowFactor, factor);
    this.slowTimer = Math.max(this.slowTimer, duration);
  }

  update(dt, player, callbacks) {
    if (this.dead) return;

    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
    if (this.slowTimer > 0) {
      this.slowTimer = Math.max(0, this.slowTimer - dt);
      if (this.slowTimer === 0) this.slowFactor = 1;
    }

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    const dir = normalizeVector(dx, dy);
    if (Math.abs(dir.x) > 0.05) {
      this.facingX = dir.x >= 0 ? 1 : -1;
    }

    const effectiveSpeed = this.speed * this.slowFactor;
    this.walkCycle += dt * (effectiveSpeed / 14);

    if (this.ai === "chase" || this.ai === "runner") {
      this.x += dir.x * effectiveSpeed * dt;
      this.y += dir.y * effectiveSpeed * dt;
      return;
    }

    if (this.ai === "ranged" || this.ai === "spread_shooter") {
      const preferred = this.def.preferredRange || 260;
      if (dist > preferred + 30) {
        this.x += dir.x * effectiveSpeed * dt;
        this.y += dir.y * effectiveSpeed * dt;
      } else if (dist < preferred - 55) {
        this.x -= dir.x * effectiveSpeed * 0.65 * dt;
        this.y -= dir.y * effectiveSpeed * 0.65 * dt;
      }

      this.attackTimer -= dt;
      if (this.attackTimer <= 0 && dist < 560) {
        this.attackTimer = this.def.shootCooldown || 2.4;
        const baseAngle = Math.atan2(dy, dx);
        const dmg = Math.round((this.def.projectileDamage || 10) * this.damageScale);
        const pSpeed = this.def.projectileSpeed || 280;

        if (this.ai === "spread_shooter") {
          [-0.25, 0, 0.25].forEach((offset) => {
            callbacks.spawnEnemyProjectile(this.x, this.y, baseAngle + offset, pSpeed, dmg, "#38bdf8");
          });
        } else {
          callbacks.spawnEnemyProjectile(this.x, this.y, baseAngle, pSpeed, dmg, "#fb7185");
        }
      }
      return;
    }

    if (this.ai === "bomber") {
      if (this.bomberFuse >= 0) {
        this.bomberFuse -= dt;
        if (this.bomberFuse <= 0) {
          this.dead = true;
          callbacks.triggerBombExplosion(
            this.x,
            this.y,
            this.def.explodeRadius,
            Math.round(this.def.explodeDamage * this.damageScale)
          );
        }
        return;
      }

      this.x += dir.x * effectiveSpeed * dt;
      this.y += dir.y * effectiveSpeed * dt;
      if (dist <= (this.def.explodeRange || 70)) {
        this.bomberFuse = 0.55;
      }
      return;
    }

    if (this.ai === "miniboss") {
      this.updateMiniboss(dt, dir, dist, callbacks);
      return;
    }

    if (this.ai === "final_boss") {
      this.updateFinalBoss(dt, dir, dist, callbacks);
    }
  }

  updateMiniboss(dt, dir, dist, callbacks) {
    if (this.chargeState === "telegraph") {
      this.chargeTimer -= dt;
      if (this.chargeTimer <= 0) {
        this.chargeState = "charging";
        this.chargeTimer = 0.65;
      }
      return;
    }

    if (this.chargeState === "charging") {
      this.x += this.chargeDirX * this.speed * 3.4 * dt;
      this.y += this.chargeDirY * this.speed * 3.4 * dt;
      this.chargeTimer -= dt;
      if (this.chargeTimer <= 0) {
        this.chargeState = "idle";
        // 돌진 종료 시 8방향 탄막 방출
        for (let i = 0; i < 8; i += 1) {
          const angle = (Math.PI * 2 * i) / 8;
          callbacks.spawnEnemyProjectile(
            this.x,
            this.y,
            angle,
            240,
            Math.round(14 * this.damageScale),
            "#c084fc",
            8
          );
        }
      }
      return;
    }

    this.x += dir.x * this.speed * dt;
    this.y += dir.y * this.speed * dt;
    this.attackTimer -= dt;
    if (this.attackTimer <= 0 && dist < 540) {
      this.attackTimer = 3.6;
      this.chargeState = "telegraph";
      this.chargeTimer = 0.7;
      this.chargeDirX = dir.x;
      this.chargeDirY = dir.y;
    }
  }

  updateFinalBoss(dt, dir, dist, callbacks) {
    if (this.chargeState === "telegraph") {
      this.chargeTimer -= dt;
      if (this.chargeTimer <= 0) {
        this.chargeState = "charging";
        this.chargeTimer = 0.7;
      }
      return;
    }

    if (this.chargeState === "charging") {
      this.x += this.chargeDirX * this.speed * 3.8 * dt;
      this.y += this.chargeDirY * this.speed * 3.8 * dt;
      this.chargeTimer -= dt;
      if (this.chargeTimer <= 0) {
        this.chargeState = "idle";
      }
      return;
    }

    this.x += dir.x * this.speed * dt;
    this.y += dir.y * this.speed * dt;
    this.attackTimer -= dt;

    if (this.attackTimer <= 0) {
      this.patternIndex = (this.patternIndex + 1) % 3;
      if (this.patternIndex === 0) {
        // 패턴 1: 12방향 원형 탄막
        this.attackTimer = 2.6;
        for (let i = 0; i < 12; i += 1) {
          const angle = (Math.PI * 2 * i) / 12;
          callbacks.spawnEnemyProjectile(
            this.x,
            this.y,
            angle,
            250,
            Math.round(16 * this.damageScale),
            "#fb7185",
            9
          );
        }
      } else if (this.patternIndex === 1) {
        // 패턴 2: 조준 5발 부채꼴 사격
        this.attackTimer = 2.4;
        const baseAngle = Math.atan2(dir.y, dir.x);
        [-0.36, -0.18, 0, 0.18, 0.36].forEach((offset) => {
          callbacks.spawnEnemyProjectile(
            this.x,
            this.y,
            baseAngle + offset,
            320,
            Math.round(15 * this.damageScale),
            "#fde047",
            8
          );
        });
      } else {
        // 패턴 3: 고속 돌진 예고 후 돌진
        this.attackTimer = 3.0;
        this.chargeState = "telegraph";
        this.chargeTimer = 0.75;
        this.chargeDirX = dir.x;
        this.chargeDirY = dir.y;
      }
    }
  }
}
