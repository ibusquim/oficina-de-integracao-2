# MoveCode — Back-end

API REST do MoveCode, responsável por autenticação, desafios e progresso do usuário.

- Node.js `24.22.0` + Express
- PostgreSQL 16 (Docker Compose na raiz do repositório)
- Firebase Authentication (`firebase-admin`) para validar o ID token do front-end
- Vitest + Supertest para testes de integração

## Requisitos

- Node.js `24.22.0` e npm `11.19.1` (veja [`.nvmrc`](../.nvmrc:1))
- Docker Desktop em execução

## Preparação

Na raiz do repositório:

```powershell
docker compose up -d postgres
docker compose ps
```

Dentro de `backend/`:

```powershell
npm install
Copy-Item .env.example .env
npm run migrate
npm run seed
```

Ajuste o `.env` conforme o modo de autenticação:

| Modo | Variáveis |
|---|---|
| Desenvolvimento / testes | `AUTH_MODE=dev` e `ALLOW_DEV_AUTH=true` |
| Firebase real | `AUTH_MODE=firebase`, `ALLOW_DEV_AUTH=false` e `FIREBASE_SERVICE_ACCOUNT_PATH` apontando para a service account |

## Executar

```powershell
npm run dev     # inicia com --watch em http://127.0.0.1:3001
npm start       # executa sem watch
```

A API aplica as migrações e o seed automaticamente ao iniciar em ambiente diferente de `production`.

## Testes

```powershell
npm run test        # suíte completa
npm run test:watch  # modo vigia
npm run coverage    # relatório de cobertura (HTML em coverage/)
```

Os testes usam o banco `movecode_test` (definido em `DATABASE_URL_TEST`) e limpam as tabelas entre os casos.

## Endpoints

Base: `http://127.0.0.1:3001/api`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/health` | não | Estado da API e do banco |
| POST | `/auth/session` | sim | Cria/atualiza o usuário autenticado |
| GET | `/auth/me` | sim | Perfil do usuário autenticado |
| GET | `/challenges` | sim | Lista desafios com `completed` do usuário |
| GET | `/challenges/:id` | sim | Detalhe do desafio |
| POST | `/challenges` | sim | Cadastra desafio |
| PUT | `/challenges/:id` | sim | Atualiza desafio |
| DELETE | `/challenges/:id` | sim | Remove desafio |
| GET | `/progress` | sim | Progresso e resumo do usuário |
| POST | `/progress` | sim | Registra conclusão/tentativa |

Todas as rotas protegidas exigem `Authorization: Bearer <ID token do Firebase>`. Em modo dev, o token tem o formato `dev:<uid>:<email>:<nome>`.

### Formato de erro

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dados do desafio inválidos.",
    "details": [{ "field": "obstacles[0]", "message": "A posição deve estar dentro da grade." }]
  }
}
```

## Estrutura

```text
backend/
├── src/
│   ├── app.js              # montagem do Express
│   ├── server.js           # bootstrap (migrações, seed, listen)
│   ├── config.js           # variáveis de ambiente
│   ├── auth/               # verificação Firebase e modo dev
│   ├── db/                 # pool, migrações e seed
│   ├── middleware/         # autenticação e tratamento de erros
│   ├── repositories/       # acesso ao PostgreSQL
│   ├── routes/             # rotas da API
│   ├── validation/         # validação de desafios
│   └── __tests__/          # testes de integração
└── vitest.config.js
```

## Segurança

- `backend/.env` e `backend/secrets/` não são versionados.
- Nunca commite a service account do Firebase.
