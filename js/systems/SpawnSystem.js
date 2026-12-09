import { CONFIG } from "../data/config.js";
import { ENEMIES, getEnemyDef } from "../data/enemies.js";
import { WAVE_TIMELINE } from "../data/waves.js";
import { Enemy } from "../entities/Enemy.js";
import { clamp } from "../utils/math.js";
import { pickWeighted, randomRange } from "../utils/random.js";

export class SpawnSystem {
  constructor() {
    this.spawnTimer = 0.6;
    this.triggeredEvents = new Set();
  }

  reset() {
    this.spawnTimer = 0.6;
    this.triggeredEvents.clear();
  }

  getDifficultyScale(elapsed) {
    const minutes = elapsed / 60;
    return {
      hpScale: 1 + minutes * 0.38,
      damageScale: 1 + minutes * 0.18,
      speedScale: Math.min(1.35, 1 + minutes * 0.045),
      spawnInterval: Math.max(0.24, 1.05 - minutes * 0.14),
      maxEnemies: Math.min(150, Math.round(28 + minutes * 22))
    };
  }

  pickSpawnPosition(player) {
    const angle = randomRange(0, Math.PI * 2);
    const radius = randomRange(480, 660);
    const x = clamp(player.x + Math.cos(angle) * radius, 40, CONFIG.WORLD_WIDTH - 40);
    const y = clamp(player.y + Math.sin(angle) * radius, 40, CONFIG.WORLD_HEIGHT - 40);
    return { x, y };
  }

  pickEnemyDefForTime(elapsed) {
    const pool = [ENEMIES.infected_walker];
    if (elapsed >= 15) pool.push(ENEMIES.mutant_runner);
    if (elapsed >= 35) pool.push(ENEMIES.hostile_scavenger);
    if (elapsed >= 55) pool.push(ENEMIES.broken_drone);
    if (elapsed >= 80) pool.push(ENEMIES.volatile_infected);
    if (elapsed >= 120) pool.push(ENEMIES.overload_turret_bot);
    return pickWeighted(pool);
  }

  update(dt, elapsed, player, enemies, onWaveBanner) {
    const scale = this.getDifficultyScale(elapsed);

    // 웨이브 및 보스 타임라인 체크
    for (const event of WAVE_TIMELINE) {
      if (elapsed >= event.time && !this.triggeredEvents.has(event.id)) {
        this.triggeredEvents.add(event.id);
        if (onWaveBanner) {
          onWaveBanner(event.message, event.isBoss ? "boss" : "wave");
        }

        if (event.bossId) {
          const bossPos = this.pickSpawnPosition(player);
          const bossDef = getEnemyDef(event.bossId);
          enemies.push(
            new Enemy(bossDef, bossPos.x, bossPos.y, 1 + (elapsed / 60) * 0.15, scale.damageScale, 1)
          );
        }

        const count = event.burstCount || 0;
        for (let i = 0; i < count; i += 1) {
          const id = event.enemyIds[i % event.enemyIds.length];
          const pos = this.pickSpawnPosition(player);
          enemies.push(
            new Enemy(getEnemyDef(id), pos.x, pos.y, scale.hpScale, scale.damageScale, scale.speedScale)
          );
        }
      }
    }

    // 일반 시간 기반 스폰
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && enemies.length < scale.maxEnemies) {
      this.spawnTimer = scale.spawnInterval;
      const batch = elapsed > 160 ? 3 : elapsed > 65 ? 2 : 1;
      for (let i = 0; i < batch; i += 1) {
        if (enemies.length >= scale.maxEnemies) break;
        const def = this.pickEnemyDefForTime(elapsed);
        const pos = this.pickSpawnPosition(player);
        enemies.push(new Enemy(def, pos.x, pos.y, scale.hpScale, scale.damageScale, scale.speedScale));
      }
    }
  }
}
