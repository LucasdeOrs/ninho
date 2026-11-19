# Ninho

App em que o casal monta e cuida junto de uma casinha, cada um do seu celular, com um filhote virtual morando nela.
Cuidar do filhote rende corações, e com os corações o casal decora a casa. Gratuito, com assinatura do casal e itens avulsos.

## Leia primeiro, sempre

1. `docs/STATUS.md`: onde o projeto está, o que vem a seguir, decisões tomadas.
2. `docs/WORKFLOW.md`: o fluxo obrigatório (tickets, branches, revisão, testes, release).
3. `app/AGENTS.md`: regras do Expo (consultar a documentação da versão instalada, nunca a memória).

Documento de produto completo: https://claude.ai/artifact/PY68BZ5HuuL5XSAfD7QTQx

## Estrutura

```
app/                    App React Native + Expo (TypeScript, Expo Router)
  assets/images/        Ícone, splash e favicon (provisórios)
  src/app/              Telas: cada arquivo é uma rota. _layout.tsx: Stack, fonte e tema. +html.tsx: HTML da web
  src/app/dev/          Telas só de desenvolvimento (protegidas por __DEV__ no _layout.tsx), ex.: galerias de criaturas e da casinha
  src/components/       Componentes reutilizáveis (AppText, Button, Card, NeedBar...)
  src/components/creature/  Criaturas em SVG: corpos, rosto por humor e animação (<Creature />)
  src/components/house/     Sala da casinha em SVG: a sala (<HouseScene />), os 18 móveis, a prévia de um móvel sozinho e o saldo de corações (<HeartBalance />)
  src/constants/        Tema (theme.ts); espécies, humores e cores das criaturas (creatures.ts) e seus nomes em português (creature-labels.ts);
                        textos dos cuidados, das necessidades e da sequência (care-labels.ts)
                        cores da sala e dos móveis (house.ts) e nomes dos lugares e dos móveis (house-labels.ts)
  src/hooks/            Hooks (useTheme, useHydrated, useNow)
  src/nest/             O ninho do casal (casal, filhote, estado do jogo, histórico, casinha): formato e validação (nest.ts), único
                        acesso ao AsyncStorage (nest-storage.ts) e o provider com useNest, que as telas usam (nest-provider.tsx)
  src/utils/            Funções puras, sem React (ex.: contraste de cores, quando o app está pronto)
  src/game/             Regras do jogo (necessidades, cuidados, humor, sequência): TypeScript puro, sem React/Expo nem
                        imports de fora da pasta, para reaproveitar nas Cloud Functions. Números em src/game/config.ts
  src/types/            Declarações de tipos (expo.d.ts mantém o typecheck funcionando no CI)
  src/test-utils/       Ajudantes usados só nos testes
  src/**/__tests__/     Testes ao lado do código (*-test.ts ou *-test.tsx)
docs/                   STATUS.md e WORKFLOW.md
.claude/                Agentes dev, revisor e tester
.github/                Modelos de ticket e PR, CI
.githooks/              Hook que bloqueia push direto em master e dev
```

Telas usam os componentes base e o hook `useTheme`: nada de cor ou fonte fixa no código da tela.
As cores, os pares de contraste e as regras de uso estão documentados em `app/src/constants/theme.ts`.

## Papel da sessão principal: coordenador

- Cria os tickets com o dono do produto (Lucas), usando os modelos de `.github/ISSUE_TEMPLATE/`.
- Aciona o agente `dev` para implementar, o `revisor` para revisar cada PR e o `tester` depois de cada merge em `dev`.
- Faz o merge em `dev` (squash) só com o label `revisão: aprovado`.
- Não escreve código de feature: isso é do `dev`.
- Nunca faz commit direto em `master` ou `dev`.

## Regras rápidas

- Código em inglês; textos do app, tickets, PRs, commits e docs em português do Brasil.
- Commits no padrão Conventional Commits (ver `docs/WORKFLOW.md`).
- Dependências só com `npx expo install`.
- Depois de clonar: `git config core.hooksPath .githooks`.
