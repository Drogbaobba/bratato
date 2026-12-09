import { CONFIG } from "../data/config.js";
import { PASSIVES, getPassiveById } from "../data/passives.js";
import { WEAPONS, getWeaponById } from "../data/weapons.js";
import { FloatingText } from "../entities/Effect.js";
import { Pickup } from "../entities/Pickup.js";

export class DropSystem {
  spawnEnemyDrops(enemy, pickups, unlockedWeapons = []) {
    const def = enemy.def;

    // 경험치 젬
    pickups.push(
      new Pickup({
        x: enemy.x + (Math.random() - 0.5) * 12,
        y: enemy.y + (Math.random() - 0.5) * 12,
        kind: "xp",
        value: def.xpValue
      })
    );

    // 영구 재화 드롭
    if (Math.random() < (def.currencyChance || 0.2)) {
      pickups.push(
        new Pickup({
          x: enemy.x + (Math.random() - 0.5) * 18,
          y: enemy.y + (Math.random() - 0.5) * 18,
          kind: "currency",
          value: def.currencyAmount || 1
        })
      );
    }

    // 중간 보스 특별 보상
    if (enemy.category === "miniboss") {
      pickups.push(
        new Pickup({
          x: enemy.x,
          y: enemy.y,
          kind: "boss_chest",
          value: 25
        })
      );
      return;
    }

    // 일반/특수 적 처치 시 낮은 확률로 무기/패시브/회복 드롭
    const roll = Math.random();
    if (roll < 0.014) {
      const pool = unlockedWeapons.length > 0 ? unlockedWeapons : WEAPONS.map((w) => w.id);
      const itemId = pool[Math.floor(Math.random() * pool.length)];
      pickups.push(new Pickup({ x: enemy.x, y: enemy.y, kind: "weapon_drop", itemId }));
    } else if (roll < 0.028) {
      const item = PASSIVES[Math.floor(Math.random() * PASSIVES.length)];
      pickups.push(new Pickup({ x: enemy.x, y: enemy.y, kind: "passive_drop", itemId: item.id }));
    } else if (roll < 0.048) {
      pickups.push(new Pickup({ x: enemy.x, y: enemy.y, kind: "heal", value: 20 }));
    }
  }

  collectPickup(pickup, run, storage, effects, onLevelProgress, onSfx) {
    const player = run.player;
    const stats = player.computeStats();

    if (pickup.kind === "xp") {
      const gained = Math.max(1, Math.round(pickup.value * stats.xpGain));
      run.xp += gained;
      if (onSfx) onSfx("xp");
      onLevelProgress();
      return;
    }

    if (pickup.kind === "currency") {
      run.earnedCurrency += pickup.value;
      effects.push(
        new FloatingText({
          x: player.x,
          y: player.y - 28,
          text: `+${pickup.value} 재화`,
          color: "#ffbe3b",
          size: 14
        })
      );
      if (onSfx) onSfx("coin");
      return;
    }

    if (pickup.kind === "heal") {
      player.heal(pickup.value);
      effects.push(
        new FloatingText({
          x: player.x,
          y: player.y - 28,
          text: `+${pickup.value} HP`,
          color: "#34d399",
          size: 15
        })
      );
      if (onSfx) onSfx("pickup");
      return;
    }

    if (pickup.kind === "weapon_drop") {
      const def = getWeaponById(pickup.itemId);
      const added = player.addOrUpgradeWeapon(pickup.itemId);
      if (added && def) {
        storage.recordDiscovery("weapon", def.id);
        effects.push(
          new FloatingText({
            x: player.x,
            y: player.y - 34,
            text: `${def.name} 획득!`,
            color: "#38bdf8",
            size: 16
          })
        );
      } else {
        // 슬롯/만렙 초과 시 대체 보상
        run.earnedCurrency += 5;
        effects.push(
          new FloatingText({
            x: player.x,
            y: player.y - 34,
            text: "장비 분해 +5 재화",
            color: "#ffbe3b",
            size: 15
          })
        );
      }
      if (onSfx) onSfx("pickup");
      return;
    }

    if (pickup.kind === "passive_drop") {
      const def = getPassiveById(pickup.itemId);
      const added = player.addOrUpgradePassive(pickup.itemId);
      if (added && def) {
        storage.recordDiscovery("passive", def.id);
        effects.push(
          new FloatingText({
            x: player.x,
            y: player.y - 34,
            text: `${def.name} 획득!`,
            color: "#a78bfa",
            size: 16
          })
        );
      } else {
        player.heal(15);
        effects.push(
          new FloatingText({
            x: player.x,
            y: player.y - 34,
            text: "보조 보급 +15 HP",
            color: "#34d399",
            size: 15
          })
        );
      }
      if (onSfx) onSfx("pickup");
      return;
    }

    if (pickup.kind === "boss_chest") {
      run.earnedCurrency += pickup.value;
      player.heal(Math.round(player.maxHp * 0.35));

      // 보유 중인 무기/패시브 중 미완성 항목 1개 즉시 강화, 또는 빈 슬롯 무기 지급
      const upgradableWeapon = player.weapons.find((w) => {
        const def = getWeaponById(w.id);
        return def && w.level < def.maxLevel;
      });

      let bonusLabel = `보스 보급! +${pickup.value} 재화`;
      if (upgradableWeapon) {
        player.addOrUpgradeWeapon(upgradableWeapon.id);
        const def = getWeaponById(upgradableWeapon.id);
        bonusLabel = `보스 상자: ${def.name} 강화! +${pickup.value} 재화`;
      } else if (player.weapons.length < CONFIG.MAX_WEAPONS) {
        const unowned = WEAPONS.find((w) => !player.getWeaponSlot(w.id));
        if (unowned) {
          player.addOrUpgradeWeapon(unowned.id);
          storage.recordDiscovery("weapon", unowned.id);
          bonusLabel = `보스 상자: ${unowned.name} 획득!`;
        }
      }

      effects.push(
        new FloatingText({
          x: player.x,
          y: player.y - 38,
          text: bonusLabel,
          color: "#fbbf24",
          size: 17
        })
      );
      if (onSfx) onSfx("levelup");
    }
  }
}
