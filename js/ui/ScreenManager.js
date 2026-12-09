export class ScreenManager {
  constructor() {
    this.screens = {
      menu: document.getElementById("screen-menu"),
      character: document.getElementById("screen-character"),
      levelup: document.getElementById("screen-levelup"),
      pause: document.getElementById("screen-pause")
    };
    this.hud = document.getElementById("hud");
  }

  showScreen(name) {
    Object.values(this.screens).forEach((el) => el?.classList.remove("active"));

    if (name === "playing") {
      this.hud.classList.remove("hidden");
      return;
    }

    if (name === "pause" || name === "levelup") {
      this.hud.classList.remove("hidden");
      this.screens[name]?.classList.add("active");
      return;
    }

    this.hud.classList.add("hidden");
    this.screens[name]?.classList.add("active");
  }
}
