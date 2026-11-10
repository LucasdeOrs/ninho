import {
  advanceTo,
  AWAKE_DECAY_PER_HOUR,
  applyCare,
  bothCaredOn,
  CARE_GAIN,
  CARE_KINDS,
  CARE_NEED,
  careYield,
  createPet,
  deriveMood,
  EMPTY_STREAK,
  formatGameDay,
  formatGameTime,
  GameInputError,
  INITIAL_NEEDS,
  isNeedCritical,
  MOODS,
  NEED_MAX,
  NEED_MOOD,
  NEED_PRIORITY,
  NEEDS,
  recordCare,
  REPEAT_MULTIPLIERS,
  streakOn,
  toGameDay,
  viewPet,
} from '..';

describe('public API of src/game', () => {
  test('exports the rules, the config and the types the app and the backend use', () => {
    const functions = [
      createPet,
      applyCare,
      careYield,
      viewPet,
      advanceTo,
      isNeedCritical,
      deriveMood,
      recordCare,
      streakOn,
      bothCaredOn,
      toGameDay,
      formatGameDay,
      formatGameTime,
    ];
    for (const fn of functions) {
      expect(typeof fn).toBe('function');
    }
    expect(GameInputError.prototype).toBeInstanceOf(Error);
    expect(MOODS).toEqual(['happy', 'normal', 'sad', 'hungry', 'sleepy', 'dirty']);
    expect(NEEDS).toEqual(['hunger', 'hygiene', 'fun', 'energy']);
    expect(CARE_KINDS).toEqual(['feed', 'bathe', 'play', 'sleep']);
    expect(NEED_MAX).toBe(100);
  });
});

describe('exported constants are frozen', () => {
  test.each([
    ['EMPTY_STREAK', EMPTY_STREAK],
    ['INITIAL_NEEDS', INITIAL_NEEDS],
    ['AWAKE_DECAY_PER_HOUR', AWAKE_DECAY_PER_HOUR],
    ['CARE_GAIN', CARE_GAIN],
    ['CARE_NEED', CARE_NEED],
    ['REPEAT_MULTIPLIERS', REPEAT_MULTIPLIERS],
    ['NEED_PRIORITY', NEED_PRIORITY],
    ['NEED_MOOD', NEED_MOOD],
  ])('%s', (_name, value) => {
    expect(Object.isFrozen(value)).toBe(true);
  });

  test('a new pet does not share the initial needs or the empty streak by mutation', () => {
    const pet = createPet(0);
    pet.needs.hunger = 1;

    expect(INITIAL_NEEDS.hunger).toBe(80);
  });
});
