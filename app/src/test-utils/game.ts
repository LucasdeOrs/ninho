import type { CareAction, CareKind, Needs, PartnerId, Timestamp } from '@/game/types';

/** Instante a partir da hora de Brasília (UTC−3). Mês de 1 a 12. */
export function brt(year: number, month: number, day: number, hour = 0, minute = 0): Timestamp {
  return Date.UTC(year, month - 1, day, hour + 3, minute);
}

export function care(kind: CareKind, by: PartnerId, at: Timestamp): CareAction {
  return { kind, by, at };
}

export function needs(hunger: number, hygiene: number, fun: number, energy: number): Needs {
  return { hunger, hygiene, fun, energy };
}
