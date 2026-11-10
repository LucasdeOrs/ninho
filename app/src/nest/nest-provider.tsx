import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import type { Nest } from '@/nest/nest';
import { clearNest, loadNest, saveNest } from '@/nest/nest-storage';

export type NestContextValue = {
  /** `true` enquanto o ninho salvo ainda está sendo lido do aparelho. */
  loading: boolean;
  /** O ninho do casal, ou `null` se o onboarding ainda não foi feito. */
  nest: Nest | null;
  /** Salva o ninho criado no onboarding. Rejeita se não der para salvar. */
  createNest: (nest: Nest) => Promise<void>;
  /** Apaga o ninho e volta para o onboarding. */
  resetNest: () => Promise<void>;
};

const NestContext = createContext<NestContextValue | null>(null);

/** Lê o ninho salvo ao abrir o app e o entrega às telas por `useNest`. */
export function NestProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<{ loading: boolean; nest: Nest | null }>({
    loading: true,
    nest: null,
  });

  useEffect(() => {
    let active = true;
    loadNest().then((nest) => {
      if (active) {
        setState({ loading: false, nest });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const value: NestContextValue = {
    ...state,
    createNest: async (nest) => {
      await saveNest(nest);
      setState({ loading: false, nest });
    },
    resetNest: async () => {
      await clearNest();
      setState({ loading: false, nest: null });
    },
  };

  return <NestContext value={value}>{children}</NestContext>;
}

/** O ninho do casal e as ações sobre ele. Precisa estar dentro de `NestProvider`. */
export function useNest(): NestContextValue {
  const value = use(NestContext);
  if (value === null) {
    throw new Error('useNest precisa estar dentro de NestProvider');
  }
  return value;
}
