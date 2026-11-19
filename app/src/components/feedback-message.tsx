import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Radius, Spacing } from '@/constants/theme';
import type { Feedback } from '@/hooks/use-feedback';
import { useTheme } from '@/hooks/use-theme';

export type FeedbackMessageProps = {
  /** A mensagem atual (de `useFeedback`), ou `null` para não mostrar nada. */
  feedback: Feedback | null;
  /** `testID` da região; a mensagem ganha `<testID>-<tom>`, por exemplo `care-feedback-success`. */
  testID: string;
};

/**
 * Retorno de uma ação, anunciado pelo leitor de tela: `role="status"` e `aria-live` anunciam a
 * mudança na web e no Android (no iOS, quem anuncia é `useFeedback`). Três tons: verde quando a
 * ação deu certo e mudou algo, neutro quando não mudou nada e com borda quando não foi feita
 * (o problema não depende só de cor: a mensagem explica e a borda marca).
 */
export function FeedbackMessage({ feedback, testID }: FeedbackMessageProps) {
  const { colors } = useTheme();

  return (
    <View testID={testID} role="status" aria-live="polite">
      {feedback !== null && (
        <View
          key={feedback.id}
          testID={`${testID}-${feedback.tone}`}
          style={[
            styles.feedback,
            feedback.tone === 'success'
              ? { backgroundColor: colors.success }
              : { backgroundColor: colors.surfaceMuted },
            feedback.tone === 'problem' && [styles.problem, { borderColor: colors.primaryText }],
          ]}>
          <AppText color={feedback.tone === 'success' ? 'onSuccess' : 'text'}>
            {feedback.message}
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  feedback: {
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  problem: {
    borderWidth: 2,
  },
});
