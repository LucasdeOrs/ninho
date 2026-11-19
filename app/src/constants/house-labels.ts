import { heartsText } from '@/constants/care-labels';
import { FURNITURE } from '@/game/config';
import { HOUSE_SLOTS, type FurnitureId, type HouseSlot, type HouseState } from '@/game/types';

/**
 * Nomes em português dos lugares e dos móveis da sala, e os textos da tela de decorar, que o
 * casal vê e o leitor de tela anuncia. Único lugar para trocá-los: os identificadores (em
 * inglês) vêm das regras da casinha (`src/game/`).
 */

export const SLOT_LABELS: Record<HouseSlot, string> = {
  sofa: 'Sofá',
  rug: 'Tapete',
  plant: 'Planta',
  lamp: 'Luminária',
  painting: 'Quadro',
  window: 'Janela',
};

export const FURNITURE_LABELS: Record<FurnitureId, string> = {
  'sofa-plain': 'Sofá simples',
  'sofa-velvet': 'Sofá de veludo',
  'sofa-cloud': 'Sofá nuvem',
  'rug-round': 'Tapete redondo',
  'rug-striped': 'Tapete listrado',
  'rug-fluffy': 'Tapete felpudo',
  'plant-cactus': 'Cacto',
  'plant-fern': 'Samambaia',
  'plant-monstera': 'Costela-de-adão',
  'lamp-simple': 'Luminária simples',
  'lamp-paper': 'Luminária de papel',
  'lamp-moon': 'Luminária de lua',
  'painting-sketch': 'Quadro de rabisco',
  'painting-sunset': 'Quadro de pôr do sol',
  'painting-stars': 'Quadro de estrelas',
  'window-plain': 'Janela simples',
  'window-curtains': 'Janela com cortinas',
  'window-flowers': 'Janela com floreira',
};

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function upperFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Junta dois ou mais itens em português: "a e b", "a, b e c". */
function joinList(items: readonly string[]): string {
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
}

/**
 * Texto que o leitor de tela anuncia para a sala, com o móvel de cada lugar na ordem de
 * `HOUSE_SLOTS`, por exemplo: "Sala da casinha com sofá simples, tapete redondo, cacto,
 * luminária simples, quadro de rabisco e janela simples".
 */
export function houseDescription(placed: Readonly<Record<HouseSlot, FurnitureId>>): string {
  const items = HOUSE_SLOTS.map((slot) => lowerFirst(FURNITURE_LABELS[placed[slot]]));
  return `Sala da casinha com ${joinList(items)}`;
}

/** O nome do móvel no meio de uma frase, com a primeira letra minúscula: "sofá de veludo". */
export function furnitureInSentence(id: FurnitureId): string {
  return lowerFirst(FURNITURE_LABELS[id]);
}

/**
 * Situação de um móvel para o casal: `placed` (está na sala), `owned` (é do casal, guardado) ou
 * `for-sale` (o casal ainda não tem).
 */
export type FurnitureState = 'placed' | 'owned' | 'for-sale';

/** A situação do móvel `id` na casa `house`. */
export function furnitureState(house: HouseState, id: FurnitureId): FurnitureState {
  if (house.placed[FURNITURE[id].slot] === id) {
    return 'placed';
  }
  return house.owned.includes(id) ? 'owned' : 'for-sale';
}

/** Quantos corações faltam, com o verbo concordando: "falta 1 coração", "faltam 12 corações". */
function missingText(missing: number): string {
  return `${missing === 1 ? 'falta' : 'faltam'} ${heartsText(missing)}`;
}

/** A situação escrita embaixo do nome do móvel, por exemplo "Na sala" ou "À venda: 30 corações". */
export function furnitureStateText(state: FurnitureState, price: number): string {
  switch (state) {
    case 'placed':
      return 'Na sala';
    case 'owned':
      return 'Já é de vocês';
    case 'for-sale':
      return `À venda: ${heartsText(price)}`;
  }
}

/**
 * O que a tela de decorar diz sobre o móvel escolhido, antes de qualquer mudança: se já está na
 * sala, se colocar é de graça, ou o preço e o saldo que fica depois da compra (a confirmação do
 * preço), ou quantos corações faltam. `action` é o texto do botão, ou `null` quando não há o que
 * fazer (já está na sala, ou faltam corações).
 */
export function decorateHint(
  id: FurnitureId,
  state: FurnitureState,
  hearts: number,
): { message: string; action: string | null } {
  const name = FURNITURE_LABELS[id];
  const { price } = FURNITURE[id];
  if (state === 'placed') {
    return { message: `${name} já está na sala.`, action: null };
  }
  if (state === 'owned') {
    return {
      message: `${name} já é de vocês. Colocar na sala não custa nada.`,
      action: 'Colocar na sala',
    };
  }
  if (hearts < price) {
    return {
      message: `${name} custa ${heartsText(price)}. ${upperFirst(missingText(price - hearts))}. Cuidar do filhote rende corações.`,
      action: null,
    };
  }
  return {
    message: `${name} custa ${heartsText(price)}. Depois da compra, vocês ficam com ${heartsText(hearts - price)}.`,
    action: `Comprar e colocar por ${heartsText(price)}`,
  };
}

/** Retorno de um móvel colocado na sala, comprado agora (`spent` > 0) ou não. */
export function decoratedMessage(id: FurnitureId, bought: boolean, spent: number): string {
  const name = furnitureInSentence(id);
  return bought
    ? `Compra feita: ${name}, por ${heartsText(spent)}. Já foi para a sala.`
    : `Pronto: ${name} foi para a sala.`;
}

/** A compra foi recusada porque faltam corações. */
export function notEnoughHeartsMessage(id: FurnitureId, missing: number): string {
  return `Ainda não dá para comprar ${furnitureInSentence(id)}: ${missingText(missing)}.`;
}

/** As regras da casinha recusaram a mudança (móvel que não existe, de outro lugar...). */
export const DECORATE_REJECTED_MESSAGE = 'Não deu para mudar este móvel. Tente de novo.';

/** O aparelho não conseguiu gravar a mudança. */
export const DECORATE_NOT_SAVED_MESSAGE =
  'Não deu para salvar a mudança no aparelho. Nenhum coração foi gasto. Tente de novo.';

/** Erro inesperado ao mudar a sala. */
export const DECORATE_FAILED_MESSAGE =
  'Algo deu errado com esta mudança. Nenhum coração foi gasto. Tente de novo.';
