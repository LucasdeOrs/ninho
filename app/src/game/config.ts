/**
 * Números do jogo, todos num lugar só para facilitar o balanceamento.
 *
 * Princípio: o app aproxima o casal e nunca gera culpa pesada. Um casal em que cada um
 * cuida umas 2 vezes por dia mantém o filhote feliz; quem some por um dia encontra o
 * filhote triste, mas nunca "morto" nem irrecuperável.
 *
 * Unidades: necessidades vão de 0 a 100; taxas são "pontos por hora"; tempos em minutos
 * ou horas, como indicado no nome.
 */

import type { CareKind, Need, Needs } from './types';

/** Faixa de cada necessidade. 100 = totalmente satisfeita, 0 = no limite (nunca menos). */
export const NEED_MIN = 0;
export const NEED_MAX = 100;

/** Como um filhote novo começa: bem cuidado, mas não no máximo, para os primeiros cuidados contarem. */
export const INITIAL_NEEDS: Readonly<Needs> = { hunger: 80, hygiene: 80, fun: 80, energy: 80 };

/**
 * Queda por hora com o filhote acordado.
 * - fome cai mais rápido (comer é o cuidado mais frequente, uns 4 por dia entre os dois);
 * - limpeza cai devagar (um banho de manhã e outro à noite bastam);
 * - diversão fica no meio (brincar 2 ou 3 vezes por dia);
 * - energia cai ao longo do dia e só volta dormindo.
 */
export const AWAKE_DECAY_PER_HOUR: Readonly<Needs> = { hunger: 5, hygiene: 3, fun: 4, energy: 3 };

/**
 * Dormindo, o "metabolismo" desacelera: fome, limpeza e diversão caem só uma fração do normal.
 * Assim a noite (uns 8 h sem ninguém mexer no app) não estraga o filhote.
 */
export const SLEEP_DECAY_MULTIPLIER = 0.5;

/** Energia recuperada por hora de sono: de 0 a 100 em 8 h. */
export const SLEEP_ENERGY_PER_HOUR = 12.5;

/**
 * Duração máxima de um sono. Ele também termina antes, assim que a energia chega a 100.
 * Se a energia chega a 0 com o filhote acordado, ele cochila sozinho (ver `needs.ts`).
 */
export const SLEEP_MAX_HOURS = 8;

/** Ganho de cada cuidado, na necessidade dele (sem passar de 100). Dormir é por tempo, acima. */
export const CARE_GAIN: Readonly<Record<Exclude<CareKind, 'sleep'>, number>> = {
  feed: 40,
  bathe: 40,
  play: 35,
};

/** Qual necessidade cada cuidado recupera. */
export const CARE_NEED: Readonly<Record<CareKind, Need>> = {
  feed: 'hunger',
  bathe: 'hygiene',
  play: 'fun',
  sleep: 'energy',
};

/** Brincar cansa um pouco: energia gasta a cada brincadeira. */
export const PLAY_ENERGY_COST = 4;

/**
 * Limite contra repetição: o mesmo cuidado repetido dentro de uma janela rende menos.
 * A janela começa no primeiro cuidado da série e dura `REPEAT_WINDOW_MINUTES`; depois dela,
 * o cuidado volta a render 100%. O multiplicador vale para o 1º, 2º, 3º... da série (o último
 * se repete). Não vale para dormir, que já é limitado pelo tempo.
 */
export const REPEAT_WINDOW_MINUTES = 60;
export const REPEAT_MULTIPLIERS: readonly number[] = [1, 0.5, 0.25, 0];

/**
 * Humor (ver `mood.ts`), em ordem de prioridade:
 * 1. média das necessidades abaixo de `SAD_AVERAGE_BELOW` → triste (mesmo dormindo);
 * 2. dormindo → com sono;
 * 3. alguma necessidade abaixo de `CRITICAL_NEED_BELOW` → o humor dela (a mais baixa);
 * 4. média ≥ `HAPPY_AVERAGE_AT_LEAST` e nenhuma necessidade abaixo de `HAPPY_MIN_NEED_AT_LEAST`
 *    → feliz;
 * 5. senão → tranquilo.
 */
export const SAD_AVERAGE_BELOW = 35;
export const CRITICAL_NEED_BELOW = 25;
export const HAPPY_AVERAGE_AT_LEAST = 70;
export const HAPPY_MIN_NEED_AT_LEAST = 50;

/**
 * Bônus do casal: no dia (de Brasília) em que os dois cuidaram, ficar feliz é mais fácil.
 * Os humores de necessidade (fome, sono, sujinho) não mudam, porque dizem o que fazer.
 */
export const COUPLE_HAPPY_AVERAGE_AT_LEAST = 60;
export const COUPLE_HAPPY_MIN_NEED_AT_LEAST = 40;

/**
 * Empate entre necessidades críticas com o mesmo valor: vale a primeira desta lista.
 * Fome primeiro, porque é a que cai mais rápido.
 */
export const NEED_PRIORITY: readonly Need[] = ['hunger', 'energy', 'hygiene', 'fun'];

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
