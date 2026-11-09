import {
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppText } from '@/components/app-text';
import { MinTouchTarget, Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ButtonVariant = 'primary' | 'secondary';

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  /** Texto do botão. Também é o rótulo de acessibilidade, a menos que `accessibilityLabel` seja passado. */
  label: string;
  /** `primary` (rosa-pêssego) para a ação principal da tela, `secondary` (lilás) para as outras. */
  variant?: ButtonVariant;
  style?: StyleProp<ViewStyle>;
};

const VARIANT_COLORS: Record<ButtonVariant, { background: ThemeColor; text: ThemeColor }> = {
  primary: { background: 'primary', text: 'onPrimary' },
  secondary: { background: 'accent', text: 'onAccent' },
};

/** Botão com área de toque de pelo menos 44 pt e rótulo de acessibilidade. */
export function Button({
  label,
  variant = 'primary',
  disabled,
  accessibilityLabel,
  accessibilityState,
  style,
  ...rest
}: ButtonProps) {
  const { colors } = useTheme();
  const variantColors = VARIANT_COLORS[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ ...accessibilityState, disabled: !!disabled }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: colors[variantColors.background] },
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
      {...rest}>
      <AppText variant="button" color={variantColors.text} style={styles.label}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: MinTouchTarget,
    minWidth: MinTouchTarget,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + Spacing.xs,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    textAlign: 'center',
  },
});
