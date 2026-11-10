import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { Spacing } from '@/constants/theme';
import { validateCouple, type CoupleErrors } from '@/nest/nest';
import { useOnboardingDraft } from '@/nest/onboarding-draft';

/** Primeira etapa: o nome de quem está com o celular e o nome do par. */
export default function CoupleScreen() {
  const { couple, setCouple } = useOnboardingDraft();
  const [me, setMe] = useState(couple?.me ?? '');
  const [partner, setPartner] = useState(couple?.partner ?? '');
  const [errors, setErrors] = useState<CoupleErrors>({});
  const partnerField = useRef<TextInputInstance>(null);

  function handleContinue() {
    const validation = validateCouple({ me, partner });
    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setCouple(validation.couple);
    router.push('/onboarding/pet');
  }

  return (
    <Screen withHeader>
      <View style={styles.intro}>
        <AppText variant="subtitle">Quem vai cuidar do filhote?</AppText>
        <AppText variant="caption">
          Os nomes aparecem no ninho e, mais para a frente, nos avisos de quem cuidou.
        </AppText>
      </View>

      <View style={styles.fields}>
        <TextField
          label="Seu nome"
          value={me}
          onChangeText={(text) => {
            setMe(text);
            setErrors((current) => ({ ...current, me: undefined }));
          }}
          error={errors.me}
          placeholder="Como você se chama?"
          autoCapitalize="words"
          autoComplete="given-name"
          autoCorrect={false}
          returnKeyType="next"
          // "Próximo" no teclado leva ao campo do par, sem fechar o teclado.
          submitBehavior="submit"
          onSubmitEditing={() => partnerField.current?.focus()}
        />
        <TextField
          ref={partnerField}
          label="Nome do seu par"
          value={partner}
          onChangeText={(text) => {
            setPartner(text);
            setErrors((current) => ({ ...current, partner: undefined }));
          }}
          error={errors.partner}
          placeholder="E o seu amor?"
          autoCapitalize="words"
          autoComplete="off"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={handleContinue}
        />
      </View>

      <Button label="Continuar" onPress={handleContinue} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    gap: Spacing.xs,
  },
  fields: {
    gap: Spacing.md,
  },
});
