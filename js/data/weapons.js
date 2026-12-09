export const WEAPONS = [
  {
    id: "crowbar",
    name: "쇠지렛대",
    shortName: "지렛대",
    icon: "🔧",
    color: "#f59e0b",
    type: "melee_arc",
    targeting: "nearest",
    targetingLabel: "가장 가까운 적",
    description: "가장 가까운 적 방향으로 묵직한 호를 그리며 휘둘러 적을 밀쳐냅니다.",
    maxLevel: 5,
    base: {
      damage: 22,
      cooldown: 1.05,
      range: 125,
      arcAngle: Math.PI * 0.85,
      knockback: 220
    },
    levelBonuses: [
      { damage: 0, cooldownScale: 1, range: 0, note: "기본 타격" },
      { damage: 8, cooldownScale: 0.94, range: 12, note: "피해 +8, 범위 +12" },
      { damage: 10, cooldownScale: 0.9, range: 15, note: "피해 +10, 공격 속도 증가" },
      { damage: 14, cooldownScale: 0.86, range: 18, note: "피해 +14, 넉백 강화" },
      { damage: 20, cooldownScale: 0.8, range: 25, note: "최대 강화: 광범위 강타" }
    ]
  },
  {
    id: "pistol",
    name: "녹슨 권총",
    shortName: "권총",
    icon: "🔫",
    color: "#38bdf8",
    type: "projectile",
    targeting: "nearest",
    targetingLabel: "가장 가까운 적",
    description: "가장 가까운 적을 조준해 빠른 탄환을 발사합니다.",
    maxLevel: 5,
    base: {
      damage: 16,
      cooldown: 0.78,
      range: 460,
      projectileSpeed: 640,
      projectileCount: 1,
      pierce: 1,
      knockback: 75
    },
    levelBonuses: [
      { damage: 0, cooldownScale: 1, extraCount: 0, pierce: 0, note: "기본 사격" },
      { damage: 5, cooldownScale: 0.93, extraCount: 0, pierce: 0, note: "피해 +5, 연사력 증가" },
      { damage: 6, cooldownScale: 0.9, extraCount: 1, pierce: 0, note: "탄환 +1발" },
      { damage: 8, cooldownScale: 0.85, extraCount: 1, pierce: 1, note: "관통 +1" },
      { damage: 12, cooldownScale: 0.78, extraCount: 2, pierce: 1, note: "최대 강화: 3연발 관통" }
    ]
  },
  {
    id: "pipe_wrench",
    name: "무거운 렌치",
    shortName: "렌치",
    icon: "🛠️",
    color: "#a78bfa",
    type: "piercing_throw",
    targeting: "random",
    targetingLabel: "무작위 적",
    description: "무작위 적을 향해 회전하는 관통 렌치를 던집니다.",
    maxLevel: 5,
    base: {
      damage: 28,
      cooldown: 1.55,
      range: 420,
      projectileSpeed: 430,
      projectileCount: 1,
      pierce: 4,
      knockback: 140
    },
    levelBonuses: [
      { damage: 0, cooldownScale: 1, extraCount: 0, pierce: 0, note: "기본 투척" },
      { damage: 10, cooldownScale: 0.94, extraCount: 0, pierce: 1, note: "피해 +10, 관통 +1" },
      { damage: 12, cooldownScale: 0.9, extraCount: 1, pierce: 1, note: "투척 수 +1" },
      { damage: 16, cooldownScale: 0.85, extraCount: 1, pierce: 2, note: "피해 +16, 관통 +2" },
      { damage: 22, cooldownScale: 0.8, extraCount: 2, pierce: 3, note: "최대 강화: 다중 관통 투척" }
    ]
  },
  {
    id: "molotov",
    name: "화염병",
    shortName: "화염병",
    icon: "🍾",
    color: "#fb7185",
    type: "ground_zone",
    targeting: "random_cluster",
    targetingLabel: "사거리 내 무작위 적 위치",
    description: "적의 위치에 화염병을 던져 지속 피해를 입히는 불타는 장판을 만듭니다.",
    maxLevel: 5,
    base: {
      damage: 11,
      cooldown: 2.35,
      range: 360,
      zoneRadius: 72,
      zoneDuration: 3.0,
      tickInterval: 0.45,
      projectileCount: 1
    },
    levelBonuses: [
      { damage: 0, cooldownScale: 1, zoneRadius: 0, extraCount: 0, note: "기본 화염" },
      { damage: 4, cooldownScale: 0.94, zoneRadius: 12, extraCount: 0, note: "지속 피해 +4, 범위 +12" },
      { damage: 5, cooldownScale: 0.9, zoneRadius: 16, extraCount: 1, note: "투척 수 +1" },
      { damage: 7, cooldownScale: 0.86, zoneRadius: 22, extraCount: 1, note: "지속 피해 +7, 범위 +22" },
      { damage: 10, cooldownScale: 0.8, zoneRadius: 30, extraCount: 2, note: "최대 강화: 대형 화염 지대" }
    ]
  },
  {
    id: "taser_coil",
    name: "충격 코일",
    shortName: "코일",
    icon: "⚡",
    color: "#22d3ee",
    type: "aura_pulse",
    targeting: "around_player",
    targetingLabel: "플레이어 주변 전체",
    description: "주기적으로 고압 전류를 방출해 주변 적에게 피해와 둔화를 줍니다.",
    maxLevel: 5,
    base: {
      damage: 15,
      cooldown: 1.7,
      range: 145,
      slowFactor: 0.65,
      slowDuration: 1.4,
      knockback: 60
    },
    levelBonuses: [
      { damage: 0, cooldownScale: 1, range: 0, note: "기본 방전" },
      { damage: 6, cooldownScale: 0.93, range: 18, note: "피해 +6, 반경 +18" },
      { damage: 8, cooldownScale: 0.88, range: 28, note: "피해 +8, 방전 속도 증가" },
      { damage: 11, cooldownScale: 0.84, range: 38, note: "피해 +11, 둔화 강화" },
      { damage: 16, cooldownScale: 0.78, range: 52, note: "최대 강화: 광역 고압 감전" }
    ]
  },
  {
    id: "sawblade",
    name: "회전 톱날",
    shortName: "톱날",
    icon: "⚙️",
    color: "#e2e8f0",
    type: "orbit",
    targeting: "orbit_player",
    targetingLabel: "플레이어 공전 궤도",
    description: "날카로운 톱날이 플레이어 주위를 돌며 접근하는 적을 베어냅니다.",
    maxLevel: 5,
    base: {
      damage: 14,
      cooldown: 0.45,
      orbitRadius: 96,
      orbitSpeed: 3.1,
      bladeCount: 2,
      bladeRadius: 17,
      knockback: 95
    },
    levelBonuses: [
      { damage: 0, extraBlades: 0, orbitRadius: 0, speedBonus: 0, note: "톱날 2개" },
      { damage: 5, extraBlades: 1, orbitRadius: 6, speedBonus: 0.3, note: "톱날 +1개, 피해 +5" },
      { damage: 6, extraBlades: 1, orbitRadius: 12, speedBonus: 0.55, note: "회전 속도 및 피해 증가" },
      { damage: 9, extraBlades: 2, orbitRadius: 18, speedBonus: 0.8, note: "톱날 +2개, 반경 확대" },
      { damage: 13, extraBlades: 3, orbitRadius: 24, speedBonus: 1.1, note: "최대 강화: 5중 고속 톱날" }
    ]
  }
];

export function getWeaponById(id) {
  return WEAPONS.find((weapon) => weapon.id === id) || null;
}

export function getWeaponLevelStats(weaponId, level) {
  const weapon = getWeaponById(weaponId);
  if (!weapon) {
    return null;
  }
  const idx = Math.max(0, Math.min(weapon.maxLevel - 1, level - 1));
  const bonus = weapon.levelBonuses[idx] || {};

  return {
    ...weapon.base,
    damage: weapon.base.damage + (bonus.damage || 0),
    cooldown: weapon.base.cooldown * (bonus.cooldownScale || 1),
    range: (weapon.base.range || 0) + (bonus.range || 0),
    projectileCount: (weapon.base.projectileCount || 1) + (bonus.extraCount || 0),
    pierce: (weapon.base.pierce || 1) + (bonus.pierce || 0),
    zoneRadius: (weapon.base.zoneRadius || 0) + (bonus.zoneRadius || 0),
    bladeCount: (weapon.base.bladeCount || 0) + (bonus.extraBlades || 0),
    orbitRadius: (weapon.base.orbitRadius || 0) + (bonus.orbitRadius || 0),
    orbitSpeed: (weapon.base.orbitSpeed || 0) + (bonus.speedBonus || 0),
    note: bonus.note || ""
  };
}
