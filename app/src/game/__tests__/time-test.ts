import { MAX_CLOCK_SKEW_MINUTES } from '../config';
import {
  assertNotInFuture,
  assertTimestamp,
  DAY_MS,
  formatGameDay,
  formatGameTime,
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

describe('formatGameTime', () => {
  test('shows the hour and minute in Brasília, with two digits each', () => {
    expect(formatGameTime(brt(2026, 11, 9, 7, 5))).toBe('07:05');
    expect(formatGameTime(brt(2026, 11, 9, 23, 59))).toBe('23:59');
    expect(formatGameTime(brt(2026, 11, 10, 0, 0))).toBe('00:00');
  });

  test('uses Brasília even when it is already the next day in UTC', () => {
    // 01:30 UTC de 10/3 ainda é 22:30 de 9/3 em Brasília.
    expect(formatGameTime(Date.UTC(2026, 2, 10, 1, 30))).toBe('22:30');
  });

  test('ignores seconds', () => {
    expect(formatGameTime(brt(2026, 11, 9, 12, 30) + 59 * 1000)).toBe('12:30');
  });

  test.each([NaN, Infinity])('rejects the invalid instant %p', (value) => {
    expect(() => formatGameTime(value)).toThrow(GameInputError);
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

describe('toGameDay matches the official Brasília time zone', () => {
  // O jogo usa UTC−3 fixo porque o Brasil não tem horário de verão desde 2019. Este teste
  // compara com o fuso America/Sao_Paulo do Node (tzdata). Se o horário de verão voltar e o
  // Node do CI trouxer a mudança, o teste quebra e avisa que `config.ts`/`time.ts` precisam mudar.
  const official = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  test('at the first and last minute of every day from 2026 to 2035', () => {
    const mismatches: string[] = [];
    for (let day = toGameDay(brt(2026, 1, 1)); day <= toGameDay(brt(2035, 12, 31)); day++) {
      const label = formatGameDay(day);
      const [year, month, date] = label.split('-').map(Number);
      for (const at of [brt(year, month, date, 0, 0), brt(year, month, date, 23, 59)]) {
        if (official.format(at) !== label || toGameDay(at) !== day) {
          mismatches.push(`${new Date(at).toISOString()}: ${official.format(at)} ≠ ${label}`);
        }
      }
    }

    expect(mismatches).toEqual([]);
  });
});
