import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ChoiceGroup } from '@/components/choice-group';
import { FeedbackMessage } from '@/components/feedback-message';
import { FurniturePreview } from '@/components/house/furniture-preview';
import { HeartBalance } from '@/components/house/heart-balance';
import { HouseScene } from '@/components/house/house-scene';
import { Screen } from '@/components/screen';
import {
  DECORATE_FAILED_MESSAGE,
  DECORATE_NOT_SAVED_MESSAGE,
  DECORATE_REJECTED_MESSAGE,
  decoratedMessage,
  decorateHint,
  FURNITURE_LABELS,
  furnitureState,
  furnitureStateText,
  notEnoughHeartsMessage,
  SLOT_LABELS,
} from '@/constants/house-labels';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import {
  FURNITURE,
  furnitureFor,
  HOUSE_SLOTS,
  type FurnitureId,
  type HouseSlot,
  type HouseState,
} from '@/game';
import { useFeedback } from '@/hooks/use-feedback';
import { useNest } from '@/nest/nest-provider';

/** Margem lateral da tela (`Screen`): a sala ocupa a largura que sobra, até `MaxContentWidth`. */
const SCREEN_SIDE_PADDING = Spacing.lg;
const PREVIEW_SIZE = 64;

const SLOT_OPTIONS = HOUSE_SLOTS.map((slot) => ({ value: slot, label: SLOT_LABELS[slot] }));

/** As 3 opções de um lugar, com o nome e a situação (na sala, já é de vocês, à venda). */
function furnitureOptions(house: HouseState, slot: HouseSlot) {
  return furnitureFor(slot).map((id) => ({
    value: id,
    label: FURNITURE_LABELS[id],
    description: furnitureStateText(furnitureState(house, id), FURNITURE[id].price),
  }));
}

/**
 * Tela de decorar a sala: a sala ao vivo e o saldo de corações; o casal escolhe um lugar, vê as
 * 3 opções dele e escolhe uma. Escolher não muda nada: embaixo aparece o que vai acontecer (o
 * preço e o saldo que fica, ou quantos corações faltam) e o botão para comprar e já colocar, ou
 * só colocar um móvel que já é do casal. As regras vêm de `src/game/` (pela camada `src/nest/`,
 * na mesma fila dos cuidados); aqui só se mostra o resultado.
 */
export default function DecorateScreen() {
  const { nest, decorate } = useNest();
  const { width } = useWindowDimensions();
  const sceneSize = Math.min(width - SCREEN_SIDE_PADDING * 2, MaxContentWidth);
  const [slot, setSlot] = useState<HouseSlot>(HOUSE_SLOTS[0]);
  // O móvel escolhido no lugar atual. `null`: o que está na sala.
  const [chosen, setChosen] = useState<FurnitureId | null>(null);
  const { feedback, show, clear } = useFeedback();
  // Enquanto a compra (ou a troca) está na fila, o botão fica desativado: um segundo toque não
  // apaga a confirmação do que foi gasto.
  const [saving, setSaving] = useState(false);

  // A rota só fica disponível com o ninho criado (`Stack.Protected` em `_layout.tsx`).
  if (nest === null) {
    return null;
  }
  const { house } = nest;
  const selected = chosen ?? house.placed[slot];
  const hint = decorateHint(selected, furnitureState(house, selected), house.hearts);

  const chooseSlot = (next: HouseSlot) => {
    setSlot(next);
    setChosen(null);
    clear();
  };

  const choose = (id: FurnitureId) => {
    setChosen(id);
    clear();
  };

  const onDecorate = async () => {
    setSaving(true);
    const outcome = await decorate(slot, selected);
    setSaving(false);
    if (outcome.ok) {
      show('success', decoratedMessage(selected, outcome.bought, outcome.spent));
      return;
    }
    switch (outcome.reason) {
      case 'not-enough-hearts':
        show('problem', notEnoughHeartsMessage(selected, outcome.missing));
        return;
      case 'not-saved':
        show('problem', DECORATE_NOT_SAVED_MESSAGE);
        return;
      case 'failed':
        show('problem', DECORATE_FAILED_MESSAGE);
        return;
      default:
        show('problem', DECORATE_REJECTED_MESSAGE);
    }
  };

  return (
    <Screen withHeader>
      <View style={styles.hero}>
        <HouseScene placed={house.placed} size={sceneSize} />
        <HeartBalance hearts={house.hearts} testID="heart-balance" />
      </View>

      <Card>
        <ChoiceGroup<HouseSlot>
          label="Lugar da sala"
          options={SLOT_OPTIONS}
          value={slot}
          onChange={chooseSlot}
        />
      </Card>

      <Card>
        <ChoiceGroup<FurnitureId>
          label={`Opções de ${SLOT_LABELS[slot].toLowerCase()}`}
          options={furnitureOptions(house, slot)}
          value={selected}
          onChange={choose}
          renderIcon={(id) => <FurniturePreview id={id} size={PREVIEW_SIZE} />}
        />
        <AppText testID="decorate-hint">{hint.message}</AppText>
        {hint.action !== null && (
          <Button label={hint.action} onPress={onDecorate} disabled={saving} />
        )}
        {/* Retorno da última mudança, anunciado pelo leitor de tela. */}
        <FeedbackMessage feedback={feedback} testID="decorate-feedback" />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
