import AsyncStorage from '@react-native-async-storage/async-storage';

import { clearNest, loadNest, NEST_STORAGE_KEY, saveNest } from '@/nest/nest-storage';
import { makeNest } from '@/test-utils/nest';

beforeEach(async () => {
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('nest storage', () => {
  test('has no nest before anything is saved', async () => {
    expect(await loadNest()).toBeNull();
  });

  test('loads back the nest that was saved', async () => {
    const nest = makeNest();

    await saveNest(nest);

    expect(await loadNest()).toEqual(nest);
    expect(await AsyncStorage.getItem(NEST_STORAGE_KEY)).toBe(JSON.stringify(nest));
  });

  test('replaces the saved nest when saving again', async () => {
    await saveNest(makeNest());
    const other = makeNest({ couple: { me: 'Bia', partner: 'Caio' } });

    await saveNest(other);

    expect(await loadNest()).toEqual(other);
  });

  test('has no nest after clearing', async () => {
    await saveNest(makeNest());

    await clearNest();

    expect(await loadNest()).toBeNull();
  });

  test('returns null instead of throwing when the saved data is corrupted', async () => {
    await AsyncStorage.setItem(NEST_STORAGE_KEY, '{"version":1,"couple":');

    await expect(loadNest()).resolves.toBeNull();
  });

  test('returns null when the saved data has an unknown format', async () => {
    await AsyncStorage.setItem(NEST_STORAGE_KEY, JSON.stringify({ version: 99, tudo: 'outro' }));

    await expect(loadNest()).resolves.toBeNull();
  });

  test('returns null instead of throwing when the device fails to read', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disco'));

    await expect(loadNest()).resolves.toBeNull();
  });

  test('rejects when the device fails to write', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('cheio'));

    await expect(saveNest(makeNest())).rejects.toThrow('cheio');
  });
});
