/**
 * @jest-environment node
 */
import { type ReactElement } from 'react';

import { NeedBar } from '@/components/need-bar';

// O projeto não tem os tipos do `react-dom` (o app não usa o DOM direto), então o tipo da
// única função usada aqui vem escrito à mão.
const { renderToStaticMarkup } = jest.requireActual<{
  renderToStaticMarkup: (element: ReactElement) => string;
}>('react-dom/server');

// Renderiza com o React Native Web, como o navegador faz, e confere o HTML: a barra precisa
// chegar ao leitor de tela da web com o nome e o valor.
jest.mock('react-native', () => jest.requireActual('react-native-web'));

function progressbarTag(element: ReactElement): string {
  const html = renderToStaticMarkup(element);
  const tags = html.match(/<[a-z]+[^>]*>/g)!.filter((tag) => tag.includes('role="progressbar"'));
  expect(tags).toHaveLength(1);
  return tags[0];
}

describe('<NeedBar /> on the web', () => {
  test('renders a progress bar with the name and the value', () => {
    const tag = progressbarTag(<NeedBar label="Fome" value={70} valueText="70 por cento" />);

    expect(tag).toContain('aria-label="Fome"');
    expect(tag).toContain('aria-valuemin="0"');
    expect(tag).toContain('aria-valuemax="100"');
    expect(tag).toContain('aria-valuenow="70"');
    expect(tag).toContain('aria-valuetext="70 por cento"');
  });

  test('says a low need in the value text', () => {
    const tag = progressbarTag(
      <NeedBar label="Limpeza" value={10} low valueText="10 por cento, baixa" />,
    );

    expect(tag).toContain('aria-valuetext="10 por cento, baixa"');
  });
});
