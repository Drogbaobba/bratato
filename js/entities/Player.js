import { CONFIG } from "../data/config.js";
import { getPassiveById } from "../data/passives.js";
import { getWeaponById } from "../data/weapons.js";
import { clamp } from "../utils/math.js";

export class Player {
  constructor(characterDef, permanentBonuses) {
    this.character = characterDef;
    this.permanentBonuses = permanentBonuses;

    this.x = CONFIG.WORLD_WIDTH / 2;
    this.y = CONFIG.WORLD_HEIGHT / 2;
    this.radius = 22;
    this.facingX = 1;
    this.walkCycle = 0;
    this.invulnTimer = 0;
    this.flashTimer = 0;
    this.specialTimer = characterDef.specialAbility ? characterDef.specialAbility.cooldown * 0.5 : 10;

    // 보유 무기(최대 6개) / 보유 패시브(최대 6개)
    this.weapons = [];
    this.passives = [];

    if (characterDef.startingWeaponId) {
      this.addOrUpgradeWeapon(characterDef.startingWeaponId);
    }

    const baseStats = this.computeStats();
    this.hp = baseStats.maxHp;
    this.maxHp = baseStats.maxHp;
  }

  computeStats() {
    const base = this.character.stats;
    const perm = this.permanentBonuses;

    let maxHpFlat = perm.maxHpFlat || 0;
    let attackPct = perm.attackPct || 0;
    let attackSpeedPct = 0;
    let moveSpeedPct = perm.moveSpeedPct || 0;
    let defenseFlat = perm.defenseFlat || 0;
    let xpGainPct = perm.xpGainPct || 0;
    let pickupRangePct = perm.pickupRangePct || 0;
    let hpRegen = 0;

    // 캐릭터 고유 패시브(예: 백수 근성 - 체력 40% 이하일 때 방어/이동 보너스 등 확장 가능)
    if (this.character.id === "unemployed" && this.hp && this.maxHp && this.hp / this.maxHp <= 0.4) {
      moveSpeedPct += 0.12;
      defenseFlat += 2;
    }

    for (const item of this.passives) {
      const def = getPassiveById(item.id);
      if (!def) continue;
      const bonus = def.perLevel * item.level;
      if (def.statKey === "maxHpFlat") maxHpFlat += bonus;
      if (def.statKey === "attackPct") attackPct += bonus;
      if (def.statKey === "attackSpeedPct") attackSpeedPct += bonus;
      if (def.statKey === "moveSpeedPct") moveSpeedPct += bonus;
      if (def.statKey === "defenseFlat") defenseFlat += bonus;
      if (def.statKey === "xpGainPct") xpGainPct += bonus;
      if (def.statKey === "pickupRangePct") pickupRangePct += bonus;
      if (def.statKey === "hpRegen") hpRegen += bonus;
    }

    return {
      maxHp: Math.round(base.maxHp + maxHpFlat),
      attackMultiplier: (base.attack / 10) * (1 + attackPct),
      attackSpeed: base.attackSpeed * (1 + attackSpeedPct),
      moveSpeed: base.moveSpeed * (1 + moveSpeedPct),
      defense: base.defense + defenseFlat,
      xpGain: base.xpGain * (1 + xpGainPct),
      pickupRange: CONFIG.BASE_PICKUP_RANGE * (1 + pickupRangePct),
      hpRegen
    };
  }

  refreshMaxHp(healDifference = true) {
    const prevMax = this.maxHp;
    const stats = this.computeStats();
    this.maxHp = stats.maxHp;
    if (healDifference && this.maxHp > prevMax) {
      this.hp = Math.min(this.maxHp, this.hp + (this.maxHp - prevMax));
    } else {
      this.hp = Math.min(this.maxHp, this.hp);
    }
  }

  getWeaponSlot(weaponId) {
    return this.weapons.find((w) => w.id === weaponId) || null;
  }

  getPassiveSlot(passiveId) {
    return this.passives.find((p) => p.id === passiveId) || null;
  }

  addOrUpgradeWeapon(weaponId) {
    const def = getWeaponById(weaponId);
    if (!def) return false;

    const existing = this.getWeaponSlot(weaponId);
    if (existing) {
      if (existing.level >= def.maxLevel) return false;
      existing.level += 1;
      return true;
    }

    if (this.weapons.length >= CONFIG.MAX_WEAPONS) {
      return false;
    }

    this.weapons.push({
      id: weaponId,
      level: 1,
      cooldownTimer: 0.15,
      orbitAngle: 0
    });
    return true;
  }

  addOrUpgradePassive(passiveId) {
    const def = getPassiveById(passiveId);
    if (!def) return false;

    const existing = this.getPassiveSlot(passiveId);
    if (existing) {
      if (existing.level >= def.maxLevel) return false;
      existing.level += 1;
      this.refreshMaxHp(true);
      return true;
    }

    if (this.passives.length >= CONFIG.MAX_PASSIVES) {
      return false;
    }

    this.passives.push({
      id: passiveId,
      level: 1
    });
    this.refreshMaxHp(true);
    return true;
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  takeDamage(rawDamage) {
    if (this.invulnTimer > 0) {
      return 0;
    }
    const stats = this.computeStats();
    const mitigated = Math.max(1, Math.round(rawDamage - stats.defense));
    this.hp = Math.max(0, this.hp - mitigated);
    this.invulnTimer = 0.42;
    this.flashTimer = 0.16;
    return mitigated;
  }

  update(dt, moveVector) {
    const stats = this.computeStats();
    this.maxHp = stats.maxHp;

    if (stats.hpRegen > 0 && this.hp > 0 && this.hp < this.maxHp) {
      this.heal(stats.hpRegen * dt);
    }

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);

    if (moveVector.x !== 0 || moveVector.y !== 0) {
      this.x = clamp(
        this.x + moveVector.x * stats.moveSpeed * dt,
        this.radius,
        CONFIG.WORLD_WIDTH - this.radius
      );
      this.y = clamp(
        this.y + moveVector.y * stats.moveSpeed * dt,
        this.radius,
        CONFIG.WORLD_HEIGHT - this.radius
      );
      if (Math.abs(moveVector.x) > 0.05) {
        this.facingX = moveVector.x >= 0 ? 1 : -1;
      }
      this.walkCycle += dt * 12;
    } else {
      this.walkCycle = 0;
    }
  }
}
