import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { MinTouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type HeaderBackButtonProps = {
  onPress: () => void;
  /** Padrão: "Voltar". */
  accessibilityLabel?: string;
};

const ICON_SIZE = 24;

/**
 * Botão voltar do cabeçalho, para usar em `headerLeft`.
 *
 * O botão padrão do Expo Router é anunciado em inglês na web ("Boas-vindas, back" ou
 * "Go back") e as opções da pilha não deixam trocar esse rótulo. Este é anunciado como
 * "Voltar", tem área de toque de 44 pt e usa a cor de texto do tema.
 */
export function HeaderBackButton({
  onPress,
  accessibilityLabel = 'Voltar',
}: HeaderBackButtonProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      role="button"
      aria-label={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      {/* A seta é só desenho: o rótulo do botão já diz tudo. As props de esconder ficam na
          View, que as traduz no celular e na web (o Svg as passaria cruas para o HTML). */}
      <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24">
          <Path
            d="M15 5 L8 12 L15 19"
            stroke={colors.text}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: MinTouchTarget,
    minHeight: MinTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
