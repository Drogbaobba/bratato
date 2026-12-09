import { ACHIEVEMENTS } from "../data/achievements.js";
import { PERMANENT_UPGRADES, getUpgradeCost } from "../data/upgrades.js";
import { formatTime } from "../utils/math.js";

export class MetaShopUI {
  constructor(storage) {
    this.storage = storage;
    this.currencyEl = document.getElementById("upgrades-currency");
    this.gridEl = document.getElementById("upgrades-grid");
    this.statsEl = document.getElementById("meta-stats-summary");
    this.achievementsEl = document.getElementById("meta-achievements-list");
  }

  render() {
    if (!this.gridEl) return;
    const currency = this.storage.getCurrency();
    if (this.currencyEl) {
      this.currencyEl.textContent = String(currency);
    }

    this.gridEl.innerHTML = "";
    PERMANENT_UPGRADES.forEach((def) => {
      const currentLv = this.storage.getUpgradeLevel(def.id);
      const isMax = currentLv >= def.maxLevel;
      const cost = getUpgradeCost(def, currentLv);
      const canAfford = !isMax && currency >= cost;

      const card = document.createElement("div");
      card.className = "upgrade-card";
      card.innerHTML = `
        <div class="upgrade-head">
          <span class="upgrade-title">${def.icon} ${def.name}</span>
          <span class="upgrade-lv">Lv.${currentLv} / ${def.maxLevel}</span>
        </div>
        <p class="upgrade-desc">${def.description}</p>
        <p class="upgrade-unit">${def.unitLabel}</p>
        <button class="btn ${canAfford ? "btn-primary" : "btn-ghost"} upgrade-buy-btn" type="button" ${canAfford ? "" : "disabled"}>
          ${isMax ? "최대 강화" : `강화 (${cost} 재화)`}
        </button>
      `;
      card.querySelector(".upgrade-buy-btn")?.addEventListener("click", () => {
        if (this.storage.buyUpgrade(def.id)) {
          this.render();
        }
      });
      this.gridEl.appendChild(card);
    });

    if (this.statsEl) {
      const s = this.storage.data.stats;
      this.statsEl.innerHTML = `
        <span>총 출격: <strong>${s.totalRuns}회</strong></span>
        <span>클리어: <strong>${s.totalClears || 0}회</strong></span>
        <span>누적 처치: <strong>${s.totalKills}</strong></span>
        <span>최고 생존: <strong>${formatTime(s.bestSurvivalTime)}</strong></span>
        <span>최고 처치: <strong>${s.bestKills}</strong></span>
      `;
    }

    if (this.achievementsEl) {
      const unlocked = new Set(this.storage.data.achievements || []);
      this.achievementsEl.innerHTML = ACHIEVEMENTS.map((ach) => {
        const done = unlocked.has(ach.id);
        return `<div class="ach-pill ${done ? "done" : ""}">
          <strong>${done ? "✓ " : ""}${ach.name}</strong>
          <span>${ach.description} (+${ach.reward} 재화)</span>
        </div>`;
      }).join("");
    }
  }
}
