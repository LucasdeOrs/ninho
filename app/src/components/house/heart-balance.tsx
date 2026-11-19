import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/app-text';
import { heartsText } from '@/constants/care-labels';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type HeartBalanceProps = {
  /** Saldo de corações da casinha (`HouseState.hearts`). */
  hearts: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

const ICON_SIZE = 20;
const HEART_PATH =
  'M12 21 C12 21 3 15.2 3 9 C3 6 5.3 4 8 4 C9.8 4 11.2 5 12 6.4 C12.8 5 14.2 4 16 4 C18.7 4 21 6 21 9 C21 15.2 12 21 12 21 Z';

/**
 * Saldo de corações da casinha, por exemplo "12 corações", com um coraçãozinho ao lado. O
 * coração é enfeite (escondido do leitor de tela): o texto já diz tudo.
 */
export function HeartBalance({ hearts, style, testID }: HeartBalanceProps) {
  const { colors } = useTheme();

  return (
    <View testID={testID} style={[styles.pill, { backgroundColor: colors.surfaceMuted }, style]}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
        <Svg testID="heart-icon" width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24">
          <Path d={HEART_PATH} fill={colors.primaryText} />
        </Svg>
      </View>
      <AppText variant="bodyStrong">{heartsText(hearts)}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
});
