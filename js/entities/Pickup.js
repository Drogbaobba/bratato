import { distanceSq, normalizeVector } from "../utils/math.js";

export class Pickup {
  constructor({ x, y, kind, value = 1, itemId = null }) {
    this.x = x;
    this.y = y;
    this.kind = kind; // xp | currency | heal | weapon_drop | passive_drop | boss_chest
    this.value = value;
    this.itemId = itemId;
    this.radius = kind === "boss_chest" ? 16 : 11;
    this.bobPhase = Math.random() * Math.PI * 2;
    this.magnetized = false;
    this.speed = 460;
    this.dead = false;
  }

  update(dt, player, pickupRange) {
    if (this.dead) return false;
    this.bobPhase += dt * 4;

    const dSq = distanceSq(this.x, this.y, player.x, player.y);
    const effectiveRange = this.kind === "boss_chest" ? pickupRange * 1.35 : pickupRange;
    if (!this.magnetized && dSq <= effectiveRange * effectiveRange) {
      this.magnetized = true;
    }

    if (this.magnetized) {
      const dir = normalizeVector(player.x - this.x, player.y - this.y);
      this.x += dir.x * this.speed * dt;
      this.y += dir.y * this.speed * dt;
      this.speed += 320 * dt;
    }

    const collectDist = player.radius + this.radius + 4;
    if (distanceSq(this.x, this.y, player.x, player.y) <= collectDist * collectDist) {
      this.dead = true;
      return true;
    }
    return false;
  }
}
