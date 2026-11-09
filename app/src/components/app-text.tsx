import { Text, type TextProps } from 'react-native';

import { Typography, type ThemeColor, type TypographyVariant } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type AppTextProps = TextProps & {
  /** Estilo de texto do tema. Padrão: `body`. */
  variant?: TypographyVariant;
  /** Cor do tema. Padrão: `textSecondary` para `caption`, `text` para o resto. */
  color?: ThemeColor;
};

const HEADER_VARIANTS: readonly TypographyVariant[] = ['title', 'subtitle'];

/** Texto com a fonte Nunito e as cores do tema. Títulos são anunciados como cabeçalho. */
export function AppText({ variant = 'body', color, style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  const colorToken = color ?? (variant === 'caption' ? 'textSecondary' : 'text');

  return (
    <Text
      accessibilityRole={HEADER_VARIANTS.includes(variant) ? 'header' : undefined}
      style={[Typography[variant], { color: colors[colorToken] }, style]}
      {...rest}
    />
  );
}
