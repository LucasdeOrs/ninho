/**
 * O ninho: o casal, o filhote, o estado do jogo dele, o histórico de cuidados e a casinha.
 *
 * Funções puras (sem React nem armazenamento): formato dos dados, validação dos nomes e
 * registro dos cuidados (com os corações que eles rendem) e a decoração da sala (comprar e
 * colocar móveis). As regras do jogo vêm todas de
 * `src/game/`; aqui só se guarda o estado que elas devolvem.
 * Quem salva e lê é `nest-storage.ts`; as telas usam `useNest` (`nest-provider.tsx`).
 */

import { CREATURE_COLORS, SPECIES, type CreatureColor, type Species } from '@/constants/creatures';
import {
  applyCare,
  buyFurniture,
  CARE_KINDS,
  careYield,
  createHouse,
  createPet,
  FURNITURE,
  GameInputError,
  HOUSE_SLOTS,
  isFurnitureId,
  NEED_MAX,
  NEED_MIN,
  NEEDS,
  placeFurniture,
  rewardCare,
  toGameDay,
  type BuyRefusal,
  type CareAction,
  type CareKind,
  type CareReward,
  type FurnitureId,
  type GameDay,
  type HouseSlot,
  type HouseState,
  type Needs,
  type PetState,
  type PlaceRefusal,
  type StreakState,
  type Timestamp,
} from '@/game';

/**
 * Versão do formato salvo. Sobe quando o formato mudar de um jeito incompatível.
 * - 1: casal e filhote (ticket #5);
 * - 2: mais o estado do jogo e o histórico de cuidados (ticket #6). Um ninho da versão 1 é
 *   migrado na leitura (`parseNest`): o filhote continua o mesmo e o estado do jogo nasce
 *   do `bornAt`;
 * - 3: mais a casinha do casal (ticket #45). Um ninho da versão 1 ou 2 é migrado na leitura
 *   (`parseNest`), sem perder o filhote, o estado do jogo e o histórico: a casa nasce nova
 *   (`createHouse`).
 */
export const NEST_VERSION = 3;

/**
 * Quantos cuidados o histórico guarda (os mais recentes). A tela só mostra os de hoje; o
 * limite só impede que o dado salvo cresça para sempre.
 */
export const HISTORY_LIMIT = 100;

/** Tamanho máximo de cada nome (o seu, o do par e o do filhote), em caracteres. */
export const NAME_MAX_LENGTH = 20;

export type Couple = {
  /** Nome de quem está usando este aparelho. */
  me: string;
  /** Nome do par. */
  partner: string;
};

export type Pet = {
  name: string;
  species: Species;
  color: CreatureColor;
  /** Quando o filhote foi criado. */
  bornAt: Timestamp;
};

/** Quem fez um cuidado: quem usa este aparelho (`me`) ou o par (`partner`). */
export type CaregiverId = keyof Couple;

export const CAREGIVERS: readonly CaregiverId[] = ['me', 'partner'];

/** Um cuidado do histórico. */
export type CareRecord = CareAction & { by: CaregiverId };

export type Nest = {
  version: typeof NEST_VERSION;
  couple: Couple;
  pet: Pet;
  /** Estado do jogo do filhote (necessidades, sono, repetição, sequência), de `src/game/`. */
  game: PetState;
  /** Cuidados feitos, do mais antigo ao mais recente, no máximo `HISTORY_LIMIT`. */
  history: CareRecord[];
  /** A casinha do casal (corações e móveis), de `src/game/`. */
  house: HouseState;
};

/** Os três nomes pedidos no onboarding. */
export type NameField = 'me' | 'partner' | 'pet';

const EMPTY_NAME_MESSAGES: Record<NameField, string> = {
  me: 'Digite o seu nome.',
  partner: 'Digite o nome do seu par.',
  pet: 'Dê um nome para o filhote.',
};

export const NAME_TOO_LONG_MESSAGE = `Use no máximo ${NAME_MAX_LENGTH} caracteres.`;

/** Apara as pontas e junta espaços repetidos no meio: "  Ana   Clara " vira "Ana Clara". */
export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

/** Tamanho em caracteres como a pessoa vê: um emoji ou uma letra acentuada conta como 1. */
function nameLength(name: string): number {
  return Array.from(name.normalize('NFC')).length;
}

/**
 * Mensagem de erro (em português) para um nome, ou `null` se ele vale.
 * O nome é normalizado antes: só espaços conta como vazio.
 */
export function validateName(field: NameField, value: string): string | null {
  const name = normalizeName(value);
  if (name === '') {
    return EMPTY_NAME_MESSAGES[field];
  }
  if (nameLength(name) > NAME_MAX_LENGTH) {
    return NAME_TOO_LONG_MESSAGE;
  }
  return null;
}

export type CoupleErrors = Partial<Record<keyof Couple, string>>;

export type CoupleValidation = { ok: true; couple: Couple } | { ok: false; errors: CoupleErrors };

/** Valida os nomes do casal. Quando valem, devolve os nomes já normalizados. */
export function validateCouple(input: Couple): CoupleValidation {
  const errors: CoupleErrors = {};
  const meError = validateName('me', input.me);
  const partnerError = validateName('partner', input.partner);
  if (meError !== null) {
    errors.me = meError;
  }
  if (partnerError !== null) {
    errors.partner = partnerError;
  }
  if (meError !== null || partnerError !== null) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    couple: { me: normalizeName(input.me), partner: normalizeName(input.partner) },
  };
}

export type PetChoice = {
  name: string;
  species: Species;
  color: CreatureColor;
};

/**
 * Monta o ninho a partir do onboarding, com os nomes normalizados. `now` é o instante do
 * nascimento do filhote. Lança erro se algum nome não vale: valide antes.
 */
export function buildNest(couple: Couple, pet: PetChoice, now: Timestamp): Nest {
  const validation = validateCouple(couple);
  const petError = validateName('pet', pet.name);
  if (!validation.ok || petError !== null) {
    throw new Error('Ninho com nome inválido');
  }
  return {
    version: NEST_VERSION,
    couple: validation.couple,
    pet: {
      name: normalizeName(pet.name),
      species: pet.species,
      color: pet.color,
      bornAt: now,
    },
    game: createPet(now),
    history: [],
    house: createHouse(),
  };
}

/**
 * Corações que um cuidado rendeu, pelas regras da casinha (`rewardCare`): os do próprio
 * cuidado (`care`), o bônus do casal (`coupleBonus`) e se o teto diário cortou algum
 * (`dailyCapReached`). O saldo novo fica em `nest.house.hearts`.
 */
export type CareHearts = Omit<CareReward, 'house'>;

export type CareResult =
  | {
      ok: true;
      nest: Nest;
      care: CareRecord;
      /** Quanto o cuidado rendeu pelo limite contra repetição: 1 = 100%, 0 = nada. */
      yield: number;
      hearts: CareHearts;
    }
  | { ok: false; reason: 'rejected' };

/**
 * Aplica um cuidado ao ninho em `now`, pelas regras do jogo, registra no histórico e soma à
 * casinha os corações que ele rendeu (`rewardCare`, a partir do filhote de antes do cuidado).
 * Um cuidado que as regras recusam (`GameInputError`, por exemplo com o relógio do aparelho
 * atrasado em relação ao último cuidado) devolve `{ ok: false }` sem mudar nada.
 */
export function careForPet(
  nest: Nest,
  kind: CareKind,
  by: CaregiverId,
  now: Timestamp,
): CareResult {
  const care: CareRecord = { kind, by, at: now };
  let game: PetState;
  let gain: number;
  let reward: CareReward;
  try {
    gain = careYield(nest.game, kind, now);
    game = applyCare(nest.game, care, now);
    reward = rewardCare(nest.house, nest.game, care);
  } catch (error) {
    if (error instanceof GameInputError) {
      return { ok: false, reason: 'rejected' };
    }
    throw error;
  }
  const history = [...nest.history, care].slice(-HISTORY_LIMIT);
  const { house, ...hearts } = reward;
  return { ok: true, nest: { ...nest, game, history, house }, care, yield: gain, hearts };
}

/** Por que decorar foi recusado: os motivos de `buyFurniture` e de `placeFurniture`. */
export type DecorateRefusal = BuyRefusal | PlaceRefusal;

export type DecorateResult =
  | {
      ok: true;
      nest: Nest;
      /** Se o móvel foi comprado agora (`false` quando o casal já o tinha). */
      bought: boolean;
      /** Corações descontados do saldo: o preço do móvel, ou 0 se ele já era do casal. */
      spent: number;
    }
  | {
      ok: false;
      reason: 'not-enough-hearts';
      /** Quantos corações faltam para comprar o móvel. */
      missing: number;
    }
  | { ok: false; reason: Exclude<DecorateRefusal, 'not-enough-hearts'> };

/**
 * Coloca o móvel `id` no lugar `slot` da sala, comprando antes se o casal ainda não o tem
 * ("comprar e já colocar"), pelas regras da casinha (`buyFurniture` e `placeFurniture`). As
 * duas coisas andam juntas: ou o móvel é comprado e colocado, ou nada muda (um móvel de outro
 * lugar é recusado antes de qualquer compra, então não se gasta corações à toa). Colocar um
 * móvel que o casal já tem não custa nada.
 */
export function decorateHouse(nest: Nest, slot: HouseSlot, id: string): DecorateResult {
  let house = nest.house;
  let bought = false;
  const buys = isFurnitureId(id) && FURNITURE[id].slot === slot && !house.owned.includes(id);
  if (buys) {
    const purchase = buyFurniture(house, id);
    if (!purchase.ok) {
      return purchase.reason === 'not-enough-hearts'
        ? { ok: false, reason: purchase.reason, missing: FURNITURE[id].price - house.hearts }
        : { ok: false, reason: purchase.reason };
    }
    house = purchase.house;
    bought = true;
  }
  const placement = placeFurniture(house, slot, id);
  if (!placement.ok) {
    return { ok: false, reason: placement.reason };
  }
  return {
    ok: true,
    nest: { ...nest, house: placement.house },
    bought,
    spent: nest.house.hearts - placement.house.hearts,
  };
}

/** Cuidados do dia do jogo `day` (Brasília), do mais recente ao mais antigo. */
export function caresOn(history: readonly CareRecord[], day: GameDay): CareRecord[] {
  return history.filter((care) => toGameDay(care.at) === day).reverse();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidName(field: NameField, value: unknown): value is string {
  return typeof value === 'string' && validateName(field, value) === null;
}

function isTimestamp(value: unknown): value is Timestamp {
  return typeof value === 'number' && Number.isFinite(value);
}

function isCount(value: unknown, min: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min;
}

function parseNeeds(value: unknown): Needs | null {
  if (!isRecord(value)) {
    return null;
  }
  const needs = {} as Needs;
  for (const need of NEEDS) {
    const amount = value[need];
    if (!isTimestamp(amount) || amount < NEED_MIN || amount > NEED_MAX) {
      return null;
    }
    needs[need] = amount;
  }
  return needs;
}

function parseRepeats(value: unknown): PetState['repeats'] | null {
  if (!isRecord(value)) {
    return null;
  }
  const repeats: PetState['repeats'] = {};
  for (const [kind, chain] of Object.entries(value)) {
    if (
      !CARE_KINDS.includes(kind as CareKind) ||
      !isRecord(chain) ||
      !isTimestamp(chain.startedAt) ||
      !isCount(chain.count, 1)
    ) {
      return null;
    }
    repeats[kind as CareKind] = { startedAt: chain.startedAt, count: chain.count };
  }
  return repeats;
}

function parseStreak(value: unknown): StreakState | null {
  if (!isRecord(value) || !isCount(value.count, 0)) {
    return null;
  }
  const { current } = value;
  if (current === null) {
    return { count: value.count, current: null };
  }
  if (
    !isRecord(current) ||
    !isCount(current.day, Number.MIN_SAFE_INTEGER) ||
    !Array.isArray(current.caredBy) ||
    current.caredBy.length === 0 ||
    !current.caredBy.every((by) => typeof by === 'string' && by !== '')
  ) {
    return null;
  }
  return { count: value.count, current: { day: current.day, caredBy: [...current.caredBy] } };
}

function parseGame(value: unknown): PetState | null {
  if (!isRecord(value)) {
    return null;
  }
  const needs = parseNeeds(value.needs);
  const repeats = parseRepeats(value.repeats);
  const streak = parseStreak(value.streak);
  const { updatedAt, sleepingUntil } = value;
  if (
    needs === null ||
    repeats === null ||
    streak === null ||
    !isTimestamp(updatedAt) ||
    (sleepingUntil !== null && !isTimestamp(sleepingUntil))
  ) {
    return null;
  }
  return { needs, updatedAt, sleepingUntil, repeats, streak };
}

function parseHistory(value: unknown): CareRecord[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const history: CareRecord[] = [];
  for (const care of value) {
    if (
      !isRecord(care) ||
      !CARE_KINDS.includes(care.kind as CareKind) ||
      !CAREGIVERS.includes(care.by as CaregiverId) ||
      !isTimestamp(care.at)
    ) {
      return null;
    }
    history.push({ kind: care.kind as CareKind, by: care.by as CaregiverId, at: care.at });
  }
  return history.slice(-HISTORY_LIMIT);
}

function isGameDay(value: unknown): value is GameDay {
  return isCount(value, Number.MIN_SAFE_INTEGER);
}

function parsePlaced(value: unknown, owned: readonly FurnitureId[]): HouseState['placed'] | null {
  if (!isRecord(value)) {
    return null;
  }
  const placed = {} as Record<HouseSlot, FurnitureId>;
  for (const slot of HOUSE_SLOTS) {
    const id = value[slot];
    if (!isFurnitureId(id) || FURNITURE[id].slot !== slot || !owned.includes(id)) {
      return null;
    }
    placed[slot] = id;
  }
  return placed;
}

function isCareHeartsToday(value: unknown): value is HouseState['careHeartsToday'] {
  return value === null || (isRecord(value) && isGameDay(value.day) && isCount(value.hearts, 0));
}

/**
 * Lê a casinha salva. Recusa (`null`) saldo que não seja um inteiro de 0 para cima, móvel que
 * não existe ou repetido em `owned`, lugar da sala sem móvel ou com um móvel de outro lugar ou
 * que o casal não tem, e dias que não sejam inteiros.
 */
function parseHouse(value: unknown): HouseState | null {
  if (!isRecord(value) || !isCount(value.hearts, 0) || !Array.isArray(value.owned)) {
    return null;
  }
  const owned = value.owned;
  if (!owned.every(isFurnitureId) || new Set(owned).size !== owned.length) {
    return null;
  }
  const placed = parsePlaced(value.placed, owned);
  const { coupleBonusDay, careHeartsToday } = value;
  if (
    placed === null ||
    (coupleBonusDay !== null && !isGameDay(coupleBonusDay)) ||
    !isCareHeartsToday(careHeartsToday)
  ) {
    return null;
  }
  return {
    hearts: value.hearts,
    owned: [...owned],
    placed,
    coupleBonusDay,
    careHeartsToday:
      careHeartsToday === null
        ? null
        : { day: careHeartsToday.day, hearts: careHeartsToday.hearts },
  };
}

/**
 * Lê um ninho salvo (texto JSON). Devolve `null` para qualquer coisa que não seja um ninho
 * válido (texto corrompido, formato ou versão desconhecidos, campo faltando): o app volta
 * para o onboarding em vez de travar. Ninhos de versões antigas são migrados para a atual:
 * - versão 1: o filhote é mantido, com o estado do jogo criado a partir do nascimento e o
 *   histórico vazio;
 * - versões 1 e 2: a casa nasce nova (`createHouse`: 0 corações e os móveis iniciais).
 */
export function parseNest(raw: string | null): Nest | null {
  if (raw === null) {
    return null;
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data) || ![1, 2, NEST_VERSION].includes(data.version as number)) {
    return null;
  }
  const { couple, pet } = data;
  if (!isRecord(couple) || !isRecord(pet)) {
    return null;
  }
  const { me, partner } = couple;
  const { name, species, color, bornAt } = pet;
  if (
    !isValidName('me', me) ||
    !isValidName('partner', partner) ||
    !isValidName('pet', name) ||
    !SPECIES.includes(species as Species) ||
    !CREATURE_COLORS.includes(color as CreatureColor) ||
    !isTimestamp(bornAt)
  ) {
    return null;
  }

  // Versão 1 (antes do ticket #6): ainda não havia estado do jogo nem histórico.
  const fromV1 = data.version === 1;
  const game = fromV1 ? createPet(bornAt) : parseGame(data.game);
  const history = fromV1 ? [] : parseHistory(data.history);
  // Versões 1 e 2 (antes do ticket #45): ainda não havia casinha.
  const house = data.version === NEST_VERSION ? parseHouse(data.house) : createHouse();
  if (game === null || history === null || house === null) {
    return null;
  }

  return {
    version: NEST_VERSION,
    couple: { me: normalizeName(me), partner: normalizeName(partner) },
    pet: {
      name: normalizeName(name),
      species: species as Species,
      color: color as CreatureColor,
      bornAt,
    },
    game,
    history,
    house,
  };
}
