import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Creature } from '@/components/creature/creature';
import { COLOR_LABELS, MOOD_LABELS, SPECIES_LABELS } from '@/constants/creature-labels';
import { CREATURE_COLORS, MOODS, SPECIES, type CreatureColor } from '@/constants/creatures';
import { MaxContentWidth, Spacing } from '@/constants/theme';

const SMALL_SIZE = 64;
const LARGE_SIZE = 96;

/**
 * Galeria de desenvolvimento: todas as espécies, humores e cores.
 * Só existe em modo de desenvolvimento (`__DEV__`); a rota é protegida em `_layout.tsx`.
 */
export default function CreatureGalleryScreen() {
  const [color, setColor] = useState<CreatureColor>('peach');
  const [animated, setAnimated] = useState(true);
  const [large, setLarge] = useState(false);
  const size = large ? LARGE_SIZE : SMALL_SIZE;

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.content}>
        <AppText variant="caption">
          Só aparece em desenvolvimento. Toque numa cor para trocar todas as criaturas.
        </AppText>

        <View style={styles.row}>
          {CREATURE_COLORS.map((option) => (
            <Button
              key={option}
              label={COLOR_LABELS[option]}
              variant={option === color ? 'primary' : 'secondary'}
              accessibilityState={{ selected: option === color }}
              onPress={() => setColor(option)}
            />
          ))}
        </View>

        <View style={styles.row}>
          <Button
            label={animated ? 'Pausar animação' : 'Animar'}
            variant="secondary"
            onPress={() => setAnimated((value) => !value)}
          />
          <Button
            label={large ? `Ver em ${SMALL_SIZE} px` : `Ver em ${LARGE_SIZE} px`}
            variant="secondary"
            onPress={() => setLarge((value) => !value)}
          />
        </View>

        {SPECIES.map((species) => (
          <Card key={species}>
            <AppText variant="subtitle">{SPECIES_LABELS[species]}</AppText>
            <View style={styles.grid}>
              {MOODS.map((mood) => (
                <View key={mood} style={styles.cell}>
                  <Creature
                    species={species}
                    color={color}
                    mood={mood}
                    size={size}
                    animated={animated}
                  />
                  <AppText variant="caption">{MOOD_LABELS[mood]}</AppText>
                </View>
              ))}
            </View>
            <AppText variant="bodyStrong">Cores</AppText>
            <View style={styles.grid}>
              {CREATURE_COLORS.map((option) => (
                <View key={option} style={styles.cell}>
                  <Creature
                    species={species}
                    color={option}
                    mood="normal"
                    size={size}
                    animated={animated}
                  />
                  <AppText variant="caption">{COLOR_LABELS[option]}</AppText>
                </View>
              ))}
            </View>
          </Card>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: Spacing.md,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: Spacing.md,
  },
  cell: {
    width: '30%',
    alignItems: 'center',
    gap: Spacing.xs,
  },
});
