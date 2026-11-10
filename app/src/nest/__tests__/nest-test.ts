import { applyCare, createPet, HOUR_MS, MINUTE_MS, toGameDay, type PetState } from '@/game';
import {
  buildNest,
  careForPet,
  caresOn,
  HISTORY_LIMIT,
  NAME_MAX_LENGTH,
  NAME_TOO_LONG_MESSAGE,
  NEST_VERSION,
  normalizeName,
  parseNest,
  validateCouple,
  validateName,
} from '@/nest/nest';
import { brt } from '@/test-utils/game';
import { makeNest, TEST_BORN_AT } from '@/test-utils/nest';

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
      game: createPet(1234),
      history: [],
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
    expect(NEST_VERSION).toBe(2);
    expect(parseNest(JSON.stringify({ ...valid, version: NEST_VERSION + 1 }))).toBeNull();
    expect(parseNest(JSON.stringify({ ...valid, version: 0 }))).toBeNull();
    expect(parseNest(JSON.stringify({ ...valid, version: '2' }))).toBeNull();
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

  test('migrates a nest from version 1 without losing the pet', () => {
    const v1 = {
      version: 1,
      couple: { me: 'Ana', partner: 'Lucas' },
      pet: { name: 'Bolinha', species: 'sprout', color: 'mint', bornAt: TEST_BORN_AT },
    };

    expect(parseNest(JSON.stringify(v1))).toEqual({
      ...v1,
      version: NEST_VERSION,
      game: createPet(TEST_BORN_AT),
      history: [],
    });
  });

  test('ignores game and history fields in a version 1 nest', () => {
    const v1 = { ...valid, version: 1, game: 'quebrado', history: 'quebrado' };

    expect(parseNest(JSON.stringify(v1))).toEqual(valid);
  });

  test('still rejects a version 1 nest with an invalid pet', () => {
    const v1 = { ...valid, version: 1, pet: { ...valid.pet, species: 'dragon' } };

    expect(parseNest(JSON.stringify(v1))).toBeNull();
  });

  test('reads back a game state with sleep, repetition, streak and history', () => {
    const at = TEST_BORN_AT + HOUR_MS;
    let game: PetState = applyCare(valid.game, { kind: 'feed', by: 'me', at }, at);
    game = applyCare(game, { kind: 'sleep', by: 'partner', at }, at);
    const nest = makeNest({
      game,
      history: [
        { kind: 'feed', by: 'me', at },
        { kind: 'sleep', by: 'partner', at },
      ],
    });

    expect(game.sleepingUntil).not.toBeNull();
    expect(parseNest(JSON.stringify(nest))).toEqual(nest);
  });

  test('keeps only the most recent cares of an oversized history', () => {
    const history = Array.from({ length: HISTORY_LIMIT + 5 }, (_, i) => ({
      kind: 'feed' as const,
      by: 'me' as const,
      at: TEST_BORN_AT + i,
    }));

    const parsed = parseNest(JSON.stringify(makeNest({ history })));

    expect(parsed?.history).toHaveLength(HISTORY_LIMIT);
    expect(parsed?.history[0].at).toBe(TEST_BORN_AT + 5);
  });

  type Data = Record<string, Record<string, unknown>>;
  type Nested = Record<string, Record<string, unknown>>;
  const game = (d: Data) => d.game as Nested;
  const streak = (d: Data) => game(d).streak as Nested;
  const history = (d: Data) => d.history as unknown as Record<string, unknown>[];
  const withCurrentDay = (d: Data) => {
    game(d).streak = { count: 0, current: { day: 1, caredBy: ['me'] } };
  };
  const withHistory = (d: Data) => {
    d.history = [{ kind: 'feed', by: 'me', at: 1 }] as never;
  };

  test.each([
    ['game missing', (d) => delete d.game],
    ['game is not an object', (d) => (d.game = 'cheio' as never)],
    ['needs missing', (d) => delete game(d).needs],
    ['a need missing', (d) => delete game(d).needs.hunger],
    ['a need is text', (d) => (game(d).needs.fun = '50')],
    ['a need above 100', (d) => (game(d).needs.energy = 100.5)],
    ['a need below 0', (d) => (game(d).needs.hygiene = -1)],
    ['updatedAt missing', (d) => delete game(d).updatedAt],
    ['sleepingUntil missing', (d) => delete game(d).sleepingUntil],
    ['sleepingUntil is text', (d) => (game(d).sleepingUntil = 'amanhã' as never)],
    ['repeats missing', (d) => delete game(d).repeats],
    ['repeats is an array', (d) => (game(d).repeats = [] as never)],
    ['repeat of an unknown care', (d) => (game(d).repeats = { dance: { startedAt: 1, count: 1 } })],
    ['repeat that is not an object', (d) => (game(d).repeats = { feed: 1 })],
    ['repeat without start', (d) => (game(d).repeats = { feed: { count: 1 } })],
    ['repeat with count 0', (d) => (game(d).repeats = { feed: { startedAt: 1, count: 0 } })],
    [
      'repeat with fractional count',
      (d) => (game(d).repeats = { feed: { startedAt: 1, count: 1.5 } }),
    ],
    ['streak missing', (d) => delete game(d).streak],
    ['streak count negative', (d) => (streak(d).count = -1 as never)],
    ['streak count is text', (d) => (streak(d).count = '2' as never)],
    ['streak day missing', (d) => (game(d).streak = { count: 0 })],
    ['streak day is not an object', (d) => (game(d).streak = { count: 0, current: 3 })],
    [
      'streak day is fractional',
      (d) => {
        withCurrentDay(d);
        streak(d).current.day = 1.5;
      },
    ],
    [
      'streak day without caregivers',
      (d) => {
        withCurrentDay(d);
        streak(d).current.caredBy = [];
      },
    ],
    [
      'streak caregivers not a list',
      (d) => {
        withCurrentDay(d);
        streak(d).current.caredBy = 'me';
      },
    ],
    [
      'streak caregiver empty',
      (d) => {
        withCurrentDay(d);
        streak(d).current.caredBy = [''];
      },
    ],
    [
      'streak caregiver not text',
      (d) => {
        withCurrentDay(d);
        streak(d).current.caredBy = [7];
      },
    ],
    ['history missing', (d) => delete d.history],
    ['history is not a list', (d) => (d.history = {})],
    ['history item is not an object', (d) => (d.history = ['feed'] as never)],
    [
      'history care unknown',
      (d) => {
        withHistory(d);
        history(d)[0].kind = 'dance';
      },
    ],
    [
      'history caregiver unknown',
      (d) => {
        withHistory(d);
        history(d)[0].by = 'Ana';
      },
    ],
    [
      'history instant missing',
      (d) => {
        withHistory(d);
        delete history(d)[0].at;
      },
    ],
  ] as [string, (data: Data) => void][])('returns null when %s', (_name, change) => {
    expect(parseNest(withChange(change))).toBeNull();
  });

  test('accepts a streak day that is still open and a history', () => {
    const raw = withChange((d) => {
      withCurrentDay(d);
      withHistory(d);
    });

    expect(parseNest(raw)?.game.streak).toEqual({
      count: 0,
      current: { day: 1, caredBy: ['me'] },
    });
    expect(parseNest(raw)?.history).toEqual([{ kind: 'feed', by: 'me', at: 1 }]);
  });
});

describe('careForPet', () => {
  const now = TEST_BORN_AT + 2 * HOUR_MS;

  test('applies the care with the game rules and records it in the history', () => {
    const nest = makeNest();

    const result = careForPet(nest, 'feed', 'partner', now);

    expect(result).toEqual({
      ok: true,
      nest: {
        ...nest,
        game: applyCare(nest.game, { kind: 'feed', by: 'partner', at: now }, now),
        history: [{ kind: 'feed', by: 'partner', at: now }],
      },
      care: { kind: 'feed', by: 'partner', at: now },
      yield: 1,
    });
  });

  test('does not change the nest it received', () => {
    const nest = makeNest();
    const copy = JSON.parse(JSON.stringify(nest));

    careForPet(nest, 'play', 'me', now);

    expect(nest).toEqual(copy);
  });

  test('reports the repetition yield of each care', () => {
    let nest = makeNest();
    const yields: number[] = [];
    for (let i = 0; i < 4; i++) {
      const result = careForPet(nest, 'bathe', i % 2 === 0 ? 'me' : 'partner', now + i * MINUTE_MS);
      if (!result.ok) throw new Error('cuidado recusado');
      yields.push(result.yield);
      nest = result.nest;
    }

    expect(yields).toEqual([1, 0.5, 0.25, 0]);
    expect(nest.history).toHaveLength(4);
  });

  test('refuses a care the rules reject, without changing anything', () => {
    const cared = careForPet(makeNest(), 'feed', 'me', now);
    if (!cared.ok) throw new Error('cuidado recusado');

    // Relógio do aparelho voltou no tempo: o cuidado ficaria antes do último.
    expect(careForPet(cared.nest, 'feed', 'me', now - HOUR_MS)).toEqual({
      ok: false,
      reason: 'rejected',
    });
    expect(careForPet(cared.nest, 'feed', 'me', NaN)).toEqual({ ok: false, reason: 'rejected' });
  });

  test('lets errors that are not from the game rules through', () => {
    const broken = { ...makeNest(), game: null as unknown as PetState };

    expect(() => careForPet(broken, 'feed', 'me', now)).toThrow(TypeError);
  });

  test('keeps only the most recent cares in the history', () => {
    const history = Array.from({ length: HISTORY_LIMIT }, (_, i) => ({
      kind: 'feed' as const,
      by: 'me' as const,
      at: TEST_BORN_AT + i,
    }));

    const result = careForPet(makeNest({ history }), 'play', 'me', now);
    if (!result.ok) throw new Error('cuidado recusado');

    expect(result.nest.history).toHaveLength(HISTORY_LIMIT);
    expect(result.nest.history.at(-1)).toEqual({ kind: 'play', by: 'me', at: now });
    expect(result.nest.history[0].at).toBe(TEST_BORN_AT + 1);
  });
});

describe('caresOn', () => {
  test('returns the cares of the Brasília day, the most recent first', () => {
    const yesterday = { kind: 'feed', by: 'me', at: brt(2026, 11, 9, 23, 59) } as const;
    const first = { kind: 'bathe', by: 'partner', at: brt(2026, 11, 10, 0, 0) } as const;
    const last = { kind: 'play', by: 'me', at: brt(2026, 11, 10, 23, 59) } as const;
    const tomorrow = { kind: 'sleep', by: 'me', at: brt(2026, 11, 11, 0, 0) } as const;

    expect(caresOn([yesterday, first, last, tomorrow], toGameDay(first.at))).toEqual([last, first]);
  });

  test('returns an empty list when nobody cared that day', () => {
    expect(caresOn([], 0)).toEqual([]);
  });
});
