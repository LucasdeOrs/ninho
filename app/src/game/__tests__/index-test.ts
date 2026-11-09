import {
  advanceTo,
  applyCare,
  bothCaredOn,
  CARE_KINDS,
  createPet,
  deriveMood,
  formatGameDay,
  GameInputError,
  MOODS,
  NEED_MAX,
  NEEDS,
  recordCare,
  streakOn,
  toGameDay,
  viewPet,
} from '..';

describe('public API of src/game', () => {
  test('exports the rules, the config and the types the app and the backend use', () => {
    const functions = [
      createPet,
      applyCare,
      viewPet,
      advanceTo,
      deriveMood,
      recordCare,
      streakOn,
      bothCaredOn,
      toGameDay,
      formatGameDay,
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
