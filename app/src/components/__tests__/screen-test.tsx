import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Screen, type ScreenProps } from '@/components/screen';
import { MaxContentWidth } from '@/constants/theme';

/** Renderiza a moldura e devolve as três camadas dela: conteúdo, rolagem e área segura. */
async function renderScreen(props: ScreenProps = {}) {
  await render(
    <Screen {...props}>
      <Text>Conteúdo</Text>
    </Screen>,
  );
  const content = screen.getByText('Conteúdo').parent!;
  const scroll = content.parent!.parent!;
  const safeArea = scroll.parent!;
  return { content, scroll, safeArea };
}

describe('<Screen />', () => {
  test('renders its content inside a scroll view, limited to the maximum width', async () => {
    const { content, scroll } = await renderScreen();

    expect(screen.getByText('Conteúdo')).toBeTruthy();
    expect(content).toHaveStyle({ width: '100%', maxWidth: MaxContentWidth });
    expect(scroll.type).toBe('RCTScrollView');
  });

  test('lets a button be pressed with the keyboard open', async () => {
    const { scroll } = await renderScreen();

    expect(scroll).toHaveProp('keyboardShouldPersistTaps', 'handled');
  });

  test('respects every safe area edge by default', async () => {
    const { safeArea } = await renderScreen();

    expect(safeArea.props.edges).toEqual({
      top: 'additive',
      right: 'additive',
      bottom: 'additive',
      left: 'additive',
    });
  });

  test('leaves the top edge to the header when there is one', async () => {
    const { safeArea } = await renderScreen({ withHeader: true });

    expect(safeArea.props.edges).toEqual({
      top: 'off',
      right: 'additive',
      bottom: 'additive',
      left: 'additive',
    });
  });

  test('centers short content only when asked', async () => {
    const centered = expect.arrayContaining([{ justifyContent: 'center' }]);

    const plain = await renderScreen();
    expect(plain.scroll.props.contentContainerStyle).not.toEqual(centered);
    screen.unmount();

    const asked = await renderScreen({ centered: true });
    expect(asked.scroll.props.contentContainerStyle).toEqual(centered);
  });
});
