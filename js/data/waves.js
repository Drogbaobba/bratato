export const WAVE_TIMELINE = [
  {
    time: 45,
    id: "wave_1",
    message: "경고! 감염자 무리가 몰려옵니다!",
    burstCount: 16,
    enemyIds: ["infected_walker", "mutant_runner"]
  },
  {
    time: 95,
    id: "wave_2",
    message: "대규모 웨이브! 돌연변이와 약탈자들이 접근합니다!",
    burstCount: 22,
    enemyIds: ["mutant_runner", "hostile_scavenger", "volatile_infected"]
  },
  {
    time: 150,
    id: "miniboss_1",
    message: "중간 보스 출현: 변이 거수!",
    isBoss: true,
    bossId: "mutant_juggernaut",
    burstCount: 10,
    enemyIds: ["infected_walker", "broken_drone"]
  },
  {
    time: 205,
    id: "wave_3",
    message: "대규모 웨이브! 고장 난 기계 부대가 포위합니다!",
    burstCount: 26,
    enemyIds: ["broken_drone", "overload_turret_bot", "volatile_infected"]
  },
  {
    time: 255,
    id: "wave_4",
    message: "최후의 습격! 모든 적들이 총공세를 시작합니다!",
    burstCount: 30,
    enemyIds: ["mutant_runner", "hostile_scavenger", "broken_drone", "volatile_infected", "overload_turret_bot"]
  },
  {
    time: 300,
    id: "final_boss",
    message: "최종 보스 출현: 통제국 최종 병기!",
    isBoss: true,
    isFinalBoss: true,
    bossId: "overseer_mech",
    burstCount: 12,
    enemyIds: ["broken_drone", "overload_turret_bot"]
  }
];
