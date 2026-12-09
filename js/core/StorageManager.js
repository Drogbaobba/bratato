import { CONFIG } from "../data/config.js";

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

      return {
        ...defaults,
        ...parsed,
        version: CONFIG.SAVE_VERSION,
        permanentUpgrades: {
          ...defaults.permanentUpgrades,
          ...(parsed.permanentUpgrades || {})
        },
        stats: {
          ...defaults.stats,
          ...(parsed.stats || {})
        },
        settings: {
          ...defaults.settings,
          ...(parsed.settings || {})
        }
      };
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
}
