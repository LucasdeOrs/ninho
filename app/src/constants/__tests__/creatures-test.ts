import {
  COLOR_LABELS,
  creatureDescription,
  MOOD_LABELS,
  SPECIES_LABELS,
} from '@/constants/creature-labels';
import { CREATURE_COLORS, CREATURE_PALETTES, MOODS, SPECIES } from '@/constants/creatures';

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

  test('describes a creature by species and mood', () => {
    expect(creatureDescription('puff', 'hungry')).toBe(`${SPECIES_LABELS.puff}, com fome`);
  });
});
