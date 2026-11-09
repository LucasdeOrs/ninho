import { useColorScheme } from 'react-native';

import { Colors, type ColorSchemeName, type ThemeColors } from '@/constants/theme';

export type Theme = {
  scheme: ColorSchemeName;
  colors: ThemeColors;
};

/** Tema atual, seguindo o modo claro ou escuro do aparelho. */
export function useTheme(): Theme {
  const scheme: ColorSchemeName = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { scheme, colors: Colors[scheme] };
}
