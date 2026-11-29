# MoveCode — Front-end

Interface web do MoveCode: login, lista de desafios, cenário, editor Portugol,
execução visual dos comandos e registro de progresso. Desenvolvido com HTML,
CSS e JavaScript (ES Modules) via Vite.

## Requisitos do ambiente

- Node.js `24.22.0` (versão de referência do projeto; o CI usa a versão do [`.nvmrc`](../.nvmrc:1))
- npm `11.19.1`
- Opcional: projeto Firebase com o provedor Google habilitado
- Opcional: back-end e PostgreSQL para o modo `api` e para os E2E full-stack

## Instalação

A partir deste diretório (`frontend/`):

```bash
npm install
npx playwright install chromium
```

## Variáveis de ambiente

Copie o exemplo e ajuste conforme o cenário:

```powershell
Copy-Item .env.example .env
```

| Variável | Valores | Comportamento |
|---|---|---|
| `VITE_API_MODE` | `api` ou `local` | `api` usa o back-end; `local` usa os desafios do repositório e o `localStorage` |
| `VITE_API_URL` | URL ou `/api` | Em desenvolvimento, `/api` usa o proxy do Vite |
| `VITE_AUTH_MODE` | `firebase`, `dev` ou `auto` | `auto` usa Firebase se as quatro chaves existirem; caso contrário, `dev` |
| `VITE_FIREBASE_API_KEY` | texto | Chave do console do Firebase |
| `VITE_FIREBASE_AUTH_DOMAIN` | texto | Domínio de autenticação |
| `VITE_FIREBASE_PROJECT_ID` | texto | ID do projeto |
| `VITE_FIREBASE_APP_ID` | texto | ID do aplicativo |

`frontend/.env` é local e não versionado.

### Cenário A — back-end e login real

```dotenv
VITE_API_MODE=api
VITE_API_URL=/api
VITE_AUTH_MODE=firebase
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_APP_ID=...
```

O provedor Google precisa estar habilitado em `Authentication → Sign-in method`.

### Cenário B — sem Firebase e sem back-end

```dotenv
VITE_API_MODE=local
VITE_API_URL=/api
VITE_AUTH_MODE=dev
```

## Executar em desenvolvimento

```bash
npm run dev
```

Acesse `http://127.0.0.1:5173/`. O Vite encaminha `/api` para
`http://127.0.0.1:3001`, eliminando CORS no desenvolvimento.

## Compilar

```bash
npm run build
```

## Testes unitários e cobertura

```bash
npm run test
npm run coverage
```

A cobertura mínima de 80% é aplicada a `src/core/**`.

## Testes End-to-End

Fluxo local, sem back-end:

```bash
npm run e2e
```

Fluxo full-stack, com back-end e PostgreSQL ativos:

```bash
npm run e2e:fullstack
```

As specs injetam `window.__MOVECODE_ENV__` antes da aplicação carregar. Por isso
os testes não dependem do conteúdo de `frontend/.env`.

## Estrutura principal

- [`src/app.js`](src/app.js:1): orquestração de autenticação, API, lista e controlador.
- [`src/services/`](src/services/env.js:1): ambiente, provedor de autenticação e cliente de API.
- [`src/ui/`](src/ui/controller.js:1): telas, controlador e renderização do cenário.
- [`src/data/`](src/data/challenge.js:1): desafios usados no modo local.
- `src/core/`: interpretador e motor de execução (mantido pelo Igor).
- [`src/styles/`](src/styles/style.css:1): estilos da interface.

## Modos de autenticação

- `firebase`: login real com Google.
- `dev`: formulário local com nome e e-mail; a sessão é salva no `localStorage`.
- `auto`: tenta `firebase` somente se todas as chaves estiverem preenchidas.

## Sintaxe Portugol

Todo programa deverá conter `inicio`, os comandos de movimentação e `fim`.

Comandos disponíveis: `frente()`, `tras()`, `direita()` e `esquerda()`.
