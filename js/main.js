import { CHARACTERS } from "./data/characters.js";
import { getWeaponById } from "./data/weapons.js";
import { InputManager } from "./core/InputManager.js";
import { SoundManager } from "./core/SoundManager.js";
import { StorageManager } from "./core/StorageManager.js";
import { Game } from "./core/Game.js";
import { MetaShopUI } from "./ui/MetaShopUI.js";
import { ScreenManager } from "./ui/ScreenManager.js";
import { formatTime } from "./utils/math.js";

const canvas = document.getElementById("game-canvas");
const storage = new StorageManager();
const sound = new SoundManager(storage);
const screenManager = new ScreenManager();
const metaShopUI = new MetaShopUI(storage);
const input = new InputManager(
  document.getElementById("joystick-zone"),
  document.getElementById("joystick-base"),
  document.getElementById("joystick-knob")
);

let selectedCharacterId = CHARACTERS[0].id;

function refreshCurrencyDisplays() {
  const currency = String(storage.getCurrency());
  const menuCurrency = document.getElementById("menu-currency");
  const charCurrency = document.querySelector("#char-currency-label strong");
  if (menuCurrency) menuCurrency.textContent = currency;
  if (charCurrency) charCurrency.textContent = currency;
}

function updateSoundButtons() {
  const label = storage.data.settings.soundEnabled ? "효과음: 켜짐" : "효과음: 꺼짐";
  const menuBtn = document.getElementById("btn-toggle-sound-menu");
  const pauseBtn = document.getElementById("btn-toggle-sound-pause");
  if (menuBtn) menuBtn.textContent = label;
  if (pauseBtn) pauseBtn.textContent = label;
}

function renderCharacterCards() {
  const listEl = document.getElementById("character-list");
  listEl.innerHTML = "";
  refreshCurrencyDisplays();

  CHARACTERS.forEach((character) => {
    const unlocked = storage.isCharacterUnlocked(character.id);
    const startWeapon = getWeaponById(character.startingWeaponId);
    const record = storage.data.characterRecords?.[character.id];

    const card = document.createElement("div");
    card.className = `char-card ${unlocked ? "" : "locked"} ${character.id === selectedCharacterId ? "selected" : ""}`;
    card.innerHTML = `
      <h3>${character.name}</h3>
      <p class="char-role">${character.role} · 기본 무기: ${startWeapon ? startWeapon.name : "-"}</p>
      <p class="char-desc">${character.description}</p>
      <p class="char-trait">고유 패시브: ${character.passiveTrait.name} — ${character.passiveTrait.description}</p>
      <ul class="char-stats">
        <li>체력 ${character.stats.maxHp}</li>
        <li>공격력 ${character.stats.attack}</li>
        <li>공속 x${character.stats.attackSpeed}</li>
        <li>이속 ${character.stats.moveSpeed}</li>
        <li>방어 ${character.stats.defense}</li>
        <li>경험치 x${character.stats.xpGain}</li>
      </ul>
      ${record ? `<p class="char-record">최고 ${formatTime(record.bestTime)} · ${record.bestKills}처치 (${record.clears}클리어)</p>` : ""}
      ${
        unlocked
          ? ""
          : `<button class="btn btn-primary btn-sm char-unlock-btn" type="button" ${
              storage.getCurrency() >= character.unlockCost ? "" : "disabled"
            }>해금하기 (${character.unlockCost} 재화)</button>`
      }
    `;

    if (unlocked) {
      card.addEventListener("click", () => {
        selectedCharacterId = character.id;
        renderCharacterCards();
      });
    } else {
      card.querySelector(".char-unlock-btn")?.addEventListener("click", (event) => {
        event.stopPropagation();
        if (storage.unlockCharacter(character.id)) {
          selectedCharacterId = character.id;
          renderCharacterCards();
        }
      });
    }

    listEl.appendChild(card);
  });

  const startBtn = document.getElementById("btn-start-run");
  if (startBtn) {
    startBtn.disabled = !storage.isCharacterUnlocked(selectedCharacterId);
  }
}

const game = new Game({
  canvas,
  input,
  storage,
  screenManager,
  sound,
  onRunFinished: () => {
    refreshCurrencyDisplays();
  }
});

document.getElementById("btn-to-character")?.addEventListener("click", () => {
  if (!storage.isCharacterUnlocked(selectedCharacterId)) {
    selectedCharacterId = CHARACTERS[0].id;
  }
  renderCharacterCards();
  screenManager.showScreen("character");
});

document.getElementById("btn-char-back")?.addEventListener("click", () => {
  refreshCurrencyDisplays();
  screenManager.showScreen("menu");
});

document.getElementById("btn-to-upgrades")?.addEventListener("click", () => {
  metaShopUI.render();
  screenManager.showScreen("upgrades");
});

document.getElementById("btn-upgrades-back")?.addEventListener("click", () => {
  refreshCurrencyDisplays();
  screenManager.showScreen("menu");
});

document.getElementById("btn-reset-upgrades")?.addEventListener("click", () => {
  storage.resetUpgrades();
  metaShopUI.render();
  refreshCurrencyDisplays();
});

document.getElementById("btn-toggle-sound-menu")?.addEventListener("click", () => {
  storage.toggleSound();
  updateSoundButtons();
});

document.getElementById("btn-toggle-sound-pause")?.addEventListener("click", () => {
  storage.toggleSound();
  updateSoundButtons();
});

document.getElementById("btn-start-run")?.addEventListener("click", () => {
  if (storage.isCharacterUnlocked(selectedCharacterId)) {
    game.startRun(selectedCharacterId);
  }
});

document.getElementById("btn-pause")?.addEventListener("click", () => {
  game.pause();
});

document.getElementById("btn-resume")?.addEventListener("click", () => {
  game.resume();
});

document.getElementById("btn-quit-run")?.addEventListener("click", () => {
  refreshCurrencyDisplays();
  game.quitToMenu();
});

document.getElementById("btn-result-retry")?.addEventListener("click", () => {
  game.startRun(selectedCharacterId);
});

document.getElementById("btn-result-upgrades")?.addEventListener("click", () => {
  metaShopUI.render();
  screenManager.showScreen("upgrades");
});

document.getElementById("btn-result-menu")?.addEventListener("click", () => {
  refreshCurrencyDisplays();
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

refreshCurrencyDisplays();
updateSoundButtons();
screenManager.showScreen("menu");
game.startLoop();
