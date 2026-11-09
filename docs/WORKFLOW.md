# Fluxo de desenvolvimento do Ninho

Este documento é a regra do projeto. Toda mudança no código segue este fluxo, sem exceção.
Se algo aqui estiver errado ou faltando, a correção também passa pelo fluxo (ticket `docs`, PR, revisão).

## 1. Papéis

| Papel | Quem | Responsabilidade | Nunca faz |
| --- | --- | --- | --- |
| Dono do produto | Lucas | Decide o que entra, prioriza, aprova mudanças de escopo | — |
| Coordenador | Claude (sessão principal) | Cria tickets com o dono, aciona os agentes, faz os merges, mantém o fluxo andando | Escrever código de feature |
| `dev` | Agente `.claude/agents/dev.md` | Implementa o ticket na branch dele, escreve testes, abre e corrige o PR | Fazer merge, aprovar o próprio PR, mexer em `dev` ou `master` direto |
| `revisor` | Agente `.claude/agents/revisor.md` | Revisa cada PR linha por linha, comenta, pede mudanças, aprova | Alterar código, fazer merge |
| `tester` | Agente `.claude/agents/tester.md` | Roda a bateria completa de testes em `dev` e promove `dev` para `master` | Alterar código de produto |

Como todos os agentes usam a mesma conta do GitHub, cada comentário começa com a assinatura do papel:
`**[dev]**`, `**[revisor]**`, `**[tester]**` ou `**[coordenador]**`.

## 2. Branches

| Branch | Para quê | Recebe código de | Regras |
| --- | --- | --- | --- |
| `master` | Versão estável, a que vai para as lojas | `dev` (PR de release) ou `hotfix/*` | Nunca recebe commit direto. Cada merge gera uma tag `vX.Y.Z` |
| `dev` | Integração do que já foi revisado | Branches de ticket (PR) | Nunca recebe commit direto |
| `feat/<nº>-<slug>` | Nova funcionalidade ou tela | Criada a partir de `dev` | Uma branch por ticket |
| `fix/<nº>-<slug>` | Correção de bug | Criada a partir de `dev` | Uma branch por ticket |
| `chore/<nº>-<slug>` | Configuração, ferramentas, dependências | Criada a partir de `dev` | Uma branch por ticket |
| `docs/<nº>-<slug>` | Só documentação | Criada a partir de `dev` | Uma branch por ticket |
| `release/vX.Y.Z` | Subir a versão antes de promover para `master` | Criada a partir de `dev` pelo tester | Só muda versão e histórico |
| `hotfix/<nº>-<slug>` | Bug grave em `master` | Criada a partir de `master` | Volta para `master` e para `dev` |

`<nº>` é o número do ticket no GitHub. `<slug>` é curto, minúsculo, com hífens, sem acento.
Exemplo: `feat/12-tela-onboarding`.

Um hook local (`.githooks/pre-push`) bloqueia `git push` direto em `master` e `dev`.
Ele é ativado com `git config core.hooksPath .githooks`.

## 3. O ciclo de um ticket

```
ticket criado ─► dev implementa ─► PR para dev ─► revisor ─┬─► mudanças pedidas ─► dev corrige ─┐
                                                           │                                     │
                                                           └◄────────────────────────────────────┘
                                                           └─► aprovado ─► merge em dev ─► tester
                                                                                             │
                                          tudo passou ◄──────────────────────────────────────┤
                                               │                                             │
                                  PR de release dev ─► master                     falhou ─► ticket de bug
                                  + tag vX.Y.Z + STATUS.md
```

### 3.1 Ticket (GitHub Issue)

- Todo trabalho começa com um ticket criado a partir de um modelo em `.github/ISSUE_TEMPLATE/`.
- O ticket tem: objetivo, critérios de aceite verificáveis, fora do escopo e notas técnicas.
- Labels obrigatórias: um `tipo:` e um `status:`.
- Um ticket deve caber em um PR pequeno. Se não couber, é quebrado em mais tickets.

### 3.2 Desenvolvimento (`dev`)

1. Atualiza `dev` local: `git checkout dev && git pull`.
2. Cria a branch do ticket a partir de `dev`.
3. Muda o label do ticket para `status: em desenvolvimento`.
4. Implementa só o que o ticket pede. Achou outra coisa para fazer? Anota no PR como sugestão de ticket.
5. Escreve ou atualiza testes para toda lógica nova.
6. Atualiza `docs/STATUS.md` descrevendo o estado do projeto **depois** do merge deste PR.
7. Roda a verificação local completa (seção 6) e só abre o PR com tudo verde.
8. Abre o PR para `dev` usando o modelo, com `Closes #<nº>`.
9. Muda o label do ticket para `status: em revisão`.

### 3.3 Revisão (`revisor`)

1. Lê o ticket e confere cada critério de aceite contra o código.
2. Lê o diff inteiro, arquivo por arquivo. Roda a verificação local completa na branch do PR.
3. Comenta no PR:
   - comentários em linha para problemas pontuais;
   - um comentário geral com o veredito, a lista de pendências e a checklist (seção 5).
4. Classifica cada pendência:
   - **[bloqueante]**: precisa ser corrigida antes do merge;
   - **[sugestão]**: melhoria opcional;
   - **[pergunta]**: precisa de resposta do `dev`.
5. Veredito:
   - pendência bloqueante: label `revisão: mudanças solicitadas`;
   - nenhuma: label `revisão: aprovado`.

O GitHub não deixa uma conta aprovar o próprio PR. Por isso o veredito oficial é o label, e não o botão "Approve".

### 3.4 Correções (`dev`)

- Responde cada comentário do revisor: o que foi feito, ou por que não foi.
- Novos commits na mesma branch. Nada de `push --force` depois que a revisão começou.
- Remove o label `revisão: mudanças solicitadas` e pede nova revisão.
- O ciclo se repete até o revisor aprovar.

### 3.5 Merge em `dev` (coordenador)

- Só com label `revisão: aprovado` e verificação verde.
- Sempre **squash merge**, com o título do PR como mensagem do commit.
- A branch do ticket é apagada depois do merge.
- O ticket fecha automaticamente e recebe o label `status: em teste`.

### 3.6 Testes e release (`tester`)

1. Atualiza `dev` e roda a **bateria completa** (seção 7) do zero, com instalação limpa.
2. Escreve o relatório de testes como comentário no ticket.
3. Se algo falhar: abre um ticket `tipo: bug` com passos para reproduzir, e nada vai para `master`.
4. Se tudo passar:
   - cria a branch `release/vX.Y.Z` a partir de `dev`, sobe a versão em `app/app.json` e `app/package.json`, registra a versão no histórico do `docs/STATUS.md` e faz o PR dela para `dev` (squash);
   - abre o PR de release `dev` → `master`, título `release: vX.Y.Z`, com o relatório e as mudanças;
   - faz o merge com **merge commit** (não squash), para `master` guardar o histórico;
   - cria a tag `vX.Y.Z` em `master` e a release no GitHub;
   - muda o ticket para `status: concluído`.

## 4. Padrões

### Commits ([Conventional Commits](https://www.conventionalcommits.org/pt-br/))

```
<tipo>(<escopo>): <descrição no imperativo, em português, minúscula>
```

Tipos: `feat`, `fix`, `chore`, `docs`, `test`, `refactor`, `style`, `perf`, `ci`, `release`.
Exemplos: `feat(onboarding): adiciona escolha da criatura`, `fix(filhote): corrige humor após meia-noite`.

### Versões ([SemVer](https://semver.org/lang/pt-BR/))

- Enquanto não houver lançamento nas lojas, a versão fica em `0.y.z`.
- Release com `feat` sobe o `y` (`0.3.0` → `0.4.0`). Release só com `fix` sobe o `z` (`0.4.0` → `0.4.1`).
- A versão de `app/app.json` e de `app/package.json` é atualizada no PR de release.

### Idioma

- Código, nomes de variáveis, funções e arquivos: inglês.
- Textos que o usuário vê no app: português do Brasil.
- Tickets, PRs, commits, comentários de revisão e documentação: português do Brasil.

### Código

- TypeScript em modo `strict`. Proibido `any` sem comentário justificando.
- Regras do jogo (fome, humor, sequência) ficam em funções puras, sem React, com testes.
- Telas em `app/src/app/` (Expo Router). Componentes, hooks e lógica fora de `src/app/`.
- Antes de usar qualquer API do Expo, consultar a documentação da versão instalada (ver `app/AGENTS.md`).
- Dependências novas: só com `npx expo install`, e justificadas no PR.

## 5. Checklist de revisão

O revisor marca cada item no comentário de veredito.

- [ ] Todos os critérios de aceite do ticket foram atendidos
- [ ] Nada fora do escopo do ticket entrou no PR
- [ ] Lint, typecheck e testes passam na branch do PR
- [ ] Lógica nova tem testes, incluindo casos de borda
- [ ] Sem `any`, `console.log`, código comentado ou TODO sem ticket
- [ ] Nomes claros e código no padrão do resto do projeto
- [ ] Textos do app em português, sem erros de ortografia
- [ ] Funciona em telas pequenas e grandes, no tema claro e escuro
- [ ] Acessibilidade: botões com `accessibilityLabel`, contraste legível, toques de pelo menos 44 pt
- [ ] Sem segredos ou chaves no código
- [ ] Dependências novas justificadas e instaladas com `npx expo install`
- [ ] `docs/STATUS.md` atualizado
- [ ] Commits e título do PR no padrão

## 6. Verificação local (antes de abrir ou aprovar um PR)

Rodar dentro de `app/`:

```bash
npm run lint          # ESLint do Expo (eslint-config-expo + eslint-config-prettier)
npm run typecheck     # tsc --noEmit
npm run format:check  # Prettier; para corrigir, npm run format
npm test              # Jest (jest-expo) com React Native Testing Library
```

O GitHub Actions (`.github/workflows/ci.yml`) roda esses mesmos quatro comandos em todo PR para `dev` e `master`.
Um PR só vai para merge com o CI verde.

Testes ficam ao lado do código, em pastas `__tests__`, com nome terminando em `-test.ts` ou `-test.tsx`.
Nunca dentro de `src/app/`, porque todo arquivo ali vira uma rota.

## 7. Bateria completa do tester

Rodar dentro de `app/`, a partir de `dev` atualizada:

1. Instalação limpa: `npm ci`
2. Diagnóstico do Expo: `npx expo-doctor`
3. Lint: `npm run lint`
4. Typecheck: `npm run typecheck`
5. Formatação: `npm run format:check`
6. Testes com cobertura: `npm test -- --coverage`
7. Build de exportação: `npx expo export --platform web` (garante que o app compila)
8. Teste manual guiado pelo navegador: subir `npx expo start --web` e percorrer os fluxos dos critérios de aceite de cada ticket incluído
9. Regressão: percorrer os fluxos principais já entregues, listados em `docs/STATUS.md`

O relatório lista cada etapa com resultado (passou ou falhou), a cobertura de testes e qualquer observação.

## 8. Hotfix

Só para bug grave já em `master`:

1. Ticket `tipo: bug` com label `prioridade: crítica`.
2. Branch `hotfix/<nº>-<slug>` a partir de `master`.
3. PR para `master`, revisão normal, bateria completa do tester.
4. Merge em `master`, tag de versão patch, e em seguida merge de `master` em `dev`.

## 9. Labels

| Label | Uso |
| --- | --- |
| `tipo: feature`, `tipo: bug`, `tipo: chore`, `tipo: docs` | Natureza do ticket |
| `status: a fazer` | Ticket criado, ninguém começou |
| `status: em desenvolvimento` | `dev` trabalhando |
| `status: em revisão` | PR aberto, aguardando o revisor |
| `status: em teste` | Merge em `dev` feito, aguardando o tester |
| `status: concluído` | Está em `master` |
| `revisão: mudanças solicitadas`, `revisão: aprovado` | Veredito do revisor (no PR) |
| `prioridade: crítica`, `prioridade: alta`, `prioridade: normal` | Ordem de execução |
