/**
 * Regras do jogo do Ninho: necessidades, cuidados, humor e sequência do casal.
 *
 * Funções puras, sem React, React Native ou Expo, e sem relógio escondido: o tempo entra
 * sempre por parâmetro. Feito para ser reaproveitado nas Cloud Functions.
 */

export * from './config';
export { averageNeed, deriveMood, NEED_MOOD, type MoodContext } from './mood';
export { advanceTo, clampNeed, isNeedCritical, sleepEnd, toDisplayNeed } from './needs';
export { applyCare, careYield, createPet, viewPet } from './pet';
export { bothCaredOn, EMPTY_STREAK, recordCare, streakOn } from './streak';
export {
  DAY_MS,
  formatGameDay,
  formatGameTime,
  GameInputError,
  HOUR_MS,
  MINUTE_MS,
  toGameDay,
} from './time';
export * from './types';
