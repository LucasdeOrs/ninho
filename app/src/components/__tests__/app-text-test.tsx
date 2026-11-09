import { render, screen } from '@testing-library/react-native';

import { AppText } from '@/components/app-text';
import { Colors, Fonts } from '@/constants/theme';
import { mockColorScheme } from '@/test-utils/color-scheme';

jest.mock('react-native/Libraries/Utilities/useColorScheme');

beforeEach(() => mockColorScheme('light'));

describe('<AppText />', () => {
  test('renders body text with Nunito and the main text color', async () => {
    await render(<AppText>Olá</AppText>);

    expect(screen.getByText('Olá')).toHaveStyle({
      fontFamily: Fonts.regular,
      fontSize: 16,
      color: Colors.light.text,
    });
  });

  test('uses the dark theme colors in dark mode', async () => {
    mockColorScheme('dark');
    await render(<AppText>Olá</AppText>);

    expect(screen.getByText('Olá')).toHaveStyle({ color: Colors.dark.text });
  });

  test('announces titles and subtitles as headers', async () => {
    await render(
      <>
        <AppText variant="title">Ninho</AppText>
        <AppText variant="subtitle">Em breve</AppText>
      </>,
    );

    expect(screen.getByRole('header', { name: 'Ninho' })).toHaveStyle({
      fontFamily: Fonts.extraBold,
    });
    expect(screen.getByRole('header', { name: 'Em breve' })).toBeTruthy();
  });

  test('does not announce body text as a header', async () => {
    await render(<AppText>Texto</AppText>);

    expect(screen.queryByRole('header')).toBeNull();
  });

  test('uses the secondary color for captions', async () => {
    await render(<AppText variant="caption">Legenda</AppText>);

    expect(screen.getByText('Legenda')).toHaveStyle({ color: Colors.light.textSecondary });
  });

  test('accepts a theme color and extra styles', async () => {
    await render(
      <AppText color="primaryText" style={{ textAlign: 'center' }}>
        Link
      </AppText>,
    );

    expect(screen.getByText('Link')).toHaveStyle({
      color: Colors.light.primaryText,
      textAlign: 'center',
    });
  });
});
