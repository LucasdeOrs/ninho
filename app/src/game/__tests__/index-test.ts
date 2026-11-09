import * as game from '..';

describe('public API of src/game', () => {
  test('exports the rules, the config and the types the app and the backend use', () => {
    for (const name of [
      'createPet',
      'applyCare',
      'viewPet',
      'advanceTo',
      'deriveMood',
      'recordCare',
      'streakOn',
      'bothCaredOn',
      'toGameDay',
      'formatGameDay',
    ] as const) {
      expect(typeof game[name]).toBe('function');
    }
    expect(game.GameInputError.prototype).toBeInstanceOf(Error);
    expect(game.MOODS).toEqual(['happy', 'normal', 'sad', 'hungry', 'sleepy', 'dirty']);
    expect(game.NEEDS).toEqual(['hunger', 'hygiene', 'fun', 'energy']);
    expect(game.CARE_KINDS).toEqual(['feed', 'bathe', 'play', 'sleep']);
    expect(game.NEED_MAX).toBe(100);
  });
});
