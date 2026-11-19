import { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { MinTouchTarget, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ChoiceOption<T extends string> = {
  value: T;
  /** Nome da opção: aparece escrito e é o rótulo de acessibilidade. */
  label: string;
  /**
   * Linha de apoio embaixo do nome (por exemplo o preço ou a situação de um móvel). Também é
   * anunciada, depois do nome: "Sofá de veludo, À venda: 30 corações".
   */
  description?: string;
};

export type ChoiceGroupProps<T extends string> = {
  /** Título do grupo: aparece acima das opções e é anunciado pelo leitor de tela. */
  label: string;
  options: readonly ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Desenho mostrado acima do nome de cada opção (uma criatura, uma amostra de cor). */
  renderIcon?: (value: T, selected: boolean) => ReactNode;
};

/**
 * Grupo de opções em que só uma fica escolhida (espécie, cor, o lugar da sala, um móvel).
 *
 * Usa `role="radiogroup"`, `role="radio"` e `aria-checked`: assim a opção escolhida é
 * anunciada pelo leitor de tela no celular e também na web (onde `accessibilityState` não
 * vira atributo ARIA). A escolha não depende só de cor: a borda engrossa e o nome fica em
 * negrito.
 */
export function ChoiceGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  renderIcon,
}: ChoiceGroupProps<T>) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <AppText
        variant="bodyStrong"
        // O grupo já carrega o rótulo: sem isto o leitor de tela leria o texto duas vezes.
        accessibilityElementsHidden
        importantForAccessibility="no"
        aria-hidden>
        {label}
      </AppText>
      <View role="radiogroup" aria-label={label} style={styles.options}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              role="radio"
              aria-checked={selected}
              aria-label={
                option.description === undefined
                  ? option.label
                  : `${option.label}, ${option.description}`
              }
              onPress={() => onChange(option.value)}
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: selected ? colors.surfaceMuted : colors.surface,
                  borderColor: selected ? colors.primaryText : colors.border,
                },
                selected && styles.optionSelected,
                pressed && styles.pressed,
              ]}>
              {renderIcon && (
                // Enfeite: o nome da opção já diz tudo ao leitor de tela.
                <View
                  aria-hidden
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants">
                  {renderIcon(option.value, selected)}
                </View>
              )}
              <AppText variant={selected ? 'bodyStrong' : 'body'} style={styles.optionLabel}>
                {option.label}
              </AppText>
              {option.description !== undefined && (
                <AppText variant="caption" style={styles.optionLabel}>
                  {option.description}
                </AppText>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const BORDER_WIDTH = 1;
const SELECTED_BORDER_WIDTH = 3;

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  option: {
    flexGrow: 1,
    flexBasis: '30%',
    minHeight: MinTouchTarget,
    minWidth: MinTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    borderRadius: Radius.md,
    borderWidth: BORDER_WIDTH,
    padding: Spacing.sm + (SELECTED_BORDER_WIDTH - BORDER_WIDTH),
  },
  // A borda mais grossa não pode mudar o tamanho da opção: o preenchimento compensa.
  optionSelected: {
    borderWidth: SELECTED_BORDER_WIDTH,
    padding: Spacing.sm,
  },
  pressed: {
    opacity: 0.85,
  },
  optionLabel: {
    textAlign: 'center',
  },
});
