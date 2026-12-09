export class Projectile {
  constructor(options) {
    this.x = options.x;
    this.y = options.y;
    this.vx = options.vx || 0;
    this.vy = options.vy || 0;
    this.radius = options.radius || 7;
    this.damage = options.damage || 10;
    this.knockback = options.knockback || 60;
    this.color = options.color || "#38bdf8";
    this.isEnemy = Boolean(options.isEnemy);
    this.pierce = options.pierce || 1;
    this.life = options.life || 1.2;
    this.maxLife = this.life;
    this.spin = options.spin || 0;
    this.angle = options.angle || 0;
    this.shape = options.shape || "circle"; // circle | wrench | bottle
    this.hitEnemySet = new Set();
    this.dead = false;

    // 화염병처럼 도착 후 장판 생성 옵션
    this.onExpire = options.onExpire || null;
  }

  update(dt) {
    if (this.dead) return;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.angle += this.spin * dt;
    this.life -= dt;
    if (this.life <= 0) {
      this.dead = true;
      if (this.onExpire) {
        this.onExpire(this.x, this.y);
      }
    }
  }
}

export class GroundZone {
  constructor({ x, y, radius, damage, duration, tickInterval, color }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.damage = damage;
    this.life = duration;
    this.maxLife = duration;
    this.tickInterval = tickInterval;
    this.tickTimer = 0.05;
    this.color = color || "#fb7185";
    this.dead = false;
  }

  update(dt) {
    this.life -= dt;
    this.tickTimer -= dt;
    if (this.life <= 0) {
      this.dead = true;
    }
  }
}
