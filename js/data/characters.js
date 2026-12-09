export const CHARACTERS = [
  {
    id: "unemployed",
    name: "백수",
    role: "기본 생존자",
    description: "특별한 장비는 없지만 끈질기게 버텨내는 도시의 생존자.",
    unlockedByDefault: true,
    unlockCost: 0,
    startingWeaponId: "crowbar",
    color: "#ffbe3b",
    stats: {
      maxHp: 100,
      attack: 10,
      attackSpeed: 1.0,
      moveSpeed: 230,
      defense: 1,
      xpGain: 1.0
    },
    passiveTrait: {
      name: "근성",
      description: "체력이 40% 이하일 때 이동 속도 +12%, 방어력 +2"
    },
    specialAbility: {
      id: "adrenaline_pulse",
      cooldown: 11,
      description: "11초마다 주변 적을 밀어내는 아드레날린 충격파 자동 발동"
    }
  },
  {
    id: "security_guard",
    name: "야간 경비원",
    role: "원거리 숙련자",
    description: "녹슨 권총으로 안전 거리를 확보하며 교대를 버텨냅니다.",
    unlockedByDefault: false,
    unlockCost: 60,
    startingWeaponId: "pistol",
    color: "#38bdf8",
    stats: {
      maxHp: 90,
      attack: 11,
      attackSpeed: 1.12,
      moveSpeed: 240,
      defense: 1,
      xpGain: 1.05
    },
    passiveTrait: {
      name: "야간 순찰",
      description: "기본 공격 속도 및 이동 속도가 약간 높습니다."
    },
    specialAbility: {
      id: "adrenaline_pulse",
      cooldown: 12,
      description: "12초마다 주변 위협을 밀쳐내는 호루라기 충격파 자동 발동"
    }
  },
  {
    id: "mechanic",
    name: "전직 정비공",
    role: "중장비 생존자",
    description: "튼튼한 체력과 방어력, 관통 렌치로 적진을 뚫습니다.",
    unlockedByDefault: false,
    unlockCost: 110,
    startingWeaponId: "pipe_wrench",
    color: "#a78bfa",
    stats: {
      maxHp: 125,
      attack: 12,
      attackSpeed: 0.95,
      moveSpeed: 215,
      defense: 3,
      xpGain: 1.0
    },
    passiveTrait: {
      name: "강철 작업복",
      description: "높은 초기 체력과 방어력으로 근접 교전을 버팁니다."
    },
    specialAbility: {
      id: "adrenaline_pulse",
      cooldown: 10,
      description: "10초마다 주변 고철 파동으로 적을 밀쳐냅니다."
    }
  }
];

export function getCharacterById(id) {
  return CHARACTERS.find((character) => character.id === id) || CHARACTERS[0];
}
