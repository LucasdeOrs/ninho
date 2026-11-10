import { isAppReady, type AppReadyInput } from '@/utils/app-ready';

const READY: AppReadyInput = {
  hydrated: true,
  fontsLoaded: true,
  fontError: null,
  nestLoaded: true,
};

describe('isAppReady', () => {
  test('is not ready while the font is loading', () => {
    expect(isAppReady({ ...READY, fontsLoaded: false })).toBe(false);
  });

  test('is ready when the font has loaded', () => {
    expect(isAppReady(READY)).toBe(true);
  });

  test('is ready when the font failed, so the splash does not get stuck', () => {
    expect(isAppReady({ ...READY, fontsLoaded: false, fontError: new Error('falhou') })).toBe(true);
  });

  test('is never ready before hydration, even with the font loaded or failed', () => {
    expect(isAppReady({ ...READY, hydrated: false })).toBe(false);
    expect(
      isAppReady({ ...READY, hydrated: false, fontsLoaded: false, fontError: new Error('falhou') }),
    ).toBe(false);
  });

  test('is not ready while the saved nest is being read, even with the font loaded or failed', () => {
    expect(isAppReady({ ...READY, nestLoaded: false })).toBe(false);
    expect(
      isAppReady({
        ...READY,
        nestLoaded: false,
        fontsLoaded: false,
        fontError: new Error('falhou'),
      }),
    ).toBe(false);
  });
});
