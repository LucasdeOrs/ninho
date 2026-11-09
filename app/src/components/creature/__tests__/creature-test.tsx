import { render, screen } from '@testing-library/react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Creature } from '@/components/creature/creature';
import { creatureDescription } from '@/constants/creature-labels';
import { CREATURE_COLORS, MOODS, SPECIES, type Mood } from '@/constants/creatures';

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return {
    __esModule: true,
    ...actual,
    default: actual.default,
    useReducedMotion: jest.fn(() => false),
  };
});

const ALL_COMBINATIONS = SPECIES.flatMap((species) =>
  MOODS.map((mood) => [species, mood] as const),
);

// Detalhe que identifica cada humor no desenho.
const MOOD_FEATURES: Record<Mood, string[]> = {
  happy: ['creature-eyes-smiling', 'creature-mouth-happy'],
  normal: ['creature-eyes-open', 'creature-mouth-normal'],
  sad: ['creature-eyes-open', 'creature-mouth-sad', 'creature-tear'],
  hungry: ['creature-eyes-open', 'creature-mouth-hungry', 'creature-drool'],
  sleepy: ['creature-eyes-closed', 'creature-mouth-sleepy', 'creature-zzz'],
  dirty: ['creature-eyes-open', 'creature-mouth-dirty', 'creature-dirt'],
};

const ALL_FEATURES = [...new Set(Object.values(MOOD_FEATURES).flat())];

describe('<Creature />', () => {
  test.each(ALL_COMBINATIONS)(
    'renders %s %s with its body and mood details',
    async (species, mood) => {
      await render(<Creature species={species} color="peach" mood={mood} animated={false} />);

      expect(screen.getByRole('image', { name: creatureDescription(species, mood) })).toBeTruthy();
      expect(screen.getByTestId(`creature-body-${species}`)).toBeTruthy();
      for (const feature of ALL_FEATURES) {
        if (MOOD_FEATURES[mood].includes(feature)) {
          expect(screen.getByTestId(feature)).toBeTruthy();
        } else {
          expect(screen.queryByTestId(feature)).toBeNull();
        }
      }
    },
  );

  test.each(ALL_COMBINATIONS)('renders %s %s with animation on', async (species, mood) => {
    await render(<Creature species={species} color="mint" mood={mood} />);

    expect(screen.getByRole('image', { name: creatureDescription(species, mood) })).toBeTruthy();
  });

  test.each(
    SPECIES.flatMap((species) => CREATURE_COLORS.map((color) => [species, color] as const)),
  )('renders %s in the %s color', async (species, color) => {
    await render(<Creature species={species} color={color} mood="normal" animated={false} />);

    expect(screen.getByTestId(`creature-body-${species}`)).toBeTruthy();
  });

  test('only draws the body of the chosen species', async () => {
    await render(<Creature species="sprout" color="lilac" mood="normal" animated={false} />);

    expect(screen.queryByTestId('creature-body-puff')).toBeNull();
    expect(screen.queryByTestId('creature-body-horn')).toBeNull();
  });

  test('uses the given size', async () => {
    await render(
      <Creature species="puff" color="peach" mood="happy" size={64} testID="creature" />,
    );

    expect(screen.getByTestId('creature')).toHaveStyle({ width: 64, height: 64 });
  });

  test('defaults to 120 points', async () => {
    await render(<Creature species="puff" color="peach" mood="happy" testID="creature" />);

    expect(screen.getByTestId('creature')).toHaveStyle({ width: 120, height: 120 });
  });

  test('accepts a custom accessibility label', async () => {
    await render(
      <Creature
        species="horn"
        color="butter"
        mood="hungry"
        accessibilityLabel="Bolinha está com fome"
      />,
    );

    expect(screen.getByRole('image', { name: 'Bolinha está com fome' })).toBeTruthy();
  });

  test('is a single accessible image, so screen readers read only the label', async () => {
    await render(<Creature species="puff" color="sky" mood="sad" testID="creature" />);

    expect(screen.getByTestId('creature')).toHaveProp('accessible', true);
  });
});

describe('reduce motion', () => {
  afterEach(() => jest.mocked(useReducedMotion).mockReturnValue(false));

  test('still renders the creature when the system asks to reduce motion', async () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    await render(<Creature species="sprout" color="cotton" mood="normal" />);

    expect(
      screen.getByRole('image', { name: creatureDescription('sprout', 'normal') }),
    ).toBeTruthy();
  });
});
