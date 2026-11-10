import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Aparência das pilhas de telas (fundo e cabeçalho) no tema atual. */
export function useStackScreenOptions() {
  const { colors } = useTheme();

  return {
    contentStyle: { backgroundColor: colors.background },
    headerStyle: { backgroundColor: colors.background },
    headerTintColor: colors.text,
    headerTitleStyle: { fontFamily: Fonts.bold },
    headerShadowVisible: false,
  };
}
