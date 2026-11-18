/**
 * Cores da casinha: a sala (parede, piso, telhado, janela) e os móveis.
 *
 * Os lugares e os móveis vêm das regras da casinha (`HOUSE_SLOTS` e `FURNITURE_IDS`, em
 * `src/game/`); os nomes que o casal vê ficam em `house-labels.ts`.
 */

import type { ColorSchemeName } from '@/constants/theme';

/**
 * Cores fixas dos móveis, iguais nos dois temas, na mesma família pastel das criaturas
 * (`CREATURE_PALETTES`). Os móveis ficam sempre por cima da parede ou do piso, e quem os
 * separa do fundo é o contorno (`HOUSE_INK.outline`).
 */
export const FURNITURE_PALETTE = {
  peach: '#FFC7B2',
  peachShade: '#F4A28C',
  rose: '#F9C4DA',
  roseShade: '#EC9FC0',
  lilac: '#D8C7F5',
  lilacShade: '#B9A2E6',
  sky: '#BFDCF6',
  skyShade: '#94BFE8',
  mint: '#BDE7D4',
  mintShade: '#8FD0B3',
  butter: '#FBE4A6',
  butterShade: '#EFC86E',
  cream: '#FFF8EE',
  paper: '#FFFDF7',
  wood: '#D9A273',
  woodShade: '#B97F55',
  terracotta: '#E8A07E',
  terracottaLight: '#F3BC9D',
  leaf: '#8ED19F',
  leafShade: '#5FAF7A',
  cactus: '#A6DDB0',
  night: '#5B4A8F',
  star: '#FFE38A',
  moon: '#FFF3C9',
  moonShade: '#EEDDA6',
  glow: '#FFF1B8',
  shine: '#FFFFFF',
} as const;

/**
 * Cores fixas do desenho, iguais nos dois temas.
 *
 * - `outline`: contorno dos móveis e linhas por dentro da sala. Fica por cima da parede, do
 *   rodapé e do piso, e tem pelo menos 3:1 contra eles nos dois temas (conferido em
 *   `src/constants/__tests__/house-test.ts`).
 * - `roof`, `roofShade`: telhado. Fica por cima do fundo da tela, mas quem o separa do fundo
 *   é o contorno de fora (`HOUSE_THEME_INK.frame`).
 */
export const HOUSE_INK = {
  outline: '#3B2A3A',
  roof: '#F4A28C',
  roofShade: '#E58C77',
} as const;

/** Cores da sala que mudam com o tema. */
export type HouseThemeInk = {
  /** Contorno de fora da casa (telhado e paredes), por cima do fundo da tela ou do cartão. */
  frame: string;
  wall: string;
  /** Rodapé. */
  wallTrim: string;
  floor: string;
  /** Linhas das tábuas do piso (enfeite). */
  floorLine: string;
  /** O céu visto pela janela: de dia no tema claro, à noite no escuro. */
  sky: string;
  /** O sol (tema claro) ou a lua (tema escuro) na janela. */
  skyLight: string;
};

/**
 * No tema claro a sala é de dia; no escuro, de noitinha: parede e piso mais escuros e céu
 * de noite na janela. Os móveis não mudam.
 *
 * Contraste (WCAG 1.4.11, pelo menos 3:1 para elementos gráficos), conferido em
 * `house-test.ts`:
 * - `frame` contra `background` e `surface` do tema (a casa fica sobre a tela ou um cartão);
 * - `HOUSE_INK.outline` contra `wall`, `wallTrim` e `floor` (os móveis ficam sobre eles).
 *
 * | Token     | Claro     | Escuro    |
 * | --------- | --------- | --------- |
 * | frame     | `#3B2A3A` | `#A48FA8` |
 * | wall      | `#FCE6D6` | `#B898AE` |
 * | wallTrim  | `#F2CDB8` | `#A6849C` |
 * | floor     | `#EBC096` | `#A98269` |
 * | floorLine | `#D8A275` | `#8F6B55` |
 * | sky       | `#CFE6F7` | `#4A3B78` |
 * | skyLight  | `#FFD98A` | `#FFF3C9` |
 */
export const HOUSE_THEME_INK: Record<ColorSchemeName, HouseThemeInk> = {
  light: {
    frame: '#3B2A3A',
    wall: '#FCE6D6',
    wallTrim: '#F2CDB8',
    floor: '#EBC096',
    floorLine: '#D8A275',
    sky: '#CFE6F7',
    skyLight: '#FFD98A',
  },
  dark: {
    frame: '#A48FA8',
    wall: '#B898AE',
    wallTrim: '#A6849C',
    floor: '#A98269',
    floorLine: '#8F6B55',
    sky: '#4A3B78',
    skyLight: '#FFF3C9',
  },
};
