import { render, screen } from '@testing-library/react-native';

import HomeScreen from '@/app/index';

const GALLERY_BUTTON = 'Galeria de criaturas (dev)';
const originalDev = __DEV__;

// `__DEV__` is a global read at render time; Jest lets us flip it to simulate a release build.
function setDev(value: boolean) {
  (globalThis as unknown as { __DEV__: boolean }).__DEV__ = value;
}

afterEach(() => setDev(originalDev));

describe('<HomeScreen />', () => {
  test('shows the creature gallery button in development', async () => {
    setDev(true);
    await render(<HomeScreen />);

    expect(screen.getByRole('button', { name: GALLERY_BUTTON })).toBeTruthy();
  });

  test('hides the creature gallery button outside development', async () => {
    setDev(false);
    await render(<HomeScreen />);

    expect(screen.getByRole('header', { name: 'Ninho' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: GALLERY_BUTTON })).toBeNull();
    expect(screen.queryByText(GALLERY_BUTTON)).toBeNull();
  });
});
