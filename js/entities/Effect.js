export class SlashEffect {
  constructor({ x, y, angle, arcAngle, range, color }) {
    this.kind = "slash";
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.arcAngle = arcAngle;
    this.range = range;
    this.color = color;
    this.life = 0.18;
    this.maxLife = 0.18;
    this.dead = false;
  }

  update(dt) {
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
  }
}

export class RingEffect {
  constructor({ x, y, maxRadius, color, duration = 0.28 }) {
    this.kind = "ring";
    this.x = x;
    this.y = y;
    this.maxRadius = maxRadius;
    this.color = color;
    this.life = duration;
    this.maxLife = duration;
    this.dead = false;
  }

  update(dt) {
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
  }
}

export class Particle {
  constructor({ x, y, vx, vy, radius, color, life = 0.35 }) {
    this.kind = "particle";
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.dead = false;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.92;
    this.vy *= 0.92;
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
  }
}

export class FloatingText {
  constructor({ x, y, text, color = "#ffffff", size = 16 }) {
    this.kind = "text";
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.size = size;
    this.life = 0.65;
    this.maxLife = 0.65;
    this.dead = false;
  }

  update(dt) {
    this.y -= 40 * dt;
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
  }
}
