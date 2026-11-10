import {
  buildNest,
  NAME_MAX_LENGTH,
  NAME_TOO_LONG_MESSAGE,
  NEST_VERSION,
  normalizeName,
  parseNest,
  validateCouple,
  validateName,
} from '@/nest/nest';
import { makeNest } from '@/test-utils/nest';

const MAX_NAME = 'a'.repeat(NAME_MAX_LENGTH);
const TOO_LONG_NAME = 'a'.repeat(NAME_MAX_LENGTH + 1);

describe('normalizeName', () => {
  test('trims the ends and collapses repeated spaces', () => {
    expect(normalizeName('  Ana   Clara ')).toBe('Ana Clara');
    expect(normalizeName('\tAna\n')).toBe('Ana');
  });

  test('turns a name made only of spaces into an empty one', () => {
    expect(normalizeName('   ')).toBe('');
  });
});

describe('validateName', () => {
  test('accepts a regular name', () => {
    expect(validateName('me', 'Ana')).toBeNull();
    expect(validateName('partner', 'João Pedro')).toBeNull();
    expect(validateName('pet', 'Bolinha')).toBeNull();
  });

  test('asks for each missing name with its own message in Portuguese', () => {
    expect(validateName('me', '')).toBe('Digite o seu nome.');
    expect(validateName('partner', '')).toBe('Digite o nome do seu par.');
    expect(validateName('pet', '')).toBe('Dê um nome para o filhote.');
  });

  test('treats a name made only of spaces as missing', () => {
    expect(validateName('me', '   ')).toBe('Digite o seu nome.');
  });

  test('accepts a name exactly at the limit and rejects one character more', () => {
    expect(validateName('pet', MAX_NAME)).toBeNull();
    expect(validateName('pet', TOO_LONG_NAME)).toBe(NAME_TOO_LONG_MESSAGE);
  });

  test('says the limit in the message', () => {
    expect(NAME_TOO_LONG_MESSAGE).toBe(`Use no máximo ${NAME_MAX_LENGTH} caracteres.`);
  });

  test('does not count the spaces around the name towards the limit', () => {
    expect(validateName('me', `   ${MAX_NAME}   `)).toBeNull();
  });

  test('counts an emoji and an accented letter as one character each', () => {
    expect(validateName('pet', '🐣'.repeat(NAME_MAX_LENGTH))).toBeNull();
    expect(validateName('pet', '🐣'.repeat(NAME_MAX_LENGTH + 1))).toBe(NAME_TOO_LONG_MESSAGE);
    // "é" escrito como "e" + acento separado (forma decomposta).
    expect(validateName('pet', 'é'.repeat(NAME_MAX_LENGTH))).toBeNull();
  });
});

describe('validateCouple', () => {
  test('returns the normalized names when both are valid', () => {
    expect(validateCouple({ me: ' Ana ', partner: 'João   Pedro' })).toEqual({
      ok: true,
      couple: { me: 'Ana', partner: 'João Pedro' },
    });
  });

  test('reports both names when both are missing', () => {
    expect(validateCouple({ me: '', partner: '  ' })).toEqual({
      ok: false,
      errors: { me: 'Digite o seu nome.', partner: 'Digite o nome do seu par.' },
    });
  });

  test('reports only the name with a problem', () => {
    expect(validateCouple({ me: 'Ana', partner: '' })).toEqual({
      ok: false,
      errors: { partner: 'Digite o nome do seu par.' },
    });
    expect(validateCouple({ me: TOO_LONG_NAME, partner: 'Lucas' })).toEqual({
      ok: false,
      errors: { me: NAME_TOO_LONG_MESSAGE },
    });
  });

  test('accepts two partners with the same name', () => {
    expect(validateCouple({ me: 'Ana', partner: 'Ana' }).ok).toBe(true);
  });
});

describe('buildNest', () => {
  test('builds the nest with normalized names and the birth instant', () => {
    const nest = buildNest(
      { me: ' Ana ', partner: 'Lucas ' },
      { name: '  Bolinha ', species: 'horn', color: 'sky' },
      1234,
    );

    expect(nest).toEqual({
      version: NEST_VERSION,
      couple: { me: 'Ana', partner: 'Lucas' },
      pet: { name: 'Bolinha', species: 'horn', color: 'sky', bornAt: 1234 },
    });
  });

  test('refuses to build a nest with an invalid name', () => {
    const pet = { name: 'Bolinha', species: 'puff', color: 'peach' } as const;

    expect(() => buildNest({ me: '', partner: 'Lucas' }, pet, 0)).toThrow();
    expect(() => buildNest({ me: 'Ana', partner: 'Lucas' }, { ...pet, name: ' ' }, 0)).toThrow();
    expect(() =>
      buildNest({ me: 'Ana', partner: 'Lucas' }, { ...pet, name: TOO_LONG_NAME }, 0),
    ).toThrow();
  });
});

describe('parseNest', () => {
  const valid = makeNest();

  function withChange(change: (data: Record<string, Record<string, unknown>>) => void): string {
    const data = JSON.parse(JSON.stringify(valid));
    change(data);
    return JSON.stringify(data);
  }

  test('reads back a saved nest', () => {
    expect(parseNest(JSON.stringify(valid))).toEqual(valid);
  });

  test('returns null when nothing was saved', () => {
    expect(parseNest(null)).toBeNull();
  });

  test.each([
    ['empty text', ''],
    ['text that is not JSON', '{"version":1,"couple"'],
    ['null', 'null'],
    ['a number', '42'],
    ['a string', '"ninho"'],
    ['an array', '[]'],
    ['an empty object', '{}'],
  ])('returns null for %s', (_name, raw) => {
    expect(parseNest(raw)).toBeNull();
  });

  test('returns null for a version it does not know', () => {
    expect(parseNest(JSON.stringify({ ...valid, version: NEST_VERSION + 1 }))).toBeNull();
    expect(parseNest(JSON.stringify({ ...valid, version: undefined }))).toBeNull();
  });

  test.each([
    ['couple missing', (d) => delete d.couple],
    ['couple is not an object', (d) => Object.assign(d, { couple: 'Ana e Lucas' })],
    ['couple is an array', (d) => Object.assign(d, { couple: [] })],
    ['pet missing', (d) => delete d.pet],
    ['pet is null', (d) => Object.assign(d, { pet: null })],
    ['own name missing', (d) => delete d.couple.me],
    ['own name empty', (d) => (d.couple.me = '  ')],
    ['own name is not text', (d) => (d.couple.me = 7)],
    ['partner name missing', (d) => delete d.couple.partner],
    ['partner name too long', (d) => (d.couple.partner = TOO_LONG_NAME)],
    ['pet name missing', (d) => delete d.pet.name],
    ['pet name empty', (d) => (d.pet.name = '')],
    ['unknown species', (d) => (d.pet.species = 'dragon')],
    ['species missing', (d) => delete d.pet.species],
    ['unknown color', (d) => (d.pet.color = 'black')],
    ['color is not text', (d) => (d.pet.color = 3)],
    ['birth missing', (d) => delete d.pet.bornAt],
    ['birth is text', (d) => (d.pet.bornAt = '2026-11-10')],
    ['birth is not finite', (d) => (d.pet.bornAt = null)],
  ] as [string, (data: Record<string, Record<string, unknown>>) => void][])(
    'returns null when %s',
    (_name, change) => {
      expect(parseNest(withChange(change))).toBeNull();
    },
  );

  test('returns null when the birth instant overflows to infinity', () => {
    const raw = JSON.stringify(valid).replace(String(valid.pet.bornAt), '1e999');

    expect(raw).toContain('1e999');
    expect(parseNest(raw)).toBeNull();
  });

  test('ignores fields it does not know and normalizes the names', () => {
    const raw = withChange((d) => {
      d.couple.me = ' Ana ';
      d.pet.extra = true;
    });

    expect(parseNest(raw)).toEqual(valid);
  });
});
