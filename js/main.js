import { CHARACTERS } from "./data/characters.js";
import { StorageManager } from "./core/StorageManager.js";
import { InputManager } from "./core/InputManager.js";
import { ScreenManager } from "./ui/ScreenManager.js";
import { Game } from "./core/Game.js";

const canvas = document.getElementById("game-canvas");
const storage = new StorageManager();
const screenManager = new ScreenManager();
const input = new InputManager(
  document.getElementById("joystick-zone"),
  document.getElementById("joystick-base"),
  document.getElementById("joystick-knob")
);

const game = new Game({ canvas, input, storage, screenManager });
let selectedCharacterId = CHARACTERS[0].id;

function renderCharacterCards() {
  const listEl = document.getElementById("character-list");
  listEl.innerHTML = "";

  CHARACTERS.forEach((character) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = `char-card ${character.id === selectedCharacterId ? "selected" : ""}`;
    card.innerHTML = `
      <h3>${character.name}</h3>
      <p class="char-role">${character.role}</p>
      <ul class="char-stats">
        <li>체력 ${character.stats.maxHp}</li>
        <li>공격력 ${character.stats.attack}</li>
        <li>공속 x${character.stats.attackSpeed}</li>
        <li>이속 ${character.stats.moveSpeed}</li>
        <li>방어 ${character.stats.defense}</li>
        <li>경험치 x${character.stats.xpGain}</li>
      </ul>
    `;
    card.addEventListener("click", () => {
      selectedCharacterId = character.id;
      renderCharacterCards();
    });
    listEl.appendChild(card);
  });
}

function updateMenuCurrency() {
  const menuCurrency = document.getElementById("menu-currency");
  if (menuCurrency) {
    menuCurrency.textContent = String(storage.getCurrency());
  }
}

document.getElementById("btn-to-character")?.addEventListener("click", () => {
  renderCharacterCards();
  screenManager.showScreen("character");
});

document.getElementById("btn-char-back")?.addEventListener("click", () => {
  updateMenuCurrency();
  screenManager.showScreen("menu");
});

document.getElementById("btn-start-run")?.addEventListener("click", () => {
  game.startRun(selectedCharacterId);
});

document.getElementById("btn-pause")?.addEventListener("click", () => {
  game.pause();
});

document.getElementById("btn-resume")?.addEventListener("click", () => {
  game.resume();
});

document.getElementById("btn-quit-run")?.addEventListener("click", () => {
  updateMenuCurrency();
  game.quitToMenu();
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Escape") {
    if (game.state === "playing") {
      game.pause();
    } else if (game.state === "paused") {
      game.resume();
    }
  }
});

updateMenuCurrency();
screenManager.showScreen("menu");
game.startLoop();
