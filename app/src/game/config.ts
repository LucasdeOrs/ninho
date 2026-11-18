/**
 * Números do jogo, todos num lugar só para facilitar o balanceamento.
 *
 * Princípio: o app aproxima o casal e nunca gera culpa pesada. Um casal em que cada um
 * cuida umas 2 vezes por dia mantém o filhote feliz; quem some por um dia encontra o
 * filhote triste, mas nunca "morto" nem irrecuperável.
 *
 * Unidades: necessidades vão de 0 a 100; taxas são "pontos por hora"; tempos em minutos
 * ou horas, como indicado no nome; corações e preços em corações inteiros. Os objetos e
 * listas são congelados (`Object.freeze`): para balancear, mude os valores aqui, nunca em
 * tempo de execução.
 */

import type { CareKind, Furniture, FurnitureId, HouseSlot, Need, Needs } from './types';

/** Faixa de cada necessidade. 100 = totalmente satisfeita, 0 = no limite (nunca menos). */
export const NEED_MIN = 0;
export const NEED_MAX = 100;

/** Como um filhote novo começa: bem cuidado, mas não no máximo, para os primeiros cuidados contarem. */
export const INITIAL_NEEDS: Readonly<Needs> = Object.freeze({
  hunger: 80,
  hygiene: 80,
  fun: 80,
  energy: 80,
});

/**
 * Queda por hora com o filhote acordado.
 * - fome cai mais rápido (comer é o cuidado mais frequente, uns 4 por dia entre os dois);
 * - limpeza cai devagar (um banho de manhã e outro à noite bastam);
 * - diversão fica no meio (brincar 2 ou 3 vezes por dia);
 * - energia cai ao longo do dia e só volta dormindo.
 */
export const AWAKE_DECAY_PER_HOUR: Readonly<Needs> = Object.freeze({
  hunger: 5,
  hygiene: 3,
  fun: 4,
  energy: 3,
});

/**
 * Dormindo, o "metabolismo" desacelera: fome, limpeza e diversão caem só uma fração do normal.
 * Assim a noite (uns 8 h sem ninguém mexer no app) não estraga o filhote.
 */
export const SLEEP_DECAY_MULTIPLIER = 0.5;

/** Energia recuperada por hora de sono: de 0 a 100 em 8 h. */
export const SLEEP_ENERGY_PER_HOUR = 12.5;

/** Duração máxima de um sono posto por alguém. Termina antes se a energia chega a 100. */
export const SLEEP_MAX_HOURS = 8;

/**
 * Cochilo sozinho: se a energia chega a 0 pela queda natural com o filhote acordado, ele
 * cochila por conta própria (ver `needs.ts`), no máximo este tanto. É mais curto que o sono
 * da noite, para que, depois de um dia sem ninguém, o casal não volte e encontre o filhote
 * dormindo por horas. 3 h recuperam 37,5 de energia.
 */
export const NAP_MAX_HOURS = 3;

/** Ganho de cada cuidado, na necessidade dele (sem passar de 100). Dormir é por tempo, acima. */
export const CARE_GAIN: Readonly<Record<Exclude<CareKind, 'sleep'>, number>> = Object.freeze({
  feed: 40,
  bathe: 40,
  play: 35,
});

/**
 * Socorro para necessidade muito baixa: alimentar, dar banho ou brincar numa necessidade
 * abaixo de `CRITICAL_NEED_BELOW` leva essa necessidade a pelo menos este valor (se o
 * cuidado render alguma coisa; não vale para a repetição que rende 0%).
 *
 * Por quê: depois de um dia sem ninguém, fome, limpeza e diversão chegam perto de 0. Com o
 * ganho normal, uma rodada completa (alimentar, banho, brincar) deixaria a média abaixo de 35
 * e o filhote continuaria triste. Com o socorro, a rodada leva as três a pelo menos 50: a
 * média fica em pelo menos 37,5 mesmo com energia 0, e o filhote sai do "triste" na hora,
 * mesmo que só uma pessoa cuide. Um cuidado sempre faz diferença visível: nada de culpa pesada.
 */
export const CARE_RESCUE_FLOOR = 50;

/** Qual necessidade cada cuidado recupera. */
export const CARE_NEED: Readonly<Record<CareKind, Need>> = Object.freeze({
  feed: 'hunger',
  bathe: 'hygiene',
  play: 'fun',
  sleep: 'energy',
});

/**
 * Brincar cansa um pouco: energia gasta a cada brincadeira, proporcional ao rendimento da
 * repetição (a que rende 0% não gasta nada). Brincar nunca leva a energia abaixo de
 * `PLAY_ENERGY_FLOOR`: o cochilo sozinho só acontece pela queda natural com o tempo.
 */
export const PLAY_ENERGY_COST = 4;
export const PLAY_ENERGY_FLOOR = 5;

/**
 * Limite contra repetição: o mesmo cuidado repetido dentro de uma janela rende menos.
 * A janela começa no primeiro cuidado da série e dura `REPEAT_WINDOW_MINUTES`; depois dela,
 * o cuidado volta a render 100%. O multiplicador vale para o 1º, 2º, 3º... da série (o último
 * se repete). Não vale para dormir, que já é limitado pelo tempo. Um cuidado que rende 0%
 * não muda nada: não gasta energia nem acorda o filhote (mas conta como cuidado do dia).
 */
export const REPEAT_WINDOW_MINUTES = 60;
export const REPEAT_MULTIPLIERS: readonly number[] = Object.freeze([1, 0.5, 0.25, 0]);

/**
 * Humor (ver `mood.ts`), em ordem de prioridade:
 * 1. média das necessidades abaixo de `SAD_AVERAGE_BELOW` → triste (mesmo dormindo), a não
 *    ser com o bônus do casal;
 * 2. dormindo → com sono;
 * 3. alguma necessidade abaixo de `CRITICAL_NEED_BELOW` → o humor dela (a mais baixa); a
 *    diversão baixa mostra "triste", que com o bônus do casal vira "tranquilo";
 * 4. média ≥ `HAPPY_AVERAGE_AT_LEAST` e nenhuma necessidade abaixo de `HAPPY_MIN_NEED_AT_LEAST`
 *    → feliz (com os limiares do casal, se houver bônus);
 * 5. senão → tranquilo.
 *
 * Limites: "abaixo de" é estrito (<); "≥" inclui o próprio valor. A tela deve mostrar as
 * necessidades arredondadas para baixo (`toDisplayNeed`, ou seja, `Math.floor`), coerente
 * com esses limites: 24,99 aparece como 24 e já conta como crítica.
 */
export const SAD_AVERAGE_BELOW = 35;
export const CRITICAL_NEED_BELOW = 25;
export const HAPPY_AVERAGE_AT_LEAST = 70;
export const HAPPY_MIN_NEED_AT_LEAST = 50;

/**
 * Bônus do casal, no dia (de Brasília) em que os dois cuidaram (decisão do dono):
 * - "triste" vira "tranquilo";
 * - ficar feliz é mais fácil (limiares abaixo);
 * - os humores de necessidade (com fome, com sono, sujinho) não mudam, porque dizem o que fazer.
 */
export const COUPLE_HAPPY_AVERAGE_AT_LEAST = 60;
export const COUPLE_HAPPY_MIN_NEED_AT_LEAST = 40;

/**
 * Empate entre necessidades críticas com o mesmo valor: vale a primeira desta lista.
 * Fome primeiro, porque é a que cai mais rápido.
 */
export const NEED_PRIORITY: readonly Need[] = Object.freeze(['hunger', 'energy', 'hygiene', 'fun']);

/**
 * Fuso do jogo: dia civil de `America/Sao_Paulo`. Desde 2019 o Brasil não tem horário de
 * verão, então é UTC−3 fixo o ano todo. Se o horário de verão voltar, mude só aqui (e em
 * `time.ts`, se a regra deixar de ser um deslocamento fixo).
 */
export const GAME_UTC_OFFSET_HOURS = -3;

/**
 * Tolerância para relógio adiantado: um cuidado até este tanto "no futuro" em relação ao
 * `now` é aceito (relógios de celular diferem um pouco); mais que isso é rejeitado.
 */
export const MAX_CLOCK_SKEW_MINUTES = 5;

/**
 * Casinha do casal (ver `house.ts`): cuidar do filhote rende corações, e com eles o casal
 * compra móveis para decorar a sala. Valores provisórios, para o dono confirmar.
 *
 * Conta de referência: um casal que cuida umas 8 vezes por dia, sem repetir o mesmo cuidado
 * em seguida, junta 8 × `HEARTS_PER_CARE` + `COUPLE_DAY_BONUS_HEARTS` = 50 corações por dia,
 * o bastante para um ou dois móveis por dia. As 12 opções à venda custam 6 × (30 + 60) = 540
 * corações, uns 11 dias de casal ativo: a sala vai ficando pronta aos poucos, sem pressa.
 */

/**
 * Corações por cuidado aceito (ver `rewardCare` em `house.ts`). Alimentar, dar banho e
 * brincar rendem pelo limite contra repetição (`careYield`), arredondado para baixo: 5 a
 * 100%, 2 a 50%, 1 a 25% e nada a 0%, mesmo com a necessidade já cheia. Pôr para dormir
 * rende o valor cheio só quando o filhote estava acordado e passa a dormir. Tudo limitado
 * pelo teto diário (`DAILY_CARE_HEARTS_MAX`). Assim repetir um cuidado em seguida não vira um
 * jeito fácil de juntar corações.
 */
export const HEARTS_PER_CARE = 5;

/**
 * Bônus do casal: pago uma vez por dia do jogo, no cuidado que faz os dois terem cuidado no
 * mesmo dia. Vale o dobro de um cuidado, para que cuidar junto renda mais que cuidar sozinho.
 */
export const COUPLE_DAY_BONUS_HEARTS = 10;

/**
 * Teto diário: os corações que vêm dos cuidados (somando os dois do casal) param em 60 por dia
 * do jogo (Brasília). Depois disso o cuidado continua valendo para o filhote, mas não rende
 * corações; o bônus do casal fica fora do teto. Por quê: a conta de referência é uns 40
 * corações de cuidados por dia (8 cuidados) mais 10 de bônus; 60 deixa folga para um casal
 * muito ativo, mas fecha qualquer jeito de juntar corações sem fim (por exemplo, alternar um
 * cuidado que acorda o filhote com "pôr para dormir").
 */
export const DAILY_CARE_HEARTS_MAX = 60;

/**
 * Preços das opções de cada lugar da sala: a inicial é de graça (o casal já começa com ela
 * colocada), uma opção mais em conta e uma mais cara. A mais em conta sai com uns 6 cuidados
 * e a mais cara com pouco mais de um dia de casal ativo.
 */
export const STARTER_FURNITURE_PRICE = 0;
export const FURNITURE_PRICE_LOW = 30;
export const FURNITURE_PRICE_HIGH = 60;

function furniture(slot: HouseSlot, price: number): Readonly<Furniture> {
  return Object.freeze({ slot, price });
}

/** Catálogo da sala: o lugar e o preço de cada móvel (a ordem e os nomes em `FURNITURE_IDS`). */
export const FURNITURE: Readonly<Record<FurnitureId, Readonly<Furniture>>> = Object.freeze({
  'sofa-plain': furniture('sofa', STARTER_FURNITURE_PRICE),
  'sofa-velvet': furniture('sofa', FURNITURE_PRICE_LOW),
  'sofa-cloud': furniture('sofa', FURNITURE_PRICE_HIGH),
  'rug-round': furniture('rug', STARTER_FURNITURE_PRICE),
  'rug-striped': furniture('rug', FURNITURE_PRICE_LOW),
  'rug-fluffy': furniture('rug', FURNITURE_PRICE_HIGH),
  'plant-cactus': furniture('plant', STARTER_FURNITURE_PRICE),
  'plant-fern': furniture('plant', FURNITURE_PRICE_LOW),
  'plant-monstera': furniture('plant', FURNITURE_PRICE_HIGH),
  'lamp-simple': furniture('lamp', STARTER_FURNITURE_PRICE),
  'lamp-paper': furniture('lamp', FURNITURE_PRICE_LOW),
  'lamp-moon': furniture('lamp', FURNITURE_PRICE_HIGH),
  'painting-sketch': furniture('painting', STARTER_FURNITURE_PRICE),
  'painting-sunset': furniture('painting', FURNITURE_PRICE_LOW),
  'painting-stars': furniture('painting', FURNITURE_PRICE_HIGH),
  'window-plain': furniture('window', STARTER_FURNITURE_PRICE),
  'window-curtains': furniture('window', FURNITURE_PRICE_LOW),
  'window-flowers': furniture('window', FURNITURE_PRICE_HIGH),
});

/** O móvel com que cada lugar da sala começa: de graça, já do casal e já colocado. */
export const STARTER_FURNITURE: Readonly<Record<HouseSlot, FurnitureId>> = Object.freeze({
  sofa: 'sofa-plain',
  rug: 'rug-round',
  plant: 'plant-cactus',
  lamp: 'lamp-simple',
  painting: 'painting-sketch',
  window: 'window-plain',
});
