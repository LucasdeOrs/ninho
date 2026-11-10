/**
 * Armazenamento do ninho no aparelho (AsyncStorage).
 *
 * Único arquivo do app que conhece o AsyncStorage. As telas não importam daqui: usam
 * `useNest` (`nest-provider.tsx`). Quando a sincronização chegar (Firebase, ticket #10),
 * a troca acontece aqui e no provider, sem mexer nas telas.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import { parseNest, type Nest } from '@/nest/nest';

export const NEST_STORAGE_KEY = 'ninho:nest';

/**
 * Ninho salvo no aparelho, ou `null` se ainda não há um. Nunca lança: dado corrompido, em
 * formato desconhecido ou falha de leitura devolvem `null`, e o app mostra o onboarding.
 */
export async function loadNest(): Promise<Nest | null> {
  try {
    return parseNest(await AsyncStorage.getItem(NEST_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Salva o ninho. Rejeita se o aparelho não conseguir gravar. */
export async function saveNest(nest: Nest): Promise<void> {
  await AsyncStorage.setItem(NEST_STORAGE_KEY, JSON.stringify(nest));
}

/** Apaga o ninho salvo. */
export async function clearNest(): Promise<void> {
  await AsyncStorage.removeItem(NEST_STORAGE_KEY);
}
