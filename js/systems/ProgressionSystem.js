import { CONFIG } from "../data/config.js";
import { PASSIVES, getPassiveById } from "../data/passives.js";
import { WEAPONS, getWeaponById, getWeaponLevelStats } from "../data/weapons.js";
import { shuffleArray } from "../utils/random.js";

export class ProgressionSystem {
  getXpNeededForLevel(level) {
    return Math.round(10 + (level - 1) * 7 + Math.pow(Math.max(0, level - 1), 1.32) * 2.2);
  }

  generateLevelUpChoices(player) {
    const candidates = [];

    // 1. 보유 무기 강화 + 신규 무기
    const weaponSlotsFull = player.weapons.length >= CONFIG.MAX_WEAPONS;
    for (const weapon of WEAPONS) {
      const owned = player.getWeaponSlot(weapon.id);
      if (owned) {
        if (owned.level < weapon.maxLevel) {
          const nextLevel = owned.level + 1;
          const nextStats = getWeaponLevelStats(weapon.id, nextLevel);
          candidates.push({
            kind: "weapon",
            isNew: false,
            id: weapon.id,
            name: weapon.name,
            icon: weapon.icon,
            badge: `무기 Lv.${owned.level} → ${nextLevel}`,
            description: nextStats?.note || weapon.description
          });
        }
      } else if (!weaponSlotsFull) {
        candidates.push({
          kind: "weapon",
          isNew: true,
          id: weapon.id,
          name: weapon.name,
          icon: weapon.icon,
          badge: "신규 무기",
          description: `${weapon.targetingLabel} · ${weapon.description}`
        });
      }
    }

    // 2. 보유 패시브 강화 + 신규 패시브
    const passiveSlotsFull = player.passives.length >= CONFIG.MAX_PASSIVES;
    for (const passive of PASSIVES) {
      const owned = player.getPassiveSlot(passive.id);
      if (owned) {
        if (owned.level < passive.maxLevel) {
          const nextLevel = owned.level + 1;
          candidates.push({
            kind: "passive",
            isNew: false,
            id: passive.id,
            name: passive.name,
            icon: passive.icon,
            badge: `패시브 Lv.${owned.level} → ${nextLevel}`,
            description: passive.description
          });
        }
      } else if (!passiveSlotsFull) {
        candidates.push({
          kind: "passive",
          isNew: true,
          id: passive.id,
          name: passive.name,
          icon: passive.icon,
          badge: "신규 패시브",
          description: passive.description
        });
      }
    }

    const picked = shuffleArray(candidates).slice(0, 3);

    // 모든 무기·패시브가 가득 차 선택지가 3개 미만일 때 안전한 대체 보상
    if (picked.length === 0) {
      return [
        {
          kind: "fallback_heal",
          id: "fallback_heal",
          name: "긴급 수혈",
          icon: "❤️",
          badge: "보너스",
          description: "체력을 즉시 40 회복합니다."
        },
        {
          kind: "fallback_currency",
          id: "fallback_currency",
          name: "고철 회수",
          icon: "🪙",
          badge: "보너스",
          description: "영구 재화 +25를 즉시 획득합니다."
        }
      ];
    }

    return picked;
  }

  applyChoice(choice, run, storage) {
    const player = run.player;
    if (choice.kind === "weapon") {
      player.addOrUpgradeWeapon(choice.id);
      const def = getWeaponById(choice.id);
      if (def) storage.recordDiscovery("weapon", def.id);
      return;
    }

    if (choice.kind === "passive") {
      player.addOrUpgradePassive(choice.id);
      const def = getPassiveById(choice.id);
      if (def) storage.recordDiscovery("passive", def.id);
      return;
    }

    if (choice.kind === "fallback_heal") {
      player.heal(40);
      return;
    }

    if (choice.kind === "fallback_currency") {
      run.earnedCurrency += 25;
    }
  }
}
