import { ACHIEVEMENTS } from "../data/achievements.js";
import { getCharacterById } from "../data/characters.js";
import { CONFIG } from "../data/config.js";
import { PERMANENT_UPGRADES, getUpgradeCost, getUpgradeDef, getUpgradeTotalSpent } from "../data/upgrades.js";

function createDefaultSave() {
  return {
    version: CONFIG.SAVE_VERSION,
    currency: 0,
    unlockedCharacters: ["unemployed"],
    unlockedWeapons: ["crowbar"],
    unlockedPassives: [],
    permanentUpgrades: {
      maxHp: 0,
      attack: 0,
      moveSpeed: 0,
      defense: 0,
      xpGain: 0,
      pickupRange: 0
    },
    achievements: [],
    stats: {
      totalRuns: 0,
      totalClears: 0,
      totalKills: 0,
      bestSurvivalTime: 0,
      bestKills: 0
    },
    characterRecords: {},
    settings: {
      soundEnabled: true
    }
  };
}

export class StorageManager {
  constructor() {
    this.data = this.load();
  }

  load() {
    const defaults = createDefaultSave();
    try {
      const raw = window.localStorage.getItem(CONFIG.STORAGE_KEY);
      if (!raw) {
        return defaults;
      }

      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        return defaults;
      }

      const merged = {
        ...defaults,
        ...parsed,
        version: CONFIG.SAVE_VERSION,
        currency: typeof parsed.currency === "number" && parsed.currency >= 0 ? Math.floor(parsed.currency) : 0,
        unlockedCharacters: Array.isArray(parsed.unlockedCharacters) ? parsed.unlockedCharacters : defaults.unlockedCharacters,
        unlockedWeapons: Array.isArray(parsed.unlockedWeapons) ? parsed.unlockedWeapons : defaults.unlockedWeapons,
        unlockedPassives: Array.isArray(parsed.unlockedPassives) ? parsed.unlockedPassives : defaults.unlockedPassives,
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements : defaults.achievements,
        permanentUpgrades: {
          ...defaults.permanentUpgrades,
          ...(parsed.permanentUpgrades || {})
        },
        stats: {
          ...defaults.stats,
          ...(parsed.stats || {})
        },
        characterRecords: parsed.characterRecords && typeof parsed.characterRecords === "object" ? parsed.characterRecords : {},
        settings: {
          ...defaults.settings,
          ...(parsed.settings || {})
        }
      };

      if (!merged.unlockedCharacters.includes("unemployed")) {
        merged.unlockedCharacters.push("unemployed");
      }
      return merged;
    } catch {
      return defaults;
    }
  }

  save() {
    try {
      window.localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }

  getCurrency() {
    return this.data.currency;
  }

  isCharacterUnlocked(id) {
    return this.data.unlockedCharacters.includes(id);
  }

  unlockCharacter(id) {
    const def = getCharacterById(id);
    if (!def || def.id !== id) return false;
    if (this.isCharacterUnlocked(id)) return true;
    if (this.data.currency < def.unlockCost) return false;

    this.data.currency -= def.unlockCost;
    this.data.unlockedCharacters.push(id);
    this.recordDiscovery("weapon", def.startingWeaponId);
    this.save();
    return true;
  }

  getUpgradeLevel(id) {
    return Math.max(0, Number(this.data.permanentUpgrades[id] || 0));
  }

  getPermanentBonuses() {
    const bonuses = {
      maxHpFlat: 0,
      attackPct: 0,
      moveSpeedPct: 0,
      defenseFlat: 0,
      xpGainPct: 0,
      pickupRangePct: 0
    };
    for (const def of PERMANENT_UPGRADES) {
      const lv = this.getUpgradeLevel(def.id);
      bonuses[def.bonusKey] += def.perLevel * lv;
    }
    return bonuses;
  }

  buyUpgrade(id) {
    const def = getUpgradeDef(id);
    if (!def) return false;
    const lv = this.getUpgradeLevel(id);
    if (lv >= def.maxLevel) return false;

    const cost = getUpgradeCost(def, lv);
    if (this.data.currency < cost) return false;

    this.data.currency -= cost;
    this.data.permanentUpgrades[id] = lv + 1;
    this.save();
    return true;
  }

  resetUpgrades() {
    let refund = 0;
    for (const def of PERMANENT_UPGRADES) {
      const lv = this.getUpgradeLevel(def.id);
      refund += getUpgradeTotalSpent(def, lv);
      this.data.permanentUpgrades[def.id] = 0;
    }
    this.data.currency += refund;
    this.save();
    return refund;
  }

  recordDiscovery(kind, id) {
    const key = kind === "weapon" ? "unlockedWeapons" : "unlockedPassives";
    if (!Array.isArray(this.data[key])) {
      this.data[key] = [];
    }
    if (!this.data[key].includes(id)) {
      this.data[key].push(id);
      this.save();
    }
  }

  recordRunResult({ characterId, elapsed, kills, earnedCurrency, cleared }) {
    this.data.currency += earnedCurrency;
    this.data.stats.totalRuns += 1;
    this.data.stats.totalKills += kills;
    if (cleared) {
      this.data.stats.totalClears = (this.data.stats.totalClears || 0) + 1;
    }
    if (elapsed > this.data.stats.bestSurvivalTime) {
      this.data.stats.bestSurvivalTime = Math.floor(elapsed);
    }
    if (kills > this.data.stats.bestKills) {
      this.data.stats.bestKills = kills;
    }

    const prevRecord = this.data.characterRecords[characterId] || {
      runs: 0,
      clears: 0,
      bestTime: 0,
      bestKills: 0
    };
    this.data.characterRecords[characterId] = {
      runs: prevRecord.runs + 1,
      clears: prevRecord.clears + (cleared ? 1 : 0),
      bestTime: Math.max(prevRecord.bestTime, Math.floor(elapsed)),
      bestKills: Math.max(prevRecord.bestKills, kills)
    };

    // 업적 달성 확인 및 보상 지급
    const newlyUnlocked = [];
    for (const ach of ACHIEVEMENTS) {
      if (!this.data.achievements.includes(ach.id) && ach.check(this.data.stats)) {
        this.data.achievements.push(ach.id);
        this.data.currency += ach.reward;
        newlyUnlocked.push(ach);
      }
    }

    this.save();
    return newlyUnlocked;
  }

  toggleSound() {
    this.data.settings.soundEnabled = !this.data.settings.soundEnabled;
    this.save();
    return this.data.settings.soundEnabled;
  }
}
