export const CHARACTERS = [
  {
    id: "unemployed",
    name: "백수",
    role: "기본 생존자",
    description: "특별한 장비는 없지만 끈질기게 버텨내는 도시의 생존자.",
    unlockedByDefault: true,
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
      description: "위기 상황에서도 침착하게 거리를 벌리며 생존합니다."
    },
    specialAbility: {
      id: "adrenaline_pulse",
      cooldown: 12,
      description: "일정 주기마다 주변 적을 밀어내는 충격파 발동 예정"
    }
  }
];

export function getCharacterById(id) {
  return CHARACTERS.find((character) => character.id === id) || CHARACTERS[0];
}
