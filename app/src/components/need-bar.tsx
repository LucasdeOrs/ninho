import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type NeedBarProps = {
  /** Nome da necessidade, por exemplo "Fome". */
  label: string;
  /** Valor de 0 a 100, já arredondado para mostrar. */
  value: number;
  /** Necessidade baixa: a barra muda de cor e a palavra "baixa" aparece (não depende só de cor). */
  low?: boolean;
  /** Valor como o leitor de tela anuncia, por exemplo "70 por cento". */
  valueText: string;
};

const MIN_VALUE = 0;
const MAX_VALUE = 100;

/**
 * Barra de uma necessidade do filhote, anunciada como barra de progresso com o nome e o valor
 * (`role="progressbar"` e `aria-value*`, que chegam ao HTML na web e ao leitor de tela no
 * celular). O valor também aparece escrito ao lado do nome.
 */
export function NeedBar({ label, value, low = false, valueText }: NeedBarProps) {
  const { colors } = useTheme();
  const clamped = Math.min(MAX_VALUE, Math.max(MIN_VALUE, value));

  return (
    <View
      accessible
      role="progressbar"
      aria-label={label}
      aria-valuemin={MIN_VALUE}
      aria-valuemax={MAX_VALUE}
      aria-valuenow={clamped}
      aria-valuetext={valueText}
      style={styles.container}>
      <View style={styles.header}>
        <AppText variant="bodyStrong">{label}</AppText>
        <AppText color={low ? 'primaryText' : 'textSecondary'}>
          {low ? `${clamped}% · baixa` : `${clamped}%`}
        </AppText>
      </View>
      <View style={[styles.track, { backgroundColor: colors.surfaceMuted }]}>
        <View
          testID="need-bar-fill"
          style={[
            styles.fill,
            {
              width: `${clamped}%`,
              backgroundColor: low ? colors.primaryText : colors.accentText,
            },
          ]}
        />
      </View>
    </View>
  );
}

const BAR_HEIGHT = 12;

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  track: {
    height: BAR_HEIGHT,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
});
