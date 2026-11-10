import type { DayRecord, GameDay, PartnerId, StreakState } from './types';

/**
 * Sequência do casal, de forma gentil. Para cada dia (de Brasília):
 * - os dois cuidaram → soma 1;
 * - só um cuidou → mantém, sem somar;
 * - ninguém cuidou → zera.
 *
 * O dia de hoje ainda não acabou: se os dois já cuidaram, ele já conta; se ninguém cuidou
 * ainda, a sequência não zera por causa dele.
 */

export const EMPTY_STREAK: Readonly<StreakState> = Object.freeze({ count: 0, current: null });

function bothCared(record: DayRecord): boolean {
  return record.caredBy.length >= 2;
}

/** Fecha o dia `record` e devolve a contagem até o fim dele. */
function closeDay(count: number, record: DayRecord): number {
  return bothCared(record) ? count + 1 : count;
}

/** Registra que `by` cuidou no dia `day`. Dias anteriores ao atual são ignorados. */
export function recordCare(streak: StreakState, by: PartnerId, day: GameDay): StreakState {
  const { current } = streak;

  if (current === null) {
    return { count: 0, current: { day, caredBy: [by] } };
  }
  if (day < current.day) {
    return streak;
  }
  if (day === current.day) {
    if (current.caredBy.includes(by)) {
      return streak;
    }
    return { count: streak.count, current: { day, caredBy: [...current.caredBy, by] } };
  }

  // Dia novo: fecha o anterior. Se houve dia inteiro sem ninguém no meio, zera.
  const closed = closeDay(streak.count, current);
  const count = day === current.day + 1 ? closed : 0;
  return { count, current: { day, caredBy: [by] } };
}

/** Sequência mostrada no dia `today`. */
export function streakOn(streak: StreakState, today: GameDay): number {
  const { current } = streak;
  if (current === null) {
    return 0;
  }
  if (today <= current.day + 1) {
    // Hoje é o dia do último cuidado (ou o seguinte, ainda em andamento): nada zerou.
    return closeDay(streak.count, current);
  }
  return 0;
}

/** Se os dois cuidaram no dia `today`. */
export function bothCaredOn(streak: StreakState, today: GameDay): boolean {
  return streak.current !== null && streak.current.day === today && bothCared(streak.current);
}
