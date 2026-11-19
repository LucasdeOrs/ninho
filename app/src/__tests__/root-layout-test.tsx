import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import { router, Slot } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import * as SplashScreen from 'expo-splash-screen';
import { Text } from 'react-native';

import RootLayout from '@/app/_layout';
import { useHydrated } from '@/hooks/use-hydrated';
import { saveNest } from '@/nest/nest-storage';
import { makeNest } from '@/test-utils/nest';

jest.mock('expo-font', () => ({ useFonts: jest.fn() }));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hide: jest.fn(),
}));
jest.mock('expo-system-ui', () => ({ setBackgroundColorAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('@/hooks/use-hydrated', () => ({ useHydrated: jest.fn(() => true) }));

function HomeStub() {
  return <Text>Tela do filhote</Text>;
}

function DecorateStub() {
  return <Text>Tela de decorar</Text>;
}

function OnboardingStub() {
  return <Text>Tela inicial</Text>;
}

// Sem ninho salvo, a primeira tela é o onboarding ("Tela inicial").
function renderApp(initialUrl?: string) {
  return renderRouter(
    {
      _layout: RootLayout,
      index: HomeStub,
      decorate: DecorateStub,
      'onboarding/_layout': () => <Slot />,
      'onboarding/index': OnboardingStub,
    },
    initialUrl === undefined ? undefined : { initialUrl },
  );
}

/** Espera a leitura do ninho salvo terminar (ela é assíncrona). */
async function nestRead() {
  await waitFor(() => expect(AsyncStorage.getItem).toHaveBeenCalled());
  await act(async () => {});
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.mocked(AsyncStorage.getItem).mockClear();
  jest.mocked(SplashScreen.hide).mockClear();
  jest.mocked(useHydrated).mockReturnValue(true);
});

describe('RootLayout', () => {
  test('keeps the splash and renders nothing while the font is loading', async () => {
    jest.mocked(useFonts).mockReturnValue([false, null]);
    await renderApp();
    await nestRead();

    expect(screen.queryByText('Tela inicial')).toBeNull();
    expect(SplashScreen.hide).not.toHaveBeenCalled();
  });

  test('hides the splash and renders the app when the font has loaded', async () => {
    jest.mocked(useFonts).mockReturnValue([true, null]);
    await renderApp();
    await nestRead();

    expect(screen.getByText('Tela inicial')).toBeTruthy();
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
  });

  test('hides the splash and renders with the system font when the font fails', async () => {
    jest.mocked(useFonts).mockReturnValue([false, new Error('falhou')]);
    await renderApp();
    await nestRead();

    expect(screen.getByText('Tela inicial')).toBeTruthy();
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
  });

  test('renders nothing on the web before hydration', async () => {
    jest.mocked(useHydrated).mockReturnValue(false);
    jest.mocked(useFonts).mockReturnValue([true, null]);
    await renderApp();
    await nestRead();

    expect(screen.queryByText('Tela inicial')).toBeNull();
    expect(SplashScreen.hide).not.toHaveBeenCalled();
  });

  test('keeps the splash and renders nothing while the saved nest is being read', async () => {
    let finishRead: (value: string | null) => void = () => {};
    jest.mocked(AsyncStorage.getItem).mockReturnValueOnce(
      new Promise((resolve) => {
        finishRead = resolve;
      }),
    );
    jest.mocked(useFonts).mockReturnValue([true, null]);
    await renderApp();

    expect(screen.queryByText('Tela inicial')).toBeNull();
    expect(screen.queryByText('Tela do filhote')).toBeNull();
    expect(SplashScreen.hide).not.toHaveBeenCalled();

    await act(async () => finishRead(null));

    expect(screen.getByText('Tela inicial')).toBeTruthy();
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
  });

  test('opens on the onboarding when there is no nest, and the pet screen is out of reach', async () => {
    jest.mocked(useFonts).mockReturnValue([true, null]);
    await renderApp();
    await nestRead();

    expect(screen).toHavePathname('/onboarding');
    expect(screen.queryByText('Tela do filhote')).toBeNull();
  });

  test('opens straight on the pet screen when there is a saved nest', async () => {
    await saveNest(makeNest());
    jest.mocked(useFonts).mockReturnValue([true, null]);
    await renderApp();
    await nestRead();

    expect(screen).toHavePathname('/');
    expect(screen.getByText('Tela do filhote')).toBeTruthy();
    expect(screen.queryByText('Tela inicial')).toBeNull();
  });

  test('opens the decorating screen with its title and a back button in Portuguese', async () => {
    await saveNest(makeNest());
    jest.mocked(useFonts).mockReturnValue([true, null]);
    await renderApp();
    await nestRead();

    await act(() => router.push('/decorate'));

    expect(screen).toHavePathname('/decorate');
    expect(screen.getByText('Tela de decorar')).toBeTruthy();
    // O título vai para o cabeçalho nativo da pilha, como propriedade.
    expect(
      screen.container.queryAll((node) => node.props.title === 'Decorar a casinha').length,
    ).toBeGreaterThan(0);
    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen).toHavePathname('/');
  });

  test('the back button of a decorating screen opened by its address goes to the house', async () => {
    await saveNest(makeNest());
    jest.mocked(useFonts).mockReturnValue([true, null]);
    await renderApp('/decorate');
    await nestRead();

    expect(screen.getByText('Tela de decorar')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));

    expect(screen).toHavePathname('/');
    expect(screen.getByText('Tela do filhote')).toBeTruthy();
  });

  test('the decorating screen is out of reach without a nest', async () => {
    jest.mocked(useFonts).mockReturnValue([true, null]);
    await renderApp('/decorate');
    await nestRead();

    expect(screen.queryByText('Tela de decorar')).toBeNull();
  });

  test('keeps the splash prevented from auto hiding at startup', () => {
    expect(SplashScreen.preventAutoHideAsync).toHaveBeenCalled();
  });
});
