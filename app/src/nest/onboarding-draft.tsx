import { createContext, use, useState, type PropsWithChildren } from 'react';

import type { Couple } from '@/nest/nest';

export type OnboardingDraftValue = {
  /** Nomes do casal já validados na primeira etapa, ou `null` se ela ainda não foi feita. */
  couple: Couple | null;
  setCouple: (couple: Couple) => void;
};

const OnboardingDraftContext = createContext<OnboardingDraftValue | null>(null);

/**
 * Guarda na memória o que já foi preenchido no onboarding, entre uma tela e outra. Nada é
 * salvo no aparelho antes de o filhote ser criado.
 */
export function OnboardingDraftProvider({ children }: PropsWithChildren) {
  const [couple, setCouple] = useState<Couple | null>(null);

  return <OnboardingDraftContext value={{ couple, setCouple }}>{children}</OnboardingDraftContext>;
}

export function useOnboardingDraft(): OnboardingDraftValue {
  const value = use(OnboardingDraftContext);
  if (value === null) {
    throw new Error('useOnboardingDraft precisa estar dentro de OnboardingDraftProvider');
  }
  return value;
}
