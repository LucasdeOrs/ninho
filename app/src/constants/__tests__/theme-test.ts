import { Colors, type ThemeColor } from '@/constants/theme';
import { contrastRatio, WCAG_AA_NORMAL_TEXT } from '@/utils/contrast';

// Pares de texto sobre fundo que o app usa. Todos precisam do AA (4.5:1).
const TEXT_PAIRS: [foreground: ThemeColor, background: ThemeColor][] = [
  ['text', 'background'],
  ['text', 'surface'],
  ['text', 'surfaceMuted'],
  ['textSecondary', 'background'],
  ['textSecondary', 'surface'],
  ['textSecondary', 'surfaceMuted'],
  ['primaryText', 'background'],
  ['primaryText', 'surface'],
  ['accentText', 'background'],
  ['accentText', 'surface'],
  ['onPrimary', 'primary'],
  ['onAccent', 'accent'],
  ['onSuccess', 'success'],
];

describe.each(['light', 'dark'] as const)('%s theme', (scheme) => {
  const colors = Colors[scheme];

  test.each(TEXT_PAIRS)('%s on %s meets WCAG AA', (foreground, background) => {
    expect(contrastRatio(colors[foreground], colors[background])).toBeGreaterThanOrEqual(
      WCAG_AA_NORMAL_TEXT,
    );
  });

  test('never uses pure black or pure white as the screen background', () => {
    expect(colors.background).not.toMatch(/^#(000000|FFFFFF)$/i);
  });
});

test('light and dark themes define the same tokens', () => {
  expect(Object.keys(Colors.dark).sort()).toEqual(Object.keys(Colors.light).sort());
});
