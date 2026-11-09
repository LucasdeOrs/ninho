import {
  AWAKE_DECAY_PER_HOUR,
  NEED_MAX,
  NEED_MIN,
  SLEEP_DECAY_MULTIPLIER,
  SLEEP_ENERGY_PER_HOUR,
  SLEEP_MAX_HOURS,
} from './config';
import { HOUR_MS } from './time';
import { NEEDS, type Needs, type PetState, type Timestamp } from './types';

export function clampNeed(value: number): number {
  return Math.min(NEED_MAX, Math.max(NEED_MIN, value));
}

/** Aplica `hours` de tempo acordado ou dormindo. Com limite em 0 e 100, aplicar em partes dá o mesmo resultado. */
function passTime(needs: Needs, hours: number, asleep: boolean): Needs {
  const next = { ...needs };
  for (const need of NEEDS) {
    if (need === 'energy') {
      const delta = asleep ? SLEEP_ENERGY_PER_HOUR : -AWAKE_DECAY_PER_HOUR.energy;
      next.energy = clampNeed(needs.energy + delta * hours);
    } else {
      const rate = AWAKE_DECAY_PER_HOUR[need] * (asleep ? SLEEP_DECAY_MULTIPLIER : 1);
      next[need] = clampNeed(needs[need] - rate * hours);
    }
  }
  return next;
}

/**
 * Quando o filhote dormiria até ficar com a energia cheia, começando em `at`.
 * `null` se a energia já está cheia.
 */
export function sleepEnd(energy: number, at: Timestamp): Timestamp | null {
  const hours = Math.min(SLEEP_MAX_HOURS, (NEED_MAX - energy) / SLEEP_ENERGY_PER_HOUR);
  return hours > 0 ? at + hours * HOUR_MS : null;
}

/**
 * Avança o estado até `to` (que precisa ser ≥ `updatedAt`):
 * - acordado, as necessidades caem;
 * - dormindo, a energia sobe e o resto cai mais devagar, até o fim do sono;
 * - se a energia chega a 0 acordado, o filhote cochila sozinho (como se alguém o pusesse
 *   para dormir). Assim, mesmo sem ninguém por perto, ele nunca fica sem energia para sempre.
 *
 * Os momentos em que ele dorme e acorda são calculados exatamente, então avançar de uma vez
 * ou em partes dá o mesmo resultado.
 */
export function advanceTo(state: PetState, to: Timestamp): PetState {
  let at = state.updatedAt;
  let needs = state.needs;
  let sleepingUntil = state.sleepingUntil;

  while (at < to) {
    if (sleepingUntil !== null) {
      const end = Math.min(to, sleepingUntil);
      needs = passTime(needs, (end - at) / HOUR_MS, true);
      at = end;
      if (at >= sleepingUntil) {
        sleepingUntil = null;
      }
    } else if (needs.energy <= NEED_MIN) {
      // Sem energia: cochila sozinho agora.
      sleepingUntil = sleepEnd(needs.energy, at);
    } else {
      const untilTired = at + (needs.energy / AWAKE_DECAY_PER_HOUR.energy) * HOUR_MS;
      const end = Math.min(to, untilTired);
      needs = passTime(needs, (end - at) / HOUR_MS, false);
      if (end === untilTired) {
        needs = { ...needs, energy: NEED_MIN };
      }
      at = end;
    }
  }

  // Chegou em `to` sem energia e acordado (por exemplo, depois de brincar): dorme a partir daqui.
  if (sleepingUntil === null && needs.energy <= NEED_MIN) {
    sleepingUntil = sleepEnd(needs.energy, to);
  }

  return { ...state, needs, sleepingUntil, updatedAt: to };
}
