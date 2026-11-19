import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { AccessibilityInfo, Platform } from 'react-native';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';

import HomeScreen from '@/app/index';
import { useHop } from '@/components/creature/use-creature-animation';
import {
  CARE_FAILED_MESSAGE,
  CARE_NOT_SAVED_MESSAGE,
  CARE_REJECTED_MESSAGE,
} from '@/constants/care-labels';
import { CREATURE_ROOM_INK, CREATURE_THEME_INK } from '@/constants/creatures';
import { houseDescription } from '@/constants/house-labels';
import {
  applyCare,
  createHouse,
  DAILY_CARE_HEARTS_MAX,
  HOUR_MS,
  MINUTE_MS,
  STARTER_FURNITURE,
  toGameDay,
  type PetState,
} from '@/game';
import { NOW_REFRESH_MS } from '@/hooks/use-now';
import * as nestModule from '@/nest/nest';
import type { CareRecord } from '@/nest/nest';
import { NestProvider } from '@/nest/nest-provider';
import { loadNest, saveNest } from '@/nest/nest-storage';
import { mockColorScheme } from '@/test-utils/color-scheme';
import { brt, needs } from '@/test-utils/game';
import { makeNest, TEST_BORN_AT } from '@/test-utils/nest';
import { strokesIn, svgColor } from '@/test-utils/svg';

jest.mock('react-native/Libraries/Utilities/useColorScheme');

// O pulinho de verdade, mas com as chamadas registradas: o teste confere quando a tela pede um pulo.
jest.mock('@/components/creature/use-creature-animation', () => {
  const actual = jest.requireActual('@/components/creature/use-creature-animation');
  return { ...actual, useHop: jest.fn(actual.useHop) };
});

const GALLERY_BUTTON = 'Galeria de criaturas (dev)';
const HOUSE_GALLERY_BUTTON = 'Galeria da casinha (dev)';
const RESET_BUTTON = 'Recomeçar o onboarding (dev)';
const CAREGIVER_GROUP = 'Quem está cuidando (dev)';
const originalDev = __DEV__;

// O filhote dos testes nasceu às 05:00 de 15/01/2027 em Brasília.
const BORN = TEST_BORN_AT;
let clock = BORN;

// `__DEV__` is a global read at render time; Jest lets us flip it to simulate a release build.
function setDev(value: boolean) {
  (globalThis as unknown as { __DEV__: boolean }).__DEV__ = value;
}

async function renderHome() {
  await render(
    <NestProvider>
      <HomeScreen />
    </NestProvider>,
  );
  await screen.findByRole('header', { name: 'Bolinha' });
}

async function press(name: string) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

function bar(name: string) {
  return screen.getByRole('progressbar', { name });
}

/** Estado do jogo com as necessidades dadas, como se tivesse acabado de ser salvo. */
function gameWith(values: PetState['needs'], extra: Partial<PetState> = {}): PetState {
  return { ...makeNest().game, needs: values, updatedAt: clock, ...extra };
}

beforeEach(async () => {
  mockColorScheme('light');
  clock = BORN;
  jest.spyOn(Date, 'now').mockImplementation(() => clock);
  await AsyncStorage.clear();
  await saveNest(makeNest());
});

afterEach(() => {
  setDev(originalDev);
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('<HomeScreen />: the pet', () => {
  test('shows the pet, its current mood and the names of the couple', async () => {
    await renderHome();

    expect(screen.getByRole('image', { name: 'Bolinha: Pingo, cor Menta' })).toBeTruthy();
    expect(screen.getByText('Bolinha está feliz')).toBeTruthy();
    expect(screen.getByText('Casinha de Ana e Lucas')).toBeTruthy();
  });

  test('shows the mood the game rules give for the saved needs', async () => {
    await saveNest(makeNest({ game: gameWith(needs(10, 80, 80, 80)) }));
    await renderHome();

    expect(screen.getByText('Bolinha está com fome')).toBeTruthy();
  });

  test('says when the pet is asleep', async () => {
    await saveNest(
      makeNest({ game: gameWith(needs(80, 80, 80, 40), { sleepingUntil: clock + HOUR_MS }) }),
    );
    await renderHome();

    expect(screen.getByText('Bolinha está dormindo')).toBeTruthy();
  });

  test('says when the pet is asleep but sad', async () => {
    const game = gameWith(needs(10, 10, 10, 10), { sleepingUntil: clock + HOUR_MS });
    await saveNest(makeNest({ game }));
    await renderHome();

    expect(screen.getByText('Bolinha está dormindo, mas está triste')).toBeTruthy();
  });

  test('renders nothing while there is no nest', async () => {
    await AsyncStorage.clear();
    await render(
      <NestProvider>
        <HomeScreen />
      </NestProvider>,
    );

    await waitFor(() => expect(AsyncStorage.getItem).toHaveBeenCalled());
    expect(screen.queryByRole('header')).toBeNull();
    expect(screen.queryByRole('image')).toBeNull();
  });
});

describe('<HomeScreen />: the house and its hearts', () => {
  const PET_IMAGE = 'Bolinha: Pingo, cor Menta';

  test('shows the room with the placed furniture and the pet living in it', async () => {
    await renderHome();

    expect(screen.getByRole('image', { name: houseDescription(STARTER_FURNITURE) })).toBeTruthy();
    expect(
      within(screen.getByTestId('house-pet-spot')).getByRole('image', { name: PET_IMAGE }),
    ).toBeTruthy();
  });

  test('draws the furniture the couple placed', async () => {
    const house = {
      ...createHouse(),
      owned: [...createHouse().owned, 'sofa-velvet' as const],
      placed: { ...STARTER_FURNITURE, sofa: 'sofa-velvet' as const },
    };
    await saveNest(makeNest({ house }));
    await renderHome();

    expect(screen.getByRole('image', { name: houseDescription(house.placed) })).toBeTruthy();
    expect(
      screen.getByTestId('furniture-sofa-velvet', { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  test.each(['light', 'dark'] as const)(
    'draws the pet with the dark room outline in the %s theme, so it stands out in the room',
    async (scheme) => {
      mockColorScheme(scheme);
      await renderHome();

      const strokes = strokesIn(
        screen.getByTestId('creature-body-sprout', { includeHiddenElements: true }),
      );
      expect(strokes).toContainEqual(svgColor(CREATURE_ROOM_INK.outline));
      expect(strokes).not.toContainEqual(svgColor(CREATURE_THEME_INK.dark.outline));
    },
  );

  test.each([
    [0, '0 corações'],
    [1, '1 coração'],
    [12, '12 corações'],
  ])('shows a balance of %p hearts as text the screen reader reads', async (hearts, text) => {
    await saveNest(makeNest({ house: { ...createHouse(), hearts } }));
    await renderHome();

    expect(within(screen.getByTestId('heart-balance')).getByText(text)).toBeTruthy();
    // O coraçãozinho é enfeite: fica fora do leitor de tela.
    expect(within(screen.getByTestId('heart-balance')).queryByTestId('heart-icon')).toBeNull();
    expect(
      within(screen.getByTestId('heart-balance')).getByTestId('heart-icon', {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
  });

  test('a care adds its hearts to the balance and saves them with the care', async () => {
    clock = BORN + 4 * HOUR_MS;
    await renderHome();

    await press('Alimentar');

    expect(await screen.findByText('Ana alimentou Bolinha. +5 corações.')).toBeTruthy();
    expect(within(screen.getByTestId('heart-balance')).getByText('5 corações')).toBeTruthy();
    const saved = await loadNest();
    expect(saved?.house.hearts).toBe(5);
    expect(saved?.history).toHaveLength(1);
  });

  test('a repetition that gave nothing promises no hearts', async () => {
    await saveNest(makeNest({ game: gameWith(needs(50, 50, 10, 80)) }));
    await renderHome();
    for (let i = 0; i < 3; i++) {
      await press('Brincar');
    }
    await screen.findByText(/rendeu menos\. \+1 coração\./);

    await press('Brincar');

    const status = screen.getByTestId('care-feedback');
    expect(await within(status).findByText(/desta vez não fez diferença/)).toBeTruthy();
    expect(within(status).queryByText(/coraç/)).toBeNull();
    // 5 + 2 + 1 dos três primeiros; o quarto não rendeu nada.
    expect(within(screen.getByTestId('heart-balance')).getByText('8 corações')).toBeTruthy();
  });

  test('putting to sleep a pet that is not sleepy promises no hearts', async () => {
    await saveNest(makeNest({ game: gameWith(needs(80, 80, 80, 100)) }));
    await renderHome();

    await press('Pôr para dormir');

    expect(
      await screen.findByText(
        'Ana tentou pôr Bolinha para dormir, mas Bolinha não estava com sono.',
      ),
    ).toBeTruthy();
    expect(within(screen.getByTestId('heart-balance')).getByText('0 corações')).toBeTruthy();
  });

  test('explains that the daily cap was reached, and the care still counts for the pet', async () => {
    clock = BORN + 4 * HOUR_MS;
    const house = {
      ...createHouse(),
      hearts: 40,
      careHeartsToday: { day: toGameDay(clock), hearts: DAILY_CARE_HEARTS_MAX },
    };
    await saveNest(makeNest({ house }));
    await renderHome();

    await press('Alimentar');

    expect(
      await screen.findByText(
        'Ana alimentou Bolinha. Os cuidados de hoje já renderam o máximo de corações. Amanhã tem mais.',
      ),
    ).toBeTruthy();
    expect(screen.getByTestId('care-feedback-success')).toBeTruthy();
    expect(bar('Fome')).toHaveAccessibilityValue({ now: 100 });
    expect(within(screen.getByTestId('heart-balance')).getByText('40 corações')).toBeTruthy();
  });

  test('announces the hearts on iOS together with the care', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    setDev(true);
    await renderHome();
    await fireEvent.press(screen.getByRole('radio', { name: 'Lucas (par)' }));
    await press('Brincar');
    await fireEvent.press(screen.getByRole('radio', { name: 'Ana (eu)' }));

    await press('Alimentar');

    const message = 'Ana alimentou Bolinha. +5 corações. Vocês dois cuidaram hoje: +10 corações.';
    expect(await screen.findByText(message)).toBeTruthy();
    expect(announce).toHaveBeenLastCalledWith(message);
    expect(within(screen.getByTestId('heart-balance')).getByText('20 corações')).toBeTruthy();
  });
});

describe('<HomeScreen />: decorating', () => {
  test('the "Decorar a casinha" button opens the decorating screen', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await renderHome();

    await press('Decorar a casinha');

    expect(push).toHaveBeenCalledWith('/decorate');
  });
});

describe('<HomeScreen />: needs', () => {
  test('shows the 4 needs with their name and value for the screen reader', async () => {
    await renderHome();

    for (const name of ['Fome', 'Limpeza', 'Diversão', 'Energia']) {
      expect(bar(name)).toHaveAccessibilityValue({
        min: 0,
        max: 100,
        now: 80,
        text: '80 por cento',
      });
    }
    expect(screen.getAllByText('80%')).toHaveLength(4);
  });

  test('rounds the needs down and marks the low ones in words, not only in color', async () => {
    await saveNest(makeNest({ game: gameWith(needs(24.99, 25, 70.5, 100)) }));
    await renderHome();

    expect(bar('Fome')).toHaveAccessibilityValue({ now: 24, text: '24 por cento, baixa' });
    expect(screen.getByText('24% · baixa')).toBeTruthy();
    expect(bar('Limpeza')).toHaveAccessibilityValue({ now: 25, text: '25 por cento' });
    expect(bar('Diversão')).toHaveAccessibilityValue({ now: 70 });
    expect(bar('Energia')).toHaveAccessibilityValue({ now: 100 });
  });

  test('updates the bars and the mood as time passes with the screen open', async () => {
    jest.useFakeTimers({ doNotFake: ['Date'] });
    await renderHome();
    expect(bar('Fome')).toHaveAccessibilityValue({ now: 80 });

    clock = BORN + 4 * HOUR_MS;
    await act(async () => {
      jest.advanceTimersByTime(NOW_REFRESH_MS);
    });

    // 4 h acordado: a fome cai 5 por hora.
    expect(bar('Fome')).toHaveAccessibilityValue({ now: 60 });
    expect(screen.getByText('Bolinha está tranquilo')).toBeTruthy();
  });
});

describe('<HomeScreen />: cares', () => {
  test('has the 4 care buttons, in Portuguese', async () => {
    await renderHome();

    for (const name of ['Alimentar', 'Dar banho', 'Brincar', 'Pôr para dormir']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
  });

  test('feeding fills the hunger, says who did it, and is saved', async () => {
    clock = BORN + 4 * HOUR_MS;
    await renderHome();

    await press('Alimentar');

    expect(await screen.findByText('Ana alimentou Bolinha. +5 corações.')).toBeTruthy();
    expect(bar('Fome')).toHaveAccessibilityValue({ now: 100 });
    const saved = await loadNest();
    expect(saved?.history).toEqual([{ kind: 'feed', by: 'me', at: clock }]);
    expect(saved?.game.needs.hunger).toBe(100);
  });

  test('announces the feedback to the screen reader as a polite status', async () => {
    await renderHome();

    await press('Dar banho');

    const status = screen.getByTestId('care-feedback');
    expect(status).toHaveProp('role', 'status');
    expect(status).toHaveProp('aria-live', 'polite');
    expect(await within(status).findByText('Ana deu banho em Bolinha. +5 corações.')).toBeTruthy();
  });

  test('reads the feedback aloud on iOS, where a text change is not announced by itself', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    await renderHome();

    await press('Alimentar');
    await screen.findByText('Ana alimentou Bolinha. +5 corações.');

    expect(Platform.OS).toBe('ios');
    expect(announce).toHaveBeenCalledWith('Ana alimentou Bolinha. +5 corações.');
  });

  test('says when a repeated care gave less, and when it made no difference', async () => {
    await saveNest(makeNest({ game: gameWith(needs(50, 50, 10, 80)) }));
    await renderHome();

    await press('Brincar');
    expect(await screen.findByText('Ana brincou com Bolinha. +5 corações.')).toBeTruthy();

    await press('Brincar');
    expect(
      await screen.findByText(
        'Ana brincou com Bolinha. Como foi repetido logo em seguida, rendeu menos. +2 corações.',
      ),
    ).toBeTruthy();

    await press('Brincar');
    await press('Brincar');
    expect(
      await screen.findByText(
        'Ana brincou com Bolinha. Bolinha acabou de brincar bastante, então desta vez não fez diferença. Tente de novo daqui a pouco.',
      ),
    ).toBeTruthy();
  });

  test('puts the pet to sleep', async () => {
    await saveNest(makeNest({ game: gameWith(needs(80, 80, 80, 40)) }));
    await renderHome();

    await press('Pôr para dormir');

    expect(await screen.findByText('Ana pôs Bolinha para dormir. +5 corações.')).toBeTruthy();
    expect(screen.getByText('Bolinha está dormindo')).toBeTruthy();
  });

  test('says when the pet did not want to sleep because it has full energy', async () => {
    await saveNest(makeNest({ game: gameWith(needs(80, 80, 80, 100)) }));
    await renderHome();

    await press('Pôr para dormir');

    expect(
      await screen.findByText(
        'Ana tentou pôr Bolinha para dormir, mas Bolinha não estava com sono.',
      ),
    ).toBeTruthy();
  });

  test('explains a care the game refuses and does not change anything', async () => {
    // O último cuidado salvo ficou uma hora "no futuro": o relógio do aparelho voltou.
    await saveNest(
      makeNest({ game: gameWith(needs(50, 50, 50, 50), { updatedAt: clock + HOUR_MS }) }),
    );
    await renderHome();

    await press('Alimentar');

    expect(await screen.findByText(CARE_REJECTED_MESSAGE)).toBeTruthy();
    expect((await loadNest())?.history).toEqual([]);
    expect(screen.getByText('Ninguém cuidou de Bolinha hoje ainda.')).toBeTruthy();
  });

  test('explains a care that could not be saved and does not change anything', async () => {
    await renderHome();
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('cheio'));

    await press('Alimentar');

    expect(await screen.findByText(CARE_NOT_SAVED_MESSAGE)).toBeTruthy();
    expect(screen.getByText('Ninguém cuidou de Bolinha hoje ainda.')).toBeTruthy();
    expect(await loadNest()).toEqual(makeNest());
  });

  test('keeps working after a refused care', async () => {
    await renderHome();
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('cheio'));
    await press('Alimentar');
    await screen.findByText(CARE_NOT_SAVED_MESSAGE);

    await press('Alimentar');

    expect(await screen.findByText('Ana alimentou Bolinha. +5 corações.')).toBeTruthy();
    expect(screen.queryByText(CARE_NOT_SAVED_MESSAGE)).toBeNull();
  });
});

describe('<HomeScreen />: feedback tone and reaction', () => {
  /** Valor de `trigger` da última chamada do pulinho: muda uma vez a cada pulo. */
  function hopTrigger(): number {
    return jest.mocked(useHop).mock.lastCall![1];
  }

  test('a care that changed the pet is green and makes it hop', async () => {
    await renderHome();
    const before = hopTrigger();

    await press('Alimentar');

    await screen.findByText('Ana alimentou Bolinha. +5 corações.');
    expect(screen.getByTestId('care-feedback-success')).toBeTruthy();
    expect(hopTrigger()).toBe(before + 1);
  });

  test('a repetition that made no difference is neutral and does not hop', async () => {
    await saveNest(makeNest({ game: gameWith(needs(50, 50, 10, 80)) }));
    await renderHome();
    for (let i = 0; i < 3; i++) {
      await press('Brincar');
    }
    await screen.findByText(/rendeu menos/);
    const before = hopTrigger();

    await press('Brincar');

    await screen.findByText(/desta vez não fez diferença/);
    expect(screen.getByTestId('care-feedback-neutral')).toBeTruthy();
    expect(hopTrigger()).toBe(before);
  });

  test('putting to sleep a pet with full energy is neutral and does not hop', async () => {
    await saveNest(makeNest({ game: gameWith(needs(80, 80, 80, 100)) }));
    await renderHome();
    const before = hopTrigger();

    await press('Pôr para dormir');

    await screen.findByText(/não estava com sono/);
    expect(screen.getByTestId('care-feedback-neutral')).toBeTruthy();
    expect(hopTrigger()).toBe(before);
  });

  test('a care that was not registered is a problem and does not hop', async () => {
    await renderHome();
    const before = hopTrigger();
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('cheio'));

    await press('Alimentar');

    await screen.findByText(CARE_NOT_SAVED_MESSAGE);
    expect(screen.getByTestId('care-feedback-problem')).toBeTruthy();
    expect(hopTrigger()).toBe(before);
  });

  test('explains an unexpected error instead of failing silently', async () => {
    await renderHome();
    jest.spyOn(nestModule, 'careForPet').mockImplementationOnce(() => {
      throw new TypeError('inesperado');
    });

    await press('Alimentar');

    expect(await screen.findByText(CARE_FAILED_MESSAGE)).toBeTruthy();
    expect(screen.getByTestId('care-feedback-problem')).toBeTruthy();
  });

  test('rebuilds the message when it repeats, so the screen reader announces it again', async () => {
    await renderHome();
    await press('Alimentar');
    const first = await screen.findByTestId('care-feedback-success');

    clock = BORN + 2 * HOUR_MS; // fora da janela de repetição: mesmo texto
    await press('Alimentar');

    await waitFor(() => expect(screen.getByTestId('care-feedback-success')).not.toBe(first));
    expect(screen.getAllByText('Ana alimentou Bolinha. +5 corações.')).toHaveLength(1);
  });
});

describe('<HomeScreen />: history of the day', () => {
  test('says nobody cared yet today', async () => {
    await renderHome();

    expect(screen.getByText('Ninguém cuidou de Bolinha hoje ainda.')).toBeTruthy();
  });

  test('lists who cared today, what and when, the most recent first', async () => {
    clock = brt(2027, 1, 15, 21, 30);
    const history: CareRecord[] = [
      { kind: 'feed', by: 'partner', at: brt(2027, 1, 14, 23, 50) },
      { kind: 'bathe', by: 'me', at: brt(2027, 1, 15, 7, 5) },
      { kind: 'play', by: 'partner', at: brt(2027, 1, 15, 20, 0) },
    ];
    await saveNest(makeNest({ history }));
    await renderHome();

    const rows = screen.getAllByLabelText(/^\d\d:\d\d, /);
    expect(rows.map((row) => row.props.accessibilityLabel)).toEqual([
      '20:00, Lucas brincou com Bolinha',
      '07:05, Ana deu banho em Bolinha',
    ]);
    expect(screen.queryByText('Lucas alimentou Bolinha')).toBeNull();
  });

  test('uses the Brasília day: a care just before midnight is gone after it', async () => {
    clock = brt(2027, 1, 16, 0, 1);
    await saveNest(
      makeNest({ history: [{ kind: 'feed', by: 'me', at: brt(2027, 1, 15, 23, 59) }] }),
    );
    await renderHome();

    expect(screen.getByText('Ninguém cuidou de Bolinha hoje ainda.')).toBeTruthy();
  });

  test('adds a new care to the top of the list', async () => {
    clock = brt(2027, 1, 15, 9, 0);
    await saveNest(
      makeNest({ history: [{ kind: 'bathe', by: 'me', at: brt(2027, 1, 15, 8, 0) }] }),
    );
    await renderHome();

    await press('Alimentar');

    await screen.findByText('Ana alimentou Bolinha. +5 corações.');
    const rows = screen.getAllByLabelText(/^\d\d:\d\d, /);
    expect(rows.map((row) => row.props.accessibilityLabel)).toEqual([
      '09:00, Ana alimentou Bolinha',
      '08:00, Ana deu banho em Bolinha',
    ]);
  });
});

describe('<HomeScreen />: streak', () => {
  test('starts at 0 days and explains how it grows', async () => {
    await renderHome();

    expect(screen.getByText('0 dias seguidos')).toBeTruthy();
    expect(screen.getByText('Quando os dois cuidam no mesmo dia, a sequência sobe.')).toBeTruthy();
  });

  test('shows the streak and the couple bonus when both cared today', async () => {
    let game = makeNest().game;
    game = applyCare(game, { kind: 'feed', by: 'me', at: BORN }, BORN);
    game = applyCare(game, { kind: 'play', by: 'partner', at: BORN + MINUTE_MS }, BORN + MINUTE_MS);
    clock = BORN + 2 * MINUTE_MS;
    await saveNest(makeNest({ game }));
    await renderHome();

    expect(screen.getByText('1 dia seguido')).toBeTruthy();
    expect(screen.getByText('Vocês dois cuidaram hoje.')).toBeTruthy();
  });
});

describe('<HomeScreen />: development mode', () => {
  test('lets one device care as each partner of the couple', async () => {
    setDev(true);
    await renderHome();
    expect(screen.getByText(CAREGIVER_GROUP, { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Ana (eu)' })).toBeChecked();

    await fireEvent.press(screen.getByRole('radio', { name: 'Lucas (par)' }));
    await press('Brincar');
    expect(await screen.findByText('Lucas brincou com Bolinha. +5 corações.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('radio', { name: 'Ana (eu)' }));
    await press('Alimentar');
    expect(
      await screen.findByText(
        'Ana alimentou Bolinha. +5 corações. Vocês dois cuidaram hoje: +10 corações.',
      ),
    ).toBeTruthy();

    expect((await loadNest())?.history.map((care) => care.by)).toEqual(['partner', 'me']);
    expect(screen.getByText('1 dia seguido')).toBeTruthy();
    expect(screen.getByText('Vocês dois cuidaram hoje.')).toBeTruthy();
  });

  test('shows the development buttons in development', async () => {
    setDev(true);
    await renderHome();

    expect(screen.getByRole('button', { name: GALLERY_BUTTON })).toBeTruthy();
    expect(screen.getByRole('button', { name: HOUSE_GALLERY_BUTTON })).toBeTruthy();
    expect(screen.getByRole('button', { name: RESET_BUTTON })).toBeTruthy();
  });

  test('hides the development tools outside development, where cares are always mine', async () => {
    setDev(false);
    await renderHome();

    expect(screen.queryByText(GALLERY_BUTTON)).toBeNull();
    expect(screen.queryByText(HOUSE_GALLERY_BUTTON)).toBeNull();
    expect(screen.queryByText(RESET_BUTTON)).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByText(CAREGIVER_GROUP, { includeHiddenElements: true })).toBeNull();

    await press('Brincar');
    expect(await screen.findByText('Ana brincou com Bolinha. +5 corações.')).toBeTruthy();
  });

  test('erases the nest with the development reset button', async () => {
    setDev(true);
    await renderHome();

    await press(RESET_BUTTON);

    await waitFor(() => expect(screen.queryByRole('header')).toBeNull());
    expect(await loadNest()).toBeNull();
  });
});
