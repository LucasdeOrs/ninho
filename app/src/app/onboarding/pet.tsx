import { Redirect } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ChoiceGroup } from '@/components/choice-group';
import { Creature } from '@/components/creature/creature';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { COLOR_LABELS, creatureLook, SPECIES_LABELS } from '@/constants/creature-labels';
import {
  CREATURE_COLORS,
  CREATURE_PALETTES,
  SPECIES,
  type CreatureColor,
  type Species,
} from '@/constants/creatures';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { buildNest, normalizeName, validateName } from '@/nest/nest';
import { useNest } from '@/nest/nest-provider';
import { useOnboardingDraft } from '@/nest/onboarding-draft';

const PREVIEW_SIZE = 144;
const OPTION_CREATURE_SIZE = 56;
const SWATCH_SIZE = 32;

const SPECIES_OPTIONS = SPECIES.map((value) => ({ value, label: SPECIES_LABELS[value] }));
const COLOR_OPTIONS = CREATURE_COLORS.map((value) => ({ value, label: COLOR_LABELS[value] }));

const SAVE_ERROR_MESSAGE = 'Não deu para salvar o filhote. Tente de novo.';

/** Segunda etapa: espécie, cor e nome do filhote, com a prévia mudando a cada escolha. */
export default function PetScreen() {
  const { colors } = useTheme();
  const { couple } = useOnboardingDraft();
  const { createNest } = useNest();
  const [species, setSpecies] = useState<Species>(SPECIES[0]);
  const [color, setColor] = useState<CreatureColor>(CREATURE_COLORS[0]);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Sem os nomes do casal (por exemplo, a página foi recarregada na web), volta uma etapa.
  if (couple === null) {
    return <Redirect href="/onboarding/couple" />;
  }
  const coupleNames = couple;

  const previewName = normalizeName(name);

  async function handleCreate() {
    // O Enter do teclado não passa pelo `disabled` do botão: não salva duas vezes.
    if (saving) {
      return;
    }
    const error = validateName('pet', name);
    setNameError(error);
    if (error !== null) {
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      // Com o ninho salvo, o app troca sozinho o onboarding pela tela do filhote.
      await createNest(buildNest(coupleNames, { name, species, color }, Date.now()));
    } catch {
      setSaveError(SAVE_ERROR_MESSAGE);
      setSaving(false);
    }
  }

  return (
    <Screen withHeader>
      <Card style={styles.preview}>
        <Creature
          species={species}
          color={color}
          mood="happy"
          size={PREVIEW_SIZE}
          accessibilityLabel={`Prévia do filhote: ${creatureLook(species, color)}`}
        />
        <AppText variant="subtitle" style={styles.centeredText}>
          {previewName === '' ? 'Seu filhote' : previewName}
        </AppText>
        <AppText variant="caption" style={styles.centeredText}>
          Filhote de {coupleNames.me} e {coupleNames.partner}
        </AppText>
      </Card>

      <ChoiceGroup
        label="Espécie"
        options={SPECIES_OPTIONS}
        value={species}
        onChange={setSpecies}
        renderIcon={(option) => (
          <Creature
            species={option}
            color={color}
            mood="normal"
            size={OPTION_CREATURE_SIZE}
            animated={false}
          />
        )}
      />

      <ChoiceGroup
        label="Cor"
        options={COLOR_OPTIONS}
        value={color}
        onChange={setColor}
        renderIcon={(option) => (
          <View
            style={[
              styles.swatch,
              { backgroundColor: CREATURE_PALETTES[option].body, borderColor: colors.border },
            ]}
          />
        )}
      />

      <TextField
        label="Nome do filhote"
        value={name}
        onChangeText={(text) => {
          setName(text);
          setNameError(null);
        }}
        error={nameError}
        placeholder="Por exemplo: Bolinha"
        autoCapitalize="words"
        autoComplete="off"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={() => void handleCreate()}
      />

      <View style={styles.actions}>
        {saveError !== null && (
          <AppText variant="caption" color="primaryText" role="alert">
            {saveError}
          </AppText>
        )}
        <Button
          label={saving ? 'Criando…' : 'Criar filhote'}
          disabled={saving}
          onPress={() => void handleCreate()}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: {
    alignItems: 'center',
  },
  centeredText: {
    textAlign: 'center',
  },
  swatch: {
    width: SWATCH_SIZE,
    height: SWATCH_SIZE,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actions: {
    gap: Spacing.sm,
  },
});
