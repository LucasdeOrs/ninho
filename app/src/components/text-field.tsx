import { useState, type Ref } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';

import { AppText } from '@/components/app-text';
import { MinTouchTarget, Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TextFieldProps = Omit<TextInputProps, 'style' | 'accessibilityLabel'> & {
  /** Texto acima do campo. Também é o rótulo de acessibilidade. */
  label: string;
  /** Mensagem de erro mostrada abaixo do campo e anunciada pelo leitor de tela. */
  error?: string | null;
  /** Para levar o foco a este campo (por exemplo, ao enviar o campo anterior). */
  ref?: Ref<TextInputInstance>;
};

/**
 * Campo de texto com rótulo, cores do tema, área de toque de pelo menos 44 pt e mensagem
 * de erro. O erro não depende só de cor: vem escrito e a borda fica mais grossa.
 */
export function TextField({ label, error, onFocus, onBlur, ref, ...rest }: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const hasError = !!error;

  return (
    <View style={styles.container}>
      <AppText
        variant="bodyStrong"
        // O campo já carrega o rótulo: sem isto o leitor de tela leria o texto duas vezes.
        accessibilityElementsHidden
        importantForAccessibility="no"
        aria-hidden>
        {label}
      </AppText>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityHint={hasError ? error : undefined}
        aria-invalid={hasError}
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.primaryText}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          Typography.body,
          styles.input,
          {
            color: colors.text,
            backgroundColor: colors.surfaceMuted,
            borderColor: hasError
              ? colors.primaryText
              : focused
                ? colors.accentText
                : colors.border,
          },
          (hasError || focused) && styles.inputEmphasis,
        ]}
        {...rest}
      />
      {hasError && (
        <AppText variant="caption" color="primaryText" role="alert">
          {error}
        </AppText>
      )}
    </View>
  );
}

const BORDER_WIDTH = 1;
const EMPHASIS_BORDER_WIDTH = 2;

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
  input: {
    minHeight: MinTouchTarget + Spacing.xs,
    borderRadius: Radius.md,
    borderWidth: BORDER_WIDTH,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + Spacing.xs,
  },
  // A borda mais grossa não pode empurrar o texto: o preenchimento diminui na mesma medida.
  inputEmphasis: {
    borderWidth: EMPHASIS_BORDER_WIDTH,
    paddingHorizontal: Spacing.md - (EMPHASIS_BORDER_WIDTH - BORDER_WIDTH),
    paddingVertical: Spacing.sm + Spacing.xs - (EMPHASIS_BORDER_WIDTH - BORDER_WIDTH),
  },
});
