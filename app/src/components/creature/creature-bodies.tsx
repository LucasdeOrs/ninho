import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { CREATURE_INK, type CreaturePalette, type Species } from '@/constants/creatures';

/**
 * Corpos das três espécies, desenhados numa área de 120 x 120.
 * Cada espécie tem uma silhueta própria, reconhecível só pela sombra:
 * - `puff`: bolinha macia com orelhas longas e caídas dos lados e um topete;
 * - `sprout`: gota de ponta para cima, com um brotinho de duas folhas;
 * - `horn`: corpo largo e baixo, com dois chifrinhos arredondados e um rabinho de pompom.
 */

export const VIEWBOX_SIZE = 120;

function outlineStroke(outline: string) {
  return { stroke: outline, strokeWidth: 3, strokeLinejoin: 'round' } as const;
}

/** Onde ficam o rosto, as manchinhas de sujeira e o "zzz" de cada espécie. */
export type SpeciesLayout = {
  face: { x: number; y: number };
  dirtSpots: readonly { x: number; y: number; scale: number }[];
  sleep: { x: number; y: number };
};

export const SPECIES_LAYOUT: Record<Species, SpeciesLayout> = {
  puff: {
    face: { x: 60, y: 66 },
    dirtSpots: [
      { x: 37, y: 80, scale: 1 },
      { x: 80, y: 50, scale: 0.8 },
      { x: 71, y: 92, scale: 0.7 },
    ],
    sleep: { x: 92, y: 16 },
  },
  sprout: {
    face: { x: 60, y: 78 },
    dirtSpots: [
      { x: 41, y: 92, scale: 0.9 },
      { x: 76, y: 60, scale: 0.8 },
      { x: 73, y: 98, scale: 0.7 },
    ],
    sleep: { x: 92, y: 30 },
  },
  horn: {
    face: { x: 60, y: 74 },
    dirtSpots: [
      { x: 32, y: 70, scale: 1 },
      { x: 87, y: 86, scale: 0.8 },
      { x: 50, y: 98, scale: 0.7 },
    ],
    sleep: { x: 97, y: 8 },
  },
};

type BodyProps = { palette: CreaturePalette; outline: string };

function PuffBody({ palette, outline }: BodyProps) {
  const STROKE = outlineStroke(outline);
  return (
    <G testID="creature-body-puff">
      {/* Patinhas */}
      <Ellipse cx={47} cy={100} rx={9} ry={5.5} fill={palette.shade} {...STROKE} />
      <Ellipse cx={73} cy={100} rx={9} ry={5.5} fill={palette.shade} {...STROKE} />
      {/* Orelhas longas e caídas */}
      <Path
        d="M44 40 C30 34 15 48 15 70 C15 90 20 101 28 101 C37 101 38 90 37 78 C36 64 39 52 46 47 Z"
        fill={palette.shade}
        {...STROKE}
      />
      <Path
        d="M76 40 C90 34 105 48 105 70 C105 90 100 101 92 101 C83 101 82 90 83 78 C84 64 81 52 74 47 Z"
        fill={palette.shade}
        {...STROKE}
      />
      {/* Topete */}
      <Path d="M52 37 C49 27 57 23 60 30 C62 21 72 24 68 37 Z" fill={palette.body} {...STROKE} />
      {/* Corpo */}
      <Circle cx={60} cy={68} r={34} fill={palette.body} {...STROKE} />
      <Ellipse cx={60} cy={84} rx={18} ry={11} fill={palette.belly} />
    </G>
  );
}

function SproutBody({ palette, outline }: BodyProps) {
  const STROKE = outlineStroke(outline);
  return (
    <G testID="creature-body-sprout">
      {/* Bracinhos e patinhas */}
      <Ellipse cx={27} cy={86} rx={6} ry={4.5} fill={palette.shade} {...STROKE} />
      <Ellipse cx={93} cy={86} rx={6} ry={4.5} fill={palette.shade} {...STROKE} />
      <Ellipse cx={49} cy={105} rx={8} ry={4.5} fill={palette.shade} {...STROKE} />
      <Ellipse cx={71} cy={105} rx={8} ry={4.5} fill={palette.shade} {...STROKE} />
      {/* Brotinho */}
      <Path
        d="M60 30 C60 24 60 19 61 14"
        fill="none"
        stroke={outline}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Path
        d="M60 18 C51 7 39 10 39 15 C43 22 54 23 60 18 Z"
        fill={CREATURE_INK.leaf}
        {...STROKE}
        strokeWidth={2.5}
      />
      <Path
        d="M61 15 C70 3 83 6 83 11 C79 19 68 21 61 15 Z"
        fill={CREATURE_INK.leaf}
        {...STROKE}
        strokeWidth={2.5}
      />
      {/* Corpo em gota */}
      <Path
        d="M60 26 C67 40 92 56 92 79 C92 97 78 107 60 107 C42 107 28 97 28 79 C28 56 53 40 60 26 Z"
        fill={palette.body}
        {...STROKE}
      />
      <Ellipse cx={60} cy={93} rx={18} ry={10} fill={palette.belly} />
    </G>
  );
}

function HornBody({ palette, outline }: BodyProps) {
  const STROKE = outlineStroke(outline);
  return (
    <G testID="creature-body-horn">
      {/* Rabinho com pompom */}
      <Path
        d="M96 88 C107 90 112 82 109 75"
        fill="none"
        stroke={outline}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Circle cx={108} cy={71} r={6.5} fill={palette.shade} {...STROKE} />
      {/* Patinhas */}
      <Ellipse cx={40} cy={104} rx={10} ry={5.5} fill={palette.shade} {...STROKE} />
      <Ellipse cx={80} cy={104} rx={10} ry={5.5} fill={palette.shade} {...STROKE} />
      {/* Chifrinhos arredondados */}
      <Path
        d="M36 58 C29 51 24 42 27 33 C30 30 34 32 37 36 C41 41 45 46 49 51 Z"
        fill={CREATURE_INK.horn}
        {...STROKE}
      />
      <Path
        d="M84 58 C91 51 96 42 93 33 C90 30 86 32 83 36 C79 41 75 46 71 51 Z"
        fill={CREATURE_INK.horn}
        {...STROKE}
      />
      {/* Listrinhas dos chifres */}
      <Path
        d="M36 40 Q32 44 26 44 M84 40 Q88 44 94 44"
        fill="none"
        stroke={CREATURE_INK.face}
        strokeWidth={2}
        strokeLinecap="round"
      />
      {/* Corpo largo */}
      <Path
        d="M18 80 C18 57 37 45 60 45 C83 45 102 57 102 80 C102 98 85 105 60 105 C35 105 18 98 18 80 Z"
        fill={palette.body}
        {...STROKE}
      />
      <Ellipse cx={60} cy={92} rx={24} ry={9} fill={palette.belly} />
    </G>
  );
}

const BODIES: Record<Species, (props: BodyProps) => React.JSX.Element> = {
  puff: PuffBody,
  sprout: SproutBody,
  horn: HornBody,
};

export function CreatureBody({ species, ...props }: { species: Species } & BodyProps) {
  const Body = BODIES[species];
  return <Body {...props} />;
}
