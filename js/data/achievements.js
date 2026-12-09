export const ACHIEVEMENTS = [
  {
    id: "first_blood",
    name: "첫 번째 교대",
    description: "첫 판을 완료하거나 적 25마리를 처치하세요.",
    reward: 15,
    check: (stats) => stats.totalKills >= 25
  },
  {
    id: "survivor_2min",
    name: "도시의 생존자",
    description: "한 판에서 2분 이상 생존하세요.",
    reward: 25,
    check: (stats) => stats.bestSurvivalTime >= 120
  },
  {
    id: "slayer_300",
    name: "폐허 청소부",
    description: "누적 300마리의 적을 처치하세요.",
    reward: 35,
    check: (stats) => stats.totalKills >= 300
  },
  {
    id: "final_clear",
    name: "마지막 교대 완수",
    description: "최종 보스를 처치하고 클리어하세요.",
    reward: 60,
    check: (stats) => stats.totalClears >= 1
  }
];
