import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { NestProvider, useNest, type CareOutcome } from '@/nest/nest-provider';
import { loadNest, NEST_STORAGE_KEY, saveNest } from '@/nest/nest-storage';
import {
  COUPLE_DAY_BONUS_HEARTS,
  createHouse,
  FURNITURE_PRICE_LOW,
  HEARTS_PER_CARE,
  HOUR_MS,
} from '@/game';
import * as nestModule from '@/nest/nest';
import { careForPet, decorateHouse } from '@/nest/nest';
import { makeNest, TEST_BORN_AT } from '@/test-utils/nest';

/** Monta o provider e espera a leitura do ninho salvo terminar. */
async function renderNest() {
  const hook = await renderHook(() => useNest(), { wrapper: NestProvider });
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook;
}

/** Faz a próxima leitura do aparelho ficar pendente até a função devolvida ser chamada. */
function holdNextRead() {
  let finish: (value: string | null) => void = () => {};
  jest.spyOn(AsyncStorage, 'getItem').mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  return (value: string | null) => finish(value);
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('<NestProvider />', () => {
  test('starts loading, then has no nest on a first open', async () => {
    const finishRead = holdNextRead();
    const { result } = await renderHook(() => useNest(), { wrapper: NestProvider });
    expect(result.current).toMatchObject({ loading: true, nest: null });

    await act(async () => finishRead(null));

    expect(result.current).toMatchObject({ loading: false, nest: null });
  });

  test('delivers the nest saved on a previous open', async () => {
    await saveNest(makeNest());

    const { result } = await renderNest();

    expect(result.current.nest).toEqual(makeNest());
  });

  test('falls back to no nest when the saved data is corrupted', async () => {
    await AsyncStorage.setItem(NEST_STORAGE_KEY, 'isto não é JSON');

    const { result } = await renderNest();

    expect(result.current.nest).toBeNull();
  });

  test('saves a created nest on the device and delivers it right away', async () => {
    const { result } = await renderNest();

    await act(() => result.current.createNest(makeNest()));

    expect(result.current.nest).toEqual(makeNest());
    expect(await loadNest()).toEqual(makeNest());
  });

  test('keeps having no nest when saving fails', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('cheio'));
    const { result } = await renderNest();

    await act(async () => {
      await expect(result.current.createNest(makeNest())).rejects.toThrow('cheio');
    });

    expect(result.current.nest).toBeNull();
    expect(await loadNest()).toBeNull();
  });

  test('erases the nest on reset', async () => {
    await saveNest(makeNest());
    const { result } = await renderNest();

    await act(() => result.current.resetNest());

    expect(result.current.nest).toBeNull();
    expect(await loadNest()).toBeNull();
  });

  test('ignores a read that finishes after it was unmounted', async () => {
    const finishRead = holdNextRead();
    const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { result, unmount } = await renderHook(() => useNest(), { wrapper: NestProvider });

    await unmount();
    await act(async () => finishRead(JSON.stringify(makeNest())));

    expect(result.current).toMatchObject({ loading: true, nest: null });
    expect(errors).not.toHaveBeenCalled();
  });
});

describe('care', () => {
  const NOW = TEST_BORN_AT + HOUR_MS;

  beforeEach(async () => {
    await saveNest(makeNest());
    jest.spyOn(Date, 'now').mockReturnValue(NOW);
  });

  test('applies a care now, saves it with its hearts and delivers the new nest', async () => {
    const { result } = await renderNest();
    const expected = careForPet(makeNest(), 'feed', 'partner', NOW);
    if (!expected.ok) throw new Error('cuidado recusado');

    let outcome;
    await act(async () => {
      outcome = await result.current.care('feed', 'partner');
    });

    expect(outcome).toEqual({
      ok: true,
      nest: expected.nest,
      care: { kind: 'feed', by: 'partner', at: NOW },
      yield: 1,
      hearts: { care: HEARTS_PER_CARE, coupleBonus: 0, dailyCapReached: false },
    });
    expect(result.current.nest).toEqual(expected.nest);
    expect(await loadNest()).toEqual(expected.nest);
    expect((await loadNest())?.house.hearts).toBe(HEARTS_PER_CARE);
  });

  test('applies cares asked in a row one after the other, without losing any', async () => {
    const { result } = await renderNest();

    let outcomes: unknown[] = [];
    await act(async () => {
      outcomes = await Promise.all([
        result.current.care('play', 'me'),
        result.current.care('play', 'partner'),
        result.current.care('play', 'me'),
      ]);
    });

    expect(outcomes.map((o) => (o as { yield: number }).yield)).toEqual([1, 0.5, 0.25]);
    expect(outcomes.map((o) => (o as CareOutcome & { ok: true }).hearts)).toEqual([
      { care: 5, coupleBonus: 0, dailyCapReached: false },
      { care: 2, coupleBonus: COUPLE_DAY_BONUS_HEARTS, dailyCapReached: false },
      { care: 1, coupleBonus: 0, dailyCapReached: false },
    ]);
    expect(result.current.nest?.history).toHaveLength(3);
    expect((await loadNest())?.history).toHaveLength(3);
    // Nenhum toque perdeu os corações do anterior: 5 + 2 + 10 (bônus do casal) + 1.
    expect((await loadNest())?.house.hearts).toBe(5 + 2 + COUPLE_DAY_BONUS_HEARTS + 1);
  });

  test('reports a care the game rules reject and changes nothing', async () => {
    const { result } = await renderNest();
    await act(() => result.current.care('feed', 'me'));
    const before = result.current.nest;
    // Relógio do aparelho voltou uma hora.
    jest.spyOn(Date, 'now').mockReturnValue(NOW - HOUR_MS);

    let outcome;
    await act(async () => {
      outcome = await result.current.care('feed', 'me');
    });

    expect(outcome).toEqual({ ok: false, reason: 'rejected' });
    expect(result.current.nest).toBe(before);
  });

  test('reports a care that could not be saved and changes nothing', async () => {
    const { result } = await renderNest();
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('cheio'));

    let outcome;
    await act(async () => {
      outcome = await result.current.care('bathe', 'me');
    });

    expect(outcome).toEqual({ ok: false, reason: 'not-saved' });
    expect(result.current.nest).toEqual(makeNest());
    expect(await loadNest()).toEqual(makeNest());
  });

  test('keeps working after a care that could not be saved', async () => {
    const { result } = await renderNest();
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('cheio'));
    await act(() => result.current.care('bathe', 'me'));

    let outcome;
    await act(async () => {
      outcome = await result.current.care('bathe', 'me');
    });

    expect(outcome).toMatchObject({
      ok: true,
      care: { kind: 'bathe', by: 'me', at: NOW },
      yield: 1,
    });
  });

  test('turns an unexpected error into a result, without rejecting, and keeps working', async () => {
    const { result } = await renderNest();
    jest.spyOn(nestModule, 'careForPet').mockImplementationOnce(() => {
      throw new TypeError('inesperado');
    });

    let outcome;
    await act(async () => {
      outcome = await result.current.care('feed', 'me');
    });
    expect(outcome).toEqual({ ok: false, reason: 'failed' });
    expect(result.current.nest).toEqual(makeNest());

    await act(async () => {
      outcome = await result.current.care('feed', 'me');
    });
    expect(outcome).toMatchObject({ ok: true, yield: 1 });
  });

  test('a reset asked while a care is still saving wins: the nest does not come back', async () => {
    const { result } = await renderNest();
    let finishSave: () => void = () => {};
    const setItem = AsyncStorage.setItem;
    jest.spyOn(AsyncStorage, 'setItem').mockImplementationOnce(
      (key, value) =>
        new Promise<void>((resolve) => {
          finishSave = () => setItem(key, value).then(resolve);
        }),
    );

    let careDone: Promise<unknown> = Promise.resolve();
    let resetDone: Promise<unknown> = Promise.resolve();
    await act(async () => {
      careDone = result.current.care('feed', 'me');
      resetDone = result.current.resetNest();
    });
    await act(async () => {
      finishSave();
      await careDone;
      await resetDone;
    });

    expect(result.current.nest).toBeNull();
    expect(await loadNest()).toBeNull();
  });

  test('a care asked after a failed creation still runs', async () => {
    await AsyncStorage.clear();
    const { result } = await renderNest();
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('cheio'));

    await act(async () => {
      await expect(result.current.createNest(makeNest())).rejects.toThrow('cheio');
    });
    await act(() => result.current.createNest(makeNest()));
    let outcome;
    await act(async () => {
      outcome = await result.current.care('play', 'partner');
    });

    expect(outcome).toMatchObject({ ok: true });
    expect((await loadNest())?.history).toHaveLength(1);
  });

  test('refuses a care when there is no nest', async () => {
    await AsyncStorage.clear();
    const { result } = await renderNest();

    let outcome;
    await act(async () => {
      outcome = await result.current.care('feed', 'me');
    });

    expect(outcome).toEqual({ ok: false, reason: 'rejected' });
    expect(result.current.nest).toBeNull();
  });
});

describe('decorate', () => {
  const NOW = TEST_BORN_AT + HOUR_MS;
  /** Um ninho com corações para uma compra de 30 e mais 5. */
  const rich = () => makeNest({ house: { ...createHouse(), hearts: FURNITURE_PRICE_LOW + 5 } });

  beforeEach(async () => {
    await saveNest(rich());
    jest.spyOn(Date, 'now').mockReturnValue(NOW);
  });

  test('buys and places a piece, saves it and delivers the new nest', async () => {
    const { result } = await renderNest();
    const expected = decorateHouse(rich(), 'sofa', 'sofa-velvet');
    if (!expected.ok) throw new Error('recusado');

    let outcome;
    await act(async () => {
      outcome = await result.current.decorate('sofa', 'sofa-velvet');
    });

    expect(outcome).toEqual({
      ok: true,
      nest: expected.nest,
      bought: true,
      spent: FURNITURE_PRICE_LOW,
    });
    expect(result.current.nest).toEqual(expected.nest);
    expect(await loadNest()).toEqual(expected.nest);
    expect((await loadNest())?.house.hearts).toBe(5);
  });

  test('two quick taps on the same purchase charge only once', async () => {
    const { result } = await renderNest();

    let outcomes: unknown[] = [];
    await act(async () => {
      outcomes = await Promise.all([
        result.current.decorate('sofa', 'sofa-velvet'),
        result.current.decorate('sofa', 'sofa-velvet'),
      ]);
    });

    expect(outcomes).toEqual([
      expect.objectContaining({ ok: true, bought: true, spent: FURNITURE_PRICE_LOW }),
      expect.objectContaining({ ok: true, bought: false, spent: 0 }),
    ]);
    expect((await loadNest())?.house.hearts).toBe(5);
  });

  test('runs in the same queue as the cares: the hearts of a care are not lost', async () => {
    const { result } = await renderNest();

    await act(async () => {
      await Promise.all([
        result.current.care('feed', 'me'),
        result.current.decorate('sofa', 'sofa-velvet'),
        result.current.care('play', 'me'),
      ]);
    });

    const saved = await loadNest();
    expect(saved?.house.hearts).toBe(5 + HEARTS_PER_CARE * 2);
    expect(saved?.house.placed.sofa).toBe('sofa-velvet');
    expect(saved?.history).toHaveLength(2);
  });

  test('reports missing hearts and changes nothing', async () => {
    const { result } = await renderNest();

    let outcome;
    await act(async () => {
      outcome = await result.current.decorate('sofa', 'sofa-cloud');
    });

    expect(outcome).toEqual({ ok: false, reason: 'not-enough-hearts', missing: 25 });
    expect(result.current.nest).toEqual(rich());
  });

  test('reports a change the house rules refuse', async () => {
    const { result } = await renderNest();

    let outcome;
    await act(async () => {
      outcome = await result.current.decorate('sofa', 'rug-striped');
    });

    expect(outcome).toEqual({ ok: false, reason: 'wrong-slot' });
    expect(result.current.nest).toEqual(rich());
  });

  test('a purchase that could not be saved loses neither hearts nor furniture', async () => {
    const { result } = await renderNest();
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('cheio'));

    let outcome;
    await act(async () => {
      outcome = await result.current.decorate('sofa', 'sofa-velvet');
    });

    expect(outcome).toEqual({ ok: false, reason: 'not-saved' });
    expect(result.current.nest).toEqual(rich());
    expect(await loadNest()).toEqual(rich());

    await act(async () => {
      outcome = await result.current.decorate('sofa', 'sofa-velvet');
    });
    expect(outcome).toMatchObject({ ok: true, bought: true });
  });

  test('turns an unexpected error into a result, without rejecting', async () => {
    const { result } = await renderNest();
    jest.spyOn(nestModule, 'decorateHouse').mockImplementationOnce(() => {
      throw new TypeError('inesperado');
    });

    let outcome;
    await act(async () => {
      outcome = await result.current.decorate('sofa', 'sofa-velvet');
    });

    expect(outcome).toEqual({ ok: false, reason: 'failed' });
    expect(result.current.nest).toEqual(rich());
  });

  test('refuses to decorate when there is no nest', async () => {
    await AsyncStorage.clear();
    const { result } = await renderNest();

    let outcome;
    await act(async () => {
      outcome = await result.current.decorate('sofa', 'sofa-velvet');
    });

    // O mesmo motivo de um cuidado sem ninho.
    expect(outcome).toEqual({ ok: false, reason: 'rejected' });
    expect(result.current.nest).toBeNull();
  });
});

describe('useNest', () => {
  test('fails with a clear message outside the provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(renderHook(() => useNest())).rejects.toThrow(
      'useNest precisa estar dentro de NestProvider',
    );
  });
});
