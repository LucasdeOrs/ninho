import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Creature } from '@/components/creature/creature';
import { Screen } from '@/components/screen';
import { COLOR_LABELS, SPECIES_LABELS } from '@/constants/creature-labels';
import { Spacing } from '@/constants/theme';
import { useNest } from '@/nest/nest-provider';

const CREATURE_SIZE = 176;

/**
 * Tela provisória do filhote: mostra o filhote criado no onboarding, o nome dele e os nomes
 * do casal. Os cuidados, o humor calculado e o histórico chegam no ticket #6.
 */
export default function HomeScreen() {
  const { nest, resetNest } = useNest();

  // A rota só fica disponível com o ninho criado (`Stack.Protected` em `_layout.tsx`).
  if (nest === null) {
    return null;
  }
  const { couple, pet } = nest;
  const speciesLabel = SPECIES_LABELS[pet.species];

  return (
    <Screen centered>
      <View style={styles.hero}>
        <Creature
          species={pet.species}
          color={pet.color}
          mood="happy"
          size={CREATURE_SIZE}
          accessibilityLabel={`${pet.name}, ${speciesLabel} cor ${COLOR_LABELS[pet.color]}`}
        />
        <AppText variant="title" style={styles.centeredText}>
          {pet.name}
        </AppText>
        <AppText style={styles.centeredText}>
          Filhote de {couple.me} e {couple.partner}
        </AppText>
      </View>

      <Card>
        <AppText variant="subtitle">Em breve</AppText>
        <AppText>
          {pet.name} já mora no ninho de vocês. Logo vai dar para alimentar, dar banho, brincar e
          pôr para dormir.
        </AppText>
      </Card>

      {__DEV__ && (
        <View style={styles.devActions}>
          <Button
            label="Galeria de criaturas (dev)"
            variant="secondary"
            onPress={() => router.push('/dev/creatures')}
          />
          <Button label="Recomeçar o onboarding (dev)" variant="secondary" onPress={resetNest} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  centeredText: {
    textAlign: 'center',
  },
  devActions: {
    gap: Spacing.sm,
  },
});
