import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { FurnitureArt } from '@/components/house/furniture-art';
import { SLOT_BOUNDS } from '@/components/house/scene-layout';
import { HOUSE_INK, HOUSE_THEME_INK } from '@/constants/house';
import { FURNITURE_LABELS } from '@/constants/house-labels';
import { FURNITURE } from '@/game/config';
import type { FurnitureId } from '@/game/types';
import { useTheme } from '@/hooks/use-theme';

export type FurniturePreviewProps = {
  id: FurnitureId;
  /** Largura e altura em pontos. Padrão: 96. */
  size?: number;
  /** Padrão: o nome do móvel, por exemplo "Sofá de veludo". */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Margem em volta do móvel, na escala da cena. */
const PADDING = 6;

/**
 * Um móvel sozinho, para listas e para a loja: o mesmo desenho da sala, recortado do lugar
 * dele (`SLOT_BOUNDS`) e centrado num quadrado com a cor da parede atrás. A parede garante o
 * contraste do contorno também no tema escuro, como na sala.
 */
export function FurniturePreview({
  id,
  size = 96,
  accessibilityLabel,
  style,
  testID,
}: FurniturePreviewProps) {
  const { scheme } = useTheme();
  const ink = HOUSE_THEME_INK[scheme];
  const bounds = SLOT_BOUNDS[FURNITURE[id].slot];
  // Quadrado em volta do retângulo do lugar, para todos os móveis terem o mesmo tamanho de
  // caixa (o desenho fica centrado e inteiro, sem distorcer).
  const side = Math.max(bounds.width, bounds.height) + PADDING * 2;
  const left = bounds.x + bounds.width / 2 - side / 2;
  const top = bounds.y + bounds.height / 2 - side / 2;

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? FURNITURE_LABELS[id]}
      style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox={`${left} ${top} ${side} ${side}`}>
        <Rect x={left} y={top} width={side} height={side} rx={side / 6} fill={ink.wall} />
        <FurnitureArt
          id={id}
          ink={{
            outline: HOUSE_INK.outline,
            wall: ink.wall,
            sky: ink.sky,
            skyLight: ink.skyLight,
          }}
        />
      </Svg>
    </View>
  );
}
