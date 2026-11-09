import { isAppReady } from '@/utils/app-ready';

describe('isAppReady', () => {
  test('is not ready while the font is loading', () => {
    expect(isAppReady({ hydrated: true, fontsLoaded: false, fontError: null })).toBe(false);
  });

  test('is ready when the font has loaded', () => {
    expect(isAppReady({ hydrated: true, fontsLoaded: true, fontError: null })).toBe(true);
  });

  test('is ready when the font failed, so the splash does not get stuck', () => {
    expect(isAppReady({ hydrated: true, fontsLoaded: false, fontError: new Error('falhou') })).toBe(
      true,
    );
  });

  test('is never ready before hydration, even with the font loaded or failed', () => {
    expect(isAppReady({ hydrated: false, fontsLoaded: true, fontError: null })).toBe(false);
    expect(
      isAppReady({ hydrated: false, fontsLoaded: false, fontError: new Error('falhou') }),
    ).toBe(false);
  });
});
