/**
 * @jest-environment node
 */
import { type ReactElement } from 'react';

import { ChoiceGroup } from '@/components/choice-group';

// O projeto não tem os tipos do `react-dom` (o app não usa o DOM direto), então o tipo da
// única função usada aqui vem escrito à mão.
const { renderToStaticMarkup } = jest.requireActual<{
  renderToStaticMarkup: (element: ReactElement) => string;
}>('react-dom/server');

// Este arquivo renderiza o componente com o React Native Web, como o navegador faz, e
// confere o HTML que sai. Na web, `accessibilityState` não vira atributo ARIA (observação
// do tester na v0.3.0): a opção escolhida precisa sair como `aria-checked`.
jest.mock('react-native', () => jest.requireActual('react-native-web'));

const OPTIONS = [
  { value: 'peach', label: 'Pêssego' },
  { value: 'mint', label: 'Menta' },
] as const;

function renderHtml(value: (typeof OPTIONS)[number]['value']): string {
  return renderToStaticMarkup(
    <ChoiceGroup label="Cor" options={OPTIONS} value={value} onChange={() => {}} />,
  );
}

/** As tags de abertura que têm o `role` pedido. */
function tagsWithRole(html: string, role: string): string[] {
  return html.match(/<[a-z]+[^>]*>/g)!.filter((tag) => tag.includes(`role="${role}"`));
}

describe('<ChoiceGroup /> on the web', () => {
  test('renders a radio group named after its label', () => {
    const groups = tagsWithRole(renderHtml('mint'), 'radiogroup');

    expect(groups).toHaveLength(1);
    expect(groups[0]).toContain('aria-label="Cor"');
  });

  test('announces the chosen option with aria-checked', () => {
    const radios = tagsWithRole(renderHtml('mint'), 'radio');

    expect(radios).toHaveLength(OPTIONS.length);
    expect(radios[0]).toContain('aria-label="Pêssego"');
    expect(radios[0]).toContain('aria-checked="false"');
    expect(radios[1]).toContain('aria-label="Menta"');
    expect(radios[1]).toContain('aria-checked="true"');
  });

  test('moves aria-checked when the choice changes', () => {
    const radios = tagsWithRole(renderHtml('peach'), 'radio');

    expect(radios[0]).toContain('aria-checked="true"');
    expect(radios[1]).toContain('aria-checked="false"');
  });

  test('keeps every option reachable by keyboard', () => {
    for (const radio of tagsWithRole(renderHtml('mint'), 'radio')) {
      expect(radio).toContain('tabindex="0"');
    }
  });

  test('hides the visible title from the screen reader, since the group already has the label', () => {
    expect(renderHtml('mint')).toMatch(/<div[^>]*aria-hidden="true"[^>]*>Cor<\/div>/);
  });

  test('announces the description after the name', () => {
    const html = renderToStaticMarkup(
      <ChoiceGroup
        label="Opções"
        options={[{ value: 'a', label: 'Sofá de veludo', description: 'À venda: 30 corações' }]}
        value="a"
        onChange={() => {}}
      />,
    );

    expect(tagsWithRole(html, 'radio')[0]).toContain(
      'aria-label="Sofá de veludo, À venda: 30 corações"',
    );
  });
});
