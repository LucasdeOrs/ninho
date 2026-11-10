import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { NOW_REFRESH_MS, useNow } from '@/hooks/use-now';

let clock = 1_000;
let appStateListener: ((state: AppStateStatus) => void) | null = null;
const remove = jest.fn();

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['Date'] });
  clock = 1_000;
  jest.spyOn(Date, 'now').mockImplementation(() => clock);
  remove.mockClear();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    appStateListener = listener as (state: AppStateStatus) => void;
    return { remove } as unknown as ReturnType<typeof AppState.addEventListener>;
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  appStateListener = null;
});

describe('useNow', () => {
  test('starts with the current instant', async () => {
    const { result } = await renderHook(() => useNow());

    expect(result.current).toBe(1_000);
  });

  test('refreshes periodically while the screen is open', async () => {
    const { result } = await renderHook(() => useNow());

    clock = 5_000;
    await act(async () => {
      jest.advanceTimersByTime(NOW_REFRESH_MS - 1);
    });
    expect(result.current).toBe(1_000);

    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe(5_000);
  });

  test('accepts another interval', async () => {
    const { result } = await renderHook(() => useNow(10));

    clock = 2_000;
    await act(async () => {
      jest.advanceTimersByTime(10);
    });

    expect(result.current).toBe(2_000);
  });

  test('refreshes when the app comes back from the background, not when it leaves', async () => {
    const { result } = await renderHook(() => useNow());
    expect(AppState.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));

    clock = 9_000;
    await act(async () => appStateListener!('background'));
    expect(result.current).toBe(1_000);

    await act(async () => appStateListener!('active'));
    expect(result.current).toBe(9_000);
  });

  test('stops listening and refreshing when it is unmounted', async () => {
    const { result, unmount } = await renderHook(() => useNow());

    await unmount();
    clock = 7_000;
    await act(async () => {
      jest.advanceTimersByTime(NOW_REFRESH_MS * 2);
    });

    expect(remove).toHaveBeenCalled();
    expect(result.current).toBe(1_000);
  });
});
