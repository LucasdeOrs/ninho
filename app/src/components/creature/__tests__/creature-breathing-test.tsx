import { act, render, screen } from '@testing-library/react-native';
import { getAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { Creature } from '@/components/creature/creature';
import { BREATH_DURATION_MS } from '@/components/creature/use-creature-animation';

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return {
    __esModule: true,
    ...actual,
    default: actual.default,
    useReducedMotion: jest.fn(() => false),
  };
});

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(useReducedMotion).mockReturnValue(false);
});
afterEach(() => jest.useRealTimers());

type BreathingStyle = { transform: [{ scaleY: number }, { scaleX: number }] };

// The package types resolve to the web build, where getAnimatedStyle takes no arguments;
// in Jest the native build runs and takes the rendered component.
const readAnimatedStyle = getAnimatedStyle as unknown as (component: unknown) => BreathingStyle;

async function renderCreatureAfterOneBreath(animated = true) {
  await render(
    <Creature species="puff" color="peach" mood="normal" animated={animated} testID="creature" />,
  );
  await act(async () => {
    jest.advanceTimersByTime(BREATH_DURATION_MS);
  });
  const style = readAnimatedStyle(screen.getByTestId('creature'));
  return { scaleY: style.transform[0].scaleY, scaleX: style.transform[1].scaleX };
}

describe('breathing', () => {
  test('stretches the body up a little after breathing in', async () => {
    const { scaleY, scaleX } = await renderCreatureAfterOneBreath();

    expect(scaleY).toBeCloseTo(1.03, 2);
    expect(scaleX).toBeCloseTo(0.985, 2);
  });

  test('does not move when animation is turned off', async () => {
    const { scaleY, scaleX } = await renderCreatureAfterOneBreath(false);

    expect(scaleY).toBe(1);
    expect(scaleX).toBe(1);
  });

  test('does not move when the system asks to reduce motion', async () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    const { scaleY, scaleX } = await renderCreatureAfterOneBreath();

    expect(scaleY).toBe(1);
    expect(scaleX).toBe(1);
  });
});
