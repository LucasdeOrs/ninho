import {
  AWAKE_DECAY_PER_HOUR,
  CARE_GAIN,
  INITIAL_NEEDS,
  MAX_CLOCK_SKEW_MINUTES,
  PLAY_ENERGY_COST,
  REPEAT_MULTIPLIERS,
  REPEAT_WINDOW_MINUTES,
  SLEEP_ENERGY_PER_HOUR,
  SLEEP_MAX_HOURS,
} from '../config';
import { applyCare, createPet, viewPet } from '../pet';
import { DAY_MS, GameInputError, HOUR_MS, MINUTE_MS } from '../time';
import type { CareKind, PetState } from '../types';
import { brt, care, needs } from '@/test-utils/game';

const T = brt(2026, 11, 9, 9);

function petWith(values: PetState['needs']): PetState {
  return { ...createPet(T), needs: values };
}

describe('createPet', () => {
  test('starts awake, with the initial needs and no streak', () => {
    const pet = createPet(T);

    expect(pet).toEqual({
      needs: INITIAL_NEEDS,
      updatedAt: T,
      sleepingUntil: null,
      repeats: {},
      streak: { count: 0, current: null },
    });
    expect(pet.needs).not.toBe(INITIAL_NEEDS);
  });

  test('rejects an invalid birth instant', () => {
    expect(() => createPet(NaN)).toThrow(GameInputError);
  });
});

describe('applyCare: effects', () => {
  test.each([
    ['feed', 'hunger'],
    ['bathe', 'hygiene'],
    ['play', 'fun'],
  ] as const)('%s recovers %s', (kind, need) => {
    const pet = applyCare(petWith(needs(40, 40, 40, 40)), care(kind, 'ana', T), T);

    expect(pet.needs[need]).toBe(40 + CARE_GAIN[kind]);
  });

  test('never goes above 100', () => {
    const pet = applyCare(petWith(needs(90, 90, 90, 90)), care('feed', 'ana', T), T);

    expect(pet.needs.hunger).toBe(100);
  });

  test('playing costs a little energy, never below 0', () => {
    expect(applyCare(petWith(needs(50, 50, 50, 50)), care('play', 'ana', T), T).needs.energy).toBe(
      50 - PLAY_ENERGY_COST,
    );
    expect(applyCare(petWith(needs(50, 50, 50, 2)), care('play', 'ana', T), T).needs.energy).toBe(
      0,
    );
  });

  test('applies the time passed since the last update before the care', () => {
    const pet = applyCare(
      petWith(needs(50, 50, 50, 50)),
      care('feed', 'ana', T + HOUR_MS),
      T + HOUR_MS,
    );

    expect(pet.needs.hunger).toBe(50 - AWAKE_DECAY_PER_HOUR.hunger + CARE_GAIN.feed);
    expect(pet.updatedAt).toBe(T + HOUR_MS);
  });

  test('does not change the given state', () => {
    const pet = petWith(needs(50, 50, 50, 50));
    const copy = structuredClone(pet);

    applyCare(pet, care('play', 'ana', T + HOUR_MS), T + HOUR_MS);

    expect(pet).toEqual(copy);
  });
});

describe('applyCare: repetition limit', () => {
  function feedAt(minutes: number[]): number[] {
    let pet = petWith(needs(0, 50, 50, 50));
    const gains: number[] = [];
    for (const m of minutes) {
      const at = T + m * MINUTE_MS;
      const before = viewPet(pet, at).needs.hunger;
      pet = applyCare(pet, care('feed', m % 2 === 0 ? 'ana' : 'bia', at), at);
      gains.push(Math.round((pet.needs.hunger - before) * 100) / 100);
    }
    return gains;
  }

  test('the same care repeated in a row gives less and less, whoever does it', () => {
    const full = CARE_GAIN.feed;
    expect(REPEAT_MULTIPLIERS).toEqual([1, 0.5, 0.25, 0]);
    expect(feedAt([0, 1, 2, 3, 4])).toEqual([full, full / 2, full / 4, 0, 0]);
  });

  test('gives full value again once the window since the first of the series is over', () => {
    const full = CARE_GAIN.feed;
    expect(feedAt([0, 10, REPEAT_WINDOW_MINUTES])).toEqual([full, full / 2, full]);
    expect(feedAt([0, REPEAT_WINDOW_MINUTES - 1])).toEqual([full, full / 2]);
  });

  test('each care has its own series', () => {
    let pet = petWith(needs(0, 0, 50, 50));
    pet = applyCare(pet, care('feed', 'ana', T), T);
    pet = applyCare(pet, care('bathe', 'ana', T), T);

    expect(pet.needs).toMatchObject({ hunger: CARE_GAIN.feed, hygiene: CARE_GAIN.bathe });
  });
});

describe('applyCare: sleep', () => {
  test('falls asleep until the energy is full, at most 8 h', () => {
    const tired = applyCare(petWith(needs(80, 80, 80, 0)), care('sleep', 'ana', T), T);
    const halfTired = applyCare(petWith(needs(80, 80, 80, 75)), care('sleep', 'ana', T), T);

    expect(tired.sleepingUntil).toBe(T + SLEEP_MAX_HOURS * HOUR_MS);
    expect(halfTired.sleepingUntil).toBe(T + (25 / SLEEP_ENERGY_PER_HOUR) * HOUR_MS);
  });

  test('energy comes back over time, not at once', () => {
    const pet = applyCare(petWith(needs(80, 80, 80, 20)), care('sleep', 'ana', T), T);

    expect(pet.needs.energy).toBe(20);
    expect(viewPet(pet, T + 2 * HOUR_MS).needs.energy).toBe(20 + 2 * SLEEP_ENERGY_PER_HOUR);
    expect(viewPet(pet, T + 2 * HOUR_MS).asleep).toBe(true);
  });

  test('does not fall asleep with full energy', () => {
    const pet = applyCare(petWith(needs(80, 80, 80, 100)), care('sleep', 'ana', T), T);

    expect(pet.sleepingUntil).toBeNull();
  });

  test('putting to sleep while asleep changes nothing but counts as care', () => {
    const asleep = applyCare(petWith(needs(80, 80, 80, 20)), care('sleep', 'ana', T), T);
    const again = applyCare(asleep, care('sleep', 'bia', T + HOUR_MS), T + HOUR_MS);

    expect(again.sleepingUntil).toBe(asleep.sleepingUntil);
    expect(again.streak.current?.caredBy).toEqual(['ana', 'bia']);
  });

  test('feeding, bathing or playing wakes it up', () => {
    const asleep = applyCare(petWith(needs(80, 80, 80, 20)), care('sleep', 'ana', T), T);

    for (const kind of ['feed', 'bathe', 'play'] as const) {
      const woken = applyCare(asleep, care(kind, 'bia', T + HOUR_MS), T + HOUR_MS);
      expect(woken.sleepingUntil).toBeNull();
      expect(viewPet(woken, T + HOUR_MS).asleep).toBe(false);
    }
  });
});

describe('applyCare: invalid input', () => {
  const pet = createPet(T);

  test('rejects care before the last update (out of order)', () => {
    const later = applyCare(pet, care('feed', 'ana', T + HOUR_MS), T + HOUR_MS);

    expect(() => applyCare(later, care('feed', 'bia', T), T + HOUR_MS)).toThrow('fora de ordem');
  });

  test('accepts care at the same instant as the last update', () => {
    expect(() => applyCare(pet, care('feed', 'ana', T), T)).not.toThrow();
  });

  test('rejects care in the future beyond the clock skew, accepts a small skew', () => {
    const skew = MAX_CLOCK_SKEW_MINUTES * MINUTE_MS;

    expect(() => applyCare(pet, care('feed', 'ana', T + skew), T)).not.toThrow();
    expect(() => applyCare(pet, care('feed', 'ana', T + skew + 1), T)).toThrow('no futuro');
  });

  test.each([NaN, Infinity])('rejects the invalid instant %p', (value) => {
    expect(() => applyCare(pet, care('feed', 'ana', value), T)).toThrow(GameInputError);
    expect(() => applyCare(pet, care('feed', 'ana', T), value)).toThrow(GameInputError);
  });

  test.each(['', '   '])('rejects care without an author (%p)', (by) => {
    expect(() => applyCare(pet, care('feed', by, T), T)).toThrow('sem autor');
  });
});

describe('viewPet', () => {
  test('shows the needs, mood, sleep and streak at the given instant', () => {
    const view = viewPet(createPet(T), T);

    expect(view).toEqual({
      needs: INITIAL_NEEDS,
      mood: 'happy',
      asleep: false,
      bothCaredToday: false,
      streak: 0,
    });
  });

  test('does not go back in time when the clock is behind the last update', () => {
    const pet = applyCare(createPet(T), care('feed', 'ana', T + HOUR_MS), T + HOUR_MS);

    expect(viewPet(pet, T).needs).toEqual(viewPet(pet, T + HOUR_MS).needs);
  });

  test('rejects an invalid instant', () => {
    expect(() => viewPet(createPet(T), NaN)).toThrow(GameInputError);
  });

  test('turns on the couple bonus only on the day both cared', () => {
    let pet = petWith(needs(60, 60, 60, 60));
    pet = applyCare(pet, care('feed', 'ana', T), T);
    pet = applyCare(pet, care('feed', 'bia', T + 2 * MINUTE_MS), T + 2 * MINUTE_MS);
    // Fome 100 (35 + 17,5, limitado), resto perto de 60: média ~70 com uma necessidade em ~60.

    const view = viewPet(pet, T + 3 * MINUTE_MS);
    expect(view.bothCaredToday).toBe(true);
    expect(view.streak).toBe(1);

    const tomorrow = viewPet(pet, brt(2026, 11, 10, 0, 1));
    expect(tomorrow.bothCaredToday).toBe(false);
    expect(tomorrow.streak).toBe(1);
  });
});

describe('the pet never dies', () => {
  test('after weeks alone it is sad, not worse, and any care starts the recovery', () => {
    const later = T + 4 * 7 * DAY_MS;
    const abandoned = viewPet(createPet(T), later);

    expect(abandoned.needs).toMatchObject({ hunger: 0, hygiene: 0, fun: 0 });
    expect(abandoned.mood).toBe('sad');

    const fed = applyCare(createPet(T), care('feed', 'ana', later), later);
    expect(fed.needs.hunger).toBe(CARE_GAIN.feed);
    expect(viewPet(fed, later).mood).toBe('sad');
  });

  test('after a lost day, a round of care, a sleep and a morning round bring it out of sadness', () => {
    const lost = T + DAY_MS;
    let pet = createPet(T);
    expect(viewPet(pet, lost).mood).toBe('sad');

    const round = (start: number, kinds: readonly CareKind[]) => {
      for (const [i, kind] of kinds.entries()) {
        const at = start + i * MINUTE_MS;
        pet = applyCare(pet, care(kind, i % 2 === 0 ? 'ana' : 'bia', at), at);
      }
    };
    round(lost, ['feed', 'bathe', 'play', 'sleep']);
    const morning = lost + SLEEP_MAX_HOURS * HOUR_MS + 10 * MINUTE_MS;
    expect(viewPet(pet, morning).asleep).toBe(false);
    expect(viewPet(pet, morning).needs.energy).toBeGreaterThan(90);

    round(morning, ['feed', 'play']);
    expect(viewPet(pet, morning + 2 * MINUTE_MS).mood).not.toBe('sad');
  });
});
