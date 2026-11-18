import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { HouseScene, petSizeForScene, resolvePlaced } from '@/components/house/house-scene';
import {
  HOUSE_BODY,
  PET_SPOT,
  SCENE_HEIGHT,
  SCENE_WIDTH,
  SLOT_BOUNDS,
  SLOT_DRAW_ORDER,
} from '@/components/house/scene-layout';
import { HOUSE_THEME_INK } from '@/constants/house';
import { houseDescription } from '@/constants/house-labels';
import { FURNITURE, STARTER_FURNITURE } from '@/game/config';
import { furnitureFor } from '@/game/house';
import { FURNITURE_IDS, HOUSE_SLOTS, type FurnitureId, type HouseSlot } from '@/game/types';
import { mockColorScheme } from '@/test-utils/color-scheme';

jest.mock('react-native/Libraries/Utilities/useColorScheme');

beforeEach(() => mockColorScheme('light'));

/** Como o react-native-svg guarda uma cor nos testes: um número ARGB. */
function svgColor(hex: string) {
  return { type: 0, payload: (0xff000000 | parseInt(hex.slice(1), 16)) >>> 0 };
}

/** A sala com o móvel `id` no lugar dele e os móveis iniciais nos outros. */
function roomWith(id: FurnitureId): Record<HouseSlot, FurnitureId> {
  return { ...STARTER_FURNITURE, [FURNITURE[id].slot]: id };
}

const hidden = { includeHiddenElements: true } as const;

describe('<HouseScene />', () => {
  test('is one image described in Portuguese, with the furniture of every slot', async () => {
    await render(<HouseScene placed={STARTER_FURNITURE} />);

    expect(screen.getByRole('image', { name: houseDescription(STARTER_FURNITURE) })).toBeTruthy();
  });

  test.each(FURNITURE_IDS)('draws %s in its slot, and only one piece per slot', async (id) => {
    const placed = roomWith(id);
    await render(<HouseScene placed={placed} />);

    expect(screen.getByRole('image', { name: houseDescription(placed) })).toBeTruthy();
    for (const other of FURNITURE_IDS) {
      if (Object.values(placed).includes(other)) {
        expect(screen.getByTestId(`furniture-${other}`, hidden)).toBeTruthy();
      } else {
        expect(screen.queryByTestId(`furniture-${other}`, hidden)).toBeNull();
      }
    }
  });

  test('draws the room and its walls', async () => {
    await render(<HouseScene placed={STARTER_FURNITURE} />);

    expect(screen.getByTestId('house-room', hidden)).toBeTruthy();
    expect(screen.getByTestId('house-wall', hidden)).toBeTruthy();
  });

  test('defaults to 320 points wide, keeping the proportion of the scene', async () => {
    await render(<HouseScene placed={STARTER_FURNITURE} testID="scene" />);

    expect(screen.getByTestId('scene')).toHaveStyle({
      width: 320,
      height: (320 * SCENE_HEIGHT) / SCENE_WIDTH,
    });
  });

  test('uses the given size', async () => {
    await render(<HouseScene placed={STARTER_FURNITURE} size={180} testID="scene" />);

    expect(screen.getByTestId('scene')).toHaveStyle({
      width: 180,
      height: (180 * SCENE_HEIGHT) / SCENE_WIDTH,
    });
  });

  test('accepts a custom accessibility label', async () => {
    await render(<HouseScene placed={STARTER_FURNITURE} accessibilityLabel="A casinha" />);

    expect(screen.getByRole('image', { name: 'A casinha' })).toBeTruthy();
  });

  test('has no pet spot when there is no pet', async () => {
    await render(<HouseScene placed={STARTER_FURNITURE} />);

    expect(screen.queryByTestId('house-pet-spot')).toBeNull();
  });

  test('puts the pet on the rug, in front of the sofa, scaled with the scene', async () => {
    const size = 360 * 2;
    await render(
      <HouseScene placed={STARTER_FURNITURE} size={size}>
        <Text>Filhote</Text>
      </HouseScene>,
    );

    expect(screen.getByTestId('house-pet-spot')).toHaveStyle({
      position: 'absolute',
      left: PET_SPOT.x * 2,
      top: PET_SPOT.y * 2,
      width: PET_SPOT.width * 2,
      height: PET_SPOT.height * 2,
    });
    // O filhote não fica escondido dentro da imagem da sala: o leitor de tela chega nele.
    expect(screen.getByText('Filhote')).toBeTruthy();
    expect(screen.getByRole('image', { name: houseDescription(STARTER_FURNITURE) })).toBeTruthy();
  });

  test('draws the starter piece when a slot holds furniture of another slot', async () => {
    await render(<HouseScene placed={{ ...STARTER_FURNITURE, sofa: 'lamp-moon' }} />);

    expect(screen.getByTestId('furniture-sofa-plain', hidden)).toBeTruthy();
    expect(screen.queryByTestId('furniture-lamp-moon', hidden)).toBeNull();
    expect(screen.getByRole('image', { name: houseDescription(STARTER_FURNITURE) })).toBeTruthy();
  });

  test.each(['light', 'dark'] as const)('uses the %s theme colors for the room', async (scheme) => {
    mockColorScheme(scheme);
    await render(<HouseScene placed={STARTER_FURNITURE} />);

    expect(screen.getByTestId('house-wall', hidden)).toHaveProp(
      'fill',
      svgColor(HOUSE_THEME_INK[scheme].wall),
    );
    expect(screen.getByTestId('house-frame', hidden)).toHaveProp(
      'stroke',
      svgColor(HOUSE_THEME_INK[scheme].frame),
    );
  });
});

describe('petSizeForScene', () => {
  test('scales the pet spot with the width of the scene', () => {
    expect(petSizeForScene(SCENE_WIDTH)).toBe(PET_SPOT.width);
    expect(petSizeForScene(SCENE_WIDTH / 2)).toBe(PET_SPOT.width / 2);
  });
});

describe('resolvePlaced', () => {
  test('keeps furniture that belongs to its slot', () => {
    const placed = roomWith('window-curtains');

    expect(resolvePlaced(placed)).toEqual(placed);
  });

  test('swaps furniture from another slot, or unknown, for the starter piece', () => {
    const broken = {
      ...STARTER_FURNITURE,
      rug: 'sofa-cloud',
      plant: 'not-a-plant',
    } as unknown as Record<HouseSlot, FurnitureId>;

    expect(resolvePlaced(broken)).toEqual(STARTER_FURNITURE);
  });
});

describe('scene layout', () => {
  const inside = (box: { x: number; y: number; width: number; height: number }) =>
    box.x >= HOUSE_BODY.x &&
    box.y >= HOUSE_BODY.y &&
    box.x + box.width <= HOUSE_BODY.x + HOUSE_BODY.width &&
    box.y + box.height <= HOUSE_BODY.y + HOUSE_BODY.height;

  test('every slot and the pet spot fit inside the house', () => {
    for (const slot of HOUSE_SLOTS) expect(inside(SLOT_BOUNDS[slot])).toBe(true);
    expect(inside(PET_SPOT)).toBe(true);
  });

  test('draws every slot exactly once', () => {
    expect([...SLOT_DRAW_ORDER].sort()).toEqual([...HOUSE_SLOTS].sort());
  });

  test('has three options for every slot, as in the house rules', () => {
    for (const slot of HOUSE_SLOTS) expect(furnitureFor(slot)).toHaveLength(3);
  });
});
