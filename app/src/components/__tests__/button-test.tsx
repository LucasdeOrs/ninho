import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '@/components/button';
import { Colors, MinTouchTarget } from '@/constants/theme';
import { mockColorScheme } from '@/test-utils/color-scheme';

jest.mock('react-native/Libraries/Utilities/useColorScheme');

beforeEach(() => mockColorScheme('light'));

describe('<Button />', () => {
  test('is announced as a button labelled with its text', async () => {
    await render(<Button label="Alimentar" onPress={() => {}} />);

    expect(screen.getByRole('button', { name: 'Alimentar' })).toBeTruthy();
    expect(screen.getByText('Alimentar')).toBeTruthy();
  });

  test('uses a custom accessibility label when given', async () => {
    await render(<Button label="+" accessibilityLabel="Adicionar lembrete" onPress={() => {}} />);

    expect(screen.getByRole('button', { name: 'Adicionar lembrete' })).toBeTruthy();
  });

  test('has a touch area of at least 44 pt, even with a short label', async () => {
    await render(<Button label="+" accessibilityLabel="Adicionar" onPress={() => {}} />);

    expect(MinTouchTarget).toBeGreaterThanOrEqual(44);
    expect(screen.getByRole('button')).toHaveStyle({
      minHeight: MinTouchTarget,
      minWidth: MinTouchTarget,
    });
  });

  test('keeps the 44 pt touch area when a custom style is passed', async () => {
    await render(<Button label="Ok" style={{ marginTop: 8 }} onPress={() => {}} />);

    expect(screen.getByRole('button')).toHaveStyle({ minHeight: MinTouchTarget, marginTop: 8 });
  });

  test('calls onPress when pressed', async () => {
    const onPress = jest.fn();
    await render(<Button label="Alimentar" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Alimentar' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('does not call onPress and is announced as disabled when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Alimentar" onPress={onPress} disabled />);

    const button = screen.getByRole('button', { name: 'Alimentar' });
    await fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });

  test('is announced as enabled by default', async () => {
    await render(<Button label="Alimentar" onPress={() => {}} />);

    expect(screen.getByRole('button')).toBeEnabled();
  });

  test('uses the primary color by default and the accent color for secondary', async () => {
    await render(
      <>
        <Button label="Principal" onPress={() => {}} />
        <Button label="Outra" variant="secondary" onPress={() => {}} />
      </>,
    );

    expect(screen.getByRole('button', { name: 'Principal' })).toHaveStyle({
      backgroundColor: Colors.light.primary,
    });
    expect(screen.getByText('Principal')).toHaveStyle({ color: Colors.light.onPrimary });
    expect(screen.getByRole('button', { name: 'Outra' })).toHaveStyle({
      backgroundColor: Colors.light.accent,
    });
    expect(screen.getByText('Outra')).toHaveStyle({ color: Colors.light.onAccent });
  });

  test('uses the dark theme colors in dark mode', async () => {
    mockColorScheme('dark');
    await render(<Button label="Outra" variant="secondary" onPress={() => {}} />);

    expect(screen.getByRole('button')).toHaveStyle({ backgroundColor: Colors.dark.accent });
    expect(screen.getByText('Outra')).toHaveStyle({ color: Colors.dark.onAccent });
  });
});
