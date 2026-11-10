/**
 * @jest-environment node
 */
/// <reference types="node" />
import { execFileSync } from 'node:child_process';
import path from 'node:path';

// src/game/ vai ser reaproveitado nas Cloud Functions, então não pode importar nada de fora
// da pasta. Este teste passa arquivos de sonda pelo ESLint do projeto (sem criá-los no disco)
// e confere que a regra de isolamento de eslint.config.js pega cada caso. O ESLint roda num
// processo Node à parte, porque carrega a configuração com import dinâmico.

const APP_ROOT = path.resolve(__dirname, '../..');

type Probe = { source: string; file: string };

const LINT_SCRIPT = `
const { ESLint } = require('eslint');
const path = require('node:path');
const probes = JSON.parse(process.argv[1]);
(async () => {
  const eslint = new ESLint({ cwd: process.cwd() });
  const counts = [];
  for (const probe of probes) {
    const [result] = await eslint.lintText(probe.source, {
      filePath: path.join(process.cwd(), probe.file),
    });
    counts.push(result.messages.filter((m) => m.ruleId === 'no-restricted-imports').length);
  }
  process.stdout.write(JSON.stringify(counts));
})();
`;

function lintProbes(probes: Probe[]): number[] {
  // Cada sonda usa `value`, para o arquivo ser válido além do import.
  const withUse = probes.map((probe) => ({
    ...probe,
    source: `${probe.source}
export const probe = value;
`,
  }));
  const output = execFileSync(process.execPath, ['-e', LINT_SCRIPT, JSON.stringify(withUse)], {
    cwd: APP_ROOT,
    encoding: 'utf8',
  });
  return JSON.parse(output);
}

const REJECTED = [
  "import value from 'react';",
  "import value from 'react-native';",
  "import value from 'expo-router';",
  "import value from '@expo/vector-icons';",
  "import value from 'react-native-reanimated';",
  "import value from '@/constants/theme';",
  "import value from '../constants/theme';",
  "import value from '../../src/hooks/use-theme';",
  "import value from '..';",
];

const PROBES: Probe[] = [
  ...REJECTED.map((source) => ({ source, file: 'src/game/probe.ts' })),
  { source: "import value from 'react';", file: 'src/game/ui/probe.tsx' },
  { source: "import value from '../../theme';", file: 'src/game/ui/probe.ts' },
  { source: "import value from './config';", file: 'src/game/probe.ts' },
  { source: "import value from 'react';", file: 'src/components/probe.tsx' },
];

let counts: number[] = [];

beforeAll(() => {
  counts = lintProbes(PROBES);
}, 120_000);

describe('src/game isolation', () => {
  test.each(REJECTED.map((source, index) => [source, index] as const))(
    'rejects %s',
    (_source, index) => {
      expect(counts[index]).toBe(1);
    },
  );

  test('also applies to .tsx files and subfolders', () => {
    expect(counts[REJECTED.length]).toBe(1);
    expect(counts[REJECTED.length + 1]).toBe(1);
  });

  test('allows imports from inside the folder', () => {
    expect(counts[REJECTED.length + 2]).toBe(0);
  });

  test('does not apply outside src/game', () => {
    expect(counts[REJECTED.length + 3]).toBe(0);
  });
});
