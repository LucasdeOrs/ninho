import { bothCaredOn, EMPTY_STREAK, recordCare, streakOn } from '../streak';
import type { StreakState } from '../types';

const D = 20_000; // um dia qualquer

function caredOn(days: [day: number, by: string][]): StreakState {
  return days.reduce((streak, [day, by]) => recordCare(streak, by, day), EMPTY_STREAK);
}

describe('couple streak', () => {
  test('starts at 0', () => {
    expect(streakOn(EMPTY_STREAK, D)).toBe(0);
    expect(bothCaredOn(EMPTY_STREAK, D)).toBe(false);
  });

  test('a day when both cared adds 1, already on that day', () => {
    const streak = caredOn([
      [D, 'ana'],
      [D, 'bia'],
    ]);

    expect(streakOn(streak, D)).toBe(1);
    expect(bothCaredOn(streak, D)).toBe(true);
  });

  test('a day when only one cared keeps the streak without adding', () => {
    const streak = caredOn([
      [D, 'ana'],
      [D, 'bia'],
      [D + 1, 'ana'],
      [D + 1, 'ana'],
    ]);

    expect(streakOn(streak, D + 1)).toBe(1);
    expect(bothCaredOn(streak, D + 1)).toBe(false);
    expect(streakOn(recordCare(streak, 'bia', D + 2), D + 2)).toBe(1);
  });

  test('consecutive days when both cared keep adding', () => {
    const streak = caredOn([
      [D, 'ana'],
      [D, 'bia'],
      [D + 1, 'bia'],
      [D + 1, 'ana'],
      [D + 2, 'ana'],
      [D + 2, 'bia'],
    ]);

    expect(streakOn(streak, D + 2)).toBe(3);
  });

  test('today does not reset the streak before it is over', () => {
    const streak = caredOn([
      [D, 'ana'],
      [D, 'bia'],
    ]);

    expect(streakOn(streak, D + 1)).toBe(1);
  });

  test('a whole day without anyone resets the streak', () => {
    const streak = caredOn([
      [D, 'ana'],
      [D, 'bia'],
    ]);

    expect(streakOn(streak, D + 2)).toBe(0);
    expect(streakOn(recordCare(streak, 'ana', D + 2), D + 2)).toBe(0);
    expect(
      streakOn(
        caredOn([
          [D, 'ana'],
          [D, 'bia'],
          [D + 2, 'ana'],
          [D + 2, 'bia'],
        ]),
        D + 2,
      ),
    ).toBe(1);
  });

  test('a gap of weeks also resets', () => {
    const streak = caredOn([
      [D, 'ana'],
      [D, 'bia'],
      [D + 30, 'ana'],
    ]);

    expect(streakOn(streak, D + 30)).toBe(0);
  });

  test('the same partner twice on a day counts once', () => {
    const streak = caredOn([
      [D, 'ana'],
      [D, 'ana'],
    ]);

    expect(streak.current?.caredBy).toEqual(['ana']);
    expect(streakOn(streak, D)).toBe(0);
  });

  test('ignores care on a day before the current one', () => {
    const streak = caredOn([[D, 'ana']]);

    expect(recordCare(streak, 'bia', D - 1)).toBe(streak);
  });

  test('a query for a day before the last care shows the last care day', () => {
    const streak = caredOn([
      [D, 'ana'],
      [D, 'bia'],
    ]);

    expect(streakOn(streak, D - 5)).toBe(1);
  });
});
