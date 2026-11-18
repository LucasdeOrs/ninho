import { HOUSE_SLOTS, type FurnitureId, type HouseSlot } from '@/game/types';

/**
 * Nomes em português dos lugares e dos móveis da sala, que o casal vê e o leitor de tela
 * anuncia. Único lugar para trocá-los: os identificadores (em inglês) vêm das regras da
 * casinha (`src/game/`).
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
