import { GAME_UTC_OFFSET_HOURS, MAX_CLOCK_SKEW_MINUTES } from './config';
import type { GameDay, Timestamp } from './types';

export const MINUTE_MS = 60 * 1000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

const OFFSET_MS = GAME_UTC_OFFSET_HOURS * HOUR_MS;

/** Entrada inválida: instante que não é número finito, fora de ordem ou longe demais no futuro, ou cuidado sem autor. */
export class GameInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GameInputError';
  }
}

export function assertTimestamp(value: Timestamp, label: string): void {
  if (!Number.isFinite(value)) {
    throw new GameInputError(`${label} inválido: ${value}`);
  }
}

/**
 * Dia civil de Brasília do instante, sem depender do fuso do aparelho.
 * Exemplo: 2026-03-10T02:59Z é 23:59 do dia 9 em Brasília; 03:00Z já é dia 10.
 */
export function toGameDay(at: Timestamp): GameDay {
  assertTimestamp(at, 'Instante');
  return Math.floor((at + OFFSET_MS) / DAY_MS);
}

/** Dia do jogo em texto `AAAA-MM-DD`, para logs e telas. */
export function formatGameDay(day: GameDay): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** Hora de Brasília do instante em texto `HH:MM` (24 h), sem depender do fuso do aparelho. */
export function formatGameTime(at: Timestamp): string {
  assertTimestamp(at, 'Instante');
  return new Date(at + OFFSET_MS).toISOString().slice(11, 16);
}

/** Rejeita um cuidado registrado mais no futuro do que a tolerância de relógio permite. */
export function assertNotInFuture(at: Timestamp, now: Timestamp): void {
  if (at > now + MAX_CLOCK_SKEW_MINUTES * MINUTE_MS) {
    throw new GameInputError(
      `Cuidado no futuro: ${new Date(at).toISOString()} (agora ${new Date(now).toISOString()})`,
    );
  }
}
