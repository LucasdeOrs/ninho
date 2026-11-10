// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');

module.exports = defineConfig([
  expoConfig,
  // Turns off ESLint rules that conflict with Prettier; formatting is checked by `npm run format:check`.
  prettierConfig,
  {
    ignores: ['dist/*', 'coverage/*'],
  },
  {
    // As regras do jogo serão reaproveitadas nas Cloud Functions: nada de React, React Native,
    // Expo nem do resto do app, seja pelo alias `@/` ou por caminho relativo que sai da pasta
    // (`../`). Dentro de src/game/ só valem imports da própria pasta (`./`).
    // A regra é conferida em src/__tests__/game-isolation-test.ts.
    files: ['src/game/**/*.{ts,tsx}'],
    ignores: ['src/game/**/__tests__/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'react',
                'react-*',
                'react/*',
                'expo',
                'expo-*',
                '@expo/*',
                '@/*',
                '..',
                '../*',
                '../**',
              ],
              message: 'src/game/ precisa funcionar fora do app (Cloud Functions).',
            },
          ],
        },
      ],
    },
  },
]);
