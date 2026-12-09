export class ScreenManager {
  constructor() {
    this.screens = {
      menu: document.getElementById("screen-menu"),
      character: document.getElementById("screen-character"),
      upgrades: document.getElementById("screen-upgrades"),
      levelup: document.getElementById("screen-levelup"),
      pause: document.getElementById("screen-pause"),
      result: document.getElementById("screen-result")
    };
    this.hud = document.getElementById("hud");
  }

  showScreen(name) {
    Object.values(this.screens).forEach((el) => el?.classList.remove("active"));

    if (name === "playing") {
      this.hud.classList.remove("hidden");
      this.hud.setAttribute("aria-hidden", "false");
      return;
    }

    if (name === "pause" || name === "levelup" || name === "result") {
      this.hud.classList.remove("hidden");
      this.hud.setAttribute("aria-hidden", "true");
      this.screens[name]?.classList.add("active");
      return;
    }

    this.hud.classList.add("hidden");
    this.hud.setAttribute("aria-hidden", "true");
    this.screens[name]?.classList.add("active");
  }
}
