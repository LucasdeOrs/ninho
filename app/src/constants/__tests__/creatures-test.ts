import {
  COLOR_LABELS,
  creatureDescription,
  creatureLook,
  MOOD_LABELS,
  SPECIES_LABELS,
} from '@/constants/creature-labels';
import {
  CREATURE_COLORS,
  CREATURE_INK,
  CREATURE_PALETTES,
  CREATURE_ROOM_INK,
  CREATURE_THEME_INK,
  MOODS,
  SPECIES,
} from '@/constants/creatures';
import { FURNITURE_PALETTE, HOUSE_THEME_INK } from '@/constants/house';
import { Colors } from '@/constants/theme';
import { contrastRatio } from '@/utils/contrast';

const HEX = /^#[0-9A-F]{6}$/i;

describe('creature constants', () => {
  test('has 3 species, the 6 moods and at least 6 colors', () => {
    expect(SPECIES).toHaveLength(3);
    expect(MOODS).toEqual(['happy', 'normal', 'sad', 'hungry', 'sleepy', 'dirty']);
    expect(CREATURE_COLORS.length).toBeGreaterThanOrEqual(6);
  });

  test.each(CREATURE_COLORS)('the %s palette has valid, distinct tones', (color) => {
    const { body, shade, belly } = CREATURE_PALETTES[color];

    for (const tone of [body, shade, belly]) {
      expect(tone).toMatch(HEX);
    }
    expect(new Set([body, shade, belly]).size).toBe(3);
  });

  test('every color has a different body tone', () => {
    const bodies = CREATURE_COLORS.map((color) => CREATURE_PALETTES[color].body);

    expect(new Set(bodies).size).toBe(bodies.length);
  });
});

describe('creature labels', () => {
  test('every species, mood and color has a non-empty Portuguese label', () => {
    for (const species of SPECIES) expect(SPECIES_LABELS[species].trim()).not.toBe('');
    for (const mood of MOODS) expect(MOOD_LABELS[mood].trim()).not.toBe('');
    for (const color of CREATURE_COLORS) expect(COLOR_LABELS[color].trim()).not.toBe('');
  });

  test('labels are unique, so the screen reader can tell them apart', () => {
    expect(new Set(Object.values(SPECIES_LABELS)).size).toBe(SPECIES.length);
    expect(new Set(Object.values(MOOD_LABELS)).size).toBe(MOODS.length);
    expect(new Set(Object.values(COLOR_LABELS)).size).toBe(CREATURE_COLORS.length);
  });

  test('uses the species names chosen by the owner', () => {
    expect(SPECIES_LABELS).toEqual({ puff: 'Pufe', sprout: 'Pingo', horn: 'Dengo' });
  });

  test('describes a creature by species and mood', () => {
    expect(creatureDescription('sprout', 'hungry')).toBe('Pingo, com fome');
  });

  test('describes how a pet looks by species and color', () => {
    expect(creatureLook('sprout', 'sky')).toBe('Pingo, cor Céu');
    expect(creatureLook('horn', 'cotton')).toBe('Dengo, cor Algodão-doce');
  });
});

// WCAG 1.4.11: elementos gráficos precisam de pelo menos 3:1 contra o que está em volta.
const GRAPHIC_MIN_CONTRAST = 3;

describe('creature contrast', () => {
  describe.each(['light', 'dark'] as const)('%s theme', (scheme) => {
    const { background, surface } = Colors[scheme];

    test.each(['outline', 'sleep'] as const)(
      'the %s (drawn over the screen) has 3:1 against the background and the card',
      (token) => {
        const color = CREATURE_THEME_INK[scheme][token];

        expect(contrastRatio(color, background)).toBeGreaterThanOrEqual(GRAPHIC_MIN_CONTRAST);
        expect(contrastRatio(color, surface)).toBeGreaterThanOrEqual(GRAPHIC_MIN_CONTRAST);
      },
    );
  });

  // Dentro da sala, o filhote fica no tapete, na frente do sofá: atrás dele ficam a parede, o
  // rodapé, o piso e as cores dos sofás e dos tapetes (`furniture-art.tsx`), em qualquer tema.
  const ROOM_BACKDROP = [
    ...(['light', 'dark'] as const).flatMap((scheme) =>
      (['wall', 'wallTrim', 'floor'] as const).map(
        (token) => [`${scheme} ${token}`, HOUSE_THEME_INK[scheme][token]] as const,
      ),
    ),
    ...(
      [
        'peach',
        'peachShade',
        'sky',
        'skyShade',
        'cream',
        'rose',
        'roseShade',
        'lilac',
        'lilacShade',
        'butter',
        'butterShade',
        'mintShade',
        'woodShade',
        'shine',
      ] as const
    ).map((token) => [`furniture ${token}`, FURNITURE_PALETTE[token]] as const),
  ];

  describe.each(['outline', 'sleep'] as const)('the %s inside the room', (token) => {
    test.each(ROOM_BACKDROP)('has 3:1 against the %s', (_name, tone) => {
      expect(contrastRatio(CREATURE_ROOM_INK[token], tone)).toBeGreaterThanOrEqual(
        GRAPHIC_MIN_CONTRAST,
      );
    });
  });

  test('the light outline of the dark theme would be too weak inside the room', () => {
    // Por isso o filhote dentro da sala usa `CREATURE_ROOM_INK`.
    expect(contrastRatio(CREATURE_THEME_INK.dark.outline, HOUSE_THEME_INK.dark.wall)).toBeLessThan(
      GRAPHIC_MIN_CONTRAST,
    );
  });

  // Rosto, lágrima, baba e sujeira ficam sempre por cima do corpo ou da barriga.
  const BODY_TONES = CREATURE_COLORS.flatMap((color) => [
    [color, 'body', CREATURE_PALETTES[color].body] as const,
    [color, 'belly', CREATURE_PALETTES[color].belly] as const,
  ]);

  describe.each(['face', 'water', 'dirt'] as const)('the %s ink', (token) => {
    test.each(BODY_TONES)('has 3:1 against the %s %s', (_color, _part, tone) => {
      expect(contrastRatio(CREATURE_INK[token], tone)).toBeGreaterThanOrEqual(GRAPHIC_MIN_CONTRAST);
    });
  });
});
