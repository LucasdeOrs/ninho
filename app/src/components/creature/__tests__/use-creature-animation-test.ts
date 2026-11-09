import { act, renderHook } from '@testing-library/react-native';

import { BLINK_INTERVAL_MS, useBlink } from '@/components/creature/use-creature-animation';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

async function advance(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

describe('useBlink', () => {
  test('starts with the eyes open', async () => {
    const { result } = await renderHook(() => useBlink(true));

    expect(result.current.get()).toBe(0);
  });

  test('closes the eyes after the interval and opens them again', async () => {
    const { result } = await renderHook(() => useBlink(true));

    await advance(BLINK_INTERVAL_MS + 90);
    expect(result.current.get()).toBeGreaterThan(0.9);

    await advance(200);
    expect(result.current.get()).toBeLessThan(0.1);
  });

  test('never closes the eyes when disabled', async () => {
    const { result } = await renderHook(() => useBlink(false));

    for (let i = 0; i < 10; i++) {
      await advance(BLINK_INTERVAL_MS / 4);
      expect(result.current.get()).toBe(0);
    }
  });

  test('stops and opens the eyes when it gets disabled mid-blink', async () => {
    const { result, rerender } = await renderHook(
      ({ enabled }: { enabled: boolean }) => useBlink(enabled),
      {
        initialProps: { enabled: true },
      },
    );
    await advance(BLINK_INTERVAL_MS + 90);

    await rerender({ enabled: false });
    await advance(BLINK_INTERVAL_MS * 2);

    expect(result.current.get()).toBe(0);
  });
});
