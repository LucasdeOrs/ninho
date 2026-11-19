import AsyncStorage from '@react-native-async-storage/async-storage';
import { AccessibilityInfo, Platform } from 'react-native';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';

import DecorateScreen from '@/app/decorate';
import {
  DECORATE_FAILED_MESSAGE,
  DECORATE_NOT_SAVED_MESSAGE,
  DECORATE_REJECTED_MESSAGE,
  FURNITURE_LABELS,
  houseDescription,
  SLOT_LABELS,
} from '@/constants/house-labels';
import { createHouse, HOUSE_SLOTS, STARTER_FURNITURE, type HouseState } from '@/game';
import * as nestModule from '@/nest/nest';
import { NestProvider } from '@/nest/nest-provider';
import { loadNest, saveNest } from '@/nest/nest-storage';
import { mockColorScheme } from '@/test-utils/color-scheme';
import { makeNest } from '@/test-utils/nest';

jest.mock('react-native/Libraries/Utilities/useColorScheme');

const BUY_VELVET = 'Comprar e colocar por 30 corações';

/** Salva um ninho com `hearts` corações (e outra casa por cima, se pedido) e abre a tela. */
async function renderDecorate(hearts: number, house: Partial<HouseState> = {}) {
  await saveNest(makeNest({ house: { ...createHouse(), hearts, ...house } }));
  await render(
    <NestProvider>
      <DecorateScreen />
    </NestProvider>,
  );
  await screen.findByTestId('heart-balance');
}

function radio(name: string) {
  return screen.getByRole('radio', { name });
}

function balance() {
  return within(screen.getByTestId('heart-balance'));
}

beforeEach(async () => {
  mockColorScheme('light');
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('<DecorateScreen />: what it shows', () => {
  test('shows the live room and the heart balance', async () => {
    await renderDecorate(35);

    expect(screen.getByRole('image', { name: houseDescription(STARTER_FURNITURE) })).toBeTruthy();
    expect(balance().getByText('35 corações')).toBeTruthy();
  });

  test.each(['light', 'dark'] as const)('renders in the %s theme', async (scheme) => {
    mockColorScheme(scheme);
    await renderDecorate(0);

    expect(screen.getByRole('image', { name: houseDescription(STARTER_FURNITURE) })).toBeTruthy();
  });

  test('lets the couple choose any of the 6 slots, starting with the sofa', async () => {
    await renderDecorate(0);

    expect(screen.getByText('Lugar da sala', { includeHiddenElements: true })).toBeTruthy();
    for (const slot of HOUSE_SLOTS) {
      expect(radio(SLOT_LABELS[slot])).toBeTruthy();
    }
    expect(radio('Sofá')).toBeChecked();
  });

  test('shows the 3 options of the slot with name, price and state', async () => {
    await renderDecorate(0, { owned: [...createHouse().owned, 'sofa-velvet'] });

    expect(screen.getByText('Opções de sofá', { includeHiddenElements: true })).toBeTruthy();
    expect(radio('Sofá simples, Na sala')).toBeChecked();
    expect(radio('Sofá de veludo, Já é de vocês')).not.toBeChecked();
    expect(radio('Sofá nuvem, À venda: 60 corações')).not.toBeChecked();
    // O desenho de cada opção é enfeite: o nome já diz tudo ao leitor de tela.
    expect(
      screen.getByRole('image', {
        name: FURNITURE_LABELS['sofa-cloud'],
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
    expect(screen.getByTestId('decorate-hint')).toHaveTextContent('Sofá simples já está na sala.');
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('switching slots shows the options of the new slot', async () => {
    await renderDecorate(0);
    expect(screen.queryByRole('radio', { name: 'Sofá simples, Na sala' })).not.toBeNull();

    await fireEvent.press(radio('Tapete'));

    expect(radio('Tapete')).toBeChecked();
    expect(screen.getByText('Opções de tapete', { includeHiddenElements: true })).toBeTruthy();
    expect(radio('Tapete redondo, Na sala')).toBeChecked();
    expect(radio('Tapete listrado, À venda: 30 corações')).toBeTruthy();
    expect(radio('Tapete felpudo, À venda: 60 corações')).toBeTruthy();
    expect(screen.queryByRole('radio', { name: 'Sofá simples, Na sala' })).toBeNull();
  });

  test('renders nothing while there is no nest', async () => {
    await render(
      <NestProvider>
        <DecorateScreen />
      </NestProvider>,
    );

    await waitFor(() => expect(AsyncStorage.getItem).toHaveBeenCalled());
    expect(screen.queryByRole('radio')).toBeNull();
  });
});

describe('<DecorateScreen />: buying', () => {
  test('choosing a piece for sale only shows the price and the balance left: nothing is spent', async () => {
    await renderDecorate(35);

    await fireEvent.press(radio('Sofá de veludo, À venda: 30 corações'));

    expect(radio('Sofá de veludo, À venda: 30 corações')).toBeChecked();
    expect(screen.getByTestId('decorate-hint')).toHaveTextContent(
      'Sofá de veludo custa 30 corações. Depois da compra, vocês ficam com 5 corações.',
    );
    expect(screen.getByRole('button', { name: BUY_VELVET })).toBeTruthy();
    expect(balance().getByText('35 corações')).toBeTruthy();
    expect((await loadNest())?.house.hearts).toBe(35);
  });

  test('buys and places the piece: the room and the balance change at once and are saved', async () => {
    await renderDecorate(35);

    await fireEvent.press(radio('Sofá de veludo, À venda: 30 corações'));
    await fireEvent.press(screen.getByRole('button', { name: BUY_VELVET }));

    expect(
      await within(screen.getByTestId('decorate-feedback')).findByText(
        'Compra feita: sofá de veludo, por 30 corações. Já foi para a sala.',
      ),
    ).toBeTruthy();
    expect(screen.getByTestId('decorate-feedback-success')).toBeTruthy();
    const placed = { ...STARTER_FURNITURE, sofa: 'sofa-velvet' as const };
    expect(screen.getByRole('image', { name: houseDescription(placed) })).toBeTruthy();
    expect(balance().getByText('5 corações')).toBeTruthy();
    expect(radio('Sofá de veludo, Na sala')).toBeChecked();
    expect(radio('Sofá simples, Já é de vocês')).toBeTruthy();
    expect(screen.getByTestId('decorate-hint')).toHaveTextContent(
      'Sofá de veludo já está na sala.',
    );
    expect(screen.queryByRole('button', { name: BUY_VELVET })).toBeNull();

    const saved = await loadNest();
    expect(saved?.house.hearts).toBe(5);
    expect(saved?.house.placed).toEqual(placed);
    expect(saved?.house.owned).toContain('sofa-velvet');
  });

  test('disables the button while the purchase is saving, so a second tap cannot hide what was spent', async () => {
    await renderDecorate(35);
    let finishSave: () => void = () => {};
    const setItem = AsyncStorage.setItem;
    jest.spyOn(AsyncStorage, 'setItem').mockImplementationOnce(
      (key, value) =>
        new Promise<void>((resolve) => {
          finishSave = () => setItem(key, value).then(resolve);
        }),
    );
    const decorate = jest.spyOn(nestModule, 'decorateHouse');

    await fireEvent.press(radio('Sofá de veludo, À venda: 30 corações'));
    // O toque só termina quando a gravação termina: não dá para esperar por ele aqui.
    const firstTap = fireEvent.press(screen.getByRole('button', { name: BUY_VELVET }));
    await waitFor(() => expect(screen.getByRole('button', { name: BUY_VELVET })).toBeDisabled());
    await fireEvent.press(screen.getByRole('button', { name: BUY_VELVET }));
    expect(decorate).toHaveBeenCalledTimes(1);

    await act(async () => finishSave());
    await firstTap;

    expect(
      await screen.findByText('Compra feita: sofá de veludo, por 30 corações. Já foi para a sala.'),
    ).toBeTruthy();
    expect(screen.queryByText(/Pronto/)).toBeNull();
    expect(decorate).toHaveBeenCalledTimes(1);
    expect((await loadNest())?.house.hearts).toBe(5);
  });

  test('enables the button again after a purchase that could not be saved', async () => {
    await renderDecorate(35);
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('cheio'));

    await fireEvent.press(radio('Sofá de veludo, À venda: 30 corações'));
    await fireEvent.press(screen.getByRole('button', { name: BUY_VELVET }));
    await screen.findByText(DECORATE_NOT_SAVED_MESSAGE);

    expect(screen.getByRole('button', { name: BUY_VELVET })).toBeEnabled();
  });

  test('without enough hearts, does not offer to buy and says how many are missing', async () => {
    await renderDecorate(35);

    await fireEvent.press(radio('Sofá nuvem, À venda: 60 corações'));

    expect(screen.getByTestId('decorate-hint')).toHaveTextContent(
      'Sofá nuvem custa 60 corações. Faltam 25 corações. Cuidar do filhote rende corações.',
    );
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('explains missing hearts when the rules refuse the purchase', async () => {
    await renderDecorate(35);
    jest
      .spyOn(nestModule, 'decorateHouse')
      .mockReturnValueOnce({ ok: false, reason: 'not-enough-hearts', missing: 3 });

    await fireEvent.press(radio('Sofá de veludo, À venda: 30 corações'));
    await fireEvent.press(screen.getByRole('button', { name: BUY_VELVET }));

    expect(
      await screen.findByText('Ainda não dá para comprar sofá de veludo: faltam 3 corações.'),
    ).toBeTruthy();
    expect(screen.getByTestId('decorate-feedback-problem')).toBeTruthy();
    expect(balance().getByText('35 corações')).toBeTruthy();
  });
});

describe('<DecorateScreen />: placing what the couple has', () => {
  test('places a piece the couple already has, for free', async () => {
    await renderDecorate(7, { owned: [...createHouse().owned, 'lamp-moon'] });

    await fireEvent.press(radio('Luminária'));
    await fireEvent.press(radio('Luminária de lua, Já é de vocês'));
    expect(screen.getByTestId('decorate-hint')).toHaveTextContent(
      'Luminária de lua já é de vocês. Colocar na sala não custa nada.',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Colocar na sala' }));

    expect(await screen.findByText('Pronto: luminária de lua foi para a sala.')).toBeTruthy();
    expect(balance().getByText('7 corações')).toBeTruthy();
    expect(
      screen.getByRole('image', {
        name: houseDescription({ ...STARTER_FURNITURE, lamp: 'lamp-moon' }),
      }),
    ).toBeTruthy();
    expect((await loadNest())?.house.placed.lamp).toBe('lamp-moon');
  });

  test('a piece that leaves the room can come back for free', async () => {
    await renderDecorate(30);

    await fireEvent.press(radio('Sofá de veludo, À venda: 30 corações'));
    await fireEvent.press(screen.getByRole('button', { name: BUY_VELVET }));
    await screen.findByText('Compra feita: sofá de veludo, por 30 corações. Já foi para a sala.');
    await fireEvent.press(radio('Sofá simples, Já é de vocês'));
    await fireEvent.press(screen.getByRole('button', { name: 'Colocar na sala' }));

    expect(await screen.findByText('Pronto: sofá simples foi para a sala.')).toBeTruthy();
    expect(balance().getByText('0 corações')).toBeTruthy();
    expect(radio('Sofá de veludo, Já é de vocês')).toBeTruthy();
  });
});

describe('<DecorateScreen />: feedback', () => {
  test('announces the feedback to the screen reader as a polite status', async () => {
    await renderDecorate(35);

    await fireEvent.press(radio('Sofá de veludo, À venda: 30 corações'));
    await fireEvent.press(screen.getByRole('button', { name: BUY_VELVET }));

    const status = screen.getByTestId('decorate-feedback');
    expect(status).toHaveProp('role', 'status');
    expect(status).toHaveProp('aria-live', 'polite');
    expect(await within(status).findByText(/Compra feita/)).toBeTruthy();
  });

  test('reads the feedback aloud on iOS', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    await renderDecorate(35);

    await fireEvent.press(radio('Sofá de veludo, À venda: 30 corações'));
    await fireEvent.press(screen.getByRole('button', { name: BUY_VELVET }));
    await screen.findByText(/Compra feita/);

    expect(Platform.OS).toBe('ios');
    expect(announce).toHaveBeenCalledWith(
      'Compra feita: sofá de veludo, por 30 corações. Já foi para a sala.',
    );
  });

  test('a purchase that could not be saved loses neither hearts nor furniture', async () => {
    await renderDecorate(35);
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('cheio'));

    await fireEvent.press(radio('Sofá de veludo, À venda: 30 corações'));
    await fireEvent.press(screen.getByRole('button', { name: BUY_VELVET }));

    expect(await screen.findByText(DECORATE_NOT_SAVED_MESSAGE)).toBeTruthy();
    expect(screen.getByTestId('decorate-feedback-problem')).toBeTruthy();
    expect(balance().getByText('35 corações')).toBeTruthy();
    expect(screen.getByRole('image', { name: houseDescription(STARTER_FURNITURE) })).toBeTruthy();
    expect((await loadNest())?.house).toEqual({ ...createHouse(), hearts: 35 });

    // Dá para tentar de novo.
    await fireEvent.press(screen.getByRole('button', { name: BUY_VELVET }));
    expect(await screen.findByText(/Compra feita/)).toBeTruthy();
  });

  test('explains an unexpected error instead of failing silently', async () => {
    await renderDecorate(35);
    jest.spyOn(nestModule, 'decorateHouse').mockImplementationOnce(() => {
      throw new TypeError('inesperado');
    });

    await fireEvent.press(radio('Sofá de veludo, À venda: 30 corações'));
    await fireEvent.press(screen.getByRole('button', { name: BUY_VELVET }));

    expect(await screen.findByText(DECORATE_FAILED_MESSAGE)).toBeTruthy();
    expect(balance().getByText('35 corações')).toBeTruthy();
  });

  test('explains a change the house rules refuse', async () => {
    await renderDecorate(35);
    jest
      .spyOn(nestModule, 'decorateHouse')
      .mockReturnValueOnce({ ok: false, reason: 'wrong-slot' });

    await fireEvent.press(radio('Sofá de veludo, À venda: 30 corações'));
    await fireEvent.press(screen.getByRole('button', { name: BUY_VELVET }));

    expect(await screen.findByText(DECORATE_REJECTED_MESSAGE)).toBeTruthy();
  });

  test('choosing another option or slot clears the last feedback', async () => {
    await renderDecorate(35);
    await fireEvent.press(radio('Sofá de veludo, À venda: 30 corações'));
    await fireEvent.press(screen.getByRole('button', { name: BUY_VELVET }));
    await screen.findByText(/Compra feita/);

    await fireEvent.press(radio('Sofá simples, Já é de vocês'));
    expect(screen.queryByText(/Compra feita/)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Colocar na sala' }));
    await screen.findByText('Pronto: sofá simples foi para a sala.');
    await fireEvent.press(radio('Janela'));
    expect(screen.queryByText(/Pronto/)).toBeNull();
  });
});
