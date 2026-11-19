import { MOOD_LABELS } from '@/constants/creature-labels';
import type { CareReward } from '@/game';
import type { CareKind, Mood, Need } from '@/game/types';
import type { FeedbackTone } from '@/hooks/use-feedback';

/**
 * Textos em português dos cuidados, das necessidades e da sequência, que o usuário vê na
 * tela do filhote. Único lugar para trocá-los. As regras (quando um cuidado rende menos,
 * quando o filhote dorme) vêm de `src/game/`; aqui só se escreve o que elas devolvem.
 */

/** Texto dos botões de cuidado. */
export const CARE_LABELS: Record<CareKind, string> = {
  feed: 'Alimentar',
  bathe: 'Dar banho',
  play: 'Brincar',
  sleep: 'Pôr para dormir',
};

/** Nome de cada barra de necessidade (100 = satisfeita). */
export const NEED_LABELS: Record<Need, string> = {
  hunger: 'Fome',
  hygiene: 'Limpeza',
  fun: 'Diversão',
  energy: 'Energia',
};

/** O que aconteceu, por exemplo "Ana alimentou Bolinha". */
export function careSentence(kind: CareKind, who: string, pet: string): string {
  switch (kind) {
    case 'feed':
      return `${who} alimentou ${pet}`;
    case 'bathe':
      return `${who} deu banho em ${pet}`;
    case 'play':
      return `${who} brincou com ${pet}`;
    case 'sleep':
      return `${who} pôs ${pet} para dormir`;
  }
}

const REPEAT_REASONS: Record<Exclude<CareKind, 'sleep'>, string> = {
  feed: 'acabou de comer bastante',
  bathe: 'acabou de tomar banho',
  play: 'acabou de brincar bastante',
};

export type CareFeedback = {
  kind: CareKind;
  /** Nome de quem cuidou. */
  who: string;
  pet: string;
  /** Rendimento pelo limite contra repetição: 1 = 100%, 0 = nada. */
  yield: number;
  /** Se o filhote está dormindo logo depois do cuidado. */
  asleep: boolean;
};

/**
 * Retorno de um cuidado aceito: a mensagem (avisando quando rendeu menos ou nada) e o tom. Só
 * lê o que as regras do jogo devolveram (`careYield`, e se o filhote dorme depois). O tom
 * (`FeedbackTone`, de `useFeedback`) é `success` quando o cuidado mudou o filhote e `neutral`
 * quando foi aceito mas não mudou nada (repetição que rendeu 0%, pôr para dormir sem sono); o
 * `problem`, de um cuidado que não foi registrado, a tela usa direto.
 */
export function careFeedback({ kind, who, pet, yield: gain, asleep }: CareFeedback): {
  message: string;
  tone: FeedbackTone;
} {
  if (kind === 'sleep') {
    return asleep
      ? { message: `${careSentence(kind, who, pet)}.`, tone: 'success' }
      : {
          message: `${who} tentou pôr ${pet} para dormir, mas ${pet} não estava com sono.`,
          tone: 'neutral',
        };
  }
  const done = `${careSentence(kind, who, pet)}.`;
  if (gain === 0) {
    return {
      message: `${done} ${pet} ${REPEAT_REASONS[kind]}, então desta vez não fez diferença. Tente de novo daqui a pouco.`,
      tone: 'neutral',
    };
  }
  if (gain < 1) {
    return { message: `${done} Como foi repetido logo em seguida, rendeu menos.`, tone: 'success' };
  }
  return { message: done, tone: 'success' };
}

/** Uma quantidade de corações, por exemplo "1 coração" ou "12 corações". */
export function heartsText(count: number): string {
  return count === 1 ? '1 coração' : `${count} corações`;
}

/**
 * Corações que um cuidado rendeu, como as regras da casinha devolvem (`rewardCare`), sem a
 * casa: os do próprio cuidado (`care`), o bônus do casal (`coupleBonus`) e se o teto diário
 * cortou algum (`dailyCapReached`).
 */
export type HeartsFeedback = Omit<CareReward, 'house'>;

/**
 * O que um cuidado rendeu de corações, para juntar ao retorno do cuidado, por exemplo
 * "+5 corações." ou "+2 corações. Vocês dois cuidaram hoje: +10 corações.". `null` quando não
 * há nada a dizer: um cuidado que não rende corações (a repetição que rende 0%, pôr para dormir
 * sem sono) não promete nenhum.
 */
export function heartsFeedback({
  care,
  coupleBonus,
  dailyCapReached,
}: HeartsFeedback): string | null {
  const parts: string[] = [];
  if (care > 0) {
    parts.push(`+${heartsText(care)}.`);
  }
  if (dailyCapReached) {
    parts.push(
      care > 0
        ? 'Com isso, vocês chegaram ao máximo de corações dos cuidados de hoje.'
        : 'Os cuidados de hoje já renderam o máximo de corações. Amanhã tem mais.',
    );
  }
  if (coupleBonus > 0) {
    parts.push(`Vocês dois cuidaram hoje: +${heartsText(coupleBonus)}.`);
  }
  return parts.length === 0 ? null : parts.join(' ');
}

/** Cuidado recusado pelas regras do jogo (em geral, data ou hora do aparelho errada). */
export const CARE_REJECTED_MESSAGE =
  'Não deu para registrar o cuidado. Confira se a data e a hora do aparelho estão certas.';

/** O aparelho não conseguiu gravar o cuidado. */
export const CARE_NOT_SAVED_MESSAGE = 'Não deu para salvar o cuidado no aparelho. Tente de novo.';

/** Erro inesperado ao registrar o cuidado. */
export const CARE_FAILED_MESSAGE = 'Algo deu errado com este cuidado. Tente de novo.';

/** Como o filhote está, por exemplo "Bolinha está com fome" ou "Bolinha está dormindo". */
export function moodSentence(pet: string, mood: Mood, asleep: boolean): string {
  if (asleep) {
    return mood === 'sad' ? `${pet} está dormindo, mas está triste` : `${pet} está dormindo`;
  }
  return `${pet} está ${MOOD_LABELS[mood]}`;
}

/** Sequência do casal, por exemplo "1 dia seguido" ou "3 dias seguidos". */
export function streakText(days: number): string {
  return days === 1 ? '1 dia seguido' : `${days} dias seguidos`;
}

/** Valor de uma necessidade como o leitor de tela anuncia, por exemplo "70 por cento". */
export function needValueText(value: number, low: boolean): string {
  return low ? `${value} por cento, baixa` : `${value} por cento`;
}
