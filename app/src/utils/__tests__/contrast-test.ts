import { contrastRatio, relativeLuminance, WCAG_AA_NORMAL_TEXT } from '@/utils/contrast';

describe('relativeLuminance', () => {
  test('is 0 for black and 1 for white', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#FFFFFF')).toBe(1);
  });

  test('accepts the short #RGB form and is case-insensitive', () => {
    expect(relativeLuminance('#fff')).toBe(relativeLuminance('#FFFFFF'));
    expect(relativeLuminance('#abc')).toBe(relativeLuminance('#AABBCC'));
  });

  test('uses the linear segment for very dark channels', () => {
    // 0x0A / 255 is about 0.0392, below the 0.03928 threshold
    expect(relativeLuminance('#0A0A0A')).toBeCloseTo(10 / 255 / 12.92, 6);
  });

  test.each(['FFFFFF', '#FFFF', '#GGGGGG', '', 'rgb(0,0,0)'])(
    'rejects the invalid color %p',
    (color) => {
      expect(() => relativeLuminance(color)).toThrow('Cor inválida');
    },
  );
});

describe('contrastRatio', () => {
  test('is 21 between black and white', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  });

  test('is 1 between equal colors', () => {
    expect(contrastRatio('#F7A8A0', '#F7A8A0')).toBe(1);
  });

  test('does not depend on the order of the colors', () => {
    expect(contrastRatio('#3B2A3A', '#FFF8F0')).toBe(contrastRatio('#FFF8F0', '#3B2A3A'));
  });

  test('matches a known value', () => {
    // #767676 on white is the classic AA borderline gray (4.54:1)
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
    expect(contrastRatio('#767676', '#FFFFFF')).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT);
  });
});
