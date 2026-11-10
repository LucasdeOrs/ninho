/**
 * Criaturas do Ninho: espécies, humores e cores.
 *
 * Os identificadores ficam em inglês e são provisórios. Os nomes que o usuário vê
 * (espécies, humores e cores) ficam todos em `creature-labels.ts`, para trocar num lugar só.
 */

import type { ColorSchemeName } from '@/constants/theme';
import type { Mood } from '@/game/types';

export const SPECIES = ['puff', 'sprout', 'horn'] as const;
export type Species = (typeof SPECIES)[number];

// Os humores vêm das regras do jogo, que decidem quando cada um aparece.
export { MOODS, type Mood } from '@/game/types';

export const CREATURE_COLORS = ['peach', 'cotton', 'lilac', 'sky', 'mint', 'butter'] as const;
export type CreatureColor = (typeof CREATURE_COLORS)[number];

/** Tons de uma cor de criatura: corpo, sombra (orelhas, patinhas, detalhes) e barriga. */
export type CreaturePalette = {
  body: string;
  shade: string;
  belly: string;
};

/**
 * Cores pastel das criaturas, escolhidas para combinar com o tema (`theme.ts`).
 * Todas as espécies aceitam todas as cores.
 */
export const CREATURE_PALETTES: Record<CreatureColor, CreaturePalette> = {
  peach: { body: '#FFC7B2', shade: '#F4A28C', belly: '#FFE6DA' },
  cotton: { body: '#F9C4DA', shade: '#EC9FC0', belly: '#FDE4EE' },
  lilac: { body: '#D8C7F5', shade: '#B9A2E6', belly: '#EFE7FC' },
  sky: { body: '#BFDCF6', shade: '#94BFE8', belly: '#E3F0FC' },
  mint: { body: '#BDE7D4', shade: '#8FD0B3', belly: '#E3F6EC' },
  butter: { body: '#FBE4A6', shade: '#EFC86E', belly: '#FEF4D6' },
};

/**
 * Cores fixas do desenho, iguais nos dois temas. Ficam sempre por cima do corpo da criatura,
 * então o contraste que importa é contra as cores de corpo (`CREATURE_PALETTES`): rosto,
 * lágrima, baba e sujeira têm pelo menos 3:1 contra todos os corpos e barrigas
 * (conferido em `src/constants/__tests__/creatures-test.ts`).
 */
export const CREATURE_INK = {
  face: '#3B2A3A',
  eyeShine: '#FFFFFF',
  blush: '#FF8FA3',
  tongue: '#FF8FA3',
  water: '#2A6FB8',
  dirt: '#7A5A44',
  leaf: '#8ED19F',
  horn: '#FFF3DB',
} as const;

/**
 * Cores do desenho que ficam por cima do fundo da tela ou do cartão, por isso mudam com o
 * tema: o contorno da silhueta e o "zzz". Têm pelo menos 3:1 (WCAG 1.4.11) contra
 * `background` e `surface` do tema (conferido em `creatures-test.ts`).
 *
 * | Token   | Claro     | Escuro    |
 * | ------- | --------- | --------- |
 * | outline | `#3B2A3A` | `#A48FA8` |
 * | sleep   | `#6A4FA8` | `#CDBBF3` |
 */
export const CREATURE_THEME_INK: Record<ColorSchemeName, { outline: string; sleep: string }> = {
  light: { outline: '#3B2A3A', sleep: '#6A4FA8' },
  dark: { outline: '#A48FA8', sleep: '#CDBBF3' },
};

/** Humores em que a criatura está de olhos abertos e, portanto, pisca. */
export const BLINKING_MOODS: readonly Mood[] = ['normal', 'sad', 'hungry', 'dirty'];
