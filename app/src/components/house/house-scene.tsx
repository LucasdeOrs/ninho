import { type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

import { FurnitureArt } from '@/components/house/furniture-art';
import {
  FLOOR_Y,
  HOUSE_BODY,
  PET_SPOT,
  SCENE_HEIGHT,
  SCENE_WIDTH,
  SLOT_DRAW_ORDER,
} from '@/components/house/scene-layout';
import { HOUSE_INK, HOUSE_THEME_INK, type HouseThemeInk } from '@/constants/house';
import { houseDescription } from '@/constants/house-labels';
import { FURNITURE, STARTER_FURNITURE } from '@/game/config';
import { HOUSE_SLOTS, type FurnitureId, type HouseSlot } from '@/game/types';
import { useTheme } from '@/hooks/use-theme';

export type PlacedFurniture = Readonly<Record<HouseSlot, FurnitureId>>;

export type HouseSceneProps = {
  /** O móvel colocado em cada lugar da sala (`HouseState.placed`, das regras da casinha). */
  placed: PlacedFurniture;
  /** Largura em pontos; a altura segue a proporção da cena (360 x 320). Padrão: 320. */
  size?: number;
  /**
   * O que fica dentro da sala, no tapete e na frente do sofá: o filhote. Fica num quadrado de
   * `petSizeForScene(size)` pontos, com o conteúdo centrado e apoiado na base. Continua sendo
   * um elemento próprio para o leitor de tela (a sala não o esconde).
   */
  children?: ReactNode;
  /** Padrão: a sala e o móvel de cada lugar (`houseDescription`). */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

const DEFAULT_SIZE = 320;

/** Lado, em pontos, do quadrado do filhote numa cena de `size` pontos de largura. */
export function petSizeForScene(size: number): number {
  return (PET_SPOT.width * size) / SCENE_WIDTH;
}

/**
 * Móveis a desenhar em cada lugar. Um móvel que não é daquele lugar (dado salvo estragado,
 * por exemplo) dá lugar ao móvel inicial, para nunca desenhar dois móveis no mesmo canto.
 */
export function resolvePlaced(placed: PlacedFurniture): Record<HouseSlot, FurnitureId> {
  const resolved = { ...STARTER_FURNITURE };
  for (const slot of HOUSE_SLOTS) {
    const id = placed[slot];
    if (FURNITURE[id]?.slot === slot) resolved[slot] = id;
  }
  return resolved;
}

const FLOOR_PLANKS = [254, 278, 300];
// Emendas das tábuas, alternadas entre as fileiras.
const PLANK_JOINTS = [
  { x: 92, y1: FLOOR_Y, y2: 254 },
  { x: 250, y1: FLOOR_Y, y2: 254 },
  { x: 60, y1: 254, y2: 278 },
  { x: 300, y1: 254, y2: 278 },
  { x: 120, y1: 278, y2: 300 },
  { x: 240, y1: 278, y2: 300 },
];

const ROOF_PATH = 'M10 82 L180 18 L350 82 Z';
const FLOOR_PATH = (() => {
  const { x, y, width, height } = HOUSE_BODY;
  const right = x + width;
  const bottom = y + height;
  return `M${x} ${FLOOR_Y} H${right} V${bottom - 12} Q${right} ${bottom} ${right - 12} ${bottom} H${x + 12} Q${x} ${bottom} ${x} ${bottom - 12} Z`;
})();

/** Telhado, paredes e piso, sem os móveis. */
function Room({ ink }: { ink: HouseThemeInk }) {
  const { x, y, width, height } = HOUSE_BODY;
  return (
    <G testID="house-room">
      <Path
        d={ROOF_PATH}
        fill={HOUSE_INK.roof}
        stroke={ink.frame}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <Path d="M44 72 L180 26 L316 72 Z" fill={HOUSE_INK.roofShade} />
      {/* Janelinha redonda do sótão */}
      <Circle cx={180} cy={54} r={11} fill={ink.sky} stroke={ink.frame} strokeWidth={3} />
      <Path d="M180 43 V65 M169 54 H191" stroke={ink.frame} strokeWidth={2} />
      <Rect testID="house-wall" x={x} y={y} width={width} height={height} rx={12} fill={ink.wall} />
      <Path d={FLOOR_PATH} fill={ink.floor} />
      {FLOOR_PLANKS.map((plankY) => (
        <Line
          key={plankY}
          x1={x + 2}
          y1={plankY}
          x2={x + width - 2}
          y2={plankY}
          stroke={ink.floorLine}
          strokeWidth={2}
        />
      ))}
      {PLANK_JOINTS.map((joint) => (
        <Line
          key={`${joint.x}-${joint.y1}`}
          x1={joint.x}
          y1={joint.y1}
          x2={joint.x}
          y2={joint.y2}
          stroke={ink.floorLine}
          strokeWidth={2}
        />
      ))}
      {/* Rodapé */}
      <Rect x={x} y={FLOOR_Y - 9} width={width} height={9} fill={ink.wallTrim} />
      <Line
        x1={x}
        y1={FLOOR_Y}
        x2={x + width}
        y2={FLOOR_Y}
        stroke={HOUSE_INK.outline}
        strokeWidth={2}
      />
    </G>
  );
}

/**
 * A sala da casinha vista de frente, como uma casinha de bonecas: telhado, parede, piso e os
 * 6 lugares (sofá, tapete, planta, luminária, quadro e janela), cada um com o móvel colocado.
 * O filhote entra como `children`, no tapete, na frente do sofá.
 *
 * Segue o tema do aparelho: de dia no tema claro, de noitinha no escuro (`HOUSE_THEME_INK`).
 */
export function HouseScene({
  placed,
  size = DEFAULT_SIZE,
  children,
  accessibilityLabel,
  style,
  testID,
}: HouseSceneProps) {
  const { scheme } = useTheme();
  const ink = HOUSE_THEME_INK[scheme];
  const furniture = resolvePlaced(placed);
  const height = (size * SCENE_HEIGHT) / SCENE_WIDTH;
  const scale = size / SCENE_WIDTH;
  const furnitureInk = {
    outline: HOUSE_INK.outline,
    wall: ink.wall,
    sky: ink.sky,
    skyLight: ink.skyLight,
  };

  return (
    <View testID={testID} style={[{ width: size, height }, style]}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel ?? houseDescription(furniture)}
        style={StyleSheet.absoluteFill}>
        <Svg width={size} height={height} viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`}>
          <Room ink={ink} />
          {SLOT_DRAW_ORDER.map((slot) => (
            <FurnitureArt key={slot} id={furniture[slot]} ink={furnitureInk} />
          ))}
          {/* Contorno de fora por cima de tudo, para os móveis não passarem da parede. */}
          <Rect
            testID="house-frame"
            x={HOUSE_BODY.x}
            y={HOUSE_BODY.y}
            width={HOUSE_BODY.width}
            height={HOUSE_BODY.height}
            rx={12}
            fill="none"
            stroke={ink.frame}
            strokeWidth={4}
          />
        </Svg>
      </View>
      {children != null && (
        <View
          testID="house-pet-spot"
          style={[
            styles.petSpot,
            {
              left: PET_SPOT.x * scale,
              top: PET_SPOT.y * scale,
              width: PET_SPOT.width * scale,
              height: PET_SPOT.height * scale,
            },
          ]}>
          {children}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  petSpot: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'flex-end',
    // Toques passam para o que estiver embaixo, menos no próprio filhote.
    pointerEvents: 'box-none',
  },
});
