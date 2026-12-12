# DNA API

Backend em [NestJS](https://nestjs.com/) da plataforma DNA (conteúdo esotérico:
human-design, numerologia, astrologia e geração de material por IA). Persistência
em **Firestore** (firebase-admin) e IA via **Google Gemini**. Deploy em container
no **Cloud Run**.

## Arquitetura

- **MVC simples:** `Controller → Service → Repository` (ver `.specs/global-strategy.md`).
- **Repositórios de pilar** herdam de `BaseFirestoreRepository<T>` (CRUD Firestore
  centralizado); os serviços de pilar herdam de `PillarService` (regra comum).
- **Auth:** **Firebase Auth**. O front entra pelo SDK web e manda o **ID token**; o
  `AuthGuard` o valida com o Admin SDK (`verifyIdToken`, checando revogação) e popula
  `request.auth`; `RoleGuard` reaproveita esse payload (roles vêm de uma **custom
  claim**); `OwnershipGuard` garante que um usuário só acesse os próprios dados
  (`:userId`). Todo acesso ao Firebase Auth passa pelo `FirebaseAuthAdapter`.
- **Redis (opcional):** cache de leituras caras (supply/dna-status/prompts) e
  rate-limit distribuído (throttler).
  **Sem `REDIS_URL` a API roda em modo degradado** (funciona, sem esses recursos).

## Setup

```bash
npm install
cp .env.example .env   # preencha os valores
npm run start:dev
```

### Redis local (opcional)

```bash
docker compose up -d redis      # sobe Redis em localhost:6379
# no .env: REDIS_URL=redis://localhost:6379
```

## Variáveis de ambiente

Veja `.env.example`. Destaques:

| Var | Obrigatória | Descrição |
|-----|-------------|-----------|
| `FIREBASE_SERVICE_ACCOUNT_JSON` | sim | Service account (JSON em base64). Serve ao Firestore **e** ao Firebase Auth |
| `GEMINI_API_KEY` | sim | Chave da API do Gemini |
| `GEMINI_MODEL` | não | Modelo do Gemini |
| `REDIS_URL` | não | Habilita cache e rate-limit distribuído |
| `ALLOWED_ORIGINS` | não | Origens permitidas no CORS (separar por vírgula). Produção: `https://app.matrizdna.com`, `https://app.matrizdna.com.br` e `https://dna-empresaria.vercel.app` (transição) |
| `PORT` | não (8080) | Porta HTTP |

## Autenticação (Firebase Auth)

Desde a spec 010 a API **não tem login, refresh nem logout próprios**: a sessão é do
Firebase. O front faz `signInWithEmailAndPassword` com o SDK web e envia
`Authorization: Bearer <ID token>`.

- **`request.auth`**: `{ id (uid), email, roles (custom claim), emailVerified, authTime }`.
- **E-mail confirmado é obrigatório.** Quem não confirmou recebe **403**
  `{ code: 'EMAIL_NOT_VERIFIED', message: 'Verifique seu e-mail para continuar.' }` em
  qualquer rota, exceto as marcadas com `@AllowUnverified()`: `GET /users/me/:id` e
  `DELETE /users/me`. A regra mora no próprio `AuthGuard` (nenhuma rota autenticada a
  esquece).
- **Roles** são a custom claim `roles`, gravada pela API ao criar a conta (e pela
  migração). `users.roles` é cópia para listagem; toda mudança de role atualiza os dois.

### Cadastro por convite

`POST /users` e `POST /analysts` recebem **só o e-mail** (sem senha). A API cria a conta
no Firebase **sem senha** e com e-mail não verificado, grava a claim `roles` e o perfil
em `users` com `id = uid`. Se a claim ou o perfil falharem, a conta é desfeita. O front
dispara em seguida o e-mail "Defina sua senha" (link de redefinição do Firebase). E-mail
já existente → **409** `Email já cadastrado.`

O detalhe (`GET /users/:id`, `GET /analysts/:id`) traz `accessStatus`:

| Valor | Quando |
|-------|--------|
| `invite_pending` | Nunca entrou (ainda não definiu a senha) |
| `email_unverified` | Já entrou, mas não confirmou o e-mail |
| `active` | E-mail confirmado |
| `null` | O perfil não tem conta no Firebase |

A senha provisória da spec 005 (`tempPassword`, `mustChangePassword`,
`/temp-password`) **não existe mais**: a recuperação de acesso é o "Esqueci minha senha"
do Firebase.

### Meu perfil e exclusão da conta (LGPD)

- `GET /users/me/:id` — perfil. Se o e-mail do token for diferente da cópia em
  `users.email` (a pessoa trocou o e-mail pelo Firebase), a cópia é atualizada.
- `DELETE /users/me` — **exclui a própria conta** (id só do token; **204**). Exige login
  recente: `auth_time` de no máximo **5 minutos** (o front pede a senha antes), senão
  **401** `Confirme sua senha para excluir a conta.` Apaga os documentos dos pilares e de
  `supplies` (inclui o Plano Perfeito), o perfil, o doc legado em `auth`, o cache e, **por
  último**, a conta no Firebase Auth. Idempotente; limite de 5 chamadas por minuto.
  Usuários cadastrados por quem se excluiu continuam, com `createdByName: null`.

Alterar senha e alterar e-mail são feitos pelo SDK web, direto no Firebase (sem API).

### Migração das contas antigas

As credenciais da coleção legada `auth` (bcrypt) são levadas para o Firebase Auth com o
**mesmo id e a mesma senha**, todas com e-mail não verificado:

```bash
npx ts-node scripts/migrate-auth-to-firebase.ts --dry-run --key <service-account.json>
npx ts-node scripts/migrate-auth-to-firebase.ts --key <service-account.json>
```

Sem `--key`, usa `FIREBASE_SERVICE_ACCOUNT_JSON`. Idempotente (pula quem já existe),
relatório só com uids e contagens, e **não apaga** a coleção `auth` (backup até a
release ser validada). Senha provisória vencida é importada sem senha.

## Papéis e visibilidade (RBAC)

| Role | Pode |
|------|------|
| `ADMIN` | Super-usuário: tudo, incluindo **todos** os usuários (mesmo os sem vínculo) |
| `MANAGER` | Gerencia **Analistas** + os usuários **que ele mesmo cadastrou** |
| `ANALYST` | Gerencia apenas os usuários **que ele mesmo cadastrou** (inclusive lê e corrige a análise deles). Sem acesso a `/analysts` |
| `USER` | O usuário (cliente): acessa apenas os próprios dados |

Todo usuário guarda `createdBy` = id de quem o cadastrou (vem **do token**, nunca do
corpo). Esse vínculo governa a listagem **e** o acesso direto: `GET`/`PATCH`/`DELETE`
`/users/:id` devolvem **403** se o usuário não for do requisitante (exceto `ADMIN`).

## Usuários (CRUD)

Gestão dos usuários (role `USER`, os clientes). Desativação é **soft delete**
(`isActive`), permitindo reativar.

- `POST /users` — cria um usuário por convite (só `email`, sem senha) e o vincula ao
  requisitante (`ADMIN`/`MANAGER`/`ANALYST`). Além dos dados natais aceita dois campos
  opcionais: `businessArea` (ramo de atuação, texto livre) e `pronoun`
  (`masculino` \| `feminino`, default `feminino`). Devolve `{ id }`.
- `GET /users/active/:orderBy/:direction` — lista **paginada** com busca e filtro,
  já restrita à visibilidade do requisitante.
  Query params:
  | Param | Default | Descrição |
  |-------|---------|-----------|
  | `page` | `1` | Página (>= 1) |
  | `pageSize` | `10` | Itens por página (1..100) |
  | `name` | — | Busca parcial por nome (case-insensitive) |
  | `status` | `active` | `active` \| `inactive` \| `all` |

  O corpo é o **array de itens** da página; os metadados vão nos headers
  `X-Total-Count`, `X-Page`, `X-Page-Size`, `X-Total-Pages` (expostos no CORS).
  Cada item traz `createdBy` e `createdByName` (nome de quem cadastrou; cai para o
  e-mail do Firebase quando o criador não tem perfil, caso do Manager; `null` se o
  criador excluiu a conta).
- `GET /users/:id` — detalhe, com `createdByName`, `email` e `accessStatus`.
- `PATCH /users/:id` — edita o perfil (`fullName`, `birthDate`, `birthTime`,
  `birthPlace`, `businessArea`, `pronoun`).

O `pronoun` e o `businessArea` entram no `toUserDataPrompt()` da entidade `User`,
de onde alcançam **todas** as gerações de conteúdo: o prompt instrui o modelo a
tratar o usuário no gênero escolhido e a considerar o ramo de atuação. Os
templates no Firestore continuam genéricos — não precisam ser alterados.
Cadastros anteriores não têm os campos e assumem `pronoun: 'feminino'`, que é o
comportamento que o sistema já tinha.
- `PATCH /users/:id/reactivate` — reativa (soft delete reverso).
- `DELETE /users/:id` — desativa (soft delete).

## Analistas (CRUD + supervisão)

Analistas são perfis da **mesma coleção `users`**, com `roles: ['ANALYST']` (doc
chaveado pelo uid do Firebase Auth, igual ao usuário) — não têm mapa natal. Todas as
rotas abaixo são exclusivas de **`ADMIN`/`MANAGER`**; o Analista não alcança nenhuma delas.

- `POST /analysts` — cria por convite (`fullName` + `email`, sem senha).
- `GET /analysts` — lista **paginada** (mesmos `page`/`pageSize`/`name`/`status` e
  headers `X-*` da listagem de usuários).
- `GET /analysts/:id` — detalhe, com `email` e `accessStatus`. Devolve **404** se o id
  for de um usuário cliente — a rota não é atalho para dados de cliente.
- `PATCH /analysts/:id` — edita o nome.
- `PATCH /analysts/:id/reactivate` — reativa.
- `DELETE /analysts/:id` — desativa (soft delete).
- `GET /analysts/:id/users` — **supervisão**: a carteira do Analista em DTO
  reduzido — apenas `fullName` e `isActive`. Sem `id` e sem dados natais, de modo que
  o Manager acompanha a carteira sem acessar os dados pessoais da cliente.

## Pilares — o que cada campo aceita

Os DTOs de Desenho Humano, Numerologia e Astrologia validam lista, faixa e
formato de cada campo (spec 011). Valor fora da regra devolve **400** com uma
mensagem por campo que começa pelo caminho dele, por exemplo
`perfil: escolha um destes valores: 1/3, …` ou
`ciclos_de_vida.0.numero: use um número inteiro de 1 a 33.` — o painel mostra
essa mensagem ao lado do campo. Listas e faixas ficam nos `*.constants.ts` de
cada módulo.

### Desenho Humano

| Campo | Aceita |
| --- | --- |
| `tipo_aurico` | `Geradora` · `Geradora Manifestante` · `Projetora` · `Manifestadora` · `Refletora` |
| `assinatura` / `tema_do_nao_ser` | derivados do tipo áurico (Geradora e GM → Satisfação/Frustração, Projetora → Sucesso/Amargura, Manifestadora → Paz/Raiva, Refletora → Surpresa/Decepção) |
| `autoridade` | `Emocional` · `Sacral` · `Esplênica` · `Ego` · `Autoprojetada` · `Mental` · `Lunar` |
| `perfil` | os 12 perfis (`1/3`, `1/4`, `2/4`, `2/5`, `3/5`, `3/6`, `4/6`, `4/1`, `5/1`, `5/2`, `6/2`, `6/3`) |
| `centros_energeticos` | cada um dos 9 centros (`Cabeça`, `Ajna`, `Garganta`, `G`, `Coração`, `Sacral`, `Plexo Solar`, `Baço`, `Raiz`) exatamente uma vez entre definidos, indefinidos e abertos, separados por vírgula; grupo vazio é `""` |
| `canais[].id` | `10-20` |
| `ativacoes.*.*` | portão, inteiro de 1 a 64 |
| `encarnacao.portoes` | `4/49 - 23/43` |
| `encarnacao.quarto_de_cruz` | `Quarto 1 - Iniciação` · `Quarto 2 - Civilização` · `Quarto 3 - Dualidade` · `Quarto 4 - Mutação` |
| `encarnacao.angulo` | `Ângulo Direito` · `Ângulo Esquerdo` · `Justa Posição` |
| `encarnacao.grupo_de_destino` | `Pessoal` · `Transpessoal` · `Justa Posição` (derivado do ângulo no formulário) |

### Numerologia

| Campo | Aceita |
| --- | --- |
| `perfil.*` | inteiro de 1 a 33 |
| `ciclos_de_vida` / `momentos_decisivos` | `inicio` ano (1900–2200), `fim` ano depois do início ou `"em diante"` só no último, `numero` 1 a 33 |
| `desafios` | igual, com `numero` de 0 a 8 |
| `ano_pessoal.*.numero` | inteiro de 1 a 9 |
| `ano_pessoal.*.validade` | `de dd/mm/aaaa até dd/mm/aaaa`, fim depois do início e antes de completar 1 ano |
| `extras.tendencias_ocultas` / `extras.numeros_favoraveis` | inteiros de 1 a 99 |
| `extras.respostas_subconscientes` | inteiro de 2 a 9 |

### Astrologia

| Campo | Aceita |
| --- | --- |
| `*.signo` | os 12 signos (`Áries` … `Peixes`, com acento) |
| `*.casaAstrologica` | inteiro de 1 a 12 |
| `*.planetas` | opcional |
| `elementos.*` | quantidade de planetas, inteiro de 0 a 10 |

### Repopulação dos dados antigos

`scripts/migrate-pillars-011.ts` leva os documentos gravados antes da spec 011
para essas regras (conversão em `src/migration/pillars-011`, com testes):

```bash
npx ts-node scripts/migrate-pillars-011.ts --key <service-account.json>          # simulação
npx ts-node scripts/migrate-pillars-011.ts --apply --key <service-account.json>  # grava
```

- Simulação por padrão: lista `antes → depois` por documento e as pendências.
- `--apply` grava um backup JSON das três coleções em `scripts/` (fora do git)
  e faz `update` só dos campos que mudam; rodar de novo não muda nada.
- Sinônimos conhecidos são convertidos (`Centro G`, `Esplênico`, `Todos`,
  `Nenhum`, fim `?` → `em diante`, `até 12/08/26` → período completo…). O que
  não tem conversão segura fica intacto e aparece como **pendência**, para
  corrigir pelo formulário.
- Sem `--key`, usa `FIREBASE_SERVICE_ACCOUNT_JSON`, como a API.

## Preenchimento automático dos pilares (spec 012)

O módulo `src/mapa-natal` calcula os três pilares a partir do cadastro (nome,
data, hora e cidade de nascimento):

- **Numerologia** (`numerologia/`): Cabalística, com as regras de acento,
  números mestres e números favoráveis da Analista.
- **Desenho Humano** (`desenho-humano/`) e **Astrologia** (`astrologia/`):
  posições pela biblioteca [`free-human-design`](https://github.com/adamblvck/free-human-design)
  (MIT, backend `astronomia`), atrás da interface `Efemerides`. Casas Placidus.
- **Cidade e fuso** (`src/municipios`): 5.571 municípios do IBGE com coordenadas
  e fuso IANA; horário de verão histórico pelo ICU do Node. O cadastro guarda
  `birthPlaceIbge` quando a cidade vem da lista.
- Atribuições de terceiros (municípios, cruzes, canais, efemérides) no `NOTICE`.

**Fluxo.** Ao criar o usuário, a API grava os três pilares com
`origem: 'automatico'` e `revisao: 'a_revisar'` (falha só vai para o log, o
cadastro continua). Elementos da Astrologia saem zerados: a Analista preenche.
Enquanto o pilar está "A revisar", a geração por IA responde **409**
("Confirme os dados do pilar antes de gerar a análise"). Salvar (`PATCH`) ou
confirmar grava `revisado`, `revisadoPor` e `revisadoEm`. Se nome, data, hora ou
cidade mudarem, o pilar ainda a revisar é recalculado; o revisado (ou feito à
mão) não muda e ganha `nascimentoAlterado: true` até ser salvo de novo.

Endpoints (mesmas permissões de edição dos pilares, `ADMIN`):

- `POST /:pilar/preencher/:userId` — preenche pilar vazio (`human-design`,
  `numerology`, `astrology`). **409** se já existe; **422** com a mensagem da
  cidade quando ela não está na lista.
- `POST /:pilar/:id/confirmar` — "Confirmar sem alterar".
- `GET /municipios?uf=PA` — cidades da UF para o campo do cadastro (autenticado).

**Calibração** (só leitura): compara os pilares feitos à mão com o cálculo,
campo a campo. O relatório sai em `scripts/calibracao-012-<projeto>-<data>.md`
(fora do git: tem dados reais); no terminal só aparecem as contagens.

```bash
npx ts-node scripts/calibrar-pilares-012.ts --key <service-account.json>
```

## Plano Perfeito

Pilar `perfect-plain` (módulo único `plano-perfeito`) que **reaproveita os dados dos 3
pilares** (Desenho Humano, Numerologia, Astrologia) para gerar um plano único.

- `POST /supply/perfect-plain/:userId` — gera (requer os 3 pilares preenchidos).
- `GET /supply/perfect-plain/:userId` — lê o plano gerado (OwnershipGuard).
- `GET /supply/check/:userId/perfect-plain` — existência.

## Análise dos pilares na gestão (spec 013)

A gestão lê e corrige o texto gerado pela IA (o *supply*) sem passar pelas rotas da
usuária. Roles `ADMIN`, `MANAGER` e `ANALYST`, com a **mesma posse** de `/users/:id`:
Manager e Analista só nos usuários que cadastraram (`createdBy`), `ADMIN` em todos.
Usuário de outra pessoa → **403**; usuário inexistente → **404**.

- `GET /supply/gestao/:userId/:pillar` — todos os módulos gerados do pilar, na ordem
  do pilar, com `editadoEm`, `editadoPor` e `editadoPorNome`; `[]` se nada foi gerado.
  `:pillar` = `human-design` · `numerology` · `astrology` · `perfect-plain` (outro → 409).
- `PATCH /supply/gestao/:userId/:pillar/:module/topicos/:indice` — troca **um** tópico.
  Corpo: `{ "title": string, "items": string[] }` — título até 200 caracteres; de 1 a
  30 itens, cada um até 2.000, não vazios (espaços aparados). Grava `editadoPor` e
  `editadoEm`, invalida o cache da leitura da usuária e devolve o módulo. Módulo fora
  do pilar → 409; módulo não gerado ou índice fora da lista → 404. A troca roda numa
  transação: edições de tópicos diferentes não se sobrescrevem.

`POST /supply/...` de um módulo que já existe devolve o existente sem chamar a IA, então
uma edição manual nunca é apagada. Uma futura regeração terá de pedir confirmação
explícita quando o módulo tiver `editadoEm`.

## Health

- `GET /health` — status da API, conectividade do Redis e métricas de cache.

## Scripts

```bash
npm run start:dev     # dev com watch
npm run build         # build de produção (nest build)
npm run start:prod    # roda dist/main
npm test              # testes (jest)
npx ts-node scripts/migrate-auth-to-firebase.ts --dry-run --key <json>  # migração (spec 010)
npx ts-node scripts/migrate-pillars-011.ts --key <json>                 # repopulação dos pilares (spec 011)
npx ts-node scripts/calibrar-pilares-012.ts --key <json>                # calibração do cálculo (spec 012)
npx eslint <arquivos>                                                    # lint sem --fix (npm run lint corrige arquivos)
```
