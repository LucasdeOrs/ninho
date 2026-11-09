import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// Tela provisória: mostra o tema até as telas reais do produto chegarem.
export default function HomeScreen() {
  const { colors } = useTheme();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <View style={styles.hero}>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[styles.egg, { backgroundColor: colors.primary }]}>
              <View style={[styles.eggSpot, { backgroundColor: colors.accent }]} />
            </View>
            <AppText variant="title" style={styles.centered}>
              Ninho
            </AppText>
            <AppText variant="caption" style={styles.centered}>
              Um cantinho para vocês dois cuidarem juntos.
            </AppText>
          </View>

          <Card>
            <AppText variant="subtitle">Em breve</AppText>
            <AppText>
              Aqui vai morar o filhote de vocês. Enquanto isso, a gente está arrumando o ninho.
            </AppText>
          </Card>

          {__DEV__ && (
            <Button
              label="Galeria de criaturas (dev)"
              variant="secondary"
              onPress={() => router.push('/dev/creatures')}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.xl,
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  egg: {
    width: 88,
    height: 104,
    borderRadius: Radius.pill,
    marginBottom: Spacing.sm,
  },
  eggSpot: {
    position: 'absolute',
    top: 28,
    left: 20,
    width: 22,
    height: 16,
    borderRadius: Radius.pill,
    opacity: 0.8,
  },
  centered: {
    textAlign: 'center',
  },
});
