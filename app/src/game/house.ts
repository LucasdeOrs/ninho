import {
  COUPLE_DAY_BONUS_HEARTS,
  DAILY_CARE_HEARTS_MAX,
  FURNITURE,
  HEARTS_PER_CARE,
  STARTER_FURNITURE,
} from './config';
import { advanceTo, sleepEnd } from './needs';
import { careYield } from './pet';
import { bothCaredOn, recordCare } from './streak';
import { toGameDay } from './time';
import {
  FURNITURE_IDS,
  HOUSE_SLOTS,
  type CareAction,
  type FurnitureId,
  type HouseSlot,
  type HouseState,
  type PetState,
} from './types';

/**
 * Regras da casinha do casal: cuidar do filhote rende corações, e com eles o casal compra
 * móveis para decorar a sala (números em `config.ts`).
 *
 * Os casos esperados (comprar sem corações bastantes, colocar um móvel que o casal não tem...)
 * não lançam erro: voltam como `{ ok: false, reason }`, para a tela explicar em português.
 * Nada aqui muda o estado recebido: cada regra devolve um estado novo.
 */

/** Se `value` é o identificador de um móvel do catálogo (`FURNITURE_IDS`). */
export function isFurnitureId(value: unknown): value is FurnitureId {
  return typeof value === 'string' && (FURNITURE_IDS as readonly string[]).includes(value);
}

/** As opções de móvel de um lugar da sala, a inicial primeiro, na ordem de `FURNITURE_IDS`. */
export function furnitureFor(slot: HouseSlot): FurnitureId[] {
  return FURNITURE_IDS.filter((id) => FURNITURE[id].slot === slot);
}

/** Casa nova: 0 corações e, em cada lugar, o móvel inicial, já do casal e colocado. */
export function createHouse(): HouseState {
  const placed = { ...STARTER_FURNITURE };
  return {
    hearts: 0,
    owned: HOUSE_SLOTS.map((slot) => placed[slot]),
    placed,
    coupleBonusDay: null,
    careHeartsToday: null,
  };
}

/** Corações que um cuidado rendeu, separados para a tela poder mostrar cada parte. */
export type CareReward = {
  house: HouseState;
  /**
   * Corações do próprio cuidado (ver `careHearts`), no máximo o que ainda cabe no teto
   * diário (`DAILY_CARE_HEARTS_MAX`).
   */
  care: number;
  /**
   * O teto diário cortou corações deste cuidado, no todo ou em parte: ele teria rendido mais
   * se o casal ainda não tivesse juntado o máximo de hoje. Serve para a tela explicar. É
   * `false` para um cuidado que não renderia nada de qualquer jeito e para um cuidado de um
   * dia anterior ao do contador (fora de ordem), que não tem a ver com o teto.
   */
  dailyCapReached: boolean;
  /** Bônus do casal pago neste cuidado: `COUPLE_DAY_BONUS_HEARTS` ou 0. */
  coupleBonus: number;
};

/**
 * Corações do próprio cuidado, sem o bônus do casal e antes do teto diário (que fica em
 * `rewardCare`). Regra, para que tocar no mesmo botão sem parar não junte corações:
 * - Alimentar, dar banho e brincar rendem pelo limite contra repetição: `HEARTS_PER_CARE` ×
 *   `careYield`, arredondado para baixo, mesmo com a necessidade já cheia (a repetição que
 *   rende 0% não dá nada).
 * - Pôr para dormir não tem limite contra repetição, então só rende `HEARTS_PER_CARE` quando o
 *   filhote estava acordado e passa a dormir. Pôr para dormir quem já dorme (inclusive no
 *   cochilo sozinho) ou quem está com a energia cheia (não chega a dormir) rende 0.
 *
 * `pet` é o estado de antes do cuidado; o tempo até `action.at` é aplicado aqui para saber se
 * o filhote já dormia nesse instante.
 */
function careHearts(pet: PetState, action: CareAction): number {
  if (action.kind === 'sleep') {
    const current = advanceTo(pet, action.at);
    const fallsAsleep =
      current.sleepingUntil === null && sleepEnd(current.needs.energy, action.at) !== null;
    return fallsAsleep ? HEARTS_PER_CARE : 0;
  }
  return Math.floor(HEARTS_PER_CARE * careYield(pet, action.kind, action.at));
}

/**
 * Soma à casa os corações do cuidado `action`. Chame só para um cuidado aceito (depois de
 * `applyCare` não lançar erro), passando em `pet` o estado do filhote **de antes** do cuidado:
 * é dele que saem o rendimento do limite contra repetição e quem já cuidou no dia.
 *
 * - O cuidado rende pela regra de `careHearts` (pelo limite contra repetição; pôr para dormir
 *   só quando o filhote passa a dormir).
 * - Teto diário: os corações dos cuidados do dia do jogo (os dois do casal somados, contados em
 *   `careHeartsToday`) param em `DAILY_CARE_HEARTS_MAX`. O cuidado que passaria do teto rende
 *   só o que falta; os seguintes rendem 0, com `dailyCapReached`. Num dia novo o contador
 *   recomeça. Um cuidado de um dia anterior ao do contador (fora de ordem) não rende nada e
 *   não muda o contador.
 * - Bônus do casal: no cuidado que faz os dois terem cuidado no mesmo dia do jogo (Brasília),
 *   soma `COUPLE_DAY_BONUS_HEARTS`, no máximo uma vez por dia, e guarda o dia em
 *   `coupleBonusDay`. Fica fora do teto diário. Se a casa só passou a existir depois que os
 *   dois já tinham cuidado no dia, o próximo cuidado desse dia paga o bônus que faltava.
 *
 * Exemplo:
 * ```ts
 * const game = applyCare(before, action, now); // lança se o cuidado for recusado
 * const { house } = rewardCare(houseBefore, before, action);
 * ```
 */
export function rewardCare(house: HouseState, pet: PetState, action: CareAction): CareReward {
  const day = toGameDay(action.at);
  const full = careHearts(pet, action);
  const counter = house.careHeartsToday;
  const earlierDay = counter !== null && day < counter.day;
  const earnedToday = counter !== null && counter.day === day ? counter.hearts : 0;
  const room = earlierDay ? 0 : Math.max(0, DAILY_CARE_HEARTS_MAX - earnedToday);
  const care = Math.min(full, room);
  const careHeartsToday = earlierDay || care === 0 ? counter : { day, hearts: earnedToday + care };

  const bothCared = bothCaredOn(recordCare(pet.streak, action.by, day), day);
  const alreadyPaid = house.coupleBonusDay !== null && house.coupleBonusDay >= day;
  const paysBonus = bothCared && !alreadyPaid;
  const coupleBonus = paysBonus ? COUPLE_DAY_BONUS_HEARTS : 0;

  return {
    house: {
      ...house,
      hearts: house.hearts + care + coupleBonus,
      coupleBonusDay: paysBonus ? day : house.coupleBonusDay,
      careHeartsToday,
    },
    care,
    dailyCapReached: !earlierDay && care < full,
    coupleBonus,
  };
}

/** Por que uma compra foi recusada. */
export type BuyRefusal = 'unknown-furniture' | 'already-owned' | 'not-enough-hearts';
export type BuyResult = { ok: true; house: HouseState } | { ok: false; reason: BuyRefusal };

/**
 * Compra o móvel `id`: desconta o preço do saldo e o móvel passa a ser do casal (sem colocar
 * na sala: isso é `placeFurniture`). Recusa, sem mudar nada, nesta ordem:
 * - `unknown-furniture`: não existe móvel com esse identificador;
 * - `already-owned`: o casal já tem esse móvel (os iniciais, inclusive);
 * - `not-enough-hearts`: o saldo é menor que o preço (com o saldo exato, a compra passa e o
 *   saldo fica em 0).
 */
export function buyFurniture(house: HouseState, id: string): BuyResult {
  if (!isFurnitureId(id)) {
    return { ok: false, reason: 'unknown-furniture' };
  }
  if (house.owned.includes(id)) {
    return { ok: false, reason: 'already-owned' };
  }
  const { price } = FURNITURE[id];
  if (house.hearts < price) {
    return { ok: false, reason: 'not-enough-hearts' };
  }
  return {
    ok: true,
    house: { ...house, hearts: house.hearts - price, owned: [...house.owned, id] },
  };
}

/** Por que colocar um móvel foi recusado. */
export type PlaceRefusal = 'unknown-furniture' | 'wrong-slot' | 'not-owned';
export type PlaceResult = { ok: true; house: HouseState } | { ok: false; reason: PlaceRefusal };

/**
 * Coloca o móvel `id` no lugar `slot` da sala, no lugar do que estava lá. O móvel que sai
 * continua sendo do casal (um móvel comprado nunca some) e pode voltar quando quiserem.
 * Colocar o móvel que já está no lugar é aceito e não muda nada. Recusa, sem mudar nada,
 * nesta ordem:
 * - `unknown-furniture`: não existe móvel com esse identificador;
 * - `wrong-slot`: o móvel é de outro lugar da sala (um tapete não vai no lugar do sofá);
 * - `not-owned`: o casal ainda não tem esse móvel.
 */
export function placeFurniture(house: HouseState, slot: HouseSlot, id: string): PlaceResult {
  if (!isFurnitureId(id)) {
    return { ok: false, reason: 'unknown-furniture' };
  }
  if (FURNITURE[id].slot !== slot) {
    return { ok: false, reason: 'wrong-slot' };
  }
  if (!house.owned.includes(id)) {
    return { ok: false, reason: 'not-owned' };
  }
  return { ok: true, house: { ...house, placed: { ...house.placed, [slot]: id } } };
}
