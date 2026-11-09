import { renderHook } from '@testing-library/react-native';

import { Colors } from '@/constants/theme';
import { useHydrated } from '@/hooks/use-hydrated';
import { useTheme } from '@/hooks/use-theme';
import { mockColorScheme } from '@/test-utils/color-scheme';

jest.mock('react-native/Libraries/Utilities/useColorScheme');

describe('useTheme', () => {
  test('uses the light colors in light mode', async () => {
    mockColorScheme('light');
    const { result } = await renderHook(() => useTheme());

    expect(result.current).toEqual({ scheme: 'light', colors: Colors.light });
  });

  test('uses the dark colors in dark mode', async () => {
    mockColorScheme('dark');
    const { result } = await renderHook(() => useTheme());

    expect(result.current).toEqual({ scheme: 'dark', colors: Colors.dark });
  });

  test('falls back to light when the device does not report a scheme', async () => {
    mockColorScheme(null);
    const { result } = await renderHook(() => useTheme());

    expect(result.current.scheme).toBe('light');
  });
});

describe('useHydrated', () => {
  test('is true outside of server rendering', async () => {
    const { result } = await renderHook(() => useHydrated());

    expect(result.current).toBe(true);
  });
});
