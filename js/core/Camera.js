import { clamp } from "../utils/math.js";

export class Camera {
  constructor(viewWidth, viewHeight, worldWidth, worldHeight) {
    this.viewWidth = viewWidth;
    this.viewHeight = viewHeight;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.x = 0;
    this.y = 0;
  }

  follow(targetX, targetY) {
    const desiredX = targetX - this.viewWidth / 2;
    const desiredY = targetY - this.viewHeight / 2;
    this.x = clamp(desiredX, 0, Math.max(0, this.worldWidth - this.viewWidth));
    this.y = clamp(desiredY, 0, Math.max(0, this.worldHeight - this.viewHeight));
  }
}
