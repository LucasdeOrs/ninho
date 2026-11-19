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

import type { CareKind, HouseSlot } from '@/game';
import {
  careForPet,
  decorateHouse,
  type CareHearts,
  type CaregiverId,
  type CareRecord,
  type CareResult,
  type DecorateRefusal,
  type DecorateResult,
  type Nest,
} from '@/nest/nest';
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
      /** Corações que o cuidado rendeu (já somados ao saldo em `nest.house.hearts`). */
      hearts: CareHearts;
    }
  | {
      ok: false;
      /**
       * - `rejected`: as regras do jogo recusaram (por exemplo, relógio do aparelho atrasado);
       * - `not-saved`: o aparelho não conseguiu gravar;
       * - `failed`: erro inesperado (não previsto pelas regras).
       * Em todos os casos, nada mudou.
       */
      reason: 'rejected' | 'not-saved' | 'failed';
    };

/** Resultado de um pedido da tela de decorar (comprar e colocar, ou só colocar, um móvel). */
export type DecorateOutcome =
  | {
      ok: true;
      /** O ninho depois da mudança (o mesmo que `useNest` passa a entregar). */
      nest: Nest;
      /** Se o móvel foi comprado agora (`false` quando o casal já o tinha). */
      bought: boolean;
      /** Corações descontados do saldo: o preço, ou 0 se o móvel já era do casal. */
      spent: number;
    }
  | {
      ok: false;
      reason: 'not-enough-hearts';
      /** Quantos corações faltam para comprar o móvel. */
      missing: number;
    }
  | {
      ok: false;
      /**
       * - os outros motivos de `DecorateRefusal`: as regras da casinha recusaram (móvel que não
       *   existe, de outro lugar...);
       * - `rejected`: não há ninho para decorar (o mesmo motivo de `care` sem ninho);
       * - `not-saved`: o aparelho não conseguiu gravar;
       * - `failed`: erro inesperado (não previsto pelas regras).
       * Em todos os casos, nada mudou: nem os corações, nem os móveis.
       */
      reason: Exclude<DecorateRefusal, 'not-enough-hearts'> | 'rejected' | 'not-saved' | 'failed';
    };

export type NestContextValue = {
  /** `true` enquanto o ninho salvo ainda está sendo lido do aparelho. */
  loading: boolean;
  /** O ninho do casal, ou `null` se o onboarding ainda não foi feito. */
  nest: Nest | null;
  /** Salva o ninho criado no onboarding. Rejeita se não der para salvar. Entra na fila de `care`. */
  createNest: (nest: Nest) => Promise<void>;
  /** Apaga o ninho e volta para o onboarding. Entra na fila de `care`. */
  resetNest: () => Promise<void>;
  /**
   * Faz um cuidado agora (relógio do aparelho), em nome de `by`, e salva, junto com os corações
   * que ele rendeu para a casinha (numa gravação só: o cuidado e os corações nunca se separam).
   * Cuidados pedidos em seguida são aplicados um depois do outro, na ordem (a mesma fila de
   * `createNest` e `resetNest`). Nunca rejeita, nem com erro inesperado: o resultado diz se
   * deu certo.
   */
  care: (kind: CareKind, by: CaregiverId) => Promise<CareOutcome>;
  /**
   * Coloca o móvel `id` no lugar `slot` da sala e salva, comprando antes com os corações se o
   * casal ainda não o tem (`decorateHouse`, numa gravação só: nunca se gasta corações sem
   * ganhar o móvel). Entra na mesma fila de `care`, `createNest` e `resetNest`. Nunca rejeita,
   * nem com erro inesperado: o resultado diz se deu certo.
   */
  decorate: (slot: HouseSlot, id: string) => Promise<DecorateOutcome>;
};

const NestContext = createContext<NestContextValue | null>(null);

/** Lê o ninho salvo ao abrir o app e o entrega às telas por `useNest`. */
export function NestProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<{ loading: boolean; nest: Nest | null }>({
    loading: true,
    nest: null,
  });
  // O ninho mais recente e a fila de ações: dois toques rápidos não podem partir do mesmo
  // estado (o segundo apagaria o primeiro), e um reset não pode ser desfeito por um cuidado
  // que ainda estava salvando.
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

  /**
   * Põe uma ação na fila: criar, apagar e cuidar acontecem um depois do outro, na ordem em que
   * foram pedidos, sempre a partir do ninho mais recente. Uma ação que falha não trava as
   * seguintes (o erro volta só para quem a pediu).
   */
  const enqueue = useCallback(<T,>(action: () => Promise<T>): Promise<T> => {
    const next = queue.current.then(action);
    queue.current = next.catch(() => {});
    return next;
  }, []);

  const createNest = useCallback(
    (nest: Nest) =>
      enqueue(async () => {
        await saveNest(nest);
        show(nest);
      }),
    [enqueue, show],
  );

  const resetNest = useCallback(
    () =>
      enqueue(async () => {
        await clearNest();
        show(null);
      }),
    [enqueue, show],
  );

  const care = useCallback(
    (kind: CareKind, by: CaregiverId): Promise<CareOutcome> =>
      enqueue(async (): Promise<CareOutcome> => {
        const current = nestRef.current;
        if (current === null) {
          return { ok: false, reason: 'rejected' };
        }
        let result: CareResult;
        try {
          result = careForPet(current, kind, by, Date.now());
        } catch {
          // Erro que não é das regras do jogo (dado inesperado): a tela mostra uma mensagem.
          return { ok: false, reason: 'failed' };
        }
        if (!result.ok) {
          return result;
        }
        try {
          await saveNest(result.nest);
        } catch {
          return { ok: false, reason: 'not-saved' };
        }
        show(result.nest);
        return {
          ok: true,
          nest: result.nest,
          care: result.care,
          yield: result.yield,
          hearts: result.hearts,
        };
      }),
    [enqueue, show],
  );

  const decorate = useCallback(
    (slot: HouseSlot, id: string): Promise<DecorateOutcome> =>
      enqueue(async (): Promise<DecorateOutcome> => {
        const current = nestRef.current;
        if (current === null) {
          return { ok: false, reason: 'rejected' };
        }
        let result: DecorateResult;
        try {
          result = decorateHouse(current, slot, id);
        } catch {
          // Erro que não é das regras da casinha (dado inesperado): a tela mostra uma mensagem.
          return { ok: false, reason: 'failed' };
        }
        if (!result.ok) {
          return result;
        }
        try {
          await saveNest(result.nest);
        } catch {
          return { ok: false, reason: 'not-saved' };
        }
        show(result.nest);
        return result;
      }),
    [enqueue, show],
  );

  const value = useMemo<NestContextValue>(
    () => ({ ...state, createNest, resetNest, care, decorate }),
    [state, createNest, resetNest, care, decorate],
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
