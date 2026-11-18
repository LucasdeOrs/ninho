/**
 * Tipos das regras do jogo. Este módulo (`src/game/`) não importa nada de React, React
 * Native ou Expo, para ser reaproveitado nas Cloud Functions.
 */

/** Instante em milissegundos desde 1970-01-01T00:00:00Z (UTC), como `Date.getTime()`. */
export type Timestamp = number;

export const NEEDS = ['hunger', 'hygiene', 'fun', 'energy'] as const;
/** Necessidades: fome (100 = satisfeito), limpeza, diversão e energia. */
export type Need = (typeof NEEDS)[number];
export type Needs = Record<Need, number>;

export const CARE_KINDS = ['feed', 'bathe', 'play', 'sleep'] as const;
/** Cuidados: alimentar, dar banho, brincar e pôr para dormir. */
export type CareKind = (typeof CARE_KINDS)[number];

/** Humores do filhote. São os mesmos desenhados pelas criaturas (`src/constants/creatures.ts`). */
export const MOODS = ['happy', 'normal', 'sad', 'hungry', 'sleepy', 'dirty'] as const;
export type Mood = (typeof MOODS)[number];

/** Identificador de um dos parceiros do casal. */
export type PartnerId = string;

/** Um cuidado: o que foi feito, por quem e quando. */
export type CareAction = {
  kind: CareKind;
  by: PartnerId;
  at: Timestamp;
};

/**
 * Dia civil do jogo (fuso de Brasília), contado em dias desde 1970-01-01.
 * Ver `toGameDay` e `formatGameDay` em `time.ts`.
 */
export type GameDay = number;

/** Série de um mesmo cuidado, para o limite contra repetição. */
export type RepeatChain = {
  startedAt: Timestamp;
  /** Quantos cuidados desse tipo já houve na série. */
  count: number;
};

/** Quem cuidou num dia. */
export type DayRecord = {
  day: GameDay;
  caredBy: PartnerId[];
};

/**
 * Sequência do casal.
 * - `count`: dias somados até o fim do dia de `current` (sem contar o próprio `current`);
 * - `current`: o último dia em que alguém cuidou.
 */
export type StreakState = {
  count: number;
  current: DayRecord | null;
};

/** Estado salvo do filhote. As necessidades valem para o instante `updatedAt`. */
export type PetState = {
  needs: Needs;
  updatedAt: Timestamp;
  /** Enquanto dorme, até quando. `null` = acordado. */
  sleepingUntil: Timestamp | null;
  repeats: Partial<Record<CareKind, RepeatChain>>;
  streak: StreakState;
};

/** O que a interface mostra num instante. */
export type PetView = {
  /**
   * Necessidades exatas (fracionárias, como 24,99). Para mostrar na tela, arredonde para
   * baixo com `toDisplayNeed` (`Math.floor`): assim o número bate com os limites do humor
   * ("abaixo de 25" é crítico, e 24,99 aparece como 24).
   */
  needs: Needs;
  mood: Mood;
  asleep: boolean;
  /** Os dois cuidaram hoje (bônus do casal ativo). */
  bothCaredToday: boolean;
  streak: number;
};

/**
 * Lugares da sala da casinha, onde vai um móvel cada. Sofá, tapete, planta, luminária,
 * quadro e janela.
 */
export const HOUSE_SLOTS = ['sofa', 'rug', 'plant', 'lamp', 'painting', 'window'] as const;
export type HouseSlot = (typeof HOUSE_SLOTS)[number];

/**
 * Móveis da sala, 3 por lugar, na ordem de `HOUSE_SLOTS`: em cada lugar, o primeiro é o
 * inicial e os outros dois estão à venda. Identificadores em inglês e provisórios (os nomes
 * que o casal vê e os desenhos ficam fora das regras). Lugar e preço de cada um em
 * `FURNITURE` (`config.ts`).
 */
export const FURNITURE_IDS = [
  'sofa-plain',
  'sofa-velvet',
  'sofa-cloud',
  'rug-round',
  'rug-striped',
  'rug-fluffy',
  'plant-cactus',
  'plant-fern',
  'plant-monstera',
  'lamp-simple',
  'lamp-paper',
  'lamp-moon',
  'painting-sketch',
  'painting-sunset',
  'painting-stars',
  'window-plain',
  'window-curtains',
  'window-flowers',
] as const;
export type FurnitureId = (typeof FURNITURE_IDS)[number];

/** Um móvel do catálogo: o lugar da sala em que ele vai e o preço em corações (0 = inicial). */
export type Furniture = {
  slot: HouseSlot;
  price: number;
};

/**
 * Estado salvo da casinha do casal.
 * - `hearts`: saldo de corações, sempre inteiro e nunca negativo;
 * - `owned`: móveis que o casal já tem (os iniciais desde o começo), sem repetição, na ordem
 *   em que entraram. Um móvel comprado nunca sai daqui;
 * - `placed`: o móvel colocado em cada lugar da sala, sempre um de `owned` e daquele lugar;
 * - `coupleBonusDay`: o último dia do jogo em que o bônus do casal foi pago (`null` = nunca);
 * - `careHeartsToday`: quantos corações os cuidados já renderam no último dia do jogo em que
 *   renderam algo, para o teto diário (`DAILY_CARE_HEARTS_MAX`). Vale só para esse `day`: num
 *   dia novo, o contador recomeça do 0. `null` = os cuidados nunca renderam corações.
 */
export type HouseState = {
  hearts: number;
  owned: FurnitureId[];
  placed: Record<HouseSlot, FurnitureId>;
  coupleBonusDay: GameDay | null;
  careHeartsToday: { day: GameDay; hearts: number } | null;
};
