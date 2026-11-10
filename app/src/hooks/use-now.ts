import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { Timestamp } from '@/game/types';

/** De quanto em quanto tempo o relógio da tela é atualizado com ela aberta. */
export const NOW_REFRESH_MS = 30 * 1000;

/**
 * Instante atual (`Date.now()`), atualizado a cada `intervalMs` e sempre que o app volta do
 * segundo plano. As necessidades do filhote caem com o tempo: a tela recalcula o humor e as
 * barras a partir deste valor.
 */
export function useNow(intervalMs: number = NOW_REFRESH_MS): Timestamp {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, intervalMs);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        tick();
      }
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [intervalMs]);

  return now;
}
