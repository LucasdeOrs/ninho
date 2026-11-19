import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import Svg from 'react-native-svg';

import { CreatureBody, SPECIES_LAYOUT, VIEWBOX_SIZE } from '@/components/creature/creature-bodies';
import { CreatureFace } from '@/components/creature/creature-face';
import { useBlink, useBreathing, useHop } from '@/components/creature/use-creature-animation';
import { creatureDescription } from '@/constants/creature-labels';
import {
  BLINKING_MOODS,
  CREATURE_PALETTES,
  CREATURE_ROOM_INK,
  CREATURE_THEME_INK,
  type CreatureBackdrop,
  type CreatureColor,
  type Mood,
  type Species,
} from '@/constants/creatures';
import { useTheme } from '@/hooks/use-theme';

export type CreatureProps = {
  species: Species;
  color: CreatureColor;
  mood: Mood;
  /** Largura e altura em pontos. Padrão: 120. */
  size?: number;
  /**
   * Respiração e piscada. Padrão: ligadas. Ficam sempre desligadas quando o aparelho
   * pede para reduzir movimento.
   */
  animated?: boolean;
  /**
   * Muda este número para a criatura dar um pulinho (por exemplo, a cada cuidado). Segue a
   * mesma regra das outras animações: não pula com `animated={false}` nem com o aparelho
   * pedindo para reduzir movimento.
   */
  reaction?: number;
  /**
   * O que fica atrás da criatura: a tela ou um cartão (`screen`, padrão) ou a sala da casinha
   * (`room`). Dentro da sala o contorno e o "zzz" são escuros nos dois temas, porque a sala é
   * clara por dentro (`CREATURE_ROOM_INK`).
   */
  backdrop?: CreatureBackdrop;
  /** Padrão: espécie e humor, por exemplo "Pufe, feliz". */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Criatura do Ninho desenhada em SVG, com expressão de acordo com o humor. */
export function Creature({
  species,
  color,
  mood,
  size = 120,
  animated = true,
  reaction = 0,
  backdrop = 'screen',
  accessibilityLabel,
  style,
  testID,
}: CreatureProps) {
  const { scheme } = useTheme();
  const themeInk = backdrop === 'room' ? CREATURE_ROOM_INK : CREATURE_THEME_INK[scheme];
  const reduceMotion = useReducedMotion();
  const animate = animated && !reduceMotion;
  const breathingStyle = useBreathing(animate);
  const blink = useBlink(animate && BLINKING_MOODS.includes(mood));
  const hop = useHop(animate, reaction);
  const hopStyle = useAnimatedStyle(() => ({ transform: [{ translateY: hop.get() }] }));

  return (
    // O pulinho fica numa camada própria: a respiração já usa o `transform` da de dentro.
    <Animated.View style={hopStyle}>
      <Animated.View
        testID={testID}
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel ?? creatureDescription(species, mood)}
        style={[styles.container, { width: size, height: size }, breathingStyle, style]}>
        <Svg width={size} height={size} viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}>
          <CreatureBody
            species={species}
            palette={CREATURE_PALETTES[color]}
            outline={themeInk.outline}
          />
          <CreatureFace
            mood={mood}
            layout={SPECIES_LAYOUT[species]}
            blink={blink}
            sleepColor={themeInk.sleep}
          />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    // Respira a partir dos pés, sem sair do chão.
    transformOrigin: 'bottom',
  },
});
