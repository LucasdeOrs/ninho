# Status do projeto Ninho

> Fonte da verdade sobre onde o projeto está. Atualizado em todo PR (pelo `dev`) e em toda release (pelo `tester`).
> Numa conversa nova, leia este arquivo e o `docs/WORKFLOW.md` antes de qualquer coisa.

**Última atualização:** 2026-11-10, release `v0.4.0` (ticket #4, regras do jogo)
**Fase atual:** Fase 2, MVP (a validação de mercado foi pulada por decisão do dono)
**Versão em `master`:** `v0.4.0`

## O que já existe

- Documento de produto (visão, personas, mecânicas, monetização, MVP, arquitetura, ferramentas): [Ninho, Escopo do Produto](https://claude.ai/artifact/PY68BZ5HuuL5XSAfD7QTQx)
- Projeto Expo (SDK 58, TypeScript, Expo Router) em `app/`, sem nada do template de exemplo: nome "Ninho", `slug` e `scheme` `ninho`
- Navegação em pilha (Stack do Expo Router), sem abas, com uma tela inicial provisória "Ninho"
- Tema visual em `app/src/constants/theme.ts`: paleta pastel quente (rosa-pêssego principal, lilás de apoio, verde-menta para estados positivos), fundo creme no claro e roxo quente no escuro, todos os pares de texto com contraste AA conferido em teste
- Fonte Nunito (regular, semibold, bold, extrabold) via `@expo-google-fonts/nunito`, com a splash segurando até carregar
- Fundo da splash (claro e escuro, vale a partir do próximo build nativo) e da primeira pintura na web no tema do aparelho, sem "flash claro" no tema escuro
- Componentes base `AppText`, `Button` e `Card`, com rótulo de acessibilidade e área de toque de 44 pt
- Criaturas próprias em SVG (`react-native-svg`): componente `<Creature species color mood size />` com 3 espécies de silhuetas diferentes (Pufe, Pingo e Dengo; no código `puff`, `sprout`, `horn`), 6 cores pastel cada e expressões para os 6 humores (feliz, tranquilo, triste, com fome, com sono, sujinho). Respiração e piscada sutis com Reanimated, desligadas quando o aparelho pede para reduzir movimento. Nomes em português em `app/src/constants/creature-labels.ts`
- Regras do jogo em `app/src/game/` (TypeScript puro, sem React nem Expo, pronto para as Cloud Functions): 4 necessidades de 0 a 100 que caem com o tempo (calculado por timestamps, funciona com o app fechado), 4 cuidados com limite contra repetição, sono que recupera energia ao longo de horas (e cochilo sozinho de até 3 h quando a energia acaba pela queda natural), humor derivado das necessidades com bônus do casal, sequência de dias do casal no fuso de Brasília. O filhote nunca morre: o pior estado é "triste". Todos os números em `app/src/game/config.ts`; cobertura de testes de 100% exigida nessa pasta; simulação de 3 dias em `app/src/game/__tests__/__snapshots__/simulation-test.ts.snap`
- Galeria de criaturas só para desenvolvimento em `/dev/creatures` (botão "Galeria de criaturas (dev)" na tela inicial, ou `http://localhost:8081/dev/creatures` na web); some no app publicado (`__DEV__`)
- Fluxo de trabalho, modelos de ticket e PR, e os agentes `dev`, `revisor` e `tester`
- Verificação de qualidade em `app/`: `npm run lint` (ESLint do Expo), `npm run typecheck` (`tsc --noEmit`), `npm test` (Jest com `jest-expo` e React Native Testing Library), `npm run format` e `npm run format:check` (Prettier)
- CI no GitHub Actions (`.github/workflows/ci.yml`) rodando lint, typecheck, format:check e testes em todo PR para `dev` e `master`
- `package-lock.json` versionado; o tester usa `npm ci`

## Em andamento

Nenhum ticket em andamento.

## Próximos passos (backlog do MVP, em ordem)

| # | Ticket | Tipo | Depende de |
| --- | --- | --- | --- |
| 5 | Onboarding local: nomes do casal, escolher criatura, cor e nome do filhote | feat | 3, 4 |
| 6 | Tela do filhote com os 4 cuidados, humor e histórico de quem cuidou (dados locais) | feat | 5 |
| 7 | Configurar Firebase (precisa da conta Google do dono) | chore | 6 |
| 8 | Login com Google, Apple e e-mail | feat | 7 |
| 9 | Convite do parceiro por link | feat | 8 |
| 10 | Sincronização em tempo real entre os dois celulares | feat | 9 |
| 11 | Notificações ("Ana cuidou do Bolinha") | feat | 10 |
| 12 | Evolução em 3 fases | feat | 10 |
| 13 | Card de marco para os stories | feat | 12 |

Os números da coluna `#` são os números dos tickets no GitHub (#1 a #13). Já foram entregues o #1 (qualidade e CI), o #2 (tema visual), o #3 (criaturas em SVG) e o #4 (regras do jogo).

## Fluxos principais já entregues (para regressão do tester)

1. Abrir o app (web em 375 px e celular): splash até a fonte carregar, depois a tela inicial "Ninho" com a fonte Nunito.
2. Tema claro e escuro: a tela segue o tema do aparelho, sem flash de cor clara no escuro e sem rolagem horizontal.
3. Galeria de criaturas (só em desenvolvimento): as 3 espécies em todos os humores e cores, em 64 e 96 px, com respiração e piscada; os botões de cor trocam todas as criaturas.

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
| 2026-11-09 | Identidade visual: fofa e acolhedora sem infantilizar, pastéis quentes, fonte Nunito; tema escuro roxo quente, nunca preto puro |
| 2026-11-09 | Todo texto com contraste WCAG AA (4.5:1); toques com pelo menos 44 pt |
| 2026-11-09 | `app/LICENSE` (MIT do template) removido: o projeto é privado e proprietário |
| 2026-11-09 | Na web, o app só renderiza depois da hidratação (`useHydrated`), e o fundo da página vem do CSS por `prefers-color-scheme` |
| 2026-11-09 | Criaturas: estilo chibi (olhos grandes, bochechas coradas, contorno arredondado), 3 silhuetas bem diferentes, cores pastel do tema; identificadores em inglês e nomes visíveis só em `creature-labels.ts` |
| 2026-11-09 | Nomes das espécies (escolha do dono): Pufe (`puff`), Pingo (`sprout`) e Dengo (`horn`) |
| 2026-11-09 | Contraste das criaturas: o que fica sobre o fundo (contorno, "zzz") muda com o tema e tem pelo menos 3:1 contra fundo e cartão; o que fica sobre o corpo (rosto, lágrima, baba, sujeira) tem pelo menos 3:1 contra todas as cores de corpo. Conferido em teste |
| 2026-11-09 | Telas de desenvolvimento ficam em `src/app/dev/` e são protegidas com `Stack.Protected guard={__DEV__}` |
| 2026-11-09 | Regras do jogo: o casal em que cada um cuida 2 vezes por dia mantém o filhote feliz; só um cuidando deixa com fome, mas não triste; um dia sem ninguém deixa triste e zera a sequência, e uma rodada de cuidados (alimentar, banho, brincar), mesmo de uma pessoa só, tira do triste na hora (socorro: necessidade abaixo de 25 vai a pelo menos 50). Números e limiares em `app/src/game/config.ts` |
| 2026-11-09 | Dia do jogo: dia civil de Brasília calculado como UTC−3 fixo (sem horário de verão desde 2019), sem depender do fuso do aparelho e sem biblioteca de datas |
| 2026-11-09 | Sequência do casal: os dois cuidaram soma 1, só um mantém, ninguém zera |
| 2026-11-09 | Decisões do dono sobre o jogo: bônus do casal transforma "triste" em "tranquilo" (sem esconder fome, sono ou sujeira); cochilo sozinho mantido; pôr para dormir quem já dorme conta como cuidado; limite contra repetição vale para o casal junto; diversão baixa continua mostrando "triste" até a arte final |
| 2026-11-09 | Brincar nunca leva a energia abaixo de 5 nem provoca cochilo; repetição que rende 0% não gasta energia nem acorda o filhote |
| 2026-11-09 | Cuidados fora de ordem ou mais de 5 min no futuro são rejeitados; ler o estado com relógio atrasado mostra o último estado salvo, sem voltar no tempo |

## Perguntas em aberto

- Quem será a ilustradora e qual o orçamento.

## Histórico de versões

| Versão | Data | Conteúdo |
| --- | --- | --- |
| `v0.1.0` | 2026-11-09 | Base do projeto: Expo SDK 58 com o template de exemplo, lint, typecheck, Prettier, Jest e CI no GitHub Actions (#1) |
| `v0.2.0` | 2026-11-09 | Template removido; tema visual do Ninho (paleta pastel clara e escura, fonte Nunito), navegação em pilha, componentes base (texto, botão, cartão) e tela inicial provisória (#2) |
| `v0.3.0` | 2026-11-09 | Criaturas próprias em SVG (Pufe, Pingo e Dengo), 6 cores, 6 humores, respiração e piscada (respeitando "reduzir movimento") e galeria de desenvolvimento (#3) |
| `v0.4.0` | 2026-11-10 | Regras do jogo em TypeScript puro (`app/src/game/`): 4 necessidades que caem com o tempo, 4 cuidados com limite contra repetição, sono e cochilo, humor com bônus do casal e sequência de dias no fuso de Brasília; cobertura de testes de 100% nessa pasta (#4) |

## Como rodar

```bash
cd app
npm install
npx expo start
```

Abra o app **Expo Go** no celular e leia o QR code, ou aperte `w` para abrir no navegador.
