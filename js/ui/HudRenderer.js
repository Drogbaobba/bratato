import { CONFIG } from "../data/config.js";
import { getPassiveById } from "../data/passives.js";
import { getWeaponById } from "../data/weapons.js";
import { clamp, formatTime } from "../utils/math.js";

export class HudRenderer {
  constructor() {
    this.refs = {
      hpFill: document.getElementById("hud-hp-fill"),
      hpText: document.getElementById("hud-hp-text"),
      xpFill: document.getElementById("hud-xp-fill"),
      level: document.getElementById("hud-level"),
      timer: document.getElementById("hud-timer"),
      kills: document.getElementById("hud-kills"),
      currency: document.getElementById("hud-currency"),
      weaponsList: document.getElementById("hud-weapons"),
      passivesList: document.getElementById("hud-passives"),
      bossBarWrap: document.getElementById("hud-boss-bar"),
      bossName: document.getElementById("hud-boss-name"),
      bossFill: document.getElementById("hud-boss-fill"),
      banner: document.getElementById("hud-banner")
    };
    this.bannerTimer = 0;
  }

  showBanner(message, type = "wave") {
    if (!this.refs.banner) return;
    this.refs.banner.textContent = message;
    this.refs.banner.className = `hud-banner ${type === "boss" ? "banner-boss" : "banner-wave"}`;
    this.bannerTimer = 3.2;
  }

  tickBanner(dt) {
    if (!this.refs.banner || this.bannerTimer <= 0) return;
    this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    if (this.bannerTimer === 0) {
      this.refs.banner.className = "hud-banner hidden";
    }
  }

  update(run, totalSavedCurrency, enemies) {
    if (!run) return;
    const { player, elapsed, kills, level, xp, xpToNext, earnedCurrency } = run;

    const hpPercent = clamp((player.hp / player.maxHp) * 100, 0, 100);
    const xpPercent = clamp((xp / xpToNext) * 100, 0, 100);

    this.refs.hpFill.style.width = `${hpPercent}%`;
    this.refs.hpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
    this.refs.xpFill.style.width = `${xpPercent}%`;
    this.refs.level.textContent = `LV ${level}`;
    this.refs.timer.textContent = formatTime(elapsed);
    this.refs.kills.textContent = String(kills);
    this.refs.currency.textContent = String(totalSavedCurrency + earnedCurrency);

    this.renderSlots(this.refs.weaponsList, player.weapons, CONFIG.MAX_WEAPONS, getWeaponById);
    this.renderSlots(this.refs.passivesList, player.passives, CONFIG.MAX_PASSIVES, getPassiveById);

    const activeBoss = enemies.find((e) => !e.dead && (e.category === "boss" || e.category === "miniboss"));
    if (activeBoss && this.refs.bossBarWrap) {
      this.refs.bossBarWrap.classList.remove("hidden");
      this.refs.bossName.textContent = activeBoss.name;
      this.refs.bossFill.style.width = `${clamp((activeBoss.hp / activeBoss.maxHp) * 100, 0, 100)}%`;
    } else if (this.refs.bossBarWrap) {
      this.refs.bossBarWrap.classList.add("hidden");
    }
  }

  renderSlots(container, items, maxCount, resolver) {
    if (!container) return;
    const parts = [];
    for (let i = 0; i < maxCount; i += 1) {
      const slot = items[i];
      if (slot) {
        const def = resolver(slot.id);
        parts.push(
          `<div class="slot-chip filled" title="${def ? def.name : slot.id}">
            <span>${def ? def.icon : "?"}</span>
            <small>Lv${slot.level}</small>
          </div>`
        );
      } else {
        parts.push(`<div class="slot-chip empty"></div>`);
      }
    }
    container.innerHTML = parts.join("");
  }
}
