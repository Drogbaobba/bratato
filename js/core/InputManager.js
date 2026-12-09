import { clamp, normalizeVector } from "../utils/math.js";

export class InputManager {
  constructor(joystickZone, joystickBase, joystickKnob) {
    this.keys = new Set();
    this.joystickZone = joystickZone;
    this.joystickBase = joystickBase;
    this.joystickKnob = joystickKnob;

    this.pointerId = null;
    this.originX = 0;
    this.originY = 0;
    this.maxRadius = 42;
    this.touchVector = { x: 0, y: 0 };

    this.bindEvents();
  }

  bindEvents() {
    window.addEventListener("keydown", (event) => {
      this.keys.add(event.code);
    });

    window.addEventListener("keyup", (event) => {
      this.keys.delete(event.code);
    });

    window.addEventListener("blur", () => {
      this.keys.clear();
      this.resetJoystick();
    });

    if (!this.joystickZone) {
      return;
    }

    this.joystickZone.addEventListener("pointerdown", (event) => {
      if (this.pointerId !== null) {
        return;
      }
      this.pointerId = event.pointerId;
      this.joystickZone.setPointerCapture(event.pointerId);

      const rect = this.joystickZone.getBoundingClientRect();
      this.originX = event.clientX - rect.left;
      this.originY = event.clientY - rect.top;

      this.joystickBase.style.left = `${this.originX}px`;
      this.joystickBase.style.top = `${this.originY}px`;
      this.joystickBase.classList.remove("hidden");
      this.updateTouchVector(event.clientX - rect.left, event.clientY - rect.top);
    });

    this.joystickZone.addEventListener("pointermove", (event) => {
      if (event.pointerId !== this.pointerId) {
        return;
      }
      const rect = this.joystickZone.getBoundingClientRect();
      this.updateTouchVector(event.clientX - rect.left, event.clientY - rect.top);
    });

    const releasePointer = (event) => {
      if (event.pointerId !== this.pointerId) {
        return;
      }
      this.resetJoystick();
    };

    this.joystickZone.addEventListener("pointerup", releasePointer);
    this.joystickZone.addEventListener("pointercancel", releasePointer);
  }

  updateTouchVector(currentX, currentY) {
    const dx = currentX - this.originX;
    const dy = currentY - this.originY;
    const distance = Math.hypot(dx, dy);
    const clampedDist = clamp(distance, 0, this.maxRadius);
    const angle = Math.atan2(dy, dx);

    const knobX = Math.cos(angle) * clampedDist;
    const knobY = Math.sin(angle) * clampedDist;
    this.joystickKnob.style.transform = `translate(${knobX}px, ${knobY}px)`;

    if (distance < 6) {
      this.touchVector = { x: 0, y: 0 };
      return;
    }
    this.touchVector = {
      x: Math.cos(angle) * (clampedDist / this.maxRadius),
      y: Math.sin(angle) * (clampedDist / this.maxRadius)
    };
  }

  resetJoystick() {
    this.pointerId = null;
    this.touchVector = { x: 0, y: 0 };
    if (this.joystickBase) {
      this.joystickBase.classList.add("hidden");
    }
    if (this.joystickKnob) {
      this.joystickKnob.style.transform = "translate(0px, 0px)";
    }
  }

  getMoveVector() {
    let x = 0;
    let y = 0;

    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) y -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) y += 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) x -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) x += 1;

    if (x !== 0 || y !== 0) {
      return normalizeVector(x, y);
    }

    return this.touchVector;
  }
}
