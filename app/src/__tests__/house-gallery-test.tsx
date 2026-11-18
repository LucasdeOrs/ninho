import { fireEvent, render, screen } from '@testing-library/react-native';

import HouseGalleryScreen from '@/app/dev/house';
import { FURNITURE_LABELS, houseDescription, SLOT_LABELS } from '@/constants/house-labels';
import { STARTER_FURNITURE } from '@/game/config';
import { FURNITURE_IDS, HOUSE_SLOTS } from '@/game/types';

const DECORATED = {
  sofa: 'sofa-cloud',
  rug: 'rug-fluffy',
  plant: 'plant-monstera',
  lamp: 'lamp-moon',
  painting: 'painting-stars',
  window: 'window-flowers',
} as const;

describe('house gallery (dev)', () => {
  test('starts with the starter room and the sample pet', async () => {
    await render(<HouseGalleryScreen />);

    expect(screen.getByRole('image', { name: houseDescription(STARTER_FURNITURE) })).toBeTruthy();
    expect(screen.getByRole('image', { name: 'Filhote de exemplo' })).toBeTruthy();
  });

  test('shows every piece of furniture alone', async () => {
    await render(<HouseGalleryScreen />);

    for (const id of FURNITURE_IDS) {
      expect(screen.getByRole('image', { name: FURNITURE_LABELS[id] })).toBeTruthy();
    }
  });

  test('has one choice per slot, with the furniture placed there checked', async () => {
    await render(<HouseGalleryScreen />);

    for (const slot of HOUSE_SLOTS) {
      expect(
        screen.getAllByText(SLOT_LABELS[slot], { includeHiddenElements: true }).length,
      ).toBeGreaterThan(0);
      expect(
        screen.getByRole('radio', { name: FURNITURE_LABELS[STARTER_FURNITURE[slot]] }),
      ).toBeChecked();
    }
  });

  test('places the chosen furniture in the room', async () => {
    await render(<HouseGalleryScreen />);

    await fireEvent.press(screen.getByRole('radio', { name: FURNITURE_LABELS['sofa-velvet'] }));

    expect(screen.getByRole('radio', { name: FURNITURE_LABELS['sofa-velvet'] })).toBeChecked();
    expect(
      screen.getByRole('image', {
        name: houseDescription({ ...STARTER_FURNITURE, sofa: 'sofa-velvet' }),
      }),
    ).toBeTruthy();
  });

  test('switches every slot at once with the presets', async () => {
    await render(<HouseGalleryScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Opções de 60' }));
    expect(screen.getByRole('image', { name: houseDescription(DECORATED) })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Móveis iniciais' }));
    expect(screen.getByRole('image', { name: houseDescription(STARTER_FURNITURE) })).toBeTruthy();
  });

  test('hides and shows the sample pet', async () => {
    await render(<HouseGalleryScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Esconder o filhote' }));
    expect(screen.queryByRole('image', { name: 'Filhote de exemplo' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Mostrar o filhote' }));
    expect(screen.getByRole('image', { name: 'Filhote de exemplo' })).toBeTruthy();
  });
});
