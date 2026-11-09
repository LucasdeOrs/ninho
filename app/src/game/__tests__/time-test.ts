import { MAX_CLOCK_SKEW_MINUTES } from '../config';
import {
  assertNotInFuture,
  assertTimestamp,
  DAY_MS,
  formatGameDay,
  GameInputError,
  MINUTE_MS,
  toGameDay,
} from '../time';
import { brt } from '@/test-utils/game';

describe('toGameDay', () => {
  test('turns the day at midnight in Brasília (03:00 UTC), not at midnight UTC', () => {
    const lastMinute = Date.UTC(2026, 2, 10, 2, 59); // 23:59 de 9/3 em Brasília
    const midnight = Date.UTC(2026, 2, 10, 3, 0); // 00:00 de 10/3 em Brasília

    expect(formatGameDay(toGameDay(lastMinute))).toBe('2026-03-09');
    expect(formatGameDay(toGameDay(midnight))).toBe('2026-03-10');
    expect(toGameDay(midnight) - toGameDay(lastMinute)).toBe(1);
  });

  test('keeps the whole Brasília day together', () => {
    expect(toGameDay(brt(2026, 11, 9, 0, 0))).toBe(toGameDay(brt(2026, 11, 9, 23, 59)));
  });

  test('handles the turn of the year', () => {
    expect(formatGameDay(toGameDay(brt(2026, 12, 31, 23, 59)))).toBe('2026-12-31');
    expect(formatGameDay(toGameDay(brt(2027, 1, 1, 0, 0)))).toBe('2027-01-01');
  });

  test('counts days since 1970-01-01 in Brasília, also before 1970', () => {
    expect(toGameDay(brt(1970, 1, 1, 0, 0))).toBe(0);
    expect(toGameDay(brt(1969, 12, 31, 23, 59))).toBe(-1);
    expect(toGameDay(brt(1970, 1, 1) + 10 * DAY_MS)).toBe(10);
  });

  test.each([NaN, Infinity, -Infinity])('rejects the invalid instant %p', (value) => {
    expect(() => toGameDay(value)).toThrow(GameInputError);
  });
});

describe('assertTimestamp', () => {
  test('accepts finite numbers and names the field in the error', () => {
    expect(() => assertTimestamp(0, 'Agora')).not.toThrow();
    expect(() => assertTimestamp(NaN, 'Agora')).toThrow('Agora inválido');
  });
});

describe('assertNotInFuture', () => {
  const now = brt(2026, 11, 9, 12);
  const skew = MAX_CLOCK_SKEW_MINUTES * MINUTE_MS;

  test('accepts the past, the present and a small clock skew', () => {
    expect(() => assertNotInFuture(now - DAY_MS, now)).not.toThrow();
    expect(() => assertNotInFuture(now, now)).not.toThrow();
    expect(() => assertNotInFuture(now + skew, now)).not.toThrow();
  });

  test('rejects instants beyond the clock skew', () => {
    expect(() => assertNotInFuture(now + skew + 1, now)).toThrow(GameInputError);
    expect(() => assertNotInFuture(now + skew + 1, now)).toThrow('Cuidado no futuro');
  });
});

describe('GameInputError', () => {
  test('is an Error with its own name', () => {
    const error = new GameInputError('x');

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('GameInputError');
  });
});
