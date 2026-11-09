import {
  COUPLE_HAPPY_AVERAGE_AT_LEAST,
  COUPLE_HAPPY_MIN_NEED_AT_LEAST,
  CRITICAL_NEED_BELOW,
  HAPPY_AVERAGE_AT_LEAST,
  HAPPY_MIN_NEED_AT_LEAST,
  NEED_PRIORITY,
  SAD_AVERAGE_BELOW,
} from './config';
import { NEEDS, type Mood, type Need, type Needs } from './types';

/** Humor que cada necessidade crítica mostra. Diversão baixa deixa o filhote triste. */
export const NEED_MOOD: Readonly<Record<Need, Mood>> = {
  hunger: 'hungry',
  hygiene: 'dirty',
  energy: 'sleepy',
  fun: 'sad',
};

export type MoodContext = {
  asleep: boolean;
  /** Os dois cuidaram hoje: ficar feliz é mais fácil. */
  coupleBonus: boolean;
};

export function averageNeed(needs: Needs): number {
  return NEEDS.reduce((sum, need) => sum + needs[need], 0) / NEEDS.length;
}

/**
 * Humor a partir das necessidades, em ordem de prioridade (limiares em `config.ts`):
 * 1. média baixa → triste (descuido geral pesa mais que uma necessidade só, mesmo dormindo);
 * 2. dormindo → com sono;
 * 3. necessidade crítica → o humor dela; havendo mais de uma, a de menor valor, e no empate
 *    a primeira de `NEED_PRIORITY`;
 * 4. média alta e nenhuma necessidade baixa → feliz (limiares mais fáceis com o bônus do casal);
 * 5. senão → tranquilo.
 *
 * Nunca há estado pior que "triste": o filhote não morre.
 */
export function deriveMood(needs: Needs, { asleep, coupleBonus }: MoodContext): Mood {
  const average = averageNeed(needs);
  if (average < SAD_AVERAGE_BELOW) {
    return 'sad';
  }

  if (asleep) {
    return 'sleepy';
  }

  let critical: Need | null = null;
  for (const need of NEED_PRIORITY) {
    if (needs[need] < CRITICAL_NEED_BELOW && (critical === null || needs[need] < needs[critical])) {
      critical = need;
    }
  }
  if (critical !== null) {
    return NEED_MOOD[critical];
  }

  const happyAverage = coupleBonus ? COUPLE_HAPPY_AVERAGE_AT_LEAST : HAPPY_AVERAGE_AT_LEAST;
  const happyMin = coupleBonus ? COUPLE_HAPPY_MIN_NEED_AT_LEAST : HAPPY_MIN_NEED_AT_LEAST;
  const lowest = Math.min(...NEEDS.map((need) => needs[need]));
  if (average >= happyAverage && lowest >= happyMin) {
    return 'happy';
  }

  return 'normal';
}
