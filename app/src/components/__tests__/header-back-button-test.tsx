import { fireEvent, render, screen } from '@testing-library/react-native';

import { HeaderBackButton } from '@/components/header-back-button';
import { MinTouchTarget } from '@/constants/theme';
import { mockColorScheme } from '@/test-utils/color-scheme';

jest.mock('react-native/Libraries/Utilities/useColorScheme');

beforeEach(() => mockColorScheme('light'));

describe('<HeaderBackButton />', () => {
  test('is announced as a button called "Voltar"', async () => {
    await render(<HeaderBackButton onPress={() => {}} />);

    expect(screen.getByRole('button', { name: 'Voltar' })).toBeTruthy();
  });

  test('accepts another label', async () => {
    await render(<HeaderBackButton onPress={() => {}} accessibilityLabel="Voltar aos nomes" />);

    expect(screen.getByRole('button', { name: 'Voltar aos nomes' })).toBeTruthy();
  });

  test('calls onPress when pressed', async () => {
    const onPress = jest.fn();
    await render(<HeaderBackButton onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('has a touch area of at least 44 pt', async () => {
    await render(<HeaderBackButton onPress={() => {}} />);

    expect(screen.getByRole('button')).toHaveStyle({
      minWidth: MinTouchTarget,
      minHeight: MinTouchTarget,
    });
  });
});
