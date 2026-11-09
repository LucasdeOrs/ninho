# Ninho

App para casais criarem e cuidarem juntos de uma criatura virtual, cada um do seu celular. Gratuito, com assinatura do casal e itens avulsos.

## Leia primeiro, sempre

1. `docs/STATUS.md`: onde o projeto está, o que vem a seguir, decisões tomadas.
2. `docs/WORKFLOW.md`: o fluxo obrigatório (tickets, branches, revisão, testes, release).
3. `app/AGENTS.md`: regras do Expo (consultar a documentação da versão instalada, nunca a memória).

Documento de produto completo: https://claude.ai/artifact/PY68BZ5HuuL5XSAfD7QTQx

## Estrutura

```
app/        App React Native + Expo (TypeScript, Expo Router). Telas em app/src/app/
docs/       STATUS.md e WORKFLOW.md
.claude/    Agentes dev, revisor e tester
.github/    Modelos de ticket e PR
.githooks/  Hook que bloqueia push direto em master e dev
```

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
