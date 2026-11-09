import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

function Greeting({ name }: { name: string }) {
  return <Text>Olá, {name}</Text>;
}

describe('<Greeting />', () => {
  test('renders the name', async () => {
    await render(<Greeting name="Ninho" />);

    expect(screen.getByText('Olá, Ninho')).toBeTruthy();
  });

  test('does not render a name that was not passed', async () => {
    await render(<Greeting name="Ninho" />);

    expect(screen.queryByText('Olá, Bolinha')).toBeNull();
  });
});
