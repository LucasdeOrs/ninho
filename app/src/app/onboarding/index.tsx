import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Creature } from '@/components/creature/creature';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';

const SIDE_CREATURE_SIZE = 72;
const MAIN_CREATURE_SIZE = 104;

/** Boas-vindas: a proposta do app (a casinha do casal, com o filhote) e o começo do onboarding. */
export default function WelcomeScreen() {
  return (
    <Screen centered>
      <View style={styles.hero}>
        <View
          // Enfeite: as criaturas são apresentadas de verdade na hora de escolher o filhote.
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
          style={styles.creatures}>
          <Creature species="sprout" color="mint" mood="normal" size={SIDE_CREATURE_SIZE} />
          <Creature species="puff" color="peach" mood="happy" size={MAIN_CREATURE_SIZE} />
          <Creature species="horn" color="lilac" mood="normal" size={SIDE_CREATURE_SIZE} />
        </View>
        <AppText variant="title" style={styles.centeredText}>
          Ninho
        </AppText>
        <AppText style={styles.centeredText}>
          A casinha de vocês dois, com um filhote morando nela. Cada um cuida dele pelo próprio
          celular.
        </AppText>
      </View>

      <Card>
        <AppText variant="subtitle">Como funciona</AppText>
        <AppText>
          Vocês escolhem um filhote, dão um nome e cuidam dele todos os dias: comida, banho,
          brincadeira e soneca.
        </AppText>
        <AppText>
          Cuidar do filhote rende corações para decorar a casinha. Quando os dois cuidam no mesmo
          dia, vem um bônus e o filhote fica mais feliz. E ele nunca vai embora.
        </AppText>
      </Card>

      <Button label="Começar" onPress={() => router.push('/onboarding/couple')} />

      {__DEV__ && (
        <>
          <Button
            label="Galeria de criaturas (dev)"
            variant="secondary"
            onPress={() => router.push('/dev/creatures')}
          />
          <Button
            label="Galeria da casinha (dev)"
            variant="secondary"
            onPress={() => router.push('/dev/house')}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  creatures: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  centeredText: {
    textAlign: 'center',
  },
});
