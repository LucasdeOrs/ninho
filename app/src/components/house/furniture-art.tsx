import { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

import { FURNITURE_PALETTE as P } from '@/constants/house';
import type { FurnitureId } from '@/game/types';

/**
 * Os 18 móveis da sala, 3 por lugar, desenhados na área da cena (360 x 320), cada um dentro
 * do retângulo do seu lugar (`SLOT_BOUNDS` em `scene-layout.ts`). As opções de um mesmo
 * lugar têm silhuetas diferentes, para o casal reconhecer cada uma só pela forma:
 *
 * - Sofá: simples (retinho, pêssego), de veludo (encosto ondulado com botões, azul) e nuvem
 *   (encosto e braços em bolinhas, creme, com almofada de coração).
 * - Tapete: redondo (oval amarelo com anel), listrado (retângulo com franjas) e felpudo (oval
 *   de borda ondulada, lilás, com nuvenzinhas).
 * - Planta: cacto (com bracinhos e florzinha, vaso de barro), samambaia (folhas compridas e
 *   cheias de folhinhas, caindo de um vaso redondo) e costela-de-adão (folhas grandes com recortes,
 *   vaso alto).
 * - Luminária: simples (de pé, cúpula amarela), de papel (lanterna alta de papel sobre
 *   pezinhos) e de lua (uma lua cheia acesa numa mesinha).
 * - Quadro: de rabisco (folha colada torta na parede, com desenho a giz), de pôr do sol
 *   (moldura retangular com paisagem) e de estrelas (moldura redonda com céu de noite).
 * - Janela: simples (com peitoril), com cortinas (varão e cortinas presas) e com floreira
 *   (em arco, com uma floreira cheia de flores).
 *
 * Tudo arredondado, com contorno suave (`ink.outline`) e as cores pastel de
 * `FURNITURE_PALETTE`. Só o céu das janelas e a parede vista pelos recortes da costela-de-adão mudam com o tema
 * (`ink.sky`, `ink.skyLight`, `ink.wall`).
 */

/** Cores do desenho que vêm de fora: o contorno, a parede e o céu visto pelas janelas. */
export type FurnitureInk = {
  outline: string;
  /** Cor da parede atrás dos móveis (aparece pelos recortes da costela-de-adão). */
  wall: string;
  sky: string;
  skyLight: string;
};

type ArtProps = { ink: FurnitureInk };

type Point = readonly [number, number];

function stroke(outline: string, strokeWidth = 2.5) {
  return { stroke: outline, strokeWidth, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
}

function fmt([x, y]: Point): string {
  return `${Number(x.toFixed(1))} ${Number(y.toFixed(1))}`;
}

/** Oval de borda ondulada (tapete felpudo, sofá nuvem): `bumps` ondinhas de `puff` para fora. */
function scallopedEllipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  bumps: number,
  puff: number,
): string {
  const at = (step: number, grow: number): Point => {
    const angle = (step / bumps) * 2 * Math.PI;
    return [cx + (rx + grow) * Math.cos(angle), cy + (ry + grow) * Math.sin(angle)];
  };
  let d = `M${fmt(at(0, 0))}`;
  for (let i = 0; i < bumps; i++) {
    d += ` Q${fmt(at(i + 0.5, puff * 2))} ${fmt(at(i + 1, 0))}`;
  }
  return `${d} Z`;
}

/** Um folíolo da samambaia: elipse com centro, raios e inclinação (graus). */
type Leaflet = { cx: number; cy: number; rx: number; ry: number; angle: number };

/**
 * Folha de samambaia: pares de folíolos dos dois lados de uma nervura curva (curva de Bézier
 * quadrática de `base` até `tip`, puxada por `control`), maiores perto da base e apontando
 * para a ponta.
 */
function frondLeaflets(base: Point, control: Point, tip: Point, length: number, pairs: number) {
  const leaflets: Leaflet[] = [];
  for (let i = 1; i <= pairs; i++) {
    const t = i / (pairs + 1);
    const x = (1 - t) ** 2 * base[0] + 2 * (1 - t) * t * control[0] + t ** 2 * tip[0];
    const y = (1 - t) ** 2 * base[1] + 2 * (1 - t) * t * control[1] + t ** 2 * tip[1];
    const tx = 2 * (1 - t) * (control[0] - base[0]) + 2 * t * (tip[0] - control[0]);
    const ty = 2 * (1 - t) * (control[1] - base[1]) + 2 * t * (tip[1] - control[1]);
    const along = Math.atan2(ty, tx);
    const size = length * (1 - 0.65 * t);
    for (const side of [-1, 1]) {
      // Cada folíolo sai da nervura num ângulo de 55 graus, inclinado para a ponta.
      const angle = along + side * ((55 * Math.PI) / 180);
      leaflets.push({
        cx: Number((x + (Math.cos(angle) * size) / 2).toFixed(1)),
        cy: Number((y + (Math.sin(angle) * size) / 2).toFixed(1)),
        rx: Number((size / 2).toFixed(1)),
        ry: Number((size / 4.5).toFixed(1)),
        angle: Number(((angle * 180) / Math.PI).toFixed(1)),
      });
    }
  }
  return leaflets;
}

/** Brilhinho de 4 pontas (estrelas do quadro e da luminária de lua). */
function sparklePath(cx: number, cy: number, size: number): string {
  return (
    `M${cx} ${cy - size} Q${cx} ${cy} ${cx + size} ${cy} Q${cx} ${cy} ${cx} ${cy + size} ` +
    `Q${cx} ${cy} ${cx - size} ${cy} Q${cx} ${cy} ${cx} ${cy - size} Z`
  );
}

// ---------------------------------------------------------------------------------------------
// Sofá: base em y = 244, no meio da sala (x = 180).

function SofaPlain({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G testID="furniture-sofa-plain">
      <Rect x={111} y={232} width={8} height={11} rx={2} fill={P.woodShade} {...S} />
      <Rect x={241} y={232} width={8} height={11} rx={2} fill={P.woodShade} {...S} />
      <Rect x={112} y={168} width={136} height={46} rx={16} fill={P.peach} {...S} />
      <Line x1={180} y1={174} x2={180} y2={204} stroke={P.peachShade} strokeWidth={2.5} />
      <Rect x={118} y={204} width={124} height={30} rx={8} fill={P.peach} {...S} />
      <Line x1={180} y1={207} x2={180} y2={231} stroke={P.peachShade} strokeWidth={2.5} />
      <Rect x={98} y={190} width={28} height={46} rx={12} fill={P.peach} {...S} />
      <Rect x={234} y={190} width={28} height={46} rx={12} fill={P.peach} {...S} />
    </G>
  );
}

function SofaVelvet({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G testID="furniture-sofa-velvet">
      {/* Pés torneados */}
      <Path d="M112 232 L116 244 H121 L123 232 Z" fill={P.woodShade} {...S} strokeWidth={2} />
      <Path d="M248 232 L244 244 H239 L237 232 Z" fill={P.woodShade} {...S} strokeWidth={2} />
      {/* Encosto ondulado, capitonê */}
      <Path
        d="M112 214 V186 Q112 171 127 172 Q145 158 163 170 Q180 160 197 170 Q215 158 233 172 Q248 171 248 186 V214 Z"
        fill={P.sky}
        {...S}
      />
      {[
        [138, 186],
        [180, 182],
        [222, 186],
        [159, 199],
        [201, 199],
      ].map(([cx, cy]) => (
        <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={2.6} fill={P.skyShade} />
      ))}
      <Rect x={120} y={206} width={120} height={28} rx={7} fill={P.sky} {...S} />
      {/* Brilho do veludo */}
      <Path d="M130 213 H170" stroke={P.shine} strokeWidth={2.5} strokeLinecap="round" />
      {/* Braços enrolados */}
      <Rect x={99} y={192} width={27} height={44} rx={13} fill={P.sky} {...S} />
      <Rect x={234} y={192} width={27} height={44} rx={13} fill={P.sky} {...S} />
      <Circle cx={112.5} cy={205} r={6} fill="none" stroke={P.skyShade} strokeWidth={2.5} />
      <Circle cx={247.5} cy={205} r={6} fill="none" stroke={P.skyShade} strokeWidth={2.5} />
    </G>
  );
}

function SofaCloud({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G testID="furniture-sofa-cloud">
      {/* Pezinhos redondos */}
      <Circle cx={124} cy={239} r={5} fill={P.lilacShade} {...S} strokeWidth={2} />
      <Circle cx={236} cy={239} r={5} fill={P.lilacShade} {...S} strokeWidth={2} />
      {/* Encosto de nuvem */}
      <Path
        d="M114 214 C104 196 116 180 132 186 C130 166 156 160 164 174 C170 158 192 158 198 174 C206 160 232 166 228 186 C244 180 256 196 246 214 Z"
        fill={P.cream}
        {...S}
      />
      <Rect x={116} y={204} width={128} height={32} rx={15} fill={P.cream} {...S} />
      <Path d="M150 220 Q180 226 210 220" fill="none" stroke={P.lilac} strokeWidth={2.5} />
      {/* Almofada de coração */}
      <Path
        d="M160 206 C150 199 150 189 157 189 C160 189 161 191 162 193 C163 191 164 189 167 189 C174 189 174 199 164 206 Z"
        fill={P.rose}
        {...S}
        strokeWidth={2}
      />
      {/* Braços fofos */}
      <Circle cx={112} cy={216} r={17} fill={P.cream} {...S} />
      <Circle cx={248} cy={216} r={17} fill={P.cream} {...S} />
      <Circle cx={112} cy={216} r={7} fill={P.lilac} />
      <Circle cx={248} cy={216} r={7} fill={P.lilac} />
    </G>
  );
}

// ---------------------------------------------------------------------------------------------
// Tapete: no piso, centrado em (180, 272), onde o filhote fica.

function RugRound({ ink }: ArtProps) {
  return (
    <G testID="furniture-rug-round">
      <Ellipse cx={180} cy={272} rx={92} ry={20} fill={P.butter} {...stroke(ink.outline)} />
      <Ellipse
        cx={180}
        cy={272}
        rx={74}
        ry={14}
        fill="none"
        stroke={P.butterShade}
        strokeWidth={3}
      />
      <Ellipse cx={180} cy={272} rx={40} ry={7} fill={P.cream} />
    </G>
  );
}

const RUG_FRINGE_YS = [261, 267, 273, 279, 285];

function RugStriped({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G testID="furniture-rug-striped">
      {RUG_FRINGE_YS.map((y) => (
        <G key={y}>
          <Line x1={80} y1={y} x2={90} y2={y} {...S} strokeWidth={2} />
          <Line x1={270} y1={y} x2={280} y2={y} {...S} strokeWidth={2} />
        </G>
      ))}
      <Rect x={88} y={256} width={184} height={34} rx={5} fill={P.cream} />
      <Rect x={89} y={262} width={182} height={5} fill={P.mintShade} />
      <Rect x={89} y={271} width={182} height={5} fill={P.roseShade} />
      <Rect x={89} y={280} width={182} height={5} fill={P.skyShade} />
      <Rect x={88} y={256} width={184} height={34} rx={5} fill="none" {...S} />
    </G>
  );
}

const FLUFFY_RUG_PATH = scallopedEllipse(180, 272, 96, 21, 28, 2);
const FLUFFY_RUG_CLOUDS: readonly Point[] = [
  [138, 266],
  [176, 280],
  [216, 266],
];

function RugFluffy({ ink }: ArtProps) {
  return (
    <G testID="furniture-rug-fluffy">
      <Path d={FLUFFY_RUG_PATH} fill={P.lilac} {...stroke(ink.outline)} />
      {FLUFFY_RUG_CLOUDS.map(([x, y]) => (
        <G key={x}>
          <Ellipse cx={x} cy={y + 1} rx={12} ry={4} fill={P.cream} />
          <Ellipse cx={x - 3} cy={y - 1.5} rx={6} ry={3.5} fill={P.cream} />
          <Ellipse cx={x + 4} cy={y - 2} rx={5} ry={3} fill={P.cream} />
        </G>
      ))}
    </G>
  );
}

// ---------------------------------------------------------------------------------------------
// Planta: no canto da direita, com o vaso apoiado no piso (y = 252).

function PlantCactus({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G testID="furniture-plant-cactus">
      {/* Bracinhos atrás do corpo */}
      <Path
        d="M300 206 H294 Q288 206 288 200 V190 Q288 185 292.5 185 Q297 185 297 190 V198 H300 Z"
        fill={P.cactus}
        {...S}
      />
      <Path
        d="M312 196 H318 Q324 196 324 190 V178 Q324 173 319.5 173 Q315 173 315 178 V188 H312 Z"
        fill={P.cactus}
        {...S}
      />
      <Rect x={298} y={168} width={16} height={60} rx={8} fill={P.cactus} {...S} />
      <Path
        d="M303 184 V190 M309 200 V206 M303 212 V218"
        stroke={P.leafShade}
        strokeWidth={2}
        strokeLinecap="round"
      />
      {/* Florzinha */}
      <Circle cx={302} cy={167} r={4} fill={P.rose} {...S} strokeWidth={1.5} />
      <Circle cx={310} cy={167} r={4} fill={P.rose} {...S} strokeWidth={1.5} />
      <Circle cx={306} cy={163} r={4} fill={P.rose} {...S} strokeWidth={1.5} />
      <Circle cx={306} cy={167} r={2} fill={P.butterShade} />
      {/* Vaso de barro */}
      <Path d="M292 224 H320 L316 252 H296 Z" fill={P.terracotta} {...S} />
      <Rect x={288} y={219} width={36} height={9} rx={3} fill={P.terracottaLight} {...S} />
    </G>
  );
}

const FERN_BASE: Point = [306, 224];
/** Folhas da samambaia: [controle, ponta], das de trás para as da frente (as que caem). */
const FERN_FRONDS: readonly (readonly [Point, Point])[] = [
  [
    [306, 180],
    [306, 152],
  ],
  [
    [294, 182],
    [282, 164],
  ],
  [
    [318, 182],
    [330, 164],
  ],
  [
    [282, 198],
    [280, 236],
  ],
  [
    [330, 198],
    [332, 236],
  ],
];
const FERN_LEAVES = FERN_FRONDS.map(([control, tip]) => ({
  key: fmt(tip),
  leaflets: frondLeaflets(FERN_BASE, control, tip, 13, 7),
  vein: `M${fmt(FERN_BASE)} Q${fmt(control)} ${fmt(tip)}`,
}));

function PlantFern({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G testID="furniture-plant-fern">
      {FERN_LEAVES.map(({ key, leaflets, vein }) => (
        // Cada folha é desenhada duas vezes: primeiro com contorno grosso e depois só o
        // verde por cima, para o contorno ficar só em volta da folha inteira.
        <G key={key}>
          <Path d={vein} fill="none" stroke={ink.outline} strokeWidth={5} strokeLinecap="round" />
          {leaflets.map(({ cx, cy, rx, ry, angle }) => (
            <Ellipse
              key={`outline-${cx}-${cy}`}
              cx={cx}
              cy={cy}
              rx={rx}
              ry={ry}
              transform={`rotate(${angle} ${cx} ${cy})`}
              fill={P.leaf}
              stroke={ink.outline}
              strokeWidth={3}
            />
          ))}
          {leaflets.map(({ cx, cy, rx, ry, angle }) => (
            <Ellipse
              key={`fill-${cx}-${cy}`}
              cx={cx}
              cy={cy}
              rx={rx}
              ry={ry}
              transform={`rotate(${angle} ${cx} ${cy})`}
              fill={P.leaf}
            />
          ))}
          <Path d={vein} fill="none" stroke={P.leafShade} strokeWidth={2} strokeLinecap="round" />
        </G>
      ))}
      {/* Vaso redondo */}
      <Path d="M288 226 H324 Q324 252 306 252 Q288 252 288 226 Z" fill={P.mint} {...S} />
      <Rect x={285} y={220} width={42} height={8} rx={4} fill={P.mintShade} {...S} />
    </G>
  );
}

/** Folhas da costela-de-adão: centro, raio e inclinação (graus), das de trás para a frente. */
const MONSTERA_LEAVES = [
  { x: 305, y: 160, r: 17, angle: 0 },
  { x: 288, y: 190, r: 14, angle: -50 },
  { x: 321, y: 191, r: 13, angle: 50 },
] as const;
const MONSTERA_STEM_BASE: Point = [306, 218];
/** Onde o talo entra na folha: o recorte de baixo do coração, em frações do raio. */
const MONSTERA_NOTCH = 0.55;

/** Folha em coração com a ponta para cima e o talo no recorte de baixo (coordenadas locais). */
function monsteraLeafPath(r: number): string {
  const k = (value: number) => Number((value * r).toFixed(1));
  return (
    `M0 ${k(MONSTERA_NOTCH)} C${k(-0.3)} ${k(1)} ${k(-1.1)} ${k(0.9)} ${k(-1.05)} ${k(0.1)} ` +
    `C${k(-1)} ${k(-0.6)} ${k(-0.5)} ${k(-1)} 0 ${k(-1.05)} ` +
    `C${k(0.5)} ${k(-1)} ${k(1)} ${k(-0.6)} ${k(1.05)} ${k(0.1)} ` +
    `C${k(1.1)} ${k(0.9)} ${k(0.3)} ${k(1)} 0 ${k(MONSTERA_NOTCH)} Z`
  );
}

/**
 * Recortes da folha, da borda para dentro, nos dois lados (coordenadas locais). São pintados
 * com a cor da parede, como se desse para ver a parede pelos rasgos.
 */
function monsteraCutsPath(r: number): string {
  const k = (value: number) => Number((value * r).toFixed(1));
  // [altura do recorte, onde fica a borda da folha nessa altura], em frações do raio.
  const cuts = [
    [-0.45, 0.92],
    [0.05, 1.09],
    [0.5, 0.98],
  ] as const;
  return cuts
    .flatMap(([y, edge]) => [
      `M${k(-edge)} ${k(y - 0.1)} L${k(-0.45)} ${k(y + 0.02)} L${k(-edge)} ${k(y + 0.12)} Z`,
      `M${k(edge)} ${k(y - 0.1)} L${k(0.45)} ${k(y + 0.02)} L${k(edge)} ${k(y + 0.12)} Z`,
    ])
    .join(' ');
}

function PlantMonstera({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G testID="furniture-plant-monstera">
      {MONSTERA_LEAVES.map(({ x, y, r, angle }) => {
        const radians = (angle * Math.PI) / 180;
        const notch = MONSTERA_NOTCH * r;
        // O recorte de baixo da folha, já inclinado: é onde o talo chega.
        const stemEnd: Point = [x - notch * Math.sin(radians), y + notch * Math.cos(radians)];
        return (
          <Path
            key={`stem-${x}`}
            d={`M${fmt(MONSTERA_STEM_BASE)} Q${fmt([306, stemEnd[1]])} ${fmt(stemEnd)}`}
            fill="none"
            stroke={P.leafShade}
            strokeWidth={3}
            strokeLinecap="round"
          />
        );
      })}
      {MONSTERA_LEAVES.map(({ x, y, r, angle }) => (
        <G key={`leaf-${x}`} transform={`translate(${x} ${y}) rotate(${angle})`}>
          <Path d={monsteraLeafPath(r)} fill={P.leaf} {...S} strokeWidth={2} />
          <Path
            d={`M0 ${0.5 * r} V${-0.8 * r}`}
            stroke={P.leafShade}
            strokeWidth={2}
            strokeLinecap="round"
          />
          <Path d={monsteraCutsPath(r)} fill={ink.wall} />
        </G>
      ))}
      {/* Vaso alto com faixa */}
      <Rect x={288} y={216} width={36} height={36} rx={7} fill={P.cream} />
      <Rect x={288} y={227} width={36} height={6} fill={P.butterShade} />
      <Rect x={288} y={216} width={36} height={36} rx={7} fill="none" {...S} />
    </G>
  );
}

// ---------------------------------------------------------------------------------------------
// Luminária: no canto da esquerda, com a base no piso (y = 240). O brilho fica atrás.

function LampSimple({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G testID="furniture-lamp-simple">
      <Circle cx={60} cy={122} r={30} fill={P.glow} fillOpacity={0.55} />
      <Ellipse cx={60} cy={238} rx={16} ry={4.5} fill={P.woodShade} {...S} />
      <Rect x={57.5} y={124} width={5} height={112} rx={2} fill={P.wood} {...S} strokeWidth={2} />
      <Ellipse cx={60} cy={127} rx={11} ry={3} fill={P.glow} />
      <Path d="M42 126 L50 98 Q60 93 70 98 L78 126 Q60 131 42 126 Z" fill={P.butter} {...S} />
      {/* Cordinha */}
      <Line x1={72} y1={128} x2={72} y2={140} stroke={ink.outline} strokeWidth={1.5} />
      <Circle cx={72} cy={142} r={2.2} fill={P.wood} {...S} strokeWidth={1.5} />
    </G>
  );
}

const PAPER_LAMP_RIBS = [152, 168, 184, 200];

function LampPaper({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G testID="furniture-lamp-paper">
      <Circle cx={60} cy={176} r={36} fill={P.glow} fillOpacity={0.55} />
      {/* Pezinhos */}
      <Path d="M48 218 L43 240 M72 218 L77 240 M60 220 V240" {...S} strokeWidth={3} />
      <Rect x={40} y={132} width={40} height={88} rx={18} fill={P.paper} {...S} />
      {PAPER_LAMP_RIBS.map((y) => (
        <Line key={y} x1={43} y1={y} x2={77} y2={y} stroke={P.butterShade} strokeWidth={1.5} />
      ))}
      <Rect x={52} y={126} width={16} height={8} rx={3} fill={P.woodShade} {...S} strokeWidth={2} />
      <Rect x={50} y={217} width={20} height={5} rx={2} fill={P.woodShade} {...S} strokeWidth={2} />
    </G>
  );
}

const MOON_CRATERS = [
  { cx: 53, cy: 164, r: 4 },
  { cx: 67, cy: 176, r: 5 },
  { cx: 66, cy: 159, r: 2.5 },
  { cx: 52, cy: 179, r: 2 },
] as const;

function LampMoon({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G testID="furniture-lamp-moon">
      <Circle cx={60} cy={170} r={36} fill={P.glow} fillOpacity={0.55} />
      {/* Mesinha */}
      <Rect x={43} y={198} width={6} height={42} rx={2} fill={P.wood} {...S} strokeWidth={2} />
      <Rect x={71} y={198} width={6} height={42} rx={2} fill={P.wood} {...S} strokeWidth={2} />
      <Rect x={30} y={194} width={60} height={8} rx={4} fill={P.wood} {...S} />
      {/* A lua acesa no apoio */}
      <Path d="M48 195 Q60 184 72 195 Z" fill={P.woodShade} {...S} strokeWidth={2} />
      <Circle cx={60} cy={170} r={20} fill={P.moon} {...S} />
      {MOON_CRATERS.map(({ cx, cy, r }) => (
        <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill={P.moonShade} />
      ))}
      <Path d={sparklePath(86, 146, 5)} fill={P.star} {...S} strokeWidth={1.5} />
      <Path d={sparklePath(35, 156, 3.5)} fill={P.star} {...S} strokeWidth={1.5} />
    </G>
  );
}

// ---------------------------------------------------------------------------------------------
// Quadro: na parede, à esquerda da janela, centrado em (130, 119).

function PaintingSketch({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G testID="furniture-painting-sketch" transform="rotate(-5 130 118)">
      <Rect x={106} y={96} width={48} height={44} rx={2} fill={P.paper} {...S} />
      {/* Rabisco a giz: coração, solzinho e uma onda */}
      <Path
        d="M122 130 C111 122 112 111 118 112 C120 112 122 114 122 116 C122 114 124 112 126 112 C132 111 133 122 122 130 Z"
        fill="none"
        stroke={P.roseShade}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Circle cx={142} cy={108} r={4.5} fill="none" stroke={P.butterShade} strokeWidth={2.5} />
      <Path
        d="M142 100 V98 M150 108 H152 M142 116 V118 M134 108 H132"
        stroke={P.butterShade}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Path
        d="M112 135 Q116 131 120 135 T128 135 T136 135 T144 135"
        fill="none"
        stroke={P.skyShade}
        strokeWidth={2}
        strokeLinecap="round"
      />
      {/* Fita adesiva */}
      <Rect x={121} y={92} width={18} height={7} rx={1} fill={P.butter} fillOpacity={0.85} />
    </G>
  );
}

function PaintingSunset({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G testID="furniture-painting-sunset">
      <Rect x={98} y={96} width={64} height={46} rx={4} fill={P.wood} {...S} />
      <Rect x={104} y={102} width={52} height={34} fill={P.peach} />
      <Circle cx={136} cy={121} r={9} fill={P.butter} />
      <Path d="M104 126 Q118 114 132 124 Q144 116 156 122 V136 H104 Z" fill={P.mint} />
      <Path d="M104 132 Q124 123 142 133 Q150 129 156 131 V136 H104 Z" fill={P.leaf} />
      <Rect x={104} y={102} width={52} height={34} fill="none" {...S} strokeWidth={1.5} />
    </G>
  );
}

const PAINTING_STARS = [
  { x: 117, y: 110, size: 4 },
  { x: 125, y: 129, size: 3 },
  { x: 141, y: 130, size: 3.5 },
  { x: 113, y: 123, size: 2.5 },
] as const;

function PaintingStars({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G testID="furniture-painting-stars">
      {/* Cordão no prego */}
      <Path d="M118 100 L130 89 L142 100" fill="none" {...S} strokeWidth={1.5} />
      <Circle cx={130} cy={89} r={2} fill={P.woodShade} />
      <Circle cx={130} cy={119} r={27} fill={P.wood} {...S} />
      <Circle cx={130} cy={119} r={21} fill={P.night} {...S} strokeWidth={1.5} />
      {/* Lua minguante: um disco amarelo com outro da cor do céu por cima */}
      <Circle cx={136} cy={113} r={7.5} fill={P.star} />
      <Circle cx={140} cy={110} r={6.5} fill={P.night} />
      {PAINTING_STARS.map(({ x, y, size }) => (
        <Path key={`${x}-${y}`} d={sparklePath(x, y, size)} fill={P.star} />
      ))}
    </G>
  );
}

// ---------------------------------------------------------------------------------------------
// Janela: na parede, acima do sofá, centrada em x = 248. O céu muda com o tema.

/** Vidro com o céu, o sol (ou a lua) e um morrinho, mais a cruz da janela. */
function WindowView({ ink, glass }: ArtProps & { glass: string }) {
  return (
    <G>
      <Path d={glass} fill={ink.sky} />
      <Circle cx={265} cy={101} r={7.5} fill={ink.skyLight} />
      <Path d="M216 140 Q232 127 250 136 Q266 128 280 135 V148 H216 Z" fill={P.leaf} />
      <Rect x={246} y={84} width={4} height={64} fill={P.wood} />
      <Rect x={216} y={114} width={64} height={4} fill={P.wood} />
      <Path d={glass} fill="none" {...stroke(ink.outline, 2)} />
    </G>
  );
}

const SQUARE_GLASS = 'M221 86 H275 Q280 86 280 91 V148 H216 V91 Q216 86 221 86 Z';
const ARCHED_GLASS = 'M216 148 V116 A32 32 0 0 1 280 116 V148 Z';

function PlainWindow({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G>
      <Rect x={210} y={80} width={76} height={74} rx={8} fill={P.wood} {...S} />
      <WindowView ink={ink} glass={SQUARE_GLASS} />
      <Rect x={202} y={150} width={92} height={8} rx={4} fill={P.woodShade} {...S} />
    </G>
  );
}

function WindowPlain({ ink }: ArtProps) {
  return (
    <G testID="furniture-window-plain">
      <PlainWindow ink={ink} />
    </G>
  );
}

const LEFT_CURTAIN =
  'M202 79 H226 C224 98 220 110 218 120 C222 136 226 152 228 166 H198 C198 150 202 134 208 120 C204 108 202 94 202 79 Z';
const RIGHT_CURTAIN =
  'M294 79 H270 C272 98 276 110 278 120 C274 136 270 152 268 166 H298 C298 150 294 134 288 120 C292 108 294 94 294 79 Z';
const CURTAIN_FOLDS =
  'M209 84 Q210 100 212 114 M207 128 Q205 146 206 160 M217 128 Q218 146 220 160 ' +
  'M287 84 Q286 100 284 114 M289 128 Q291 146 290 160 M279 128 Q278 146 276 160';

function WindowCurtains({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G testID="furniture-window-curtains">
      <PlainWindow ink={ink} />
      <Path d={LEFT_CURTAIN} fill={P.rose} {...S} />
      <Path d={RIGHT_CURTAIN} fill={P.rose} {...S} />
      <Path
        d={CURTAIN_FOLDS}
        fill="none"
        stroke={P.roseShade}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Ellipse cx={213} cy={120} rx={8} ry={3.5} fill={P.roseShade} {...S} strokeWidth={2} />
      <Ellipse cx={283} cy={120} rx={8} ry={3.5} fill={P.roseShade} {...S} strokeWidth={2} />
      {/* Varão */}
      <Rect
        x={198}
        y={74}
        width={100}
        height={5}
        rx={2.5}
        fill={P.woodShade}
        {...S}
        strokeWidth={2}
      />
      <Circle cx={197} cy={76.5} r={4} fill={P.wood} {...S} strokeWidth={2} />
      <Circle cx={299} cy={76.5} r={4} fill={P.wood} {...S} strokeWidth={2} />
    </G>
  );
}

const WINDOW_FLOWERS = [
  { x: 216, color: P.rose },
  { x: 231, color: P.butter },
  { x: 248, color: P.lilac },
  { x: 265, color: P.rose },
  { x: 280, color: P.butter },
] as const;

function WindowFlowers({ ink }: ArtProps) {
  const S = stroke(ink.outline);
  return (
    <G testID="furniture-window-flowers">
      <Path d="M210 154 V116 A38 38 0 0 1 286 116 V154 Z" fill={P.wood} {...S} />
      <WindowView ink={ink} glass={ARCHED_GLASS} />
      {/* Flores da floreira */}
      <Ellipse cx={226} cy={145} rx={9} ry={4} fill={P.leaf} {...S} strokeWidth={1.5} />
      <Ellipse cx={258} cy={145} rx={9} ry={4} fill={P.leaf} {...S} strokeWidth={1.5} />
      <Ellipse cx={274} cy={145} rx={7} ry={3.5} fill={P.leaf} {...S} strokeWidth={1.5} />
      {WINDOW_FLOWERS.map(({ x, color }) => (
        <G key={x}>
          <Circle cx={x} cy={140} r={6} fill={color} {...S} strokeWidth={1.5} />
          <Circle cx={x} cy={140} r={2} fill={P.butterShade} />
        </G>
      ))}
      <Rect x={206} y={146} width={84} height={16} rx={4} fill={P.terracotta} {...S} />
      <Line x1={212} y1={152} x2={284} y2={152} stroke={P.terracottaLight} strokeWidth={2} />
    </G>
  );
}

const ART: Record<FurnitureId, (props: ArtProps) => React.JSX.Element> = {
  'sofa-plain': SofaPlain,
  'sofa-velvet': SofaVelvet,
  'sofa-cloud': SofaCloud,
  'rug-round': RugRound,
  'rug-striped': RugStriped,
  'rug-fluffy': RugFluffy,
  'plant-cactus': PlantCactus,
  'plant-fern': PlantFern,
  'plant-monstera': PlantMonstera,
  'lamp-simple': LampSimple,
  'lamp-paper': LampPaper,
  'lamp-moon': LampMoon,
  'painting-sketch': PaintingSketch,
  'painting-sunset': PaintingSunset,
  'painting-stars': PaintingStars,
  'window-plain': WindowPlain,
  'window-curtains': WindowCurtains,
  'window-flowers': WindowFlowers,
};

/** Desenho de um móvel, já na posição do seu lugar na cena (`SLOT_BOUNDS`). */
export function FurnitureArt({ id, ink }: { id: FurnitureId } & ArtProps) {
  const Art = ART[id];
  return <Art ink={ink} />;
}
