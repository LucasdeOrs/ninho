import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ChoiceGroup } from '@/components/choice-group';
import { Colors, MinTouchTarget } from '@/constants/theme';
import { mockColorScheme } from '@/test-utils/color-scheme';

jest.mock('react-native/Libraries/Utilities/useColorScheme');

beforeEach(() => mockColorScheme('light'));

const OPTIONS = [
  { value: 'peach', label: 'Pêssego' },
  { value: 'mint', label: 'Menta' },
  { value: 'sky', label: 'Céu' },
] as const;

type Value = (typeof OPTIONS)[number]['value'];

function renderGroup(value: Value, onChange: (value: Value) => void = () => {}) {
  return render(<ChoiceGroup label="Cor" options={OPTIONS} value={value} onChange={onChange} />);
}

describe('<ChoiceGroup />', () => {
  test('is a radio group named after its label, with one radio per option', async () => {
    await renderGroup('peach');

    // O grupo não é `accessible` de propósito: no celular, isso juntaria as opções num
    // elemento só. Por isso a busca é pelo texto do título, e não por `getByRole`.
    const title = screen.getByText('Cor', { includeHiddenElements: true });
    const group = title.parent!.children[1];
    expect(group).toMatchObject({ props: { role: 'radiogroup', 'aria-label': 'Cor' } });
    expect(screen.getAllByRole('radio')).toHaveLength(OPTIONS.length);
    for (const option of OPTIONS) {
      expect(screen.getByRole('radio', { name: option.label })).toBeTruthy();
    }
  });

  test('announces only the chosen option as checked', async () => {
    await renderGroup('mint');

    expect(screen.getByRole('radio', { name: 'Menta' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Pêssego' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Céu' })).not.toBeChecked();
    expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(1);
  });

  test('reports the option that was pressed', async () => {
    const onChange = jest.fn();
    await renderGroup('peach', onChange);

    await fireEvent.press(screen.getByRole('radio', { name: 'Céu' }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('sky');
  });

  test('moves the checked state when the value changes', async () => {
    const { rerender } = await renderGroup('peach');

    await rerender(<ChoiceGroup label="Cor" options={OPTIONS} value="sky" onChange={() => {}} />);

    expect(screen.getByRole('radio', { name: 'Céu' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Pêssego' })).not.toBeChecked();
  });

  test('shows the choice with a thicker border and bolder name, not only with color', async () => {
    await renderGroup('mint');

    expect(screen.getByRole('radio', { name: 'Menta' })).toHaveStyle({
      borderWidth: 3,
      borderColor: Colors.light.primaryText,
    });
    expect(screen.getByRole('radio', { name: 'Pêssego' })).toHaveStyle({
      borderWidth: 1,
      borderColor: Colors.light.border,
    });
    expect(screen.getByText('Menta').props.style).not.toEqual(
      screen.getByText('Pêssego').props.style,
    );
  });

  test('gives every option a touch area of at least 44 pt', async () => {
    await renderGroup('peach');

    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toHaveStyle({ minHeight: MinTouchTarget, minWidth: MinTouchTarget });
    }
  });

  test('draws an icon per option, hidden from the screen reader', async () => {
    await render(
      <ChoiceGroup
        label="Cor"
        options={OPTIONS}
        value="mint"
        onChange={() => {}}
        renderIcon={(value, selected) => <Text>{`${value}:${selected}`}</Text>}
      />,
    );

    expect(screen.queryByText('mint:true')).toBeNull();
    expect(screen.getByText('mint:true', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('peach:false', { includeHiddenElements: true })).toBeTruthy();
  });

  test('uses the dark theme colors in dark mode', async () => {
    mockColorScheme('dark');
    await renderGroup('mint');

    expect(screen.getByRole('radio', { name: 'Menta' })).toHaveStyle({
      borderColor: Colors.dark.primaryText,
      backgroundColor: Colors.dark.surfaceMuted,
    });
  });

  test('shows a description under each name and announces it after the name', async () => {
    await render(
      <ChoiceGroup
        label="Opções"
        options={[
          { value: 'a', label: 'Sofá simples', description: 'Na sala' },
          { value: 'b', label: 'Sofá de veludo' },
        ]}
        value="a"
        onChange={() => {}}
      />,
    );

    expect(screen.getByText('Na sala')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Sofá simples, Na sala' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Sofá de veludo' })).not.toBeChecked();
  });
});
