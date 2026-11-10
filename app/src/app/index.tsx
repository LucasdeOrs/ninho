import { router } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ChoiceGroup } from '@/components/choice-group';
import { Creature } from '@/components/creature/creature';
import { NeedBar } from '@/components/need-bar';
import { Screen } from '@/components/screen';
import {
  CARE_LABELS,
  CARE_NOT_SAVED_MESSAGE,
  CARE_REJECTED_MESSAGE,
  careFeedbackMessage,
  careSentence,
  moodSentence,
  NEED_LABELS,
  needValueText,
  streakText,
} from '@/constants/care-labels';
import { creatureLook } from '@/constants/creature-labels';
import { Radius, Spacing } from '@/constants/theme';
import {
  CARE_KINDS,
  CRITICAL_NEED_BELOW,
  formatGameTime,
  NEEDS,
  toDisplayNeed,
  toGameDay,
  viewPet,
  type CareKind,
} from '@/game';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { caresOn, type CaregiverId, type Couple } from '@/nest/nest';
import { useNest } from '@/nest/nest-provider';

const CREATURE_SIZE = 176;

type Feedback = { ok: boolean; message: string };

/**
 * Tela do filhote: o humor atual, as 4 necessidades, os cuidados, a sequência do casal e o
 * histórico do dia. As regras vêm todas de `src/game/` (pela camada `src/nest/`); aqui só se
 * mostra o resultado.
 */
export default function HomeScreen() {
  const { nest, care, resetNest } = useNest();
  const { colors } = useTheme();
  const now = useNow();
  // Quem está cuidando. Fora do modo de desenvolvimento é sempre quem usa o aparelho.
  const [caregiver, setCaregiver] = useState<CaregiverId>('me');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [reaction, setReaction] = useState(0);

  // A rota só fica disponível com o ninho criado (`Stack.Protected` em `_layout.tsx`).
  if (nest === null) {
    return null;
  }
  const { couple, pet, game, history } = nest;
  const view = viewPet(game, now);
  // O relógio da tela pode estar alguns segundos atrás do último cuidado.
  const today = toGameDay(Math.max(now, game.updatedAt));
  const todayCares = caresOn(history, today);
  const by: CaregiverId = __DEV__ ? caregiver : 'me';

  const show = (next: Feedback) => {
    setFeedback(next);
    // No iOS, a mudança de texto não é anunciada sozinha (`aria-live` vale para Android e web).
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(next.message);
    }
  };

  const onCare = async (kind: CareKind) => {
    const outcome = await care(kind, by);
    if (!outcome.ok) {
      show({
        ok: false,
        message: outcome.reason === 'rejected' ? CARE_REJECTED_MESSAGE : CARE_NOT_SAVED_MESSAGE,
      });
      return;
    }
    if (outcome.yield > 0) {
      setReaction((count) => count + 1);
    }
    show({
      ok: true,
      message: careFeedbackMessage({
        kind,
        who: couple[by],
        pet: pet.name,
        yield: outcome.yield,
        asleep: viewPet(outcome.nest.game, outcome.care.at).asleep,
      }),
    });
  };

  return (
    <Screen>
      <View style={styles.hero}>
        <Creature
          species={pet.species}
          color={pet.color}
          mood={view.mood}
          size={CREATURE_SIZE}
          reaction={reaction}
          accessibilityLabel={`${pet.name}: ${creatureLook(pet.species, pet.color)}`}
        />
        <AppText variant="title" style={styles.centeredText}>
          {pet.name}
        </AppText>
        <AppText variant="bodyStrong" style={styles.centeredText}>
          {moodSentence(pet.name, view.mood, view.asleep)}
        </AppText>
        <AppText variant="caption" style={styles.centeredText}>
          Filhote de {couple.me} e {couple.partner}
        </AppText>
      </View>

      <Card>
        <AppText variant="subtitle">Como {pet.name} está</AppText>
        {NEEDS.map((need) => {
          const value = toDisplayNeed(view.needs[need]);
          const low = view.needs[need] < CRITICAL_NEED_BELOW;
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
        {/* Retorno do último cuidado. `role="status"` e `aria-live` anunciam a mudança na web e no Android. */}
        <View testID="care-feedback" role="status" aria-live="polite">
          {feedback !== null && (
            <View
              style={[
                styles.feedback,
                { backgroundColor: feedback.ok ? colors.success : colors.surfaceMuted },
              ]}>
              <AppText color={feedback.ok ? 'onSuccess' : 'text'}>{feedback.message}</AppText>
            </View>
          )}
        </View>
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
  feedback: {
    borderRadius: Radius.md,
    padding: Spacing.md,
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
