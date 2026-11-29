# Arquitetura do Sistema

Documento atualizado conforme a implementação atual (Sprint 2 concluída).

## 1. Visão geral

O MoveCode é uma aplicação web cliente-servidor com quatro blocos bem separados:

1. **Front-end** (Vite + JavaScript puro) — interface, editor, cenário e orquestração de estado.
2. **Núcleo do jogo** (módulos puros no front-end) — interpretador Portugol e motor de movimentação, sem qualquer acesso ao DOM.
3. **API REST** (Node.js + Express) — desafios, progresso e verificação de identidade.
4. **Persistência e identidade** — PostgreSQL para dados; Firebase Authentication para o login Google.

Princípio central: **o navegador nunca decide se o movimento é válido**. A validação de sintaxe e de colisão vive no núcleo puro, e o servidor é responsável por dados e identidade.

## 2. Diagrama de arquitetura

```text
                            ┌──────────────────────────┐
                            │         Usuário          │
                            └────────────┬─────────────┘
                                         │ navegador
                                         ▼
        ┌────────────────────────────────────────────────────────────┐
        │                      Front-end (Vite)                      │
        │                    http://127.0.0.1:5173                   │
        │                                                            │
        │  index.html ── main.js ── app.js                           │
        │     │                        │                             │
        │     │                        ├── services/env.js           │
        │     │                        ├── services/authProvider.js  │
        │     │                        └── services/apiClient.js     │
        │     │                                    │                 │
        │     ├── ui/authView.js                   │ fetch /api      │
        │     ├── ui/challengeListView.js          │ (proxy do Vite) │
        │     └── ui/controller.js ── ui/renderBoard.js              │
        │                    │                                       │
        │                    ▼                                       │
        │      core/interpreter.js  →  core/engine.js                │
        │      (sintaxe Portugol)      (movimento, colisão, objetivo)│
        └────────────────────────────┬───────────────────────────────┘
                                     │ HTTP + JSON + Bearer <ID token>
                                     ▼
        ┌────────────────────────────────────────────────────────────┐
        │                 API REST (Express, ESM)                    │
        │                  http://127.0.0.1:3001                     │
        │                                                            │
        │  app.js ── middleware/createRequireAuth.js                 │
        │     │        │                                             │
        │     │        └── auth/createTokenVerifier.js               │
        │     │              ├── auth/devVerifier.js                 │
        │     │              └── auth/firebaseVerifier.js ───┐       │
        │     ├── routes/authRoutes.js                       │       │
        │     ├── routes/challengeRoutes.js ─ validation/    │       │
        │     ├── routes/progressRoutes.js                   │       │
        │     └── middleware/errorHandlers.js                │       │
        │                    │                               │       │
        │                    ▼                               │       │
        │      repositories/{user,challenge,progress}        │       │
        │                    │                               │       │
        │            db/pool.js (pg)  db/migrate.js  db/seed.js      │
        └────────────────────┬───────────────────────────────┼───────┘
                             │ SQL                           │ HTTP
                             ▼                               ▼
                  ┌──────────────────────┐        ┌────────────────────┐
                  │ PostgreSQL 16        │        │ Firebase Auth      │
                  │ Docker, porta 5440   │        │ (verificação de    │
                  │ usuarios, desafios,  │        │  ID token)         │
                  │ progresso            │        └────────────────────┘
                  └──────────────────────┘
                             ▲
                             │ popup de login (SDK do Firebase no cliente)
                  ┌──────────┴───────────┐
                  │ Firebase Auth (web)  │
                  └──────────────────────┘
```

### 2.1 Portas e endereços

| Componente | Endereço | Observação |
|---|---|---|
| Front-end (desenvolvimento) | `http://127.0.0.1:5173` | `npm run dev` |
| Front-end (build/E2E) | `http://127.0.0.1:4173` e `4174` | `preview` e E2E full-stack |
| API REST | `http://127.0.0.1:3001` | `npm run dev` no `backend/` |
| PostgreSQL | `127.0.0.1:5440` | container publica 5432 internamente |
| Proxy do Vite | `/api` → `http://127.0.0.1:3001` | evita CORS em desenvolvimento |

A porta **5440** foi escolhida porque a 5433 conflitava com um serviço PostgreSQL nativo do Windows, o que causava falha de autenticação intermitente.

## 3. Front-end

### 3.1 Estrutura

```text
frontend/
├── index.html                  # tela de login, lista de desafios, cenário e editor
├── public/favicon.svg
├── vite.config.js              # porta 5173 + proxy /api
├── vitest.config.js            # testes unitários e cobertura do núcleo
├── playwright.config.js        # E2E em modo local
├── playwright.fullstack.config.js  # E2E contra API + PostgreSQL
├── e2e/
│   ├── local-flow.spec.js
│   └── full-stack/progress-persistence.spec.js
└── src/
    ├── main.js                 # ponto de entrada: importa CSS e chama bootstrapApp()
    ├── app.js                  # orquestra autenticação, lista de desafios e controlador
    ├── services/
    │   ├── env.js              # lê VITE_* e permite injeção em testes
    │   ├── authProvider.js     # Firebase (Google) ou modo dev
    │   └── apiClient.js        # modo api (HTTP) ou modo local (localStorage)
    ├── ui/
    │   ├── authView.js         # tela de login, sessão e logout
    │   ├── challengeListView.js# cartões de desafio com status
    │   ├── controller.js       # executa o programa e anima os passos
    │   └── renderBoard.js      # desenha a grade (personagem, muros, objetivo)
    ├── data/challenge.js       # desafios locais (modo offline / testes)
    ├── styles/style.css
    └── core/
        ├── interpreter.js      # parseProgram(source)
        ├── engine.js           # executeProgram(instructions, challenge)
        └── __tests__/          # testes unitários do núcleo
```

### 3.2 Fluxo de inicialização

1. `main.js` importa o CSS e chama `bootstrapApp()` de `app.js`.
2. `app.js` cria o provedor de autenticação (`createAuthProvider`) conforme `VITE_AUTH_MODE`.
3. Cria o cliente de dados (`createApiClient`) conforme `VITE_API_MODE`.
4. `createAuthView` decide o que mostrar: tela de login (sem sessão) ou aplicação (com sessão).
5. Com sessão ativa: `createSession` na API (quando em modo `api`), `GET /api/challenges` e carregamento do primeiro desafio.
6. Cada seleção de cartão dispara `GET /api/challenges/:id` e chama `controller.loadChallenge(challenge)`.

### 3.3 Modos de execução

| Variável | Valores | Comportamento |
|---|---|---|
| `VITE_API_MODE` | `api` \| `local` | `api` usa a API REST; `local` usa `src/data/challenge.js` e `localStorage` |
| `VITE_AUTH_MODE` | `firebase` \| `dev` \| `auto` | `auto` usa Firebase se as quatro chaves existirem; caso contrário cai em `dev` |

Os testes E2E injetam `window.__MOVECODE_ENV__` antes da aplicação carregar, tornando os modos determinísticos e independentes do arquivo `.env`.

### 3.4 Interface

- **Tela de login**: botão do Google (Firebase) ou formulário de nome/e-mail (modo dev); mensagem de erro acessível (`role="alert"`).
- **Área do usuário**: nome, foto e botão "Sair".
- **Lista de desafios**: cartões com título, dificuldade, dimensões, descrição, selo (*Pendente* / *Concluído*) e resumo "X de 3 desafios concluídos".
- **Cenário**: grade responsiva com personagem, muros, posição inicial e bandeira, além da legenda e do selo de status.
- **Editor**: numeração de linhas sincronizada com a rolagem, `Tab` inserindo quatro espaços, `Ctrl+Enter` para executar e registro dos passos executados.

## 4. Núcleo do jogo (interpretador e motor)

Módulos puros, sem DOM, sem dependências externas, testados isoladamente.

### 4.1 Interpretador — `parseProgram(source)`

- Divide o texto por linhas, preservando o número original de cada uma.
- Aceita `inicio` como primeiro elemento não vazio e `fim` como último.
- Reconhece exatamente `frente()`, `tras()`, `direita()`, `esquerda()` (sensível a maiúsculas/minúsculas).
- Retorna `{ ok: true, instructions: [{ command, line }] }` ou `{ ok: false, errors: [{ line, message }] }`.

### 4.2 Motor — `executeProgram(instructions, challenge)`

- Convenção de coordenadas: `(0,0)` no canto superior esquerdo; `x` cresce para a direita, `y` cresce para baixo.
- `FRENTE` → `y - 1`, `TRAS` → `y + 1`, `DIREITA` → `x + 1`, `ESQUERDA` → `x - 1`.
- Bloqueia saída da grade e entrada em obstáculo, interrompendo a execução no primeiro movimento inválido.
- Encerra ao alcançar o objetivo e devolve `{ ok, completed, steps, finalPosition, error }`.
- Não altera o cenário nem a lista de instruções recebidos.

### 4.3 Desafios cadastrados

| id | Nome | Grade | Característica |
|---|---|---|---|
| `introducao-01` | Primeiros movimentos | 7 × 5 | 4 obstáculos, rota simples |
| `desvio-01` | Desvio de obstáculos | 7 × 5 | 4 obstáculos em escada |
| `corredor-01` | Corredor estreito | 9 × 7 | labirinto com 24 muros e **uma única passagem** (18 movimentos, com becos sem saída) |

Os mesmos dados existem em `frontend/src/data/challenge.js` (modo local) e em `backend/src/db/seed.js` (banco), mantidos em paridade.

## 5. Back-end

### 5.1 Estrutura

```text
backend/
├── package.json            # scripts dev, start, migrate, seed, test, coverage
├── .env.example            # todas as variáveis documentadas
├── vitest.config.js        # testes de integração + cobertura
└── src/
    ├── server.js           # bootstrap: migra, faz seed e sobe o servidor
    ├── app.js              # monta o Express e injeta dependências
    ├── config.js           # leitura e normalização do ambiente
    ├── auth/
    │   ├── createTokenVerifier.js  # decide entre dev e Firebase
    │   ├── devVerifier.js          # token dev:<uid>:<email>:<nome>
    │   └── firebaseVerifier.js     # verifica ID token com firebase-admin
    ├── middleware/
    │   ├── createRequireAuth.js    # Bearer → identidade → upsert do usuário
    │   └── errorHandlers.js        # 404 e envelope de erro
    ├── routes/
    │   ├── authRoutes.js
    │   ├── challengeRoutes.js
    │   └── progressRoutes.js
    ├── validation/challengeValidation.js
    ├── repositories/
    │   ├── userRepository.js
    │   ├── challengeRepository.js
    │   └── progressRepository.js
    ├── db/
    │   ├── pool.js
    │   ├── migrate.js
    │   ├── seed.js
    │   └── migrations/001_init.sql
    └── __tests__/          # integração (Supertest + PostgreSQL real)
```

### 5.2 Camadas e responsabilidades

| Camada | Responsabilidade | Não faz |
|---|---|---|
| `routes/` | traduzir HTTP em chamadas de domínio, definir status | não executa SQL |
| `validation/` | validar e normalizar payload de desafio | não acessa banco |
| `middleware/` | autenticar, anexar `request.user`, tratar erros | não contém regra de negócio |
| `repositories/` | SQL parametrizado e mapeamento snake_case → camelCase | não conhece HTTP |
| `db/` | conexão, migrações versionadas, seed idempotente | não expõe rotas |

A fábrica `createApp({ verifyToken, repositories, checkDatabase })` permite testar a API real com verificador de token e repositórios injetados.

### 5.3 Contrato da API

Base: `http://127.0.0.1:3001/api`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/health` | não | estado da API e do banco (`status`, `database`, `authMode`, `version`) |
| POST | `/auth/session` | sim | cria/atualiza o usuário e devolve o perfil |
| GET | `/auth/me` | sim | perfil do usuário autenticado |
| GET | `/challenges` | sim | lista desafios com `completed` do usuário |
| GET | `/challenges/:id` | sim | detalhe do desafio |
| POST | `/challenges` | sim | cadastra desafio (validação por campo) |
| PUT | `/challenges/:id` | sim | atualiza desafio |
| DELETE | `/challenges/:id` | sim | remove desafio (progresso em cascata) |
| GET | `/progress` | sim | progresso do usuário + resumo (total/concluídos) |
| POST | `/progress` | sim | registra conclusão/tentativa (idempotente) |

Envelope de erro único:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dados do desafio inválidos.",
    "details": [{ "field": "obstacles[0]", "message": "A posição deve estar dentro da grade." }]
  }
}
```

Códigos: `UNAUTHENTICATED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `VALIDATION_ERROR` (400), `CONFLICT` (409), `AUTH_UNAVAILABLE` (503), `INTERNAL_ERROR` (500).

### 5.4 Autenticação

```text
1. Front-end abre o popup do Google (SDK Firebase) e recebe um ID token.
2. Toda requisição envia Authorization: Bearer <ID token>.
3. createRequireAuth chama createTokenVerifier:
   - token "dev:..." → devVerifier (somente se ALLOW_DEV_AUTH=true);
   - demais → firebaseVerifier (firebase-admin + service account).
4. A identidade é convertida em usuário (upsert por firebase_uid).
5. request.user alimenta as rotas.
```

Se o Firebase não estiver configurado, a API responde `503 AUTH_UNAVAILABLE` sem expor caminhos internos.

## 6. Banco de dados

### 6.1 Modelo

```text
usuarios                          desafios
─────────────                     ─────────────
id            uuid  PK            id            text PK
firebase_uid  text  UNIQUE        titulo, descricao
email         text  UNIQUE        dificuldade (facil|medio|dificil)
nome, foto_url                    largura, altura
criado_em, atualizado_em          inicio_x, inicio_y, objetivo_x, objetivo_y
                                  obstaculos jsonb, comandos jsonb
                                  codigo_inicial
                                  criado_em, atualizado_em
        │                                  │
        │                                  │
        └──────────── progresso ───────────┘
                      ─────────
                      id            uuid PK
                      usuario_id    → usuarios(id) ON DELETE CASCADE
                      desafio_id    → desafios(id) ON DELETE CASCADE
                      concluido     boolean
                      concluido_em  timestamptz
                      tentativas    integer
                      UNIQUE (usuario_id, desafio_id)
```

Tabela de controle `migracoes (nome, aplicada_em)` registra o que já foi aplicado.

### 6.2 Migrações e seed

- `npm run migrate` aplica arquivos `.sql` em ordem, dentro de transação, uma única vez.
- `npm run seed` faz `INSERT ... ON CONFLICT (id) DO UPDATE`, portanto é idempotente e sincroniza alterações de desafio (foi assim que a fase 3 foi atualizada).
- `server.js` executa ambos ao iniciar fora de `production`.

### 6.3 Regras de integridade

- Dimensões entre 1 e 30; dificuldade restrita a três valores.
- Início e objetivo dentro da grade (CHECK no banco e validação na API).
- Um progresso por par usuário/desafio; `completedAt` nunca é apagado.

## 7. Separação de responsabilidades e testabilidade

| Componente | Testado por | Depende de |
|---|---|---|
| `core/interpreter.js`, `core/engine.js` | Vitest (unitário) | nada |
| `services/*`, `ui/*` | Playwright (E2E) | navegador |
| API (rotas, validação, auth, repositórios) | Vitest + Supertest | PostgreSQL real |
| Banco (migrações, seed, restrições) | executado nos testes de integração e no start | Docker |

Essa separação garante que a lógica de jogo possa evoluir sem quebrar a interface e vice-versa.

## 8. Decisões arquiteturais registradas

1. **Núcleo no front-end, sem servidor de execução.** Programas são pequenos e determinísticos; executar no navegador dá feedback imediato (RNF04) e permite testar a lógica isoladamente (RNF07).
2. **API separada do front.** Dados e identidade exigem persistência e credenciais que não podem ficar no cliente.
3. **Proxy `/api` no Vite.** Elimina CORS em desenvolvimento mantendo a API independente.
4. **Autenticação híbrida com modo dev explícito.** Permite desenvolver e testar (E2E) sem credenciais, com `ALLOW_DEV_AUTH=false` por padrão em produção.
5. **Modo `local` no cliente.** Desacopla o desenvolvimento do front da disponibilidade da API e é usado nos E2E rápidos.
6. **Dois bancos (`movecode` e `movecode_test`).** Isola testes de integração dos dados de demonstração.
7. **Documentação versionada em `docs/`.** Requisitos, arquitetura, testes, cronograma, execução e aderência à proposta ficam no mesmo repositório.

## 9. Documentos relacionados

- [Requisitos](requisitos.md)
- [Estratégia de testes](testes.md)
- [Tecnologias](tecnologias.md)
- [Cronograma](cronograma.md)
- [Como executar (aula passo a passo)](execucao.md)
- [Aderência à proposta do professor](aderencia-proposta.md)
