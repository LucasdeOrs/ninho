import { FURNITURE_PALETTE, HOUSE_INK, HOUSE_THEME_INK } from '@/constants/house';
import { FURNITURE_LABELS, houseDescription, SLOT_LABELS } from '@/constants/house-labels';
import { Colors } from '@/constants/theme';
import { STARTER_FURNITURE } from '@/game/config';
import { FURNITURE_IDS, HOUSE_SLOTS } from '@/game/types';
import { contrastRatio } from '@/utils/contrast';

const HEX = /^#[0-9A-F]{6}$/i;

describe('house labels', () => {
  test('every slot and every piece of furniture has a non-empty Portuguese label', () => {
    expect(Object.keys(SLOT_LABELS).sort()).toEqual([...HOUSE_SLOTS].sort());
    expect(Object.keys(FURNITURE_LABELS).sort()).toEqual([...FURNITURE_IDS].sort());
    for (const slot of HOUSE_SLOTS) expect(SLOT_LABELS[slot].trim()).not.toBe('');
    for (const id of FURNITURE_IDS) expect(FURNITURE_LABELS[id].trim()).not.toBe('');
  });

  test('labels are unique, so the screen reader can tell them apart', () => {
    expect(new Set(Object.values(SLOT_LABELS)).size).toBe(HOUSE_SLOTS.length);
    expect(new Set(Object.values(FURNITURE_LABELS)).size).toBe(FURNITURE_IDS.length);
  });

  test('describes the starter room with the furniture of every slot, in order', () => {
    expect(houseDescription(STARTER_FURNITURE)).toBe(
      'Sala da casinha com sofá simples, tapete redondo, cacto, luminária simples, ' +
        'quadro de rabisco e janela simples',
    );
  });

  test('describes a decorated room', () => {
    expect(
      houseDescription({
        sofa: 'sofa-velvet',
        rug: 'rug-fluffy',
        plant: 'plant-monstera',
        lamp: 'lamp-moon',
        painting: 'painting-stars',
        window: 'window-flowers',
      }),
    ).toBe(
      'Sala da casinha com sofá de veludo, tapete felpudo, costela-de-adão, luminária de lua, ' +
        'quadro de estrelas e janela com floreira',
    );
  });
});

describe('house colors', () => {
  test('every color is a valid hex color', () => {
    const colors = [
      ...Object.values(FURNITURE_PALETTE),
      ...Object.values(HOUSE_INK),
      ...Object.values(HOUSE_THEME_INK.light),
      ...Object.values(HOUSE_THEME_INK.dark),
    ];
    for (const color of colors) expect(color).toMatch(HEX);
  });

  test('the room changes with the theme: day in light mode, evening in dark mode', () => {
    expect(HOUSE_THEME_INK.dark.wall).not.toBe(HOUSE_THEME_INK.light.wall);
    expect(HOUSE_THEME_INK.dark.floor).not.toBe(HOUSE_THEME_INK.light.floor);
    expect(HOUSE_THEME_INK.dark.sky).not.toBe(HOUSE_THEME_INK.light.sky);
  });
});

// WCAG 1.4.11: elementos gráficos precisam de pelo menos 3:1 contra o que está em volta.
const GRAPHIC_MIN_CONTRAST = 3;

describe('house contrast', () => {
  describe.each(['light', 'dark'] as const)('%s theme', (scheme) => {
    const ink = HOUSE_THEME_INK[scheme];

    test.each(['background', 'surface'] as const)(
      'the outside outline has 3:1 against the %s (the house is drawn over it)',
      (token) => {
        expect(contrastRatio(ink.frame, Colors[scheme][token])).toBeGreaterThanOrEqual(
          GRAPHIC_MIN_CONTRAST,
        );
      },
    );

    test.each(['wall', 'wallTrim', 'floor'] as const)(
      'the furniture outline has 3:1 against the %s (the furniture is drawn over it)',
      (token) => {
        expect(contrastRatio(HOUSE_INK.outline, ink[token])).toBeGreaterThanOrEqual(
          GRAPHIC_MIN_CONTRAST,
        );
      },
    );
  });
});
