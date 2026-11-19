# Status do projeto Ninho

> Fonte da verdade sobre onde o projeto está. Atualizado em todo PR (pelo `dev`) e em toda release (pelo `tester`).
> Numa conversa nova, leia este arquivo e o `docs/WORKFLOW.md` antes de qualquer coisa.

**Última atualização:** 2026-11-19, ticket #45 (a casinha na tela principal e os corações dos cuidados)
**Fase atual:** Fase 2, MVP (a validação de mercado foi pulada por decisão do dono)
**Versão em `master`:** `v0.6.0`

## O que já existe

O que o código faz hoje. A tela principal é a casinha do casal: a sala com os móveis e o filhote morando nela, o saldo de corações e os corações ganhos a cada cuidado (#43, #44 e #45). Ainda não dá para comprar nem trocar móveis (#46): a sala mostra os móveis iniciais.

- Documento de produto (visão, personas, mecânicas, monetização, MVP, arquitetura, ferramentas): [Ninho, Escopo do Produto](https://claude.ai/artifact/PY68BZ5HuuL5XSAfD7QTQx)
- Projeto Expo (SDK 58, TypeScript, Expo Router) em `app/`, sem nada do template de exemplo: nome "Ninho", `slug` e `scheme` `ninho`
- Navegação em pilha (Stack do Expo Router), sem abas. Quem ainda não criou o filhote só vê o onboarding (`/onboarding`); quem já criou cai direto na tela principal, a casinha (`/`). A troca é feita com `Stack.Protected` em `app/src/app/_layout.tsx`
- Tema visual em `app/src/constants/theme.ts`: paleta pastel quente (rosa-pêssego principal, lilás de apoio, verde-menta para estados positivos), fundo creme no claro e roxo quente no escuro, todos os pares de texto com contraste AA conferido em teste
- Fonte Nunito (regular, semibold, bold, extrabold) via `@expo-google-fonts/nunito`, com a splash segurando até carregar
- Fundo da splash (claro e escuro, vale a partir do próximo build nativo) e da primeira pintura na web no tema do aparelho, sem "flash claro" no tema escuro
- Componentes base `AppText`, `Button`, `Card`, `TextField` (campo de texto com rótulo e mensagem de erro), `ChoiceGroup` (escolha única, anunciada como grupo de rádio no celular e na web) `Screen` (moldura das telas: área segura, rolagem e largura máxima), `HeaderBackButton` (botão voltar do cabeçalho, anunciado como "Voltar") e `NeedBar` (barra de necessidade anunciada como barra de progresso, com nome e valor, também na web), com rótulo de acessibilidade e área de toque de 44 pt
- Onboarding local em 3 telas: boas-vindas com a proposta do app (a casinha do casal com o filhote morando nela, os corações dos cuidados e o bônus de quando os dois cuidam), nomes do casal e criação do filhote (espécie, cor e nome, com prévia ao vivo). Os nomes são aparados, obrigatórios e têm no máximo 20 caracteres (`NAME_MAX_LENGTH`), com mensagens em português
- O ninho (casal, filhote, estado do jogo, histórico de cuidados e casinha) fica salvo no aparelho com AsyncStorage, atrás da camada `app/src/nest/` (as telas só usam `useNest`). Formato salvo na versão 3 (`NEST_VERSION`); ninhos antigos são migrados na leitura sem perder o filhote: na versão 1 (criado na v0.5.0) o estado do jogo nasce do `bornAt` e o histórico começa vazio; nas versões 1 e 2 (v0.6.0) a casa nasce nova (`createHouse`: 0 corações e os móveis iniciais), mantendo o estado do jogo e o histórico da versão 2. Dado salvo corrompido ou em formato desconhecido (inclusive uma casa inválida na versão 3) não trava o app: volta para o onboarding
- Tela principal, a casinha (`/`): no topo, a sala (`HouseScene`) com os móveis colocados e o filhote dentro dela, no tapete, com a expressão do humor atual e o pulinho de reação; embaixo o nome do filhote, uma frase ("Bolinha está com fome", "Bolinha está dormindo"), "Casinha de Ana e Lucas" e o saldo de corações ("12 corações", com um coraçãozinho de enfeite, escondido do leitor de tela); depois as 4 barras de necessidade (fome, limpeza, diversão, energia; valor arredondado para baixo e "baixa" escrito quando `isNeedCritical`, hoje abaixo de 25), os 4 botões de cuidado (alimentar, dar banho, brincar, pôr para dormir) com retorno em português, os corações que o cuidado rendeu e um pulinho do filhote, a sequência do casal ("3 dias seguidos", "Vocês dois cuidaram hoje.") e o histórico de hoje (hora, quem e o quê, do mais recente ao mais antigo). Tudo vem das regras de `app/src/game/` (pela camada `nest`), sem número de jogo na tela
- Humor e barras recalculados com o relógio: a cada 30 s com a tela aberta e quando o app volta do segundo plano (`useNow`)
- Retorno dos cuidados: cuidado repetido que rendeu menos ou nada (limite contra repetição), pôr para dormir sem sono, cuidado recusado pelas regras (relógio do aparelho atrasado) e falha ao salvar têm mensagem própria em português, sem travar a tela. A mensagem é anunciada pelo leitor de tela (`aria-live` na web e no Android, `announceForAccessibility` no iOS)
- Criar, apagar e cuidar do ninho passam por uma fila só no provider: toques rápidos são aplicados um depois do outro, na ordem, e um "Recomeçar o onboarding" não é desfeito por um cuidado que ainda estava salvando. `care` nunca rejeita: até um erro inesperado vira mensagem na tela
- Corações dos cuidados: cada cuidado aceito soma os corações das regras da casinha (`rewardCare`), salvos junto com o cuidado numa gravação só, na mesma fila do provider (toques rápidos não perdem corações). O retorno diz quanto rendeu ("Ana alimentou Bolinha. +5 corações."), avisa o bônus do casal ("Vocês dois cuidaram hoje: +10 corações.") e o teto diário ("Com isso, vocês chegaram ao máximo de corações dos cuidados de hoje." ou "Os cuidados de hoje já renderam o máximo de corações. Amanhã tem mais."); um cuidado que não rende corações (repetição que rendeu 0%, pôr para dormir sem sono) não promete nenhum. Textos em `care-labels.ts` (`heartsText`, `heartsFeedback`)
- O retorno do cuidado tem 3 tons: verde quando o cuidado mudou o filhote (e só então ele pula), neutro quando foi aceito mas não mudou nada (repetição que rendeu 0%, pôr para dormir sem sono) e com borda quando não foi registrado. A mesma mensagem repetida é montada de novo para o leitor de tela anunciar outra vez
- O histórico guarda os 100 cuidados mais recentes (`HISTORY_LIMIT`); a tela mostra só os do dia de hoje em Brasília, com a hora de Brasília
- O pulinho de reação ao cuidado segue a regra das outras animações: desligado quando o aparelho pede para reduzir movimento
- Criaturas próprias em SVG (`react-native-svg`): componente `<Creature species color mood size />` com 3 espécies de silhuetas diferentes (Pufe, Pingo e Dengo; no código `puff`, `sprout`, `horn`), 6 cores pastel cada e expressões para os 6 humores (feliz, tranquilo, triste, com fome, com sono, sujinho). Respiração e piscada sutis com Reanimated, desligadas quando o aparelho pede para reduzir movimento. Nomes em português em `app/src/constants/creature-labels.ts`
- Regras do jogo em `app/src/game/` (TypeScript puro, sem React nem Expo, pronto para as Cloud Functions): 4 necessidades de 0 a 100 que caem com o tempo (calculado por timestamps, funciona com o app fechado), 4 cuidados com limite contra repetição, sono que recupera energia ao longo de horas (e cochilo sozinho de até 3 h quando a energia acaba pela queda natural), humor derivado das necessidades com bônus do casal, sequência de dias do casal no fuso de Brasília. O filhote nunca morre: o pior estado é "triste". `isNeedCritical` diz se uma necessidade é crítica (usada pelo humor, pelo socorro e pela "baixa" da tela), `careYield` diz quanto um cuidado renderia pelo limite contra repetição e `formatGameTime` dá a hora de Brasília. Todos os números em `app/src/game/config.ts`; cobertura de testes de 100% exigida nessa pasta; simulação de 3 dias em `app/src/game/__tests__/__snapshots__/simulation-test.ts.snap`
- Regras da casinha em `app/src/game/house.ts` (mesmas regras da pasta, exportadas por `src/game/index.ts`), salvas no ninho (`Nest.house`); os corações já aparecem na tela principal, a compra e a troca de móveis ainda não têm tela (#46): a sala tem 6 lugares (`HOUSE_SLOTS`: sofá, tapete, planta, luminária, quadro e janela), cada um com 3 opções de móvel (`FURNITURE_IDS`, 18 no total): a inicial, de graça e já colocada, e duas à venda. `createHouse` dá a casa nova (0 corações e os 6 móveis iniciais); `rewardCare` soma os corações de um cuidado aceito (alimentar, dar banho e brincar rendem pelo limite contra repetição: `HEARTS_PER_CARE` × `careYield`, arredondado para baixo, mesmo com a necessidade já cheia; pôr para dormir só rende `HEARTS_PER_CARE` quando o filhote passa a dormir), até o teto diário de corações dos cuidados (`DAILY_CARE_HEARTS_MAX`, contado em `careHeartsToday` e avisado em `dailyCapReached`), e o bônus do casal (`COUPLE_DAY_BONUS_HEARTS`, uma vez por dia de Brasília, guardado em `coupleBonusDay`); `buyFurniture` e `placeFurniture` compram e colocam móveis e recusam com motivo tipado (`unknown-furniture`, `already-owned`, `not-enough-hearts`, `wrong-slot`, `not-owned`), sem lançar erro e sem mudar nada. Um móvel comprado nunca some. Catálogo (lugar e preço de cada móvel), móveis iniciais e todos os números em `app/src/game/config.ts`
- Sala da casinha em SVG (`react-native-svg`), em `app/src/components/house/`: componente `<HouseScene placed size? />` que desenha a sala vista de frente, como uma casinha de bonecas (telhado, parede, rodapé, piso de tábuas e os 6 lugares com o móvel colocado em cada um), e aceita o filhote como `children`, num quadrado no tapete, na frente do sofá (`petSizeForScene(size)` dá o lado em pontos). A sala é uma imagem só para o leitor de tela, com a descrição em português do móvel de cada lugar ("Sala da casinha com sofá simples, tapete redondo, cacto, luminária simples, quadro de rabisco e janela simples"); o filhote fica fora dela e continua sendo anunciado sozinho. Um móvel que não é daquele lugar (dado estragado) é desenhado como o móvel inicial do lugar. No tema claro a sala é de dia; no escuro, de noitinha (parede e piso mais escuros e céu de noite na janela). Dentro da sala o filhote é desenhado com `backdrop="room"`: contorno e "zzz" escuros nos dois temas (`CREATURE_ROOM_INK`), porque a sala é clara por dentro
- Os 18 móveis desenhados (`furniture-art.tsx`), cada um já na posição do seu lugar, com silhuetas diferentes entre as opções de um mesmo lugar, e `<FurniturePreview id size? />`, o móvel sozinho sobre um quadrado da cor da parede, para listas e para a loja do #46. Nomes em português dos lugares e dos móveis em `app/src/constants/house-labels.ts`; cores da sala e dos móveis em `app/src/constants/house.ts`
- Galeria da casinha só para desenvolvimento em `/dev/house` (botão "Galeria da casinha (dev)" na tela de boas-vindas e na tela principal, ou `http://localhost:8081/dev/house` na web): a sala com um filhote de exemplo, a escolha do móvel de cada lugar (qualquer combinação), atalhos para pôr os móveis iniciais, os de 30 ou os de 60 em todos os lugares, e cada móvel sozinho; some no app publicado (`__DEV__`)
- Galeria de criaturas só para desenvolvimento em `/dev/creatures` (botão "Galeria de criaturas (dev)" na tela de boas-vindas e na tela principal, ou `http://localhost:8081/dev/creatures` na web); some no app publicado (`__DEV__`)
- Botão "Recomeçar o onboarding (dev)" na tela principal, só em desenvolvimento: apaga o ninho salvo para refazer o onboarding
- Alternância "Quem está cuidando (dev)" na tela principal, só em desenvolvimento: escolhe se o cuidado é de quem usa o aparelho ou do par, para simular o casal num aparelho só. No app publicado, todo cuidado é de quem usa o aparelho
- Fluxo de trabalho, modelos de ticket e PR, e os agentes `dev`, `revisor` e `tester`
- Verificação de qualidade em `app/`: `npm run lint` (ESLint do Expo), `npm run typecheck` (`tsc --noEmit`), `npm test` (Jest com `jest-expo` e React Native Testing Library), `npm run format` e `npm run format:check` (Prettier)
- CI no GitHub Actions (`.github/workflows/ci.yml`) rodando lint, typecheck, format:check e testes em todo PR para `dev` e `master`
- `package-lock.json` versionado; o tester usa `npm ci`

## Em andamento

Nenhum ticket em andamento.

## Próximos passos (backlog do MVP, em ordem)

Desde 2026-11-18 o app é a casinha do casal, com um filhote morando nela (ver "Decisões tomadas"). Por isso a casinha vem
primeiro, ainda local no aparelho, e depois o Firebase.

| # | Ticket | Tipo | Depende de |
| --- | --- | --- | --- |
| 46 | Decorar a sala com os corações | feat | 45 |
| 7 | Configurar Firebase (precisa da conta Google do dono) | chore | 6 |
| 8 | Login com Google, Apple e e-mail | feat | 7 |
| 9 | Convite do parceiro por link | feat | 8 |
| 10 | Sincronização em tempo real entre os dois celulares | feat | 9 |
| 11 | Notificações ("Ana cuidou do Bolinha") | feat | 10 |
| 13 | Card de marco da casinha para os stories | feat | 10 |

Os números da coluna `#` são os números dos tickets no GitHub. Já foram entregues o #1 (qualidade e CI), o #2 (tema visual), o #3 (criaturas em SVG), o #4 (regras do jogo), o #5 (onboarding local), o #6 (tela do filhote), o #43 (regras da casinha), o #44 (sala da casinha e móveis em SVG) e o #45 (a casinha na tela principal e os corações dos cuidados). O #13 dependia do #12, que saiu do MVP; agora depende do #10, como o #12 dependia.

## Depois do MVP

- #12 Evolução do filhote em 3 fases (saiu do MVP em 2026-11-18)
- Novos cômodos: as datas e os marcos do casal liberam cômodos além da sala (sem ticket ainda)
- Quadros de memória: fotos das missões e dos marcos viram quadros na parede da casa (sem ticket ainda)

## Fluxos principais já entregues (para regressão do tester)

1. Abrir o app pela primeira vez (web em 375 px e celular): splash até a fonte carregar e o ninho salvo ser lido, depois a tela de boas-vindas "Ninho" com a fonte Nunito.
2. Tema claro e escuro: a tela segue o tema do aparelho, sem flash de cor clara no escuro e sem rolagem horizontal.
3. Onboarding: "Começar", informar os dois nomes, escolher espécie, cor e nome do filhote (a prévia muda a cada escolha) e "Criar filhote" leva à tela principal, a casinha, com 0 corações. Campos vazios, só com espaços ou com mais de 20 caracteres mostram mensagem em português e não avançam.
4. Reabrir o app (ou recarregar a página) depois de criar o filhote: vai direto para a tela principal, sem passar pelo onboarding.
5. Tela principal: a sala com os móveis iniciais e o filhote no tapete (no tema escuro, o filhote com contorno escuro, bem visível na sala), o saldo de corações, as 4 barras com o valor, os 4 cuidados com retorno em português e o pulinho do filhote; cada cuidado diz quantos corações rendeu ("+5 corações.") e o saldo sobe; repetir o mesmo cuidado em seguida avisa que rendeu menos (com menos corações) e depois que não fez diferença (sem prometer corações); a sequência e o histórico de hoje (hora, quem, o quê). Em desenvolvimento, a alternância "Quem está cuidando (dev)" faz o cuidado ser do par, e com os dois cuidando aparece "Vocês dois cuidaram hoje." e o retorno do cuidado traz "Vocês dois cuidaram hoje: +10 corações.". Recarregar a página mantém tudo, inclusive o saldo.
6. Ninho criado na v0.5.0 (versão 1 salva no aparelho): ao abrir, o mesmo filhote aparece na tela nova, sem passar pelo onboarding.
7. Ninho criado na v0.6.0 (versão 2 salva no aparelho): ao abrir, o mesmo filhote, as mesmas barras, a sequência e o histórico de hoje aparecem na casinha, com os móveis iniciais e 0 corações, sem passar pelo onboarding.
8. Galeria de criaturas (só em desenvolvimento): as 3 espécies em todos os humores e cores, em 64 e 96 px, com respiração e piscada; os botões de cor trocam todas as criaturas.
9. Galeria da casinha (só em desenvolvimento, `/dev/house`): a sala com o filhote de exemplo no tapete; escolher um móvel num lugar troca só aquele lugar; "Móveis iniciais", "Opções de 30" e "Opções de 60" trocam todos; os 18 móveis aparecem sozinhos com o nome; no tema escuro a sala fica de noitinha, sem perder os contornos.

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
| 2026-11-10 | Dados locais ficam atrás de uma camada própria (`app/src/nest/`): só `nest-storage.ts` conhece o AsyncStorage e as telas só usam `useNest`, para trocar pelo Firebase no #10 sem mexer nas telas |
| 2026-11-10 | O ninho salvo tem número de versão (`NEST_VERSION`); o que não for um ninho válido da versão atual é tratado como "sem ninho" e o app mostra o onboarding |
| 2026-11-10 | Nada é salvo no aparelho antes de o filhote ser criado: os nomes do casal ficam só na memória entre as telas do onboarding |
| 2026-11-10 | Opção escolhida (espécie, cor) usa `role="radio"` e `aria-checked`, que chegam ao HTML na web; `accessibilityState` não chega. Conferido em teste que renderiza com o React Native Web |
| 2026-11-10 | O botão voltar do cabeçalho é próprio (`HeaderBackButton` em `headerLeft`): o padrão do Expo Router é anunciado em inglês na web ("..., back" ou "Go back") e as opções da pilha não deixam trocar esse rótulo |
| 2026-11-10 | Mensagens de erro usam a cor `primaryText` (já com contraste AA), sem criar uma cor de erro no tema; o erro nunca depende só de cor (vem escrito e a borda engrossa) |
| 2026-11-10 | O ninho salvo passa para a versão 2, com o estado do jogo (`PetState` de `src/game/`) e o histórico de cuidados. Um ninho da versão 1 é migrado na leitura, sem perder o filhote |
| 2026-11-10 | Quem cuidou é guardado pelo papel (`me` ou `partner`), não pelo nome: o nome é resolvido na hora de mostrar (o casal pode ter nomes iguais). Com as contas do Firebase (#8 a #10), o papel deve virar o identificador de cada um |
| 2026-11-10 | O histórico usa o dia e a hora de Brasília (`toGameDay`, `formatGameTime`), iguais para os dois do casal, sem depender do fuso do aparelho |
| 2026-11-10 | O cuidado que rende 0% por repetição continua contando como cuidado do dia (regra do #4): entra no histórico e na sequência, e a mensagem explica que desta vez não fez diferença |
| 2026-11-10 | A barra de necessidade usa `accentText` (normal) e `primaryText` (baixa) sobre `surfaceMuted`, com pelo menos 3:1 contra a trilha e o cartão nos dois temas (conferido em teste); o valor também vem escrito |
| 2026-11-18 | Novo conceito (decisão do dono): o Ninho deixa de ser só "um filhote para cuidar" e passa a ser a casinha do casal, com um filhote morando nela. O casal monta e cuida junto da casa, cada um do seu celular; cuidar do filhote rende corações, com bônus quando os dois cuidam no mesmo dia, e com os corações o casal decora a casa. Motivo: diferenciar do Pengu, que já oferece bichinho virtual a dois em português na App Store (mais de 218 mil avaliações e muita reclamação de cobrança). O nome continua "Ninho". Detalhes no documento de produto |
| 2026-11-18 | O código existente é adaptado, não refeito: o filhote, as regras de `app/src/game/`, a camada `app/src/nest/`, o tema e os componentes continuam valendo; a casinha entra por cima deles (#43 a #46) |
| 2026-11-18 | Backlog do MVP reordenado: primeiro a casinha (#43 regras, #44 arte em SVG, #45 casinha na tela principal, #46 decorar a sala), depois #7 a #11 e #13. A evolução do filhote (#12) sai do MVP e vai para "Depois do MVP", junto com novos cômodos e quadros de memória |
| 2026-11-18 | Regras da casinha (#43) em `app/src/game/house.ts`, no mesmo padrão das regras do filhote: TypeScript puro, sem relógio escondido, estado imutável e números em `config.ts`. Os casos esperados (faltam corações, móvel que o casal não tem, móvel de outro lugar, móvel que não existe) voltam como `{ ok: false, reason }`, sem lançar erro, para a tela explicar em português |
| 2026-11-18 | Os corações de um cuidado saem do estado do filhote **de antes** do cuidado: `rewardCare(casa, filhoteAntes, cuidado)` é chamada só para um cuidado que `applyCare` aceitou. Comprar não coloca o móvel na sala: são duas regras (`buyFurniture` e `placeFurniture`) |
| 2026-11-18 | Bônus do casal da casinha: pago no cuidado que faz os dois terem cuidado no mesmo dia de Brasília, no máximo uma vez por dia (`coupleBonusDay`), mesmo que esse cuidado renda 0 corações pela repetição. Se a casa passar a existir depois que os dois já cuidaram no dia (por exemplo, ninho antigo ganhando a casa no #45), o próximo cuidado desse dia paga o bônus |
| 2026-11-18 | Corações dos cuidados (decisão provisória do coordenador no #43, para o dono validar junto com os números): alimentar, dar banho e brincar rendem pelo limite contra repetição; pôr para dormir só rende quando o filhote passa a dormir; tudo limitado pelo teto diário. Na prática: alimentar, dar banho e brincar rendem `HEARTS_PER_CARE` × `careYield`, arredondado para baixo, mesmo com a necessidade já cheia; pôr para dormir rende `HEARTS_PER_CARE` só quando o filhote estava acordado e passa a dormir, e 0 quando ele já dormia (inclusive no cochilo sozinho) ou está com a energia cheia; o teto diário é o `DAILY_CARE_HEARTS_MAX` (decisão seguinte). Motivo: o sono não tem limite contra repetição, e cada toque em "pôr para dormir" renderia corações sem fim. O bônus do casal não muda |
| 2026-11-18 | Teto diário dos corações dos cuidados (decisão provisória do coordenador no #43, para o dono validar): no máximo `DAILY_CARE_HEARTS_MAX` = 60 por dia de Brasília, somando os dois do casal, contados em `careHeartsToday` na casa e recomeçando na virada do dia. O cuidado que passaria do teto rende só o que falta, os seguintes rendem 0 e `rewardCare` avisa com `dailyCapReached`, para a tela explicar; o cuidado continua valendo para o filhote. O bônus do casal fica fora do teto. Motivo: a conta de referência é uns 40 corações de cuidados por dia mais 10 de bônus; 60 deixa folga para um casal muito ativo e fecha qualquer jeito de juntar corações sem fim |
| 2026-11-18 | Sala da casinha (#44): vista de frente, como uma casinha de bonecas, numa área de 360 x 320 (`scene-layout.ts`). Cada móvel é desenhado já na posição do seu lugar, dentro de um retângulo fixo (`SLOT_BOUNDS`): a cena só empilha os desenhos, de trás para a frente (janela, quadro, luminária, sofá, tapete, planta), e a prévia de um móvel sozinho recorta o retângulo do lugar. Um lugar novo ou um móvel novo precisa caber no retângulo do seu lugar |
| 2026-11-18 | Cores da sala (#44): os móveis têm cores fixas (`FURNITURE_PALETTE`) e contorno fixo escuro (`HOUSE_INK.outline`), com pelo menos 3:1 contra parede, rodapé e piso nos dois temas. Parede, piso e céu da janela mudam com o tema (`HOUSE_THEME_INK`: de dia no claro, de noitinha no escuro), e o contorno de fora da casa (`frame`) tem pelo menos 3:1 contra o fundo e o cartão. Conferido em teste |
| 2026-11-18 | O filhote entra na sala como `children` do `<HouseScene />`, por cima do desenho e fora da imagem da sala para o leitor de tela: a sala é anunciada como uma imagem com os móveis, e o filhote, sozinho, como já era |
| 2026-11-19 | O ninho salvo passa para a versão 3, com a casinha (`Nest.house`, o `HouseState` de `src/game/`). Ninhos das versões 1 e 2 são migrados na leitura com `createHouse()`, sem perder o filhote, o estado do jogo e o histórico. Na versão 3, uma casa inválida (saldo que não é inteiro de 0 para cima, móvel desconhecido ou repetido, lugar sem móvel, com móvel de outro lugar ou que o casal não tem, dia que não é inteiro) torna o ninho inválido, como já acontece com o estado do jogo. Não se exige que os móveis iniciais estejam em `owned` nem se limita `careHeartsToday` ao teto, para um balanceamento futuro não invalidar ninhos salvos (#45) |
| 2026-11-19 | Os corações saem de `careForPet` (camada `nest`), que chama `rewardCare` com o filhote de antes do cuidado e devolve `hearts` (`care`, `coupleBonus`, `dailyCapReached`) junto com o ninho novo; o provider grava o cuidado e a casa numa gravação só, na mesma fila. A tela continua usando só `useNest` (#45) |
| 2026-11-19 | Filhote dentro da sala (#45): `<Creature backdrop="room" />` usa contorno e "zzz" escuros nos dois temas (`CREATURE_ROOM_INK`: `#3B2A3A` e `#3D2C66`), com pelo menos 3:1 contra parede, rodapé e piso dos dois temas e contra as cores dos sofás e tapetes, conferido em teste. Fora da sala (`backdrop="screen"`, padrão) nada muda |

## Perguntas em aberto

- Quem será a ilustradora e qual o orçamento.
- Onboarding (ticket #5, escolhas provisórias do dev para o dono confirmar): limite de 20 caracteres por nome; o casal pode ter dois nomes iguais; o texto usa "seu par" em vez de "parceiro"; os textos da tela de boas-vindas.
- Tela do filhote (ticket #6, escolhas provisórias do dev para o dono confirmar): a barra de fome se chama "Fome", mas 100% quer dizer satisfeito (talvez "Barriga cheia" leia melhor); todos os textos e mensagens de retorno dos cuidados; a ordem das seções (filhote, necessidades, cuidar, sequência, hoje); a hora do histórico em Brasília mesmo para quem está em outro fuso; um filhote da v0.5.0 criado há dias aparece triste na primeira abertura (as necessidades caíram desde o nascimento, como manda a regra); o pulinho como única reação ao cuidado.
- Casinha (ticket #43, números provisórios do ticket para o dono confirmar): 5 corações por cuidado (`HEARTS_PER_CARE`), bônus do casal de 10 por dia (`COUPLE_DAY_BONUS_HEARTS`) e as opções à venda por 30 e 60 corações (`FURNITURE_PRICE_LOW`, `FURNITURE_PRICE_HIGH`), o que dá uns 50 corações por dia para um casal ativo e 540 para comprar tudo. Também provisórios: os 18 identificadores dos móveis (sofá simples, de veludo e nuvem; tapete redondo, listrado e felpudo; cacto, samambaia e costela-de-adão; luminária simples, de papel e de lua; quadro rabisco, pôr do sol e estrelas; janela simples, com cortinas e com floreira).
- Casinha (ticket #43, decisões provisórias do coordenador para o dono validar junto com os números): alimentar, dar banho e brincar rendem pelo limite contra repetição (mesmo com a necessidade já cheia); pôr para dormir só rende quando o filhote passa a dormir; tudo limitado pelo teto diário, e os corações dos cuidados param em 60 por dia de Brasília (`DAILY_CARE_HEARTS_MAX`), com o bônus do casal fora do teto. O teto fecha o jeito de juntar corações alternando um cuidado que acorda o filhote com "pôr para dormir" (ver "Decisões tomadas").

- Sala da casinha (ticket #44, escolhas provisórias do dev para o dono confirmar): os nomes em português dos móveis em `house-labels.ts` (por exemplo "Sofá nuvem", "Quadro de rabisco", "Luminária de lua", "Janela com floreira"); a arte de cada móvel e as cores (sofá simples pêssego, de veludo azul, nuvem creme; tapete redondo amarelo, listrado, felpudo lilás); a sala "de noitinha" no tema escuro; o telhado com janelinha redonda. Arte provisória até a ilustradora.
- Casinha na tela principal (ticket #45, escolhas provisórias do dev para o dono confirmar): a ordem da tela (sala no topo com o filhote, nome, humor, "Casinha de Ana e Lucas" e o saldo; depois necessidades, cuidar, sequência e hoje); o filhote menor dentro da sala (uns 90 pt num celular de 375 pt, antes 176 pt sozinho); o saldo num selo com coraçãozinho ("12 corações", "1 coração"); os textos do retorno com corações ("+5 corações.", "Vocês dois cuidaram hoje: +10 corações.", "Com isso, vocês chegaram ao máximo de corações dos cuidados de hoje.", "Os cuidados de hoje já renderam o máximo de corações. Amanhã tem mais."), sempre na mesma mensagem do cuidado, depois dela; o bônus do casal aparece mesmo quando o cuidado em si rendeu 0 pela repetição; os novos textos da tela de boas-vindas ("A casinha de vocês dois, com um filhote morando nela. Cada um cuida dele pelo próprio celular." e "Cuidar do filhote rende corações para decorar a casinha. Quando os dois cuidam no mesmo dia, vem um bônus e o filhote fica mais feliz. E ele nunca vai embora."); o leitor de tela lê "+5" do jeito do aparelho (em geral "mais 5"); ninho da versão 3 com a casa estragada volta para o onboarding (a mesma regra do resto do ninho, em vez de consertar a casa).

## Histórico de versões

| Versão | Data | Conteúdo |
| --- | --- | --- |
| `v0.1.0` | 2026-11-09 | Base do projeto: Expo SDK 58 com o template de exemplo, lint, typecheck, Prettier, Jest e CI no GitHub Actions (#1) |
| `v0.2.0` | 2026-11-09 | Template removido; tema visual do Ninho (paleta pastel clara e escura, fonte Nunito), navegação em pilha, componentes base (texto, botão, cartão) e tela inicial provisória (#2) |
| `v0.3.0` | 2026-11-09 | Criaturas próprias em SVG (Pufe, Pingo e Dengo), 6 cores, 6 humores, respiração e piscada (respeitando "reduzir movimento") e galeria de desenvolvimento (#3) |
| `v0.4.0` | 2026-11-10 | Regras do jogo em TypeScript puro (`app/src/game/`): 4 necessidades que caem com o tempo, 4 cuidados com limite contra repetição, sono e cochilo, humor com bônus do casal e sequência de dias no fuso de Brasília; cobertura de testes de 100% nessa pasta (#4) |
| `v0.5.0` | 2026-11-10 | Onboarding local do casal: boas-vindas, nomes do casal com validação em português e criação do filhote (espécie, cor e nome, com prévia ao vivo); ninho salvo no aparelho com AsyncStorage atrás de `app/src/nest/`, tela provisória do filhote e novos componentes base (`TextField`, `ChoiceGroup`, `Screen`, `HeaderBackButton`) (#5) |
| `v0.6.0` | 2026-11-10 | Tela do filhote: humor atual, 4 barras de necessidade acessíveis (`NeedBar`), 4 cuidados com retorno em português (sucesso, neutro e problema) e pulinho do filhote, sequência do casal e histórico do dia na hora de Brasília; alternância "eu/par" só em desenvolvimento; ninho salvo na versão 2 com migração do ninho da v0.5.0 sem perder o filhote (#6) |

## Como rodar

```bash
cd app
npm install
npx expo start
```

Abra o app **Expo Go** no celular e leia o QR code, ou aperte `w` para abrir no navegador.
