import { render, screen } from '@testing-library/react-native';

import { FurniturePreview } from '@/components/house/furniture-preview';
import { FURNITURE_LABELS } from '@/constants/house-labels';
import { FURNITURE_IDS } from '@/game/types';
import { mockColorScheme } from '@/test-utils/color-scheme';

jest.mock('react-native/Libraries/Utilities/useColorScheme');

beforeEach(() => mockColorScheme('light'));

const hidden = { includeHiddenElements: true } as const;

describe('<FurniturePreview />', () => {
  test.each(FURNITURE_IDS)('draws %s alone, named in Portuguese', async (id) => {
    await render(<FurniturePreview id={id} />);

    expect(screen.getByRole('image', { name: FURNITURE_LABELS[id] })).toBeTruthy();
    expect(screen.getByTestId(`furniture-${id}`, hidden)).toBeTruthy();
    for (const other of FURNITURE_IDS) {
      if (other !== id) expect(screen.queryByTestId(`furniture-${other}`, hidden)).toBeNull();
    }
  });

  test('defaults to 96 points', async () => {
    await render(<FurniturePreview id="sofa-cloud" testID="preview" />);

    expect(screen.getByTestId('preview')).toHaveStyle({ width: 96, height: 96 });
  });

  test('uses the given size and label', async () => {
    await render(
      <FurniturePreview id="lamp-moon" size={56} accessibilityLabel="Comprar" testID="preview" />,
    );

    expect(screen.getByTestId('preview')).toHaveStyle({ width: 56, height: 56 });
    expect(screen.getByRole('image', { name: 'Comprar' })).toBeTruthy();
  });

  test('also draws in the dark theme', async () => {
    mockColorScheme('dark');
    await render(<FurniturePreview id="window-flowers" />);

    expect(screen.getByRole('image', { name: FURNITURE_LABELS['window-flowers'] })).toBeTruthy();
  });
});
