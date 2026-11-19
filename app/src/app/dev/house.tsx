import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ChoiceGroup } from '@/components/choice-group';
import { Creature } from '@/components/creature/creature';
import { FurniturePreview } from '@/components/house/furniture-preview';
import { HouseScene, petSizeForScene } from '@/components/house/house-scene';
import { FURNITURE_LABELS, SLOT_LABELS } from '@/constants/house-labels';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { furnitureFor } from '@/game/house';
import { HOUSE_SLOTS, type FurnitureId, type HouseSlot } from '@/game/types';

const PREVIEW_SIZE = 88;

/** Os mesmos móveis em todos os lugares: a opção `index` de cada um (0 = a inicial). */
function sameOption(index: number): Record<HouseSlot, FurnitureId> {
  return Object.fromEntries(HOUSE_SLOTS.map((slot) => [slot, furnitureFor(slot)[index]])) as Record<
    HouseSlot,
    FurnitureId
  >;
}

const PRESETS = [
  { label: 'Móveis iniciais', placed: sameOption(0) },
  { label: 'Opções de 30', placed: sameOption(1) },
  { label: 'Opções de 60', placed: sameOption(2) },
] as const;

/**
 * Galeria de desenvolvimento da casinha: a sala com qualquer combinação de móveis (um por
 * lugar) e cada móvel sozinho. Só existe em modo de desenvolvimento (`__DEV__`); a rota é
 * protegida em `_layout.tsx`.
 */
export default function HouseGalleryScreen() {
  const [placed, setPlaced] = useState<Record<HouseSlot, FurnitureId>>(sameOption(0));
  const [showPet, setShowPet] = useState(true);
  const { width } = useWindowDimensions();
  const sceneSize = Math.min(width, MaxContentWidth) - Spacing.md * 2;

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.content}>
        <AppText variant="caption">
          Só aparece em desenvolvimento. Escolha um móvel para cada lugar e veja a sala mudar.
        </AppText>

        <HouseScene placed={placed} size={sceneSize} style={styles.scene}>
          {showPet && (
            <Creature
              species="puff"
              color="peach"
              mood="happy"
              size={petSizeForScene(sceneSize)}
              backdrop="room"
              accessibilityLabel="Filhote de exemplo"
            />
          )}
        </HouseScene>

        <View style={styles.row}>
          {PRESETS.map((preset) => (
            <Button
              key={preset.label}
              label={preset.label}
              variant="secondary"
              onPress={() => setPlaced(preset.placed)}
            />
          ))}
          <Button
            label={showPet ? 'Esconder o filhote' : 'Mostrar o filhote'}
            variant="secondary"
            onPress={() => setShowPet((value) => !value)}
          />
        </View>

        <Card>
          {HOUSE_SLOTS.map((slot) => (
            <ChoiceGroup
              key={slot}
              label={SLOT_LABELS[slot]}
              options={furnitureFor(slot).map((id) => ({ value: id, label: FURNITURE_LABELS[id] }))}
              value={placed[slot]}
              onChange={(id) => setPlaced((current) => ({ ...current, [slot]: id }))}
            />
          ))}
        </Card>

        <Card>
          <AppText variant="subtitle">Móveis um por um</AppText>
          {HOUSE_SLOTS.map((slot) => (
            <View key={slot} style={styles.slot}>
              <AppText variant="bodyStrong">{SLOT_LABELS[slot]}</AppText>
              <View style={styles.grid}>
                {furnitureFor(slot).map((id) => (
                  <View key={id} style={styles.cell}>
                    <FurniturePreview id={id} size={PREVIEW_SIZE} />
                    <AppText variant="caption" style={styles.caption}>
                      {FURNITURE_LABELS[id]}
                    </AppText>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </Card>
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
  scene: {
    alignSelf: 'center',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  slot: {
    gap: Spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cell: {
    width: '32%',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  caption: {
    textAlign: 'center',
  },
});
