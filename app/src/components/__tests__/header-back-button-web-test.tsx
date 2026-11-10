/**
 * @jest-environment node
 */
import { useColorScheme } from 'react-native';
import { type ReactElement } from 'react';

import { HeaderBackButton } from '@/components/header-back-button';
import { Colors } from '@/constants/theme';

// Renderiza com o React Native Web, como o navegador faz, e confere o HTML. O botão voltar
// padrão do Expo Router sai em inglês na web ("..., back" ou "Go back"); este precisa sair
// como "Voltar".
jest.mock('react-native', () => {
  const web = jest.requireActual('react-native-web');
  return { ...web, useColorScheme: jest.fn(() => 'light') };
});
// A versão web do react-native-svg não carrega no Jest (ela puxa os componentes nativos).
// Aqui a seta vira `<svg>` e `<path>` simples, com as mesmas props: o que se confere é o que
// o botão passa para o desenho (cor e `aria-hidden`), não o react-native-svg em si.
jest.mock('react-native-svg', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const pick = (props: Record<string, unknown>, keys: string[]) =>
    Object.fromEntries(keys.filter((key) => key in props).map((key) => [key, props[key]]));
  return {
    __esModule: true,
    default: ({ children, ...props }: Record<string, unknown>) =>
      createElement('svg', pick(props, ['width', 'height']), children as never),
    Path: (props: Record<string, unknown>) =>
      createElement('path', pick(props, ['d', 'stroke', 'strokeWidth'])),
  };
});

// O projeto não tem os tipos do `react-dom` (o app não usa o DOM direto), então o tipo da
// única função usada aqui vem escrito à mão.
const { renderToStaticMarkup } = jest.requireActual<{
  renderToStaticMarkup: (element: ReactElement) => string;
}>('react-dom/server');

function renderHtml(): string {
  return renderToStaticMarkup(<HeaderBackButton onPress={() => {}} />);
}

describe('<HeaderBackButton /> on the web', () => {
  test('is a button announced as "Voltar"', () => {
    const html = renderHtml();

    expect(html).toMatch(/<[a-z]+[^>]*role="button"[^>]*>/);
    expect(html).toContain('aria-label="Voltar"');
    expect(html).not.toMatch(/back/i);
  });

  test('can be reached by keyboard', () => {
    expect(renderHtml()).toContain('tabindex="0"');
  });

  test('hides the arrow from the screen reader', () => {
    expect(renderHtml()).toMatch(/<div[^>]*aria-hidden="true"[^>]*><svg/);
  });

  test.each(['light', 'dark'] as const)(
    'draws the arrow with the %s theme text color',
    (scheme) => {
      jest.mocked(useColorScheme).mockReturnValue(scheme);

      expect(renderHtml()).toContain(`stroke="${Colors[scheme].text}"`);
    },
  );
});
