export const PASSIVES = [
  {
    id: "protein_bar",
    name: "단백질 바",
    icon: "🍫",
    color: "#ef476f",
    maxLevel: 5,
    statKey: "maxHpFlat",
    perLevel: 20,
    description: "레벨당 최대 체력이 +20 증가하며 증가량만큼 회복합니다."
  },
  {
    id: "duct_tape",
    name: "강력 테이프",
    icon: "🩹",
    color: "#94a3b8",
    maxLevel: 5,
    statKey: "defenseFlat",
    perLevel: 1.5,
    description: "레벨당 방어력이 +1.5 증가해 받는 피해가 줄어듭니다."
  },
  {
    id: "energy_drink",
    name: "에너지 드링크",
    icon: "🥫",
    color: "#22d3ee",
    maxLevel: 5,
    statKey: "attackSpeedPct",
    perLevel: 0.12,
    description: "레벨당 모든 무기의 공격 속도가 +12% 빨라집니다."
  },
  {
    id: "brass_knuckles",
    name: "너클 더스터",
    icon: "🥊",
    color: "#f97316",
    maxLevel: 5,
    statKey: "attackPct",
    perLevel: 0.15,
    description: "레벨당 전체 공격력이 +15% 증가합니다."
  },
  {
    id: "running_shoes",
    name: "낡은 운동화",
    icon: "👟",
    color: "#4ade80",
    maxLevel: 5,
    statKey: "moveSpeedPct",
    perLevel: 0.1,
    description: "레벨당 이동 속도가 +10% 증가합니다."
  },
  {
    id: "scrap_magnet",
    name: "고철 자석",
    icon: "🧲",
    color: "#60a5fa",
    maxLevel: 5,
    statKey: "pickupRangePct",
    perLevel: 0.3,
    description: "레벨당 아이템 자동 획득 범위가 +30% 넓어집니다."
  },
  {
    id: "survival_manual",
    name: "생존 지침서",
    icon: "📘",
    color: "#a78bfa",
    maxLevel: 5,
    statKey: "xpGainPct",
    perLevel: 0.15,
    description: "레벨당 경험치 획득량이 +15% 증가합니다."
  },
  {
    id: "first_aid",
    name: "응급 키트",
    icon: "➕",
    color: "#34d399",
    maxLevel: 5,
    statKey: "hpRegen",
    perLevel: 0.8,
    description: "레벨당 초당 체력이 +0.8씩 자동 회복됩니다."
  }
];

export function getPassiveById(id) {
  return PASSIVES.find((passive) => passive.id === id) || null;
}
