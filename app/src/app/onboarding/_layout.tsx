import { Stack } from 'expo-router';

import { useStackScreenOptions } from '@/hooks/use-stack-screen-options';
import { OnboardingDraftProvider } from '@/nest/onboarding-draft';

/** Onboarding: boas-vindas, nomes do casal e criação do filhote. */
export default function OnboardingLayout() {
  const screenOptions = useStackScreenOptions();

  return (
    <OnboardingDraftProvider>
      <Stack screenOptions={{ ...screenOptions, headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="index" options={{ title: 'Boas-vindas', headerShown: false }} />
        <Stack.Screen name="couple" options={{ title: 'Vocês dois' }} />
        <Stack.Screen name="pet" options={{ title: 'O filhote' }} />
      </Stack>
    </OnboardingDraftProvider>
  );
}
