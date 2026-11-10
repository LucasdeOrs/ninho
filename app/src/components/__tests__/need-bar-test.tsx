import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { NeedBar } from '@/components/need-bar';
import { Colors } from '@/constants/theme';
import { mockColorScheme } from '@/test-utils/color-scheme';
import { contrastRatio } from '@/utils/contrast';

jest.mock('react-native/Libraries/Utilities/useColorScheme');

beforeEach(() => mockColorScheme('light'));

function fillStyle() {
  return StyleSheet.flatten(screen.getByTestId('need-bar-fill').props.style);
}

describe('<NeedBar />', () => {
  test('is announced as a progress bar with the name and the value', async () => {
    await render(<NeedBar label="Fome" value={70} valueText="70 por cento" />);

    expect(screen.getByRole('progressbar', { name: 'Fome' })).toHaveAccessibilityValue({
      min: 0,
      max: 100,
      now: 70,
      text: '70 por cento',
    });
  });

  test('writes the value next to the name and fills the bar to it', async () => {
    await render(<NeedBar label="Energia" value={35} valueText="35 por cento" />);

    expect(screen.getByText('Energia')).toBeTruthy();
    expect(screen.getByText('35%')).toBeTruthy();
    expect(fillStyle().width).toBe('35%');
    expect(fillStyle().backgroundColor).toBe(Colors.light.accentText);
  });

  test('marks a low need in words and with another color', async () => {
    await render(<NeedBar label="Fome" value={12} low valueText="12 por cento, baixa" />);

    expect(screen.getByText('12% · baixa')).toBeTruthy();
    expect(fillStyle().backgroundColor).toBe(Colors.light.primaryText);
  });

  test('keeps the bar between 0 and 100', async () => {
    await render(<NeedBar label="Fome" value={130} valueText="" />);
    expect(fillStyle().width).toBe('100%');

    await render(<NeedBar label="Fome" value={-5} valueText="" />);
    expect(fillStyle().width).toBe('0%');
  });

  test.each(['light', 'dark'] as const)(
    'the fill stands out from the track and the card in the %s theme (3:1)',
    (scheme) => {
      const colors = Colors[scheme];
      for (const fill of [colors.accentText, colors.primaryText]) {
        expect(contrastRatio(fill, colors.surfaceMuted)).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(fill, colors.surface)).toBeGreaterThanOrEqual(3);
      }
    },
  );
});
