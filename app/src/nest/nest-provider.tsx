import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';

import type { CareKind } from '@/game';
import { careForPet, type CaregiverId, type CareRecord, type Nest } from '@/nest/nest';
import { clearNest, loadNest, saveNest } from '@/nest/nest-storage';

/** Resultado de um cuidado pedido pela tela. */
export type CareOutcome =
  | {
      ok: true;
      /** O ninho depois do cuidado (o mesmo que `useNest` passa a entregar). */
      nest: Nest;
      care: CareRecord;
      /** Quanto o cuidado rendeu pelo limite contra repetição: 1 = 100%, 0 = nada. */
      yield: number;
    }
  | {
      ok: false;
      /**
       * - `rejected`: as regras do jogo recusaram (por exemplo, relógio do aparelho atrasado);
       * - `not-saved`: o aparelho não conseguiu gravar. Nos dois casos, nada mudou.
       */
      reason: 'rejected' | 'not-saved';
    };

export type NestContextValue = {
  /** `true` enquanto o ninho salvo ainda está sendo lido do aparelho. */
  loading: boolean;
  /** O ninho do casal, ou `null` se o onboarding ainda não foi feito. */
  nest: Nest | null;
  /** Salva o ninho criado no onboarding. Rejeita se não der para salvar. */
  createNest: (nest: Nest) => Promise<void>;
  /** Apaga o ninho e volta para o onboarding. */
  resetNest: () => Promise<void>;
  /**
   * Faz um cuidado agora (relógio do aparelho), em nome de `by`, e salva. Cuidados pedidos
   * em seguida são aplicados um depois do outro, na ordem. Nunca rejeita: o resultado diz se
   * deu certo.
   */
  care: (kind: CareKind, by: CaregiverId) => Promise<CareOutcome>;
};

const NestContext = createContext<NestContextValue | null>(null);

/** Lê o ninho salvo ao abrir o app e o entrega às telas por `useNest`. */
export function NestProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<{ loading: boolean; nest: Nest | null }>({
    loading: true,
    nest: null,
  });
  // O ninho mais recente e a fila de cuidados: dois toques rápidos não podem partir do mesmo
  // estado (o segundo apagaria o primeiro).
  const nestRef = useRef<Nest | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const show = useCallback((nest: Nest | null) => {
    nestRef.current = nest;
    setState({ loading: false, nest });
  }, []);

  useEffect(() => {
    let active = true;
    loadNest().then((nest) => {
      if (active) {
        show(nest);
      }
    });
    return () => {
      active = false;
    };
  }, [show]);

  const createNest = useCallback(
    async (nest: Nest) => {
      await saveNest(nest);
      show(nest);
    },
    [show],
  );

  const resetNest = useCallback(async () => {
    await clearNest();
    show(null);
  }, [show]);

  const care = useCallback(
    (kind: CareKind, by: CaregiverId): Promise<CareOutcome> => {
      const run = async (): Promise<CareOutcome> => {
        const current = nestRef.current;
        if (current === null) {
          return { ok: false, reason: 'rejected' };
        }
        const result = careForPet(current, kind, by, Date.now());
        if (!result.ok) {
          return result;
        }
        try {
          await saveNest(result.nest);
        } catch {
          return { ok: false, reason: 'not-saved' };
        }
        show(result.nest);
        return { ok: true, nest: result.nest, care: result.care, yield: result.yield };
      };
      const next = queue.current.then(run);
      // Um erro inesperado num cuidado não pode travar a fila para os próximos.
      queue.current = next.catch(() => {});
      return next;
    },
    [show],
  );

  const value = useMemo<NestContextValue>(
    () => ({ ...state, createNest, resetNest, care }),
    [state, createNest, resetNest, care],
  );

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
