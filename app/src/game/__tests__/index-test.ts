import {
  advanceTo,
  AWAKE_DECAY_PER_HOUR,
  applyCare,
  bothCaredOn,
  buyFurniture,
  CARE_GAIN,
  CARE_KINDS,
  CARE_NEED,
  careYield,
  createHouse,
  createPet,
  deriveMood,
  EMPTY_STREAK,
  formatGameDay,
  formatGameTime,
  furnitureFor,
  FURNITURE,
  FURNITURE_IDS,
  GameInputError,
  HOUSE_SLOTS,
  INITIAL_NEEDS,
  isFurnitureId,
  isNeedCritical,
  MOODS,
  NEED_MAX,
  NEED_MOOD,
  NEED_PRIORITY,
  NEEDS,
  placeFurniture,
  recordCare,
  REPEAT_MULTIPLIERS,
  rewardCare,
  STARTER_FURNITURE,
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
      createHouse,
      rewardCare,
      buyFurniture,
      placeFurniture,
      furnitureFor,
      isFurnitureId,
    ];
    for (const fn of functions) {
      expect(typeof fn).toBe('function');
    }
    expect(GameInputError.prototype).toBeInstanceOf(Error);
    expect(MOODS).toEqual(['happy', 'normal', 'sad', 'hungry', 'sleepy', 'dirty']);
    expect(NEEDS).toEqual(['hunger', 'hygiene', 'fun', 'energy']);
    expect(CARE_KINDS).toEqual(['feed', 'bathe', 'play', 'sleep']);
    expect(NEED_MAX).toBe(100);
    expect(HOUSE_SLOTS).toHaveLength(6);
    expect(FURNITURE_IDS).toHaveLength(18);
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
    ['FURNITURE', FURNITURE],
    ['STARTER_FURNITURE', STARTER_FURNITURE],
  ])('%s', (_name, value) => {
    expect(Object.isFrozen(value)).toBe(true);
  });

  test('a new pet does not share the initial needs or the empty streak by mutation', () => {
    const pet = createPet(0);
    pet.needs.hunger = 1;

    expect(INITIAL_NEEDS.hunger).toBe(80);
  });

  test('each furniture of the catalog is frozen too', () => {
    for (const id of FURNITURE_IDS) {
      expect(Object.isFrozen(FURNITURE[id])).toBe(true);
    }
  });
});
