import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import { Circle, Ellipse, G, Path } from 'react-native-svg';

import type { SpeciesLayout } from '@/components/creature/creature-bodies';
import { CREATURE_INK, type Mood } from '@/constants/creatures';

/**
 * Rosto e detalhes de humor, desenhados em volta do centro do rosto de cada espécie.
 * Pensados para ler bem em 64 px: olhos grandes, boca simples e um detalhe por humor
 * (lágrima, baba, "zzz", manchinhas).
 */

const AnimatedG = Animated.createAnimatedComponent(G);

const INK_LINE = {
  stroke: CREATURE_INK.face,
  strokeWidth: 2.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  fill: 'none',
} as const;

const EYE_GAP = 12;

type Point = { x: number; y: number };

function OpenEye({ x, y }: Point) {
  return (
    <G>
      <Ellipse cx={x} cy={y} rx={5} ry={6.5} fill={CREATURE_INK.face} />
      <Circle cx={x + 1.6} cy={y - 2.4} r={1.9} fill={CREATURE_INK.eyeShine} />
    </G>
  );
}

/** Olho fechado em arco para baixo (dormindo ou piscando). */
function ClosedEye({ x, y }: Point) {
  return <Path d={`M${x - 5} ${y} Q${x} ${y + 5} ${x + 5} ${y}`} {...INK_LINE} />;
}

/** Olho sorrindo, em arco para cima: "^". */
function SmilingEye({ x, y }: Point) {
  return <Path d={`M${x - 5} ${y + 2} Q${x} ${y - 6} ${x + 5} ${y + 2}`} {...INK_LINE} />;
}

type BlinkingEyesProps = { left: Point; right: Point; blink: SharedValue<number> };

/** Olhos abertos que piscam: a opacidade troca os olhos abertos pelos fechados. */
function BlinkingEyes({ left, right, blink }: BlinkingEyesProps) {
  const openProps = useAnimatedProps(() => ({ opacity: 1 - blink.get() }));
  const closedProps = useAnimatedProps(() => ({ opacity: blink.get() }));

  return (
    <G testID="creature-eyes-open">
      <AnimatedG animatedProps={openProps}>
        <OpenEye {...left} />
        <OpenEye {...right} />
      </AnimatedG>
      <AnimatedG animatedProps={closedProps}>
        <ClosedEye x={left.x} y={left.y + 1} />
        <ClosedEye x={right.x} y={right.y + 1} />
      </AnimatedG>
    </G>
  );
}

function Mouth({ mood, x, y }: { mood: Mood } & Point) {
  switch (mood) {
    case 'happy':
      return (
        <G testID="creature-mouth-happy">
          <Path
            d={`M${x - 6} ${y + 5} Q${x} ${y + 17} ${x + 6} ${y + 5} Z`}
            fill={CREATURE_INK.face}
          />
          <Ellipse cx={x} cy={y + 10.5} rx={2.6} ry={1.6} fill={CREATURE_INK.tongue} />
        </G>
      );
    case 'sad':
      return (
        <Path
          testID="creature-mouth-sad"
          d={`M${x - 5} ${y + 11} Q${x} ${y + 5} ${x + 5} ${y + 11}`}
          {...INK_LINE}
        />
      );
    case 'hungry':
      return (
        <Ellipse
          testID="creature-mouth-hungry"
          cx={x}
          cy={y + 9}
          rx={4}
          ry={5}
          fill={CREATURE_INK.face}
        />
      );
    case 'sleepy':
      return (
        <Ellipse
          testID="creature-mouth-sleepy"
          cx={x}
          cy={y + 8}
          rx={2}
          ry={2.5}
          fill={CREATURE_INK.face}
        />
      );
    case 'dirty':
      return (
        <Path
          testID="creature-mouth-dirty"
          d={`M${x - 6} ${y + 8} q3 -3 6 0 q3 3 6 0`}
          {...INK_LINE}
        />
      );
    case 'normal':
      return (
        <Path
          testID="creature-mouth-normal"
          d={`M${x - 4} ${y + 6} Q${x} ${y + 10} ${x + 4} ${y + 6}`}
          {...INK_LINE}
        />
      );
  }
}

/** Gota (lágrima, baba): ponta para cima, com contorno fino. */
function Drop({ x, y, testID }: Point & { testID: string }) {
  return (
    <Path
      testID={testID}
      d={`M${x} ${y} C${x - 3.5} ${y + 5} ${x - 3} ${y + 9} ${x} ${y + 9} C${x + 3} ${y + 9} ${x + 3.5} ${y + 5} ${x} ${y} Z`}
      fill={CREATURE_INK.water}
      stroke={CREATURE_INK.face}
      strokeWidth={1.5}
      strokeLinejoin="round"
    />
  );
}

/** Um "Z" desenhado com traço, para não depender de fonte dentro do SVG. */
function SleepZ({ x, y, size, color }: Point & { size: number; color: string }) {
  return (
    <Path
      d={`M${x} ${y} h${size} l${-size} ${size} h${size}`}
      fill="none"
      stroke={color}
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

type CreatureFaceProps = {
  mood: Mood;
  layout: SpeciesLayout;
  /** Progresso da piscada (0 aberto, 1 fechado). */
  blink: SharedValue<number>;
  /** Cor do "zzz", que fica sobre o fundo e por isso depende do tema. */
  sleepColor: string;
};

export function CreatureFace({ mood, layout, blink, sleepColor }: CreatureFaceProps) {
  const { x, y } = layout.face;
  const left = { x: x - EYE_GAP, y: y - 3 };
  const right = { x: x + EYE_GAP, y: y - 3 };

  let eyes: React.JSX.Element;
  if (mood === 'happy') {
    eyes = (
      <G testID="creature-eyes-smiling">
        <SmilingEye {...left} />
        <SmilingEye {...right} />
      </G>
    );
  } else if (mood === 'sleepy') {
    eyes = (
      <G testID="creature-eyes-closed">
        <ClosedEye {...left} />
        <ClosedEye {...right} />
      </G>
    );
  } else {
    eyes = <BlinkingEyes left={left} right={right} blink={blink} />;
  }

  return (
    <G>
      {mood === 'dirty' && (
        <G testID="creature-dirt">
          {layout.dirtSpots.map((spot) => (
            <G key={`${spot.x}-${spot.y}`}>
              <Ellipse
                cx={spot.x}
                cy={spot.y}
                rx={5 * spot.scale}
                ry={3.5 * spot.scale}
                fill={CREATURE_INK.dirt}
              />
              <Circle
                cx={spot.x + 6 * spot.scale}
                cy={spot.y - 3 * spot.scale}
                r={1.6 * spot.scale}
                fill={CREATURE_INK.dirt}
              />
            </G>
          ))}
        </G>
      )}

      {/* Bochechas coradas */}
      <Ellipse
        cx={x - 21}
        cy={y + 5}
        rx={6}
        ry={3.5}
        fill={CREATURE_INK.blush}
        opacity={mood === 'happy' ? 0.8 : 0.5}
      />
      <Ellipse
        cx={x + 21}
        cy={y + 5}
        rx={6}
        ry={3.5}
        fill={CREATURE_INK.blush}
        opacity={mood === 'happy' ? 0.8 : 0.5}
      />

      {eyes}

      {mood === 'sad' && (
        <G testID="creature-sad-details">
          {/* Sobrancelhas preocupadas: a ponta de dentro mais alta */}
          <Path d={`M${left.x - 5} ${left.y - 9} L${left.x + 4} ${left.y - 12}`} {...INK_LINE} />
          <Path
            d={`M${right.x + 5} ${right.y - 9} L${right.x - 4} ${right.y - 12}`}
            {...INK_LINE}
          />
          <Drop testID="creature-tear" x={right.x + 3} y={right.y + 6} />
        </G>
      )}

      <Mouth mood={mood} x={x} y={y} />

      {mood === 'hungry' && <Drop testID="creature-drool" x={x + 4} y={y + 13} />}

      {mood === 'sleepy' && (
        <G testID="creature-zzz">
          <SleepZ x={layout.sleep.x} y={layout.sleep.y + 10} size={7} color={sleepColor} />
          <SleepZ x={layout.sleep.x + 9} y={layout.sleep.y} size={9} color={sleepColor} />
        </G>
      )}
    </G>
  );
}
