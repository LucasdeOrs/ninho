import AsyncStorage from '@react-native-async-storage/async-storage';
import { TextInput } from 'react-native';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import RootLayout from '@/app/_layout';
import HomeScreen from '@/app/index';
import OnboardingLayout from '@/app/onboarding/_layout';
import CoupleScreen from '@/app/onboarding/couple';
import WelcomeScreen from '@/app/onboarding/index';
import PetScreen from '@/app/onboarding/pet';
import { COLOR_LABELS, SPECIES_LABELS } from '@/constants/creature-labels';
import { CREATURE_COLORS, SPECIES } from '@/constants/creatures';
import { createHouse, createPet } from '@/game';
import { NAME_MAX_LENGTH, NAME_TOO_LONG_MESSAGE, NEST_VERSION } from '@/nest/nest';
import { loadNest, NEST_STORAGE_KEY, saveNest } from '@/nest/nest-storage';
import { makeNest } from '@/test-utils/nest';

jest.mock('expo-font', () => ({ useFonts: jest.fn(() => [true, null]) }));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hide: jest.fn(),
}));
jest.mock('expo-system-ui', () => ({ setBackgroundColorAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('@/hooks/use-hydrated', () => ({ useHydrated: jest.fn(() => true) }));

const NOW = 1_800_000_000_000;

/** Abre o app inteiro, com as telas de verdade, e espera o ninho salvo ser lido. */
async function openApp(initialUrl = '/') {
  await renderRouter(
    {
      _layout: RootLayout,
      index: HomeScreen,
      'onboarding/_layout': OnboardingLayout,
      'onboarding/index': WelcomeScreen,
      'onboarding/couple': CoupleScreen,
      'onboarding/pet': PetScreen,
      'dev/creatures': () => null,
    },
    { initialUrl },
  );
  await waitFor(() => expect(AsyncStorage.getItem).toHaveBeenCalled());
  await act(async () => {});
}

async function press(role: 'button' | 'radio', name: string) {
  await fireEvent.press(screen.getByRole(role, { name }));
}

async function type(label: string, text: string) {
  await fireEvent.changeText(screen.getByLabelText(label), text);
}

/** Da tela de boas-vindas até a etapa do filhote. */
async function goToPetStep(me = 'Ana', partner = 'Lucas') {
  await press('button', 'Começar');
  await type('Seu nome', me);
  await type('Nome do seu par', partner);
  await press('button', 'Continuar');
}

function preview() {
  return screen.getByRole('image', { name: /^Prévia do filhote/ });
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.mocked(AsyncStorage.getItem).mockClear();
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('first open', () => {
  test('shows the welcome screen with what the app is about', async () => {
    await openApp();

    expect(screen).toHavePathname('/onboarding');
    expect(screen.getByRole('header', { name: 'Ninho' })).toBeTruthy();
    expect(
      screen.getByText(
        'A casinha de vocês dois, com um filhote morando nela. Cada um cuida dele pelo próprio celular.',
      ),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Começar' })).toBeTruthy();
  });

  test('goes back from each step with a back button announced in Portuguese', async () => {
    await openApp();
    await goToPetStep();
    expect(screen).toHavePathname('/onboarding/pet');

    await press('button', 'Voltar');
    expect(screen).toHavePathname('/onboarding/couple');

    await press('button', 'Voltar');
    expect(screen).toHavePathname('/onboarding');
  });

  test('never announces the back button in English', async () => {
    await openApp();
    await goToPetStep();

    expect(screen.queryByRole('button', { name: /back/i })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Voltar' }).length).toBeGreaterThan(0);
  });

  test('goes from the welcome screen to the names of the couple', async () => {
    await openApp();

    await press('button', 'Começar');

    expect(screen).toHavePathname('/onboarding/couple');
    expect(screen.getByLabelText('Seu nome')).toBeTruthy();
    expect(screen.getByLabelText('Nome do seu par')).toBeTruthy();
  });
});

describe('names of the couple', () => {
  async function openCoupleStep() {
    await openApp();
    await press('button', 'Começar');
  }

  test('asks for both names when both are empty, and stays on the step', async () => {
    await openCoupleStep();

    await press('button', 'Continuar');

    expect(screen.getByText('Digite o seu nome.')).toBeTruthy();
    expect(screen.getByText('Digite o nome do seu par.')).toBeTruthy();
    expect(screen).toHavePathname('/onboarding/couple');
  });

  test('asks only for the name that is missing', async () => {
    await openCoupleStep();
    await type('Seu nome', 'Ana');

    await press('button', 'Continuar');

    expect(screen.queryByText('Digite o seu nome.')).toBeNull();
    expect(screen.getByText('Digite o nome do seu par.')).toBeTruthy();
    expect(screen).toHavePathname('/onboarding/couple');
  });

  test('treats a name made only of spaces as missing', async () => {
    await openCoupleStep();
    await type('Seu nome', '   ');
    await type('Nome do seu par', 'Lucas');

    await press('button', 'Continuar');

    expect(screen.getByText('Digite o seu nome.')).toBeTruthy();
    expect(screen).toHavePathname('/onboarding/couple');
  });

  test('refuses a name longer than the limit', async () => {
    await openCoupleStep();
    await type('Seu nome', 'Ana');
    await type('Nome do seu par', 'a'.repeat(NAME_MAX_LENGTH + 1));

    await press('button', 'Continuar');

    expect(screen.getByText(NAME_TOO_LONG_MESSAGE)).toBeTruthy();
    expect(screen).toHavePathname('/onboarding/couple');
  });

  test('clears the error of a field as soon as it is edited, and keeps the other one', async () => {
    await openCoupleStep();
    await press('button', 'Continuar');

    await type('Seu nome', 'A');

    expect(screen.queryByText('Digite o seu nome.')).toBeNull();
    expect(screen.getByText('Digite o nome do seu par.')).toBeTruthy();
  });

  test('goes on to the pet step with valid names, trimming the spaces', async () => {
    await openCoupleStep();
    await type('Seu nome', '  Ana ');
    await type('Nome do seu par', 'João   Pedro');

    await press('button', 'Continuar');

    expect(screen).toHavePathname('/onboarding/pet');
    expect(screen.getByText('Filhote de Ana e João Pedro')).toBeTruthy();
  });

  test('accepts names exactly at the limit', async () => {
    await openCoupleStep();
    await type('Seu nome', 'a'.repeat(NAME_MAX_LENGTH));
    await type('Nome do seu par', 'b'.repeat(NAME_MAX_LENGTH));

    await press('button', 'Continuar');

    expect(screen).toHavePathname('/onboarding/pet');
  });

  test('submits from the keyboard on the last field', async () => {
    await openCoupleStep();
    await type('Seu nome', 'Ana');
    await type('Nome do seu par', 'Lucas');

    await fireEvent(screen.getByLabelText('Nome do seu par'), 'submitEditing');

    expect(screen).toHavePathname('/onboarding/pet');
  });

  test('moves to the partner field with the "next" key of the first field', async () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus');
    await openCoupleStep();

    await fireEvent(screen.getByLabelText('Seu nome'), 'submitEditing');

    expect(focus).toHaveBeenCalledTimes(1);
    expect(focus.mock.contexts[0]).toMatchObject({
      props: expect.objectContaining({ accessibilityLabel: 'Nome do seu par' }),
    });
    expect(screen).toHavePathname('/onboarding/couple');
  });

  test('saves nothing on the device before the pet is created', async () => {
    await openCoupleStep();
    await type('Seu nome', 'Ana');
    await type('Nome do seu par', 'Lucas');
    await press('button', 'Continuar');

    expect(await AsyncStorage.getItem(NEST_STORAGE_KEY)).toBeNull();
  });
});

describe('creating the pet', () => {
  test('offers every species and every color, with the first of each chosen', async () => {
    await openApp();
    await goToPetStep();

    for (const species of SPECIES) {
      expect(screen.getByRole('radio', { name: SPECIES_LABELS[species] })).toBeTruthy();
    }
    for (const color of CREATURE_COLORS) {
      expect(screen.getByRole('radio', { name: COLOR_LABELS[color] })).toBeTruthy();
    }
    expect(screen.getByRole('radio', { name: SPECIES_LABELS[SPECIES[0]] })).toBeChecked();
    expect(screen.getByRole('radio', { name: COLOR_LABELS[CREATURE_COLORS[0]] })).toBeChecked();
    expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(2);
  });

  test('updates the preview live with the species, the color and the name', async () => {
    await openApp();
    await goToPetStep();
    expect(preview()).toHaveProp('accessibilityLabel', 'Prévia do filhote: Pufe, cor Pêssego');
    expect(screen.getByRole('header', { name: 'Seu filhote' })).toBeTruthy();

    await press('radio', 'Dengo');
    expect(preview()).toHaveProp('accessibilityLabel', 'Prévia do filhote: Dengo, cor Pêssego');
    expect(screen.getByRole('radio', { name: 'Dengo' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Pufe' })).not.toBeChecked();

    await press('radio', 'Menta');
    expect(preview()).toHaveProp('accessibilityLabel', 'Prévia do filhote: Dengo, cor Menta');
    expect(screen.getByRole('radio', { name: 'Menta' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Pêssego' })).not.toBeChecked();

    await type('Nome do filhote', ' Bolinha ');
    expect(screen.getByRole('header', { name: 'Bolinha' })).toBeTruthy();
    expect(screen.queryByRole('header', { name: 'Seu filhote' })).toBeNull();
  });

  test('asks for the name of the pet when it is empty, and creates nothing', async () => {
    await openApp();
    await goToPetStep();

    await press('button', 'Criar filhote');

    expect(screen.getByText('Dê um nome para o filhote.')).toBeTruthy();
    expect(screen).toHavePathname('/onboarding/pet');
    expect(await loadNest()).toBeNull();
  });

  test('refuses a pet name longer than the limit, and creates nothing', async () => {
    await openApp();
    await goToPetStep();
    await type('Nome do filhote', 'a'.repeat(NAME_MAX_LENGTH + 1));

    await press('button', 'Criar filhote');

    expect(screen.getByText(NAME_TOO_LONG_MESSAGE)).toBeTruthy();
    expect(await loadNest()).toBeNull();
  });

  test('clears the name error as soon as the name is edited', async () => {
    await openApp();
    await goToPetStep();
    await press('button', 'Criar filhote');

    await type('Nome do filhote', 'B');

    expect(screen.queryByText('Dê um nome para o filhote.')).toBeNull();
  });

  test('saves the nest on the device and goes to the pet screen', async () => {
    await openApp();
    await goToPetStep(' Ana ', 'Lucas');
    await press('radio', 'Pingo');
    await press('radio', 'Céu');
    await type('Nome do filhote', '  Bolinha ');

    await press('button', 'Criar filhote');

    await waitFor(() => expect(screen).toHavePathname('/'));
    expect(screen.getByRole('header', { name: 'Bolinha' })).toBeTruthy();
    expect(screen.getByText('Casinha de Ana e Lucas')).toBeTruthy();
    expect(screen.getByRole('image', { name: 'Bolinha: Pingo, cor Céu' })).toBeTruthy();
    expect(screen.getByText('0 corações')).toBeTruthy();
    expect(JSON.parse((await AsyncStorage.getItem(NEST_STORAGE_KEY))!)).toEqual({
      version: NEST_VERSION,
      couple: { me: 'Ana', partner: 'Lucas' },
      pet: { name: 'Bolinha', species: 'sprout', color: 'sky', bornAt: NOW },
      game: createPet(NOW),
      history: [],
      house: createHouse(),
    });
  });

  test('shows a message and stays on the step when saving fails, then works on a retry', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('cheio'));
    await openApp();
    await goToPetStep();
    await type('Nome do filhote', 'Bolinha');

    await press('button', 'Criar filhote');

    expect(await screen.findByText('Não deu para salvar o filhote. Tente de novo.')).toBeTruthy();
    expect(screen).toHavePathname('/onboarding/pet');
    expect(await loadNest()).toBeNull();

    await press('button', 'Criar filhote');

    await waitFor(() => expect(screen).toHavePathname('/'));
    expect(screen.queryByText('Não deu para salvar o filhote. Tente de novo.')).toBeNull();
    expect((await loadNest())?.pet.name).toBe('Bolinha');
  });

  test('saves only once when the keyboard submits again while saving', async () => {
    let finishSave: () => void = () => {};
    const setItem = jest.spyOn(AsyncStorage, 'setItem').mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishSave = resolve;
      }),
    );
    // O mock do AsyncStorage é o mesmo em todos os testes: zera a contagem de chamadas.
    setItem.mockClear();
    await openApp();
    await goToPetStep();
    await type('Nome do filhote', 'Bolinha');
    const field = screen.getByLabelText('Nome do filhote');

    await fireEvent(field, 'submitEditing');
    expect(screen.getByRole('button', { name: 'Criando…' })).toBeDisabled();
    await fireEvent(field, 'submitEditing');
    await press('button', 'Criando…');

    expect(setItem).toHaveBeenCalledTimes(1);
    await act(async () => finishSave());
    await waitFor(() => expect(screen).toHavePathname('/'));
    expect(setItem).toHaveBeenCalledTimes(1);
  });

  test('goes back to the names when the pet step is opened without them', async () => {
    await openApp('/onboarding/pet');

    expect(screen).toHavePathname('/onboarding/couple');
  });
});

describe('opening again', () => {
  test('goes straight to the pet when there is a saved nest', async () => {
    await saveNest(makeNest());

    await openApp();

    expect(screen).toHavePathname('/');
    expect(screen.getByRole('header', { name: 'Bolinha' })).toBeTruthy();
    expect(screen.getByText('Casinha de Ana e Lucas')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Começar' })).toBeNull();
  });

  test('keeps the onboarding out of reach once the pet exists', async () => {
    await saveNest(makeNest());

    await openApp('/onboarding/couple');

    expect(screen).toHavePathname('/');
  });

  test('goes back to the onboarding, without crashing, when the saved data is corrupted', async () => {
    await AsyncStorage.setItem(NEST_STORAGE_KEY, '{"version":1,"couple":');

    await openApp();

    expect(screen).toHavePathname('/onboarding');
    expect(screen.getByRole('button', { name: 'Começar' })).toBeTruthy();
  });

  test('goes back to the onboarding when the saved data has an unknown format', async () => {
    await AsyncStorage.setItem(NEST_STORAGE_KEY, JSON.stringify({ version: 99, casal: [] }));

    await openApp();

    expect(screen).toHavePathname('/onboarding');
  });

  test('goes back to the onboarding when the device fails to read', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disco'));

    await openApp();

    expect(screen).toHavePathname('/onboarding');
  });
});
