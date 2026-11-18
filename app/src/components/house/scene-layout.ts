import type { HouseSlot } from '@/game/types';

/**
 * Medidas da sala, desenhada de frente (como uma casinha de bonecas) numa área de 360 x 320.
 * Cada móvel é desenhado já na posição do seu lugar, dentro do retângulo de `SLOT_BOUNDS`:
 * assim a cena só empilha os desenhos, e a prévia de um móvel sozinho só recorta o retângulo.
 */

export const SCENE_WIDTH = 360;
export const SCENE_HEIGHT = 320;

/** Retângulo na área da cena. */
export type Box = { x: number; y: number; width: number; height: number };

/** A casa: paredes de `x` a `x + width`, do teto (`y`) até o chão de baixo. */
export const HOUSE_BODY: Box = { x: 22, y: 72, width: 316, height: 240 };

/** Altura em que a parede encontra o piso. */
export const FLOOR_Y = 230;

/** Onde fica cada lugar da sala. Todas as opções de móvel de um lugar cabem no seu retângulo. */
export const SLOT_BOUNDS: Record<HouseSlot, Box> = {
  window: { x: 192, y: 74, width: 112, height: 96 },
  painting: { x: 92, y: 86, width: 78, height: 66 },
  lamp: { x: 24, y: 84, width: 72, height: 162 },
  sofa: { x: 94, y: 150, width: 172, height: 98 },
  plant: { x: 272, y: 132, width: 66, height: 122 },
  rug: { x: 70, y: 242, width: 220, height: 62 },
};

/**
 * Ordem de desenho, de trás para a frente: o que fica na parede, depois o que fica no chão
 * (o tapete na frente do sofá e a planta no canto, na frente de tudo).
 */
export const SLOT_DRAW_ORDER: readonly HouseSlot[] = [
  'window',
  'painting',
  'lamp',
  'sofa',
  'rug',
  'plant',
];

/**
 * Espaço do filhote: um quadrado no tapete, na frente do sofá. A criatura (`<Creature />`)
 * desenha os pés perto da base do quadrado, então os pés ficam no meio do tapete.
 */
export const PET_SPOT: Box = { x: 132, y: 184, width: 96, height: 96 };
