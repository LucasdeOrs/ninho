import { useFonts } from 'expo-font';
import { renderRouter, screen } from 'expo-router/testing-library';
import * as SplashScreen from 'expo-splash-screen';
import { Text } from 'react-native';

import RootLayout from '@/app/_layout';
import { useHydrated } from '@/hooks/use-hydrated';

jest.mock('expo-font', () => ({ useFonts: jest.fn() }));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hide: jest.fn(),
}));
jest.mock('expo-system-ui', () => ({ setBackgroundColorAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('@/hooks/use-hydrated', () => ({ useHydrated: jest.fn(() => true) }));

function HomeStub() {
  return <Text>Tela inicial</Text>;
}

function renderApp() {
  return renderRouter({ _layout: RootLayout, index: HomeStub });
}

beforeEach(() => {
  jest.mocked(SplashScreen.hide).mockClear();
  jest.mocked(useHydrated).mockReturnValue(true);
});

describe('RootLayout', () => {
  test('keeps the splash and renders nothing while the font is loading', async () => {
    jest.mocked(useFonts).mockReturnValue([false, null]);
    await renderApp();

    expect(screen.queryByText('Tela inicial')).toBeNull();
    expect(SplashScreen.hide).not.toHaveBeenCalled();
  });

  test('hides the splash and renders the app when the font has loaded', async () => {
    jest.mocked(useFonts).mockReturnValue([true, null]);
    await renderApp();

    expect(screen.getByText('Tela inicial')).toBeTruthy();
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
  });

  test('hides the splash and renders with the system font when the font fails', async () => {
    jest.mocked(useFonts).mockReturnValue([false, new Error('falhou')]);
    await renderApp();

    expect(screen.getByText('Tela inicial')).toBeTruthy();
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
  });

  test('renders nothing on the web before hydration', async () => {
    jest.mocked(useHydrated).mockReturnValue(false);
    jest.mocked(useFonts).mockReturnValue([true, null]);
    await renderApp();

    expect(screen.queryByText('Tela inicial')).toBeNull();
    expect(SplashScreen.hide).not.toHaveBeenCalled();
  });

  test('keeps the splash prevented from auto hiding at startup', () => {
    expect(SplashScreen.preventAutoHideAsync).toHaveBeenCalled();
  });
});
