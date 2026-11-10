import {
  AWAKE_DECAY_PER_HOUR,
  CRITICAL_NEED_BELOW,
  NEED_MAX,
  NEED_MIN,
  SLEEP_DECAY_MULTIPLIER,
  SLEEP_ENERGY_PER_HOUR,
  SLEEP_MAX_HOURS,
  NAP_MAX_HOURS,
} from '../config';
import { advanceTo, clampNeed, isNeedCritical, sleepEnd, toDisplayNeed } from '../needs';
import { createPet } from '../pet';
import { DAY_MS, HOUR_MS } from '../time';
import { NEEDS, type PetState } from '../types';
import { brt, needs } from '@/test-utils/game';

const START = brt(2026, 11, 9, 8);

function petWith(values: PetState['needs'], sleepingUntil: number | null = null): PetState {
  return { ...createPet(START), needs: values, sleepingUntil };
}

function expectNeedsClose(actual: PetState['needs'], expected: PetState['needs']) {
  for (const need of NEEDS) {
    expect(actual[need]).toBeCloseTo(expected[need], 9);
  }
}

describe('clampNeed', () => {
  test('keeps needs between 0 and 100', () => {
    expect(clampNeed(-5)).toBe(NEED_MIN);
    expect(clampNeed(0)).toBe(0);
    expect(clampNeed(42.5)).toBe(42.5);
    expect(clampNeed(100)).toBe(100);
    expect(clampNeed(130)).toBe(NEED_MAX);
  });
});

describe('isNeedCritical', () => {
  test('is critical strictly below the limit', () => {
    expect(isNeedCritical(0)).toBe(true);
    expect(isNeedCritical(CRITICAL_NEED_BELOW - 0.01)).toBe(true);
    expect(isNeedCritical(CRITICAL_NEED_BELOW)).toBe(false);
    expect(isNeedCritical(100)).toBe(false);
  });

  test('agrees with the rounded value shown on the screen', () => {
    // 24,99 aparece como 24 e já é crítica; 25 aparece como 25 e não é.
    expect(toDisplayNeed(24.99)).toBe(24);
    expect(isNeedCritical(24.99)).toBe(true);
  });
});

describe('toDisplayNeed', () => {
  test('rounds down, so the screen never shows a need above the mood limits', () => {
    expect(toDisplayNeed(24.99)).toBe(24);
    expect(toDisplayNeed(25)).toBe(25);
    expect(toDisplayNeed(0)).toBe(0);
    expect(toDisplayNeed(100)).toBe(100);
  });
});

describe('advanceTo (awake)', () => {
  test('drops each need by its hourly rate', () => {
    const result = advanceTo(petWith(needs(80, 80, 80, 80)), START + 2 * HOUR_MS);

    expectNeedsClose(result.needs, {
      hunger: 80 - 2 * AWAKE_DECAY_PER_HOUR.hunger,
      hygiene: 80 - 2 * AWAKE_DECAY_PER_HOUR.hygiene,
      fun: 80 - 2 * AWAKE_DECAY_PER_HOUR.fun,
      energy: 80 - 2 * AWAKE_DECAY_PER_HOUR.energy,
    });
    expect(result.updatedAt).toBe(START + 2 * HOUR_MS);
  });

  test('changes nothing when no time passed', () => {
    const pet = petWith(needs(50, 60, 70, 80));

    expect(advanceTo(pet, START).needs).toEqual(pet.needs);
  });

  test('never goes below 0, even after weeks', () => {
    const result = advanceTo(petWith(needs(100, 100, 100, 100)), START + 3 * 7 * DAY_MS);

    expect(result.needs).toMatchObject({ hunger: 0, hygiene: 0, fun: 0 });
    expect(result.needs.energy).toBeGreaterThanOrEqual(0);
    expect(result.needs.energy).toBeLessThanOrEqual(100);
  });

  test('does not change the given state', () => {
    const pet = petWith(needs(80, 80, 80, 80));
    const copy = structuredClone(pet);

    advanceTo(pet, START + HOUR_MS);

    expect(pet).toEqual(copy);
  });
});

describe('advanceTo (asleep)', () => {
  test('recovers energy and slows the other needs while sleeping', () => {
    const pet = petWith(needs(80, 80, 80, 20), START + 8 * HOUR_MS);
    const result = advanceTo(pet, START + 2 * HOUR_MS);

    expectNeedsClose(result.needs, {
      hunger: 80 - 2 * AWAKE_DECAY_PER_HOUR.hunger * SLEEP_DECAY_MULTIPLIER,
      hygiene: 80 - 2 * AWAKE_DECAY_PER_HOUR.hygiene * SLEEP_DECAY_MULTIPLIER,
      fun: 80 - 2 * AWAKE_DECAY_PER_HOUR.fun * SLEEP_DECAY_MULTIPLIER,
      energy: 20 + 2 * SLEEP_ENERGY_PER_HOUR,
    });
    expect(result.sleepingUntil).toBe(START + 8 * HOUR_MS);
  });

  test('wakes up when the sleep ends and decays normally afterwards', () => {
    const pet = petWith(needs(80, 80, 80, 50), START + 4 * HOUR_MS);
    const result = advanceTo(pet, START + 6 * HOUR_MS);

    expect(result.sleepingUntil).toBeNull();
    expectNeedsClose(result.needs, {
      hunger: 80 - (4 * SLEEP_DECAY_MULTIPLIER + 2) * AWAKE_DECAY_PER_HOUR.hunger,
      hygiene: 80 - (4 * SLEEP_DECAY_MULTIPLIER + 2) * AWAKE_DECAY_PER_HOUR.hygiene,
      fun: 80 - (4 * SLEEP_DECAY_MULTIPLIER + 2) * AWAKE_DECAY_PER_HOUR.fun,
      energy: 50 + 4 * SLEEP_ENERGY_PER_HOUR - 2 * AWAKE_DECAY_PER_HOUR.energy,
    });
  });

  test('wakes up exactly at the end of the sleep', () => {
    const pet = petWith(needs(80, 80, 80, 50), START + 4 * HOUR_MS);

    expect(advanceTo(pet, START + 4 * HOUR_MS).sleepingUntil).toBeNull();
    expect(advanceTo(pet, START + 4 * HOUR_MS - 1).sleepingUntil).toBe(START + 4 * HOUR_MS);
  });

  test('never goes above 100 energy', () => {
    const pet = petWith(needs(80, 80, 80, 95), START + 8 * HOUR_MS);

    expect(advanceTo(pet, START + 7 * HOUR_MS).needs.energy).toBe(100);
  });
});

describe('advanceTo (naps on its own)', () => {
  const rate = AWAKE_DECAY_PER_HOUR.energy;

  test('falls asleep by itself exactly when the energy runs out', () => {
    const pet = petWith(needs(90, 90, 90, 6));
    const tired = START + (6 / rate) * HOUR_MS;

    const justBefore = advanceTo(pet, tired - 1);
    expect(justBefore.sleepingUntil).toBeNull();

    const atZero = advanceTo(pet, tired);
    expect(atZero.needs.energy).toBe(0);
    expect(atZero.sleepingUntil).toBe(tired + NAP_MAX_HOURS * HOUR_MS);
  });

  test('a nap is short: it recovers energy for at most the nap length, then wakes up', () => {
    const pet = petWith(needs(90, 90, 90, 6));
    const tired = START + (6 / rate) * HOUR_MS;
    const awake = advanceTo(pet, tired + NAP_MAX_HOURS * HOUR_MS);

    expect(NAP_MAX_HOURS).toBeLessThan(SLEEP_MAX_HOURS);
    expect(awake.needs.energy).toBeCloseTo(NAP_MAX_HOURS * SLEEP_ENERGY_PER_HOUR, 9);
    expect(awake.sleepingUntil).toBeNull();
  });

  test('a pet awake with no energy (woken from a nap) naps again right away', () => {
    const pet = petWith(needs(90, 90, 90, 0));

    expect(advanceTo(pet, START).sleepingUntil).toBe(START + NAP_MAX_HOURS * HOUR_MS);
    expect(advanceTo(pet, START + HOUR_MS).needs.energy).toBe(SLEEP_ENERGY_PER_HOUR);
  });

  test('alone for weeks, it keeps napping and waking, never stuck at 0 energy', () => {
    const pet = petWith(needs(100, 100, 100, 100));
    const energies: number[] = [];
    let state = pet;
    for (let day = 1; day <= 14; day++) {
      state = advanceTo(state, START + day * DAY_MS);
      energies.push(state.needs.energy);
    }

    expect(Math.max(...energies)).toBeGreaterThan(0);
  });
});

describe('sleepEnd', () => {
  test('sleeps until full energy, at most the maximum, and not at all when full', () => {
    expect(sleepEnd(0, START)).toBe(START + SLEEP_MAX_HOURS * HOUR_MS);
    expect(sleepEnd(0, START, NAP_MAX_HOURS)).toBe(START + NAP_MAX_HOURS * HOUR_MS);
    expect(sleepEnd(75, START)).toBe(START + (25 / SLEEP_ENERGY_PER_HOUR) * HOUR_MS);
    expect(sleepEnd(100, START)).toBeNull();
  });
});

describe('advanceTo is the same applied at once or in steps', () => {
  test.each([
    ['awake, 10 h in 10 steps', null, 10, 10],
    ['awake, 3 weeks in 21 steps', null, 21 * 24, 21],
    ['asleep then awake, 10 h in 10 steps', 6 * HOUR_MS, 10, 10],
    ['asleep then awake, 10 h in 37 uneven steps', 6 * HOUR_MS, 10, 37],
    ['awake until tired, naps and wakes, 2 days in 48 steps', null, 48, 48],
    ['2 weeks of naps in 333 uneven steps', null, 14 * 24, 333],
  ])('%s', (_label, sleepFor, totalHours, steps) => {
    const pet = petWith(needs(90, 70, 85, 30), sleepFor === null ? null : START + sleepFor);
    const end = START + totalHours * HOUR_MS;

    const atOnce = advanceTo(pet, end);
    let stepped = pet;
    for (let i = 1; i <= steps; i++) {
      // Passos desiguais: o último cai exatamente no fim.
      const t = i === steps ? end : START + ((totalHours * HOUR_MS) / steps) * i + (i % 3) * 1000;
      stepped = advanceTo(stepped, Math.min(t, end));
    }

    expectNeedsClose(stepped.needs, atOnce.needs);
    if (atOnce.sleepingUntil === null) {
      expect(stepped.sleepingUntil).toBeNull();
    } else {
      expect(stepped.sleepingUntil).toBeCloseTo(atOnce.sleepingUntil, 3);
    }
    expect(stepped.updatedAt).toBe(atOnce.updatedAt);
  });
});
