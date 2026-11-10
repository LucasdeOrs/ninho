import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { TextInput, type TextInputInstance } from 'react-native';

import { TextField } from '@/components/text-field';
import { Colors, MinTouchTarget } from '@/constants/theme';
import { mockColorScheme } from '@/test-utils/color-scheme';

jest.mock('react-native/Libraries/Utilities/useColorScheme');

beforeEach(() => mockColorScheme('light'));

describe('<TextField />', () => {
  test('shows the label and uses it as the accessibility label of the field', async () => {
    await render(<TextField label="Seu nome" value="" onChangeText={() => {}} />);

    expect(screen.getByLabelText('Seu nome')).toBeTruthy();
    expect(screen.getByText('Seu nome', { includeHiddenElements: true })).toBeTruthy();
  });

  test('reports what is typed', async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Seu nome" value="" onChangeText={onChangeText} />);

    await fireEvent.changeText(screen.getByLabelText('Seu nome'), 'Ana');

    expect(onChangeText).toHaveBeenCalledWith('Ana');
  });

  test('has a touch area of at least 44 pt', async () => {
    await render(<TextField label="Seu nome" value="" onChangeText={() => {}} />);

    const { minHeight } = screen
      .getByLabelText('Seu nome')
      .props.style.reduce((merged: object, style: object) => ({ ...merged, ...style }), {});
    expect(minHeight).toBeGreaterThanOrEqual(MinTouchTarget);
  });

  test('hands its ref to the text input, so the focus can be moved to it', async () => {
    const ref = createRef<TextInputInstance>();
    await render(<TextField ref={ref} label="Seu nome" value="" onChangeText={() => {}} />);

    expect(ref.current).toBeInstanceOf(TextInput);
    expect(ref.current).toMatchObject({
      props: expect.objectContaining({ accessibilityLabel: 'Seu nome' }),
    });
  });

  test('announces the error as an alert, without a contradicting aria-live', async () => {
    await render(
      <TextField label="Seu nome" value="" onChangeText={() => {}} error="Digite o seu nome." />,
    );

    expect(screen.getByRole('alert').props['aria-live']).toBeUndefined();
  });

  test('shows no error and is not marked invalid by default', async () => {
    await render(<TextField label="Seu nome" value="Ana" onChangeText={() => {}} />);

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByLabelText('Seu nome').props['aria-invalid']).toBe(false);
  });

  test('shows the error, announces it and marks the field as invalid', async () => {
    await render(
      <TextField label="Seu nome" value="" onChangeText={() => {}} error="Digite o seu nome." />,
    );

    const field = screen.getByLabelText('Seu nome');
    expect(screen.getByRole('alert')).toHaveTextContent('Digite o seu nome.');
    expect(field.props['aria-invalid']).toBe(true);
    expect(field).toHaveProp('accessibilityHint', 'Digite o seu nome.');
    expect(field).toHaveStyle({ borderColor: Colors.light.primaryText, borderWidth: 2 });
  });

  test('treats an empty error as no error', async () => {
    await render(<TextField label="Seu nome" value="" onChangeText={() => {}} error="" />);

    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('highlights the border while focused and still calls onFocus and onBlur', async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await render(
      <TextField
        label="Seu nome"
        value=""
        onChangeText={() => {}}
        onFocus={onFocus}
        onBlur={onBlur}
      />,
    );
    const field = screen.getByLabelText('Seu nome');
    expect(field).toHaveStyle({ borderColor: Colors.light.border, borderWidth: 1 });

    await fireEvent(field, 'focus');
    expect(field).toHaveStyle({ borderColor: Colors.light.accentText, borderWidth: 2 });
    expect(onFocus).toHaveBeenCalledTimes(1);

    await fireEvent(field, 'blur');
    expect(field).toHaveStyle({ borderColor: Colors.light.border, borderWidth: 1 });
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  test('uses the dark theme colors in dark mode', async () => {
    mockColorScheme('dark');
    await render(
      <TextField label="Seu nome" value="" onChangeText={() => {}} error="Digite o seu nome." />,
    );

    expect(screen.getByLabelText('Seu nome')).toHaveStyle({
      color: Colors.dark.text,
      backgroundColor: Colors.dark.surfaceMuted,
      borderColor: Colors.dark.primaryText,
    });
    expect(screen.getByRole('alert')).toHaveStyle({ color: Colors.dark.primaryText });
  });
});
