import {
  DECORATE_FAILED_MESSAGE,
  DECORATE_NOT_SAVED_MESSAGE,
  decoratedMessage,
  decorateHint,
  FURNITURE_LABELS,
  furnitureInSentence,
  furnitureState,
  furnitureStateText,
  notEnoughHeartsMessage,
} from '@/constants/house-labels';
import { createHouse, FURNITURE_IDS, FURNITURE_PRICE_HIGH, FURNITURE_PRICE_LOW } from '@/game';

describe('furnitureInSentence', () => {
  test('lowers the first letter of the name only', () => {
    expect(furnitureInSentence('sofa-velvet')).toBe('sofá de veludo');
    expect(furnitureInSentence('plant-monstera')).toBe('costela-de-adão');
  });
});

describe('furnitureState', () => {
  const house = { ...createHouse(), owned: [...createHouse().owned, 'sofa-velvet' as const] };

  test('says which piece is in the room, which the couple has and which is for sale', () => {
    expect(furnitureState(house, 'sofa-plain')).toBe('placed');
    expect(furnitureState(house, 'sofa-velvet')).toBe('owned');
    expect(furnitureState(house, 'sofa-cloud')).toBe('for-sale');
  });

  test('gives every piece of a new house a state', () => {
    const states = FURNITURE_IDS.map((id) => furnitureState(createHouse(), id));
    expect(states.filter((state) => state === 'placed')).toHaveLength(6);
    expect(states.filter((state) => state === 'for-sale')).toHaveLength(12);
  });
});

describe('furnitureStateText', () => {
  test('writes the state in Portuguese, with the price of what is for sale', () => {
    expect(furnitureStateText('placed', 0)).toBe('Na sala');
    expect(furnitureStateText('owned', FURNITURE_PRICE_LOW)).toBe('Já é de vocês');
    expect(furnitureStateText('for-sale', FURNITURE_PRICE_LOW)).toBe('À venda: 30 corações');
  });
});

describe('decorateHint', () => {
  test('a piece already in the room has nothing to do', () => {
    expect(decorateHint('sofa-plain', 'placed', 12)).toEqual({
      message: 'Sofá simples já está na sala.',
      action: null,
    });
  });

  test('a piece the couple has is placed for free', () => {
    expect(decorateHint('sofa-velvet', 'owned', 0)).toEqual({
      message: 'Sofá de veludo já é de vocês. Colocar na sala não custa nada.',
      action: 'Colocar na sala',
    });
  });

  test('confirms the price and the balance left before buying', () => {
    expect(decorateHint('lamp-paper', 'for-sale', 42)).toEqual({
      message:
        'Luminária de papel custa 30 corações. Depois da compra, vocês ficam com 12 corações.',
      action: 'Comprar e colocar por 30 corações',
    });
  });

  test('with exactly the price, the balance left is 0', () => {
    expect(decorateHint('lamp-moon', 'for-sale', FURNITURE_PRICE_HIGH).message).toBe(
      'Luminária de lua custa 60 corações. Depois da compra, vocês ficam com 0 corações.',
    );
  });

  test('says how many hearts are missing, with no action', () => {
    expect(decorateHint('sofa-cloud', 'for-sale', 59)).toEqual({
      message: 'Sofá nuvem custa 60 corações. Falta 1 coração. Cuidar do filhote rende corações.',
      action: null,
    });
    expect(decorateHint('sofa-cloud', 'for-sale', 0).message).toBe(
      'Sofá nuvem custa 60 corações. Faltam 60 corações. Cuidar do filhote rende corações.',
    );
  });
});

describe('decorate messages', () => {
  test('tells what was bought and for how much, or what was placed', () => {
    expect(decoratedMessage('sofa-velvet', true, 30)).toBe(
      'Compra feita: sofá de veludo, por 30 corações. Já foi para a sala.',
    );
    expect(decoratedMessage('rug-round', false, 0)).toBe('Pronto: tapete redondo foi para a sala.');
  });

  test('says how many hearts are missing', () => {
    expect(notEnoughHeartsMessage('window-flowers', 12)).toBe(
      'Ainda não dá para comprar janela com floreira: faltam 12 corações.',
    );
    expect(notEnoughHeartsMessage('rug-fluffy', 1)).toBe(
      'Ainda não dá para comprar tapete felpudo: falta 1 coração.',
    );
  });

  test('reassures that no heart was spent when the change failed', () => {
    expect(DECORATE_NOT_SAVED_MESSAGE).toContain('Nenhum coração foi gasto');
    expect(DECORATE_FAILED_MESSAGE).toContain('Nenhum coração foi gasto');
  });

  test('has a name for every piece', () => {
    for (const id of FURNITURE_IDS) {
      expect(FURNITURE_LABELS[id]).not.toBe('');
    }
  });
});
