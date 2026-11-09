# Status do projeto Ninho

> Fonte da verdade sobre onde o projeto está. Atualizado em todo PR (pelo `dev`) e em toda release (pelo `tester`).
> Numa conversa nova, leia este arquivo e o `docs/WORKFLOW.md` antes de qualquer coisa.

**Última atualização:** 2026-11-09, release `v0.1.0` (ticket #1)
**Fase atual:** Fase 2, MVP (a validação de mercado foi pulada por decisão do dono)
**Versão em `master`:** `v0.1.0`

## O que já existe

- Documento de produto (visão, personas, mecânicas, monetização, MVP, arquitetura, ferramentas): [Ninho, Escopo do Produto](https://claude.ai/artifact/PY68BZ5HuuL5XSAfD7QTQx)
- Projeto Expo (SDK 58, TypeScript, Expo Router) criado em `app/`, ainda com as telas de exemplo do template
- Fluxo de trabalho, modelos de ticket e PR, e os agentes `dev`, `revisor` e `tester`
- Verificação de qualidade em `app/`: `npm run lint` (ESLint do Expo), `npm run typecheck` (`tsc --noEmit`), `npm test` (Jest com `jest-expo` e React Native Testing Library), `npm run format` e `npm run format:check` (Prettier)
- CI no GitHub Actions (`.github/workflows/ci.yml`) rodando lint, typecheck, format:check e testes em todo PR para `dev` e `master`
- `package-lock.json` versionado; o tester usa `npm ci`

## Em andamento

Nenhum ticket em andamento.

## Próximos passos (backlog do MVP, em ordem)

| # | Ticket | Tipo | Depende de |
| --- | --- | --- | --- |
| 2 | Limpar o template, tema visual (cores, fonte Nunito) e estrutura de pastas | chore | 1 |
| 3 | Criaturas próprias em SVG: 3 espécies, cores e expressões por humor | feat | 2 |
| 4 | Regras do jogo em TypeScript puro: necessidades, queda com o tempo, humor, sequência de dias | feat | 1 |
| 5 | Onboarding local: nomes do casal, escolher criatura, cor e nome do filhote | feat | 3, 4 |
| 6 | Tela do filhote com os 4 cuidados, humor e histórico de quem cuidou (dados locais) | feat | 5 |
| 7 | Configurar Firebase (precisa da conta Google do dono) | chore | 6 |
| 8 | Login com Google, Apple e e-mail | feat | 7 |
| 9 | Convite do parceiro por link | feat | 8 |
| 10 | Sincronização em tempo real entre os dois celulares | feat | 9 |
| 11 | Notificações ("Ana cuidou do Bolinha") | feat | 10 |
| 12 | Evolução em 3 fases | feat | 10 |
| 13 | Card de marco para os stories | feat | 12 |

Os números da coluna `#` são os números dos tickets no GitHub (#1 a #13). O #1 (qualidade e CI) já foi entregue.

## Fluxos principais já entregues (para regressão do tester)

Nenhum ainda.

## Decisões tomadas

| Data | Decisão |
| --- | --- |
| 2026-11-09 | Nome do app: Ninho |
| 2026-11-09 | Pular a validação de mercado e ir direto para o MVP |
| 2026-11-09 | Criaturas próprias, inventadas para o Ninho (não animais reais) |
| 2026-11-09 | Arte provisória em SVG feita no código; ilustradora entra mais à frente |
| 2026-11-09 | Stack: TypeScript, React Native + Expo, Firebase (ver documento de produto) |
| 2026-11-09 | Publicação nas lojas decidida só ao fim do desenvolvimento |
| 2026-11-09 | Fluxo: ticket → branch a partir de `dev` → PR → revisor → merge em `dev` → tester → `master` |
| 2026-11-09 | Monorepo: app em `app/`, backend futuro em `functions/`, documentação em `docs/` |
| 2026-11-09 | Prettier cuida da formatação (aspas simples, vírgula final, 100 colunas); o ESLint só desliga as regras que conflitam com ele (`eslint-config-prettier`) |
| 2026-11-09 | Testes em pastas `__tests__` ao lado do código, com nome `*-test.ts(x)`, nunca dentro de `src/app/` |
| 2026-11-09 | CI no GitHub Actions com Node 24 |

## Perguntas em aberto

- Nomes das 3 espécies de criatura.
- Quem será a ilustradora e qual o orçamento.

## Histórico de versões

| Versão | Data | Conteúdo |
| --- | --- | --- |
| `v0.1.0` | 2026-11-09 | Base do projeto: Expo SDK 58 com o template de exemplo, lint, typecheck, Prettier, Jest e CI no GitHub Actions (#1) |

## Como rodar

```bash
cd app
npm install
npx expo start
```

Abra o app **Expo Go** no celular e leia o QR code, ou aperte `w` para abrir no navegador.
