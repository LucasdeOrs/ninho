import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import HomeScreen from '@/app/index';
import { NestProvider } from '@/nest/nest-provider';
import { loadNest, saveNest } from '@/nest/nest-storage';
import { makeNest } from '@/test-utils/nest';

const GALLERY_BUTTON = 'Galeria de criaturas (dev)';
const RESET_BUTTON = 'Recomeçar o onboarding (dev)';
const originalDev = __DEV__;

// `__DEV__` is a global read at render time; Jest lets us flip it to simulate a release build.
function setDev(value: boolean) {
  (globalThis as unknown as { __DEV__: boolean }).__DEV__ = value;
}

async function renderHome() {
  await render(
    <NestProvider>
      <HomeScreen />
    </NestProvider>,
  );
}

beforeEach(async () => {
  await AsyncStorage.clear();
  await saveNest(makeNest());
});

afterEach(() => setDev(originalDev));

describe('<HomeScreen />', () => {
  test('shows the pet created in the onboarding, its name and the names of the couple', async () => {
    await renderHome();

    expect(await screen.findByRole('header', { name: 'Bolinha' })).toBeTruthy();
    expect(screen.getByText('Filhote de Ana e Lucas')).toBeTruthy();
    expect(screen.getByRole('image', { name: 'Bolinha: Pingo, cor Menta' })).toBeTruthy();
  });

  test('renders nothing while there is no nest', async () => {
    await AsyncStorage.clear();
    await renderHome();

    await waitFor(() => expect(AsyncStorage.getItem).toHaveBeenCalled());
    expect(screen.queryByRole('header')).toBeNull();
    expect(screen.queryByRole('image')).toBeNull();
  });

  test('shows the development buttons in development', async () => {
    setDev(true);
    await renderHome();

    expect(await screen.findByRole('button', { name: GALLERY_BUTTON })).toBeTruthy();
    expect(screen.getByRole('button', { name: RESET_BUTTON })).toBeTruthy();
  });

  test('hides the development buttons outside development', async () => {
    setDev(false);
    await renderHome();

    expect(await screen.findByRole('header', { name: 'Bolinha' })).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText(GALLERY_BUTTON)).toBeNull();
    expect(screen.queryByText(RESET_BUTTON)).toBeNull();
  });

  test('erases the nest with the development reset button', async () => {
    setDev(true);
    await renderHome();

    await fireEvent.press(await screen.findByRole('button', { name: RESET_BUTTON }));

    await waitFor(() => expect(screen.queryByRole('header')).toBeNull());
    expect(await loadNest()).toBeNull();
  });
});
