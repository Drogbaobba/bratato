export const PERMANENT_UPGRADES = [
  {
    id: "maxHp",
    name: "최대 체력 강화",
    icon: "❤️",
    maxLevel: 5,
    baseCost: 15,
    costStep: 15,
    perLevel: 15,
    bonusKey: "maxHpFlat",
    unitLabel: "+15 체력 / 단계",
    description: "모든 캐릭터의 시작 최대 체력이 증가합니다."
  },
  {
    id: "attack",
    name: "공격력 강화",
    icon: "⚔️",
    maxLevel: 5,
    baseCost: 20,
    costStep: 20,
    perLevel: 0.08,
    bonusKey: "attackPct",
    unitLabel: "+8% 공격력 / 단계",
    description: "모든 무기와 특수 능력의 피해량이 증가합니다."
  },
  {
    id: "moveSpeed",
    name: "이동 속도 강화",
    icon: "👟",
    maxLevel: 5,
    baseCost: 15,
    costStep: 15,
    perLevel: 0.05,
    bonusKey: "moveSpeedPct",
    unitLabel: "+5% 이동 속도 / 단계",
    description: "적의 추격을 따돌리기 쉬워집니다."
  },
  {
    id: "defense",
    name: "방어력 강화",
    icon: "🛡️",
    maxLevel: 5,
    baseCost: 18,
    costStep: 18,
    perLevel: 1,
    bonusKey: "defenseFlat",
    unitLabel: "+1 방어력 / 단계",
    description: "적에게 받는 모든 피해를 고정 감소시킵니다."
  },
  {
    id: "xpGain",
    name: "경험치 획득량 강화",
    icon: "📘",
    maxLevel: 5,
    baseCost: 18,
    costStep: 18,
    perLevel: 0.1,
    bonusKey: "xpGainPct",
    unitLabel: "+10% 경험치 / 단계",
    description: "더 빠르게 레벨업하고 무기를 강화합니다."
  },
  {
    id: "pickupRange",
    name: "아이템 획득 범위 강화",
    icon: "🧲",
    maxLevel: 5,
    baseCost: 12,
    costStep: 14,
    perLevel: 0.18,
    bonusKey: "pickupRangePct",
    unitLabel: "+18% 획득 범위 / 단계",
    description: "경험치 젬과 바닥 아이템을 더 멀리서 끌어옵니다."
  }
];

export function getUpgradeDef(id) {
  return PERMANENT_UPGRADES.find((u) => u.id === id) || null;
}

export function getUpgradeCost(def, currentLevel) {
  return def.baseCost + currentLevel * def.costStep;
}

export function getUpgradeTotalSpent(def, currentLevel) {
  let spent = 0;
  for (let lv = 0; lv < currentLevel; lv += 1) {
    spent += getUpgradeCost(def, lv);
  }
  return spent;
}
