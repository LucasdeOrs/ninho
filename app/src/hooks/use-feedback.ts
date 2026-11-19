import { useCallback, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Tom do retorno: `success` quando a ação deu certo e mudou algo, `neutral` quando foi aceita mas
 * não mudou nada, `problem` quando não foi feita.
 */
export type FeedbackTone = 'success' | 'neutral' | 'problem';

/** Uma mensagem de retorno mostrada na tela (de um cuidado, de uma compra...). */
export type Feedback = {
  tone: FeedbackTone;
  message: string;
  /**
   * Muda a cada retorno: o texto é montado de novo e o leitor de tela anuncia mesmo quando a
   * mensagem se repete (dois "Ana alimentou Bolinha." seguidos).
   */
  id: number;
};

/**
 * A mensagem de retorno de uma tela e a função que mostra uma nova (e a anuncia no iOS, onde a
 * mudança de texto não é anunciada sozinha). Mostre-a com `<FeedbackMessage />`, que cuida do
 * anúncio na web e no Android. `clear` tira a mensagem da tela.
 */
export function useFeedback() {
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const show = useCallback((tone: FeedbackTone, message: string) => {
    setFeedback((previous) => ({ tone, message, id: (previous?.id ?? 0) + 1 }));
    // No iOS, a mudança de texto não é anunciada sozinha (`aria-live` vale para Android e web).
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, []);

  const clear = useCallback(() => setFeedback(null), []);

  return { feedback, show, clear };
}
