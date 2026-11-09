import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Card } from '@/components/card';
import { Colors, MinTouchTarget } from '@/constants/theme';
import { mockColorScheme } from '@/test-utils/color-scheme';

jest.mock('react-native/Libraries/Utilities/useColorScheme');

beforeEach(() => mockColorScheme('light'));

describe('<Card />', () => {
  test('renders its content on the surface color', async () => {
    await render(
      <Card testID="card">
        <Text>Conteúdo</Text>
      </Card>,
    );

    expect(screen.getByText('Conteúdo')).toBeTruthy();
    expect(screen.getByTestId('card')).toHaveStyle({ backgroundColor: Colors.light.surface });
  });

  test('uses the dark surface in dark mode', async () => {
    mockColorScheme('dark');
    await render(<Card testID="card" />);

    expect(screen.getByTestId('card')).toHaveStyle({ backgroundColor: Colors.dark.surface });
  });

  test('is not a button when it has no onPress', async () => {
    await render(<Card accessibilityLabel="Resumo" />);

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByLabelText('Resumo')).toBeTruthy();
  });

  test('becomes a labelled button with a 44 pt touch area when it has onPress', async () => {
    const onPress = jest.fn();
    await render(
      <Card accessibilityLabel="Ver o filhote" onPress={onPress}>
        <Text>Bolinha</Text>
      </Card>,
    );

    const card = screen.getByRole('button', { name: 'Ver o filhote' });
    expect(card).toHaveStyle({ minHeight: MinTouchTarget, minWidth: MinTouchTarget });

    await fireEvent.press(card);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
