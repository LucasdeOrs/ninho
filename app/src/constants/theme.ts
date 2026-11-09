/**
 * Tema visual do Ninho.
 *
 * Público principal: mulheres de 18 a 30 anos, e o parceiro também precisa gostar.
 * O visual é fofo e acolhedor sem ser infantil: pastéis quentes, cantos bem arredondados
 * e a fonte Nunito. Nada de preto puro: o tema escuro é um roxo quente.
 *
 * Cores
 * -----
 * | Token           | Claro     | Escuro    | Uso                                                |
 * | --------------- | --------- | --------- | -------------------------------------------------- |
 * | background      | `#FFF8F0` | `#2B1F2E` | Fundo das telas (creme / roxo quente)              |
 * | surface         | `#FFFFFF` | `#3A2B3E` | Cartões e superfícies elevadas                     |
 * | surfaceMuted    | `#FBEDE4` | `#45344A` | Áreas de destaque suave, campos                    |
 * | border          | `#F0DCD0` | `#54415A` | Bordas e divisórias (decorativas)                  |
 * | text            | `#3B2A3A` | `#FCEFEF` | Texto principal                                    |
 * | textSecondary   | `#6B5768` | `#CDBACB` | Texto de apoio, legendas                           |
 * | primary         | `#F7A8A0` | `#F7A8A0` | Cor principal (rosa-pêssego): botões, destaques    |
 * | onPrimary       | `#3B2A3A` | `#3B2A3A` | Texto sobre `primary`                              |
 * | primaryText     | `#A8434F` | `#F9B9B1` | Cor principal quando usada como texto (links)      |
 * | accent          | `#D8C7F5` | `#C3AEEF` | Cor de apoio (lilás): botões secundários, selos    |
 * | onAccent        | `#3B2A3A` | `#2B1F2E` | Texto sobre `accent`                               |
 * | accentText      | `#6A4FA8` | `#CDBBF3` | Cor de apoio quando usada como texto               |
 * | success         | `#BFE6D6` | `#A6D9C4` | Verde-menta para estados positivos (cuidado feito) |
 * | onSuccess       | `#3B2A3A` | `#3B2A3A` | Texto sobre `success`                              |
 *
 * Contraste (WCAG 2.1, mínimo AA de 4.5:1 para texto normal). Os pares abaixo são
 * conferidos em `src/constants/__tests__/theme-test.ts`; se mudar uma cor, o teste avisa.
 *
 * | Par                          | Claro   | Escuro  |
 * | ---------------------------- | ------- | ------- |
 * | text / background            | 12.63:1 | 14.00:1 |
 * | text / surface               | 13.31:1 | 11.74:1 |
 * | text / surfaceMuted          | 11.62:1 | 10.16:1 |
 * | textSecondary / background   |  6.25:1 |  8.58:1 |
 * | textSecondary / surface      |  6.59:1 |  7.20:1 |
 * | textSecondary / surfaceMuted |  5.75:1 |  6.23:1 |
 * | primaryText / background     |  5.57:1 |  9.42:1 |
 * | primaryText / surface        |  5.86:1 |  7.90:1 |
 * | accentText / background      |  6.05:1 |  8.97:1 |
 * | accentText / surface         |  6.37:1 |  7.52:1 |
 * | onPrimary / primary          |  7.01:1 |  7.01:1 |
 * | onAccent / accent            |  8.50:1 |  7.94:1 |
 * | onSuccess / success          |  9.82:1 |  8.45:1 |
 *
 * `primary`, `accent` e `success` são cores de fundo: não use como cor de texto sobre
 * `background` (use `primaryText` e `accentText`).
 */

export type ColorSchemeName = 'light' | 'dark';

export type ThemeColors = {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textSecondary: string;
  primary: string;
  onPrimary: string;
  primaryText: string;
  accent: string;
  onAccent: string;
  accentText: string;
  success: string;
  onSuccess: string;
};

export type ThemeColor = keyof ThemeColors;

export const Colors: Record<ColorSchemeName, ThemeColors> = {
  light: {
    background: '#FFF8F0',
    surface: '#FFFFFF',
    surfaceMuted: '#FBEDE4',
    border: '#F0DCD0',
    text: '#3B2A3A',
    textSecondary: '#6B5768',
    primary: '#F7A8A0',
    onPrimary: '#3B2A3A',
    primaryText: '#A8434F',
    accent: '#D8C7F5',
    onAccent: '#3B2A3A',
    accentText: '#6A4FA8',
    success: '#BFE6D6',
    onSuccess: '#3B2A3A',
  },
  dark: {
    background: '#2B1F2E',
    surface: '#3A2B3E',
    surfaceMuted: '#45344A',
    border: '#54415A',
    text: '#FCEFEF',
    textSecondary: '#CDBACB',
    primary: '#F7A8A0',
    onPrimary: '#3B2A3A',
    primaryText: '#F9B9B1',
    accent: '#C3AEEF',
    onAccent: '#2B1F2E',
    accentText: '#CDBBF3',
    success: '#A6D9C4',
    onSuccess: '#3B2A3A',
  },
};

/**
 * Famílias da Nunito carregadas em `src/app/_layout.tsx`. Cada peso é uma família própria:
 * use `fontFamily` e não `fontWeight`, que no Android troca a fonte pela do sistema.
 */
export const Fonts = {
  regular: 'Nunito_400Regular',
  semiBold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extraBold: 'Nunito_800ExtraBold',
} as const;

/** Estilos de texto. `lineHeight` em torno de 1.3 a 1.5 vezes o tamanho, para leitura. */
export const Typography = {
  title: { fontFamily: Fonts.extraBold, fontSize: 32, lineHeight: 40 },
  subtitle: { fontFamily: Fonts.bold, fontSize: 22, lineHeight: 30 },
  body: { fontFamily: Fonts.regular, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: Fonts.semiBold, fontSize: 16, lineHeight: 24 },
  caption: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20 },
  button: { fontFamily: Fonts.bold, fontSize: 16, lineHeight: 22 },
} as const;

export type TypographyVariant = keyof typeof Typography;

/** Espaçamentos em múltiplos de 4. */
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

/** Cantos arredondados: generosos, para o visual macio. */
export const Radius = {
  sm: 8,
  md: 16,
  lg: 24,
  pill: 999,
} as const;

/** Área de toque mínima (Apple HIG: 44 pt). */
export const MinTouchTarget = 44;

/** Largura máxima do conteúdo em telas grandes (tablet e web). */
export const MaxContentWidth = 560;
