import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { NestProvider, useNest } from '@/nest/nest-provider';
import { loadNest, NEST_STORAGE_KEY, saveNest } from '@/nest/nest-storage';
import { makeNest } from '@/test-utils/nest';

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

describe('useNest', () => {
  test('fails with a clear message outside the provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(renderHook(() => useNest())).rejects.toThrow(
      'useNest precisa estar dentro de NestProvider',
    );
  });
});
