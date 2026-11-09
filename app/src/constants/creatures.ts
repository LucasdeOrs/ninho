/**
 * Criaturas do Ninho: espécies, humores e cores.
 *
 * Os identificadores ficam em inglês e são provisórios. Os nomes que o usuário vê
 * (espécies, humores e cores) ficam todos em `creature-labels.ts`, para trocar num lugar só.
 */

export const SPECIES = ['puff', 'sprout', 'horn'] as const;
export type Species = (typeof SPECIES)[number];

export const MOODS = ['happy', 'normal', 'sad', 'hungry', 'sleepy', 'dirty'] as const;
export type Mood = (typeof MOODS)[number];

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
 * Cores fixas do desenho, iguais em todas as criaturas e nos dois temas.
 * O contorno escuro mantém a criatura legível tanto no fundo creme quanto no roxo.
 */
export const CREATURE_INK = {
  outline: '#3B2A3A',
  face: '#3B2A3A',
  eyeShine: '#FFFFFF',
  blush: '#FF8FA3',
  tongue: '#FF8FA3',
  water: '#8EC9F2',
  dirt: '#9C7A62',
  leaf: '#8ED19F',
  leafShade: '#5FB57A',
  horn: '#FFF3DB',
  sleep: '#B9A2E6',
} as const;

/** Humores em que a criatura está de olhos abertos e, portanto, pisca. */
export const BLINKING_MOODS: readonly Mood[] = ['normal', 'sad', 'hungry', 'dirty'];
