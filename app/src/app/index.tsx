import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ChoiceGroup } from '@/components/choice-group';
import { Creature } from '@/components/creature/creature';
import { FeedbackMessage } from '@/components/feedback-message';
import { HeartBalance } from '@/components/house/heart-balance';
import { HouseScene, petSizeForScene } from '@/components/house/house-scene';
import { NeedBar } from '@/components/need-bar';
import { Screen } from '@/components/screen';
import {
  CARE_FAILED_MESSAGE,
  CARE_LABELS,
  CARE_NOT_SAVED_MESSAGE,
  CARE_REJECTED_MESSAGE,
  careFeedback,
  careSentence,
  heartsFeedback,
  moodSentence,
  NEED_LABELS,
  needValueText,
  streakText,
} from '@/constants/care-labels';
import { creatureLook } from '@/constants/creature-labels';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import {
  CARE_KINDS,
  formatGameTime,
  isNeedCritical,
  NEEDS,
  toDisplayNeed,
  toGameDay,
  viewPet,
  type CareKind,
} from '@/game';
import { useFeedback } from '@/hooks/use-feedback';
import { useNow } from '@/hooks/use-now';
import { caresOn, type CaregiverId, type Couple } from '@/nest/nest';
import { useNest } from '@/nest/nest-provider';

/** Margem lateral da tela (`Screen`): a sala ocupa a largura que sobra, até `MaxContentWidth`. */
const SCREEN_SIDE_PADDING = Spacing.lg;

const FAILURE_MESSAGES = {
  rejected: CARE_REJECTED_MESSAGE,
  'not-saved': CARE_NOT_SAVED_MESSAGE,
  failed: CARE_FAILED_MESSAGE,
} as const;

/**
 * Tela principal, a casinha do casal: a sala com os móveis e o filhote morando nela, com o
 * humor atual, o saldo de corações, as 4 necessidades, os cuidados (e os corações que cada um
 * rende), a sequência do casal e o histórico do dia. As regras vêm todas de `src/game/` (pela
 * camada `src/nest/`); aqui só se mostra o resultado.
 */
export default function HomeScreen() {
  const { nest, care, resetNest } = useNest();
  const now = useNow();
  const { width } = useWindowDimensions();
  const sceneSize = Math.min(width - SCREEN_SIDE_PADDING * 2, MaxContentWidth);
  // Quem está cuidando. Fora do modo de desenvolvimento é sempre quem usa o aparelho.
  const [caregiver, setCaregiver] = useState<CaregiverId>('me');
  const { feedback, show } = useFeedback();
  const [reaction, setReaction] = useState(0);

  // A rota só fica disponível com o ninho criado (`Stack.Protected` em `_layout.tsx`).
  if (nest === null) {
    return null;
  }
  const { couple, pet, game, history, house } = nest;
  const view = viewPet(game, now);
  // O relógio da tela pode estar alguns segundos atrás do último cuidado.
  const today = toGameDay(Math.max(now, game.updatedAt));
  const todayCares = caresOn(history, today);
  const by: CaregiverId = __DEV__ ? caregiver : 'me';

  const onCare = async (kind: CareKind) => {
    const outcome = await care(kind, by);
    if (!outcome.ok) {
      show('problem', FAILURE_MESSAGES[outcome.reason]);
      return;
    }
    const { message, tone } = careFeedback({
      kind,
      who: couple[by],
      pet: pet.name,
      yield: outcome.yield,
      asleep: viewPet(outcome.nest.game, outcome.care.at).asleep,
    });
    // O pulinho só quando o cuidado mudou alguma coisa no filhote.
    if (tone === 'success') {
      setReaction((count) => count + 1);
    }
    const hearts = heartsFeedback(outcome.hearts);
    show(tone, hearts === null ? message : `${message} ${hearts}`);
  };

  return (
    <Screen>
      <View style={styles.hero}>
        <HouseScene placed={house.placed} size={sceneSize}>
          <Creature
            species={pet.species}
            color={pet.color}
            mood={view.mood}
            size={petSizeForScene(sceneSize)}
            reaction={reaction}
            backdrop="room"
            accessibilityLabel={`${pet.name}: ${creatureLook(pet.species, pet.color)}`}
          />
        </HouseScene>
        <AppText variant="title" style={styles.centeredText}>
          {pet.name}
        </AppText>
        <AppText variant="bodyStrong" style={styles.centeredText}>
          {moodSentence(pet.name, view.mood, view.asleep)}
        </AppText>
        <AppText variant="caption" style={styles.centeredText}>
          Casinha de {couple.me} e {couple.partner}
        </AppText>
        <HeartBalance hearts={house.hearts} testID="heart-balance" />
        <Button
          label="Decorar a casinha"
          variant="secondary"
          onPress={() => router.push('/decorate')}
        />
      </View>

      <Card>
        <AppText variant="subtitle">Como {pet.name} está</AppText>
        {NEEDS.map((need) => {
          const value = toDisplayNeed(view.needs[need]);
          const low = isNeedCritical(view.needs[need]);
          return (
            <NeedBar
              key={need}
              label={NEED_LABELS[need]}
              value={value}
              low={low}
              valueText={needValueText(value, low)}
            />
          );
        })}
      </Card>

      <Card>
        <AppText variant="subtitle">Cuidar</AppText>
        {__DEV__ && (
          <ChoiceGroup<CaregiverId>
            label="Quem está cuidando (dev)"
            options={caregiverOptions(couple)}
            value={caregiver}
            onChange={setCaregiver}
          />
        )}
        <View style={styles.careButtons}>
          {CARE_KINDS.map((kind) => (
            <Button
              key={kind}
              label={CARE_LABELS[kind]}
              onPress={() => onCare(kind)}
              style={styles.careButton}
            />
          ))}
        </View>
        {/* Retorno do último cuidado, anunciado pelo leitor de tela. */}
        <FeedbackMessage feedback={feedback} testID="care-feedback" />
      </Card>

      <Card>
        <AppText variant="subtitle">Sequência do casal</AppText>
        <AppText variant="bodyStrong">{streakText(view.streak)}</AppText>
        <AppText color="textSecondary">
          {view.bothCaredToday
            ? 'Vocês dois cuidaram hoje.'
            : 'Quando os dois cuidam no mesmo dia, a sequência sobe.'}
        </AppText>
      </Card>

      <Card>
        <AppText variant="subtitle">Hoje</AppText>
        {todayCares.length === 0 ? (
          <AppText color="textSecondary">Ninguém cuidou de {pet.name} hoje ainda.</AppText>
        ) : (
          todayCares.map((entry, index) => {
            const time = formatGameTime(entry.at);
            const sentence = careSentence(entry.kind, couple[entry.by], pet.name);
            return (
              <View
                key={`${entry.at}-${index}`}
                accessible
                accessibilityLabel={`${time}, ${sentence}`}
                style={styles.historyRow}>
                <AppText variant="caption" style={styles.historyTime}>
                  {time}
                </AppText>
                <AppText style={styles.historyText}>{sentence}</AppText>
              </View>
            );
          })
        )}
      </Card>

      {__DEV__ && (
        <View style={styles.devActions}>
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
          <Button label="Recomeçar o onboarding (dev)" variant="secondary" onPress={resetNest} />
        </View>
      )}
    </Screen>
  );
}

/** Opções da alternância de desenvolvimento. O papel vai junto: o casal pode ter nomes iguais. */
function caregiverOptions(couple: Couple) {
  return [
    { value: 'me', label: `${couple.me} (eu)` },
    { value: 'partner', label: `${couple.partner} (par)` },
  ] as const;
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  centeredText: {
    textAlign: 'center',
  },
  careButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  careButton: {
    flexGrow: 1,
    flexBasis: '40%',
  },
  historyRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'baseline',
  },
  historyTime: {
    minWidth: 44,
  },
  historyText: {
    flexShrink: 1,
  },
  devActions: {
    gap: Spacing.sm,
  },
});
