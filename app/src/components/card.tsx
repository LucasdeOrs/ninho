import {
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { MinTouchTarget, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type CardBaseProps = Omit<ViewProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
};

export type CardProps = CardBaseProps &
  (
    | { onPress?: undefined }
    | {
        /** Quando passado, o cartão inteiro vira um botão, e o rótulo de acessibilidade é obrigatório. */
        onPress: (event: GestureResponderEvent) => void;
        accessibilityLabel: string;
      }
  );

/**
 * Cartão com a cor de superfície do tema. Se tiver `onPress`, é anunciado como botão e
 * tem área de toque de pelo menos 44 pt. Sem `onPress`, um `accessibilityLabel` faz o cartão ser
 * lido como um bloco só, com esse rótulo no lugar do conteúdo.
 */
export function Card({ onPress, style, children, accessibilityLabel, ...rest }: CardProps) {
  const { colors } = useTheme();
  const themed = { backgroundColor: colors.surface, borderColor: colors.border };

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [
          styles.base,
          styles.pressable,
          themed,
          pressed && styles.pressed,
          style,
        ]}
        {...rest}>
        {children}
      </Pressable>
    );
  }

  return (
    <View
      // Com rótulo, o cartão é lido como um bloco só (o VoiceOver ignora o rótulo de uma View
      // que não é `accessible`). Sem rótulo, cada filho continua sendo lido separadamente.
      accessible={!!accessibilityLabel}
      accessibilityLabel={accessibilityLabel}
      style={[styles.base, themed, style]}
      {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  pressable: {
    minHeight: MinTouchTarget,
    minWidth: MinTouchTarget,
  },
  pressed: {
    opacity: 0.9,
  },
});
