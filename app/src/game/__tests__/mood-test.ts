import {
  COUPLE_HAPPY_AVERAGE_AT_LEAST,
  COUPLE_HAPPY_MIN_NEED_AT_LEAST,
  CRITICAL_NEED_BELOW,
  HAPPY_AVERAGE_AT_LEAST,
  HAPPY_MIN_NEED_AT_LEAST,
  SAD_AVERAGE_BELOW,
} from '../config';
import { averageNeed, deriveMood, NEED_MOOD } from '../mood';
import { MOODS, NEEDS } from '../types';
import { needs } from '@/test-utils/game';

const AWAKE = { asleep: false, coupleBonus: false };
const BONUS = { asleep: false, coupleBonus: true };

describe('averageNeed', () => {
  test('is the mean of the 4 needs', () => {
    expect(averageNeed(needs(100, 0, 50, 50))).toBe(50);
  });
});

describe('deriveMood', () => {
  test('is sleepy while asleep, even with a critical need', () => {
    expect(deriveMood(needs(100, 100, 100, 100), { asleep: true, coupleBonus: true })).toBe(
      'sleepy',
    );
    expect(deriveMood(needs(10, 90, 90, 90), { asleep: true, coupleBonus: false })).toBe('sleepy');
  });

  test('a neglected pet is sad even while asleep', () => {
    expect(deriveMood(needs(0, 0, 0, 0), { asleep: true, coupleBonus: false })).toBe('sad');
  });

  test('is sad when the average is low, even if one need is critical', () => {
    expect(deriveMood(needs(0, 40, 40, 40), AWAKE)).toBe('sad');
    expect(deriveMood(needs(0, 0, 0, 0), AWAKE)).toBe('sad');
  });

  test('the sad limit is strict: an average exactly at the limit is not sad', () => {
    const atLimit = SAD_AVERAGE_BELOW;
    expect(deriveMood(needs(atLimit, atLimit, atLimit, atLimit), AWAKE)).toBe('normal');
    const below = SAD_AVERAGE_BELOW - 0.01;
    expect(deriveMood(needs(below, below, below, below), AWAKE)).toBe('sad');
  });

  test.each(NEEDS)('shows the mood of a critical %s', (need) => {
    const values = needs(90, 90, 90, 90);
    values[need] = CRITICAL_NEED_BELOW - 1;

    expect(deriveMood(values, AWAKE)).toBe(NEED_MOOD[need]);
  });

  test('maps each need to a mood the creatures can draw', () => {
    for (const need of NEEDS) {
      expect(MOODS).toContain(NEED_MOOD[need]);
    }
    expect(NEED_MOOD).toEqual({ hunger: 'hungry', hygiene: 'dirty', energy: 'sleepy', fun: 'sad' });
  });

  test('a need exactly at the critical limit is not critical', () => {
    expect(deriveMood(needs(CRITICAL_NEED_BELOW, 90, 90, 90), AWAKE)).toBe('normal');
  });

  test('with more than one critical need, the lowest one wins', () => {
    expect(deriveMood(needs(20, 10, 90, 90), AWAKE)).toBe('dirty');
    expect(deriveMood(needs(10, 20, 90, 90), AWAKE)).toBe('hungry');
  });

  test('on a tie, the priority order decides: hunger, energy, hygiene, fun', () => {
    expect(deriveMood(needs(10, 90, 90, 10), AWAKE)).toBe('hungry');
    expect(deriveMood(needs(90, 10, 90, 10), AWAKE)).toBe('sleepy');
    expect(deriveMood(needs(90, 10, 10, 90), AWAKE)).toBe('dirty');
  });

  test('is happy with a high average and no low need, limits included', () => {
    expect(deriveMood(needs(100, 100, 100, 100), AWAKE)).toBe('happy');
    // Média exatamente no limite (70) e a menor necessidade exatamente no mínimo (50).
    expect(HAPPY_AVERAGE_AT_LEAST).toBe(70);
    expect(HAPPY_MIN_NEED_AT_LEAST).toBe(50);
    expect(deriveMood(needs(50, 80, 80, 70), AWAKE)).toBe('happy');
  });

  test('is not happy when one need is below the happy minimum', () => {
    expect(deriveMood(needs(HAPPY_MIN_NEED_AT_LEAST - 1, 100, 100, 100), AWAKE)).toBe('normal');
  });

  test('is not happy when the average is just below the happy limit', () => {
    const value = HAPPY_AVERAGE_AT_LEAST - 0.01;
    expect(deriveMood(needs(value, value, value, value), AWAKE)).toBe('normal');
  });

  test('the couple bonus makes happy easier', () => {
    const value = COUPLE_HAPPY_AVERAGE_AT_LEAST;
    const pet = needs(value, value, value, value);

    expect(deriveMood(pet, AWAKE)).toBe('normal');
    expect(deriveMood(pet, BONUS)).toBe('happy');
    expect(deriveMood(needs(COUPLE_HAPPY_MIN_NEED_AT_LEAST - 1, 100, 100, 100), BONUS)).toBe(
      'normal',
    );
  });

  test('the couple bonus turns sad into calm', () => {
    // Média baixa sem necessidade crítica.
    expect(deriveMood(needs(30, 30, 30, 30), AWAKE)).toBe('sad');
    expect(deriveMood(needs(30, 30, 30, 30), BONUS)).toBe('normal');
    // Diversão crítica (que mostra "triste").
    expect(deriveMood(needs(90, 90, 10, 90), AWAKE)).toBe('sad');
    expect(deriveMood(needs(90, 90, 10, 90), BONUS)).toBe('normal');
  });

  test('the couple bonus does not hide hunger, sleep or dirt', () => {
    expect(deriveMood(needs(10, 100, 100, 100), BONUS)).toBe('hungry');
    expect(deriveMood(needs(100, 100, 100, 10), BONUS)).toBe('sleepy');
    expect(deriveMood(needs(100, 10, 100, 100), BONUS)).toBe('dirty');
    expect(deriveMood(needs(0, 0, 0, 0), BONUS)).toBe('hungry');
    expect(deriveMood(needs(0, 0, 0, 0), { asleep: true, coupleBonus: true })).toBe('sleepy');
  });
});
