import { render, screen } from '@testing-library/react-native';

import WelcomeScreen from '@/app/onboarding/index';

const GALLERY_BUTTON = 'Galeria de criaturas (dev)';
const HOUSE_GALLERY_BUTTON = 'Galeria da casinha (dev)';
const originalDev = __DEV__;

// `__DEV__` is a global read at render time; Jest lets us flip it to simulate a release build.
function setDev(value: boolean) {
  (globalThis as unknown as { __DEV__: boolean }).__DEV__ = value;
}

afterEach(() => setDev(originalDev));

describe('<WelcomeScreen />', () => {
  test('presents the app and offers to start', async () => {
    await render(<WelcomeScreen />);

    expect(screen.getByRole('header', { name: 'Ninho' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Como funciona' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Começar' })).toBeTruthy();
  });

  test('talks about the couple house, with the pet living in it, and its hearts', async () => {
    await render(<WelcomeScreen />);

    expect(
      screen.getByText(
        /A casinha de vocês dois, com um filhote morando nela\. Cada um cuida dele pelo próprio celular\./,
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(/Cuidar do filhote rende corações para decorar a casinha/),
    ).toBeTruthy();
  });

  test('hides the decorative creatures from the screen reader', async () => {
    await render(<WelcomeScreen />);

    expect(screen.queryByRole('image')).toBeNull();
    expect(screen.getAllByRole('image', { includeHiddenElements: true })).toHaveLength(3);
  });

  test('shows the gallery buttons in development', async () => {
    setDev(true);
    await render(<WelcomeScreen />);

    expect(screen.getByRole('button', { name: GALLERY_BUTTON })).toBeTruthy();
    expect(screen.getByRole('button', { name: HOUSE_GALLERY_BUTTON })).toBeTruthy();
  });

  test('hides the gallery buttons outside development', async () => {
    setDev(false);
    await render(<WelcomeScreen />);

    expect(screen.getByRole('button', { name: 'Começar' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: GALLERY_BUTTON })).toBeNull();
    expect(screen.queryByText(GALLERY_BUTTON)).toBeNull();
    expect(screen.queryByText(HOUSE_GALLERY_BUTTON)).toBeNull();
  });
});
