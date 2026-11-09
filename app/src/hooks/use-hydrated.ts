import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * `false` na renderização do servidor (web) e durante a hidratação; `true` depois.
 * No celular não há hidratação, então é sempre `true`.
 *
 * O servidor não sabe se o aparelho está no tema escuro. Esperar a hidratação evita
 * pintar a tela no tema errado e depois trocar (o "flash claro" no tema escuro).
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
