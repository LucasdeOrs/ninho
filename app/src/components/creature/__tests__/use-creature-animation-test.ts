import { act, renderHook } from '@testing-library/react-native';

import {
  BLINK_INTERVAL_MS,
  HOP_DOWN_MS,
  HOP_HEIGHT,
  HOP_UP_MS,
  useBlink,
  useHop,
} from '@/components/creature/use-creature-animation';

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

describe('useHop', () => {
  type Props = { enabled: boolean; trigger: number };

  async function renderHop(initialProps: Props) {
    return renderHook(({ enabled, trigger }: Props) => useHop(enabled, trigger), {
      initialProps,
    });
  }

  test('stays on the ground when it first appears', async () => {
    const { result } = await renderHop({ enabled: true, trigger: 3 });

    await advance(HOP_UP_MS);
    expect(result.current.get()).toBe(0);
  });

  test('hops up and lands again when the trigger changes', async () => {
    const { result, rerender } = await renderHop({ enabled: true, trigger: 0 });

    await rerender({ enabled: true, trigger: 1 });
    await advance(HOP_UP_MS);
    expect(result.current.get()).toBeCloseTo(-HOP_HEIGHT, 0);

    await advance(HOP_DOWN_MS + 50);
    expect(result.current.get()).toBe(0);
  });

  test('does not hop when disabled', async () => {
    const { result, rerender } = await renderHop({ enabled: false, trigger: 0 });

    await rerender({ enabled: false, trigger: 1 });
    for (let i = 0; i < 4; i++) {
      await advance(HOP_UP_MS / 2);
      expect(result.current.get()).toBe(0);
    }
  });

  test('lands right away when it gets disabled mid-hop', async () => {
    const { result, rerender } = await renderHop({ enabled: true, trigger: 0 });
    await rerender({ enabled: true, trigger: 1 });
    await advance(HOP_UP_MS / 2);

    await rerender({ enabled: false, trigger: 1 });
    await advance(HOP_UP_MS + HOP_DOWN_MS);

    expect(result.current.get()).toBe(0);
  });

  test('does not hop just because it was enabled again', async () => {
    const { result, rerender } = await renderHop({ enabled: false, trigger: 1 });

    await rerender({ enabled: true, trigger: 1 });
    await advance(HOP_UP_MS);

    expect(result.current.get()).toBe(0);
  });
});
