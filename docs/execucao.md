# Como executar o MoveCode (Sprint 2)

Este documento descreve como rodar a aplicação completa — front-end, API e PostgreSQL — tanto no **modo de desenvolvimento** (sem credenciais externas, funciona imediatamente) quanto no **modo definitivo** (login real com Google via Firebase).

---

## 1. Visão geral da stack

| Camada | Tecnologia | Endereço | Quem mantém |
|---|---|---|---|
| Front-end | Vite + JavaScript puro | `http://127.0.0.1:5173` | Rafael |
| API | Express (ESM) | `http://127.0.0.1:3001` | Igor |
| Banco | PostgreSQL 16 em Docker | `127.0.0.1:5440` | Igor |
| Autenticação | Firebase Authentication (Google) | Console do Firebase | Compartilhado |

O front-end chama `/api/...` e o Vite encaminha para a API (proxy configurado em `frontend/vite.config.js`), o que evita CORS no desenvolvimento.

> **Porta do PostgreSQL: 5440.** A porta 5433 foi abandonada porque um serviço PostgreSQL nativo do Windows já escutava nela, causando falha de autenticação intermitente.

---

## 2. Pré-requisitos

| Item | Versão usada na validação | Observação |
|---|---|---|
| Node.js | 24.14.0 (mínimo exigido `>=24.14.0`) | `backend/package.json` valida a versão |
| npm | 11.9.0 | — |
| Docker Desktop | 29.5.3 (Compose v5.1.4) | Precisa estar **aberto e em execução** |
| Git | 2.53 | — |
| GitHub CLI (`gh`) | 2.102 | Opcional, apenas para issues e PRs |

---

## 3. Modo de desenvolvimento (funciona hoje, sem Firebase)

Esse é o modo usado nos testes automatizados e serve para apresentar a aplicação completa.

### 3.1. Subir o banco

Na raiz do repositório:

```powershell
docker compose up -d postgres
docker compose ps
```

O serviço `movecode-postgres` deve aparecer como `healthy`. Na primeira execução, o script `docker/init/01-create-test-db.sql` cria também o banco `movecode_test`.

### 3.2. Preparar e subir a API

```powershell
cd backend
npm install
Copy-Item .env.example .env -ErrorAction SilentlyContinue
npm run dev
```

Saída esperada:

```text
Migrações concluídas.
Seed concluído: 3 desafio(s) sincronizado(s).
MoveCode API em http://127.0.0.1:3001 (auth: dev habilitado)
```

### 3.3. Preparar e subir o front-end

Em outro terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env -ErrorAction SilentlyContinue
npm run dev
```

Abra `http://127.0.0.1:5173`. No modo de desenvolvimento o login é simulado (formulário de nome e e-mail).

### 3.4. Verificação rápida por HTTP

```powershell
curl.exe -s http://127.0.0.1:5173/api/health
```

Resposta esperada:

```json
{"status":"ok","database":"up","authMode":"dev-enabled","version":"0.2.0"}
```

---

## 4. Modo definitivo (login real com Google)

O modo definitivo exige um projeto Firebase. O trabalho se divide entre os dois integrantes.

### 4.1. O que o Igor precisa fazer (back-end)

1. **Criar/obter a service account** — no console do Firebase: *Configurações do projeto → Contas de serviço → Gerar nova chave privada*. Salve o JSON em:

   ```text
   backend/secrets/firebase-service-account.json
   ```

   Essa pasta está no `.gitignore`; nunca comite esse arquivo.

2. **Editar `backend/.env`** (arquivo local, não versionado):

   | Variável | Valor no modo definitivo | Observação |
   |---|---|---|
   | `AUTH_MODE` | `firebase` | troca o modo dev pela verificação real |
   | `ALLOW_DEV_AUTH` | `false` | desabilita o token `dev:` |
   | `FIREBASE_SERVICE_ACCOUNT_PATH` | `./secrets/firebase-service-account.json` | caminho relativo a `backend/` |
   | `DATABASE_URL` | `postgres://movecode:movecode@127.0.0.1:5440/movecode` | porta 5440 |
   | `CORS_ORIGIN` | incluir a origem usada no navegador | padrão já cobre `5173`, `4173` e `4174` em `127.0.0.1` e `localhost` |
   | `PORT` | `3001` | porta esperada pelo proxy do Vite |

3. **Reiniciar a API** para carregar as variáveis:

   ```powershell
   cd backend
   npm run dev
   ```

   A saída deve indicar `auth: firebase`.

4. **Validar que o token inválido é rejeitado sem vazar caminho interno**:

   ```powershell
   curl.exe -s -H "Authorization: Bearer token-invalido" http://127.0.0.1:3001/api/auth/me
   ```

   Esperado: `{"error":{"code":"UNAUTHENTICATED","message":"Token de autenticação inválido ou expirado."}}`

### 4.2. O que o Rafael precisa fazer (front-end)

1. **Obter as chaves web do Firebase** — no console: *Configurações do projeto → Geral → Seus apps → Configuração do SDK*.

2. **Editar `frontend/.env`** (arquivo local, não versionado). Use [`frontend/.env.example`](../frontend/.env.example:1) como base:

   | Variável | Valor no modo definitivo |
   |---|---|
   | `VITE_API_MODE` | `api` |
   | `VITE_API_URL` | `/api` |
   | `VITE_AUTH_MODE` | `firebase` |
   | `VITE_FIREBASE_API_KEY` | `apiKey` do console |
   | `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` do console |
   | `VITE_FIREBASE_PROJECT_ID` | `projectId` do console |
   | `VITE_FIREBASE_APP_ID` | `appId` do console |

   Exemplo:

   ```dotenv
   VITE_API_MODE=api
   VITE_API_URL=/api
   VITE_AUTH_MODE=firebase
   VITE_FIREBASE_API_KEY=AIza...
   VITE_FIREBASE_AUTH_DOMAIN=movecode-xxxxx.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=movecode-xxxxx
   VITE_FIREBASE_APP_ID=1:1234567890:web:abcdef123456
   ```

3. **Reiniciar o Vite** (variáveis `VITE_*` são lidas na inicialização):

   ```powershell
   cd frontend
   npm run dev
   ```

   Com as quatro chaves preenchidas e `VITE_AUTH_MODE=firebase`, o botão **Entrar com Google** aparece no lugar do formulário dev.

### 4.3. O que precisa ser feito no console do Firebase (uma pessoa, uma vez)

1. Criar o projeto.
2. Em *Authentication → Sign-in method*, habilitar o provedor **Google**.
3. Em *Authentication → Settings → Authorized domains*, garantir `localhost` e `127.0.0.1`.
4. Gerar a service account (usada pelo Igor) e copiar as chaves web (usadas pelo Rafael).

---

## 5. Tabela-resumo: quem altera o quê

| Arquivo | Variável | Quem altera | Valor definitivo |
|---|---|---|---|
| `backend/.env` | `AUTH_MODE` | Igor | `firebase` |
| `backend/.env` | `ALLOW_DEV_AUTH` | Igor | `false` |
| `backend/.env` | `FIREBASE_SERVICE_ACCOUNT_PATH` | Igor | `./secrets/firebase-service-account.json` |
| `backend/secrets/firebase-service-account.json` | — | Igor | arquivo JSON do console |
| `frontend/.env` | `VITE_API_MODE` | Rafael | `api` |
| `frontend/.env` | `VITE_API_URL` | Rafael | `/api` |
| `frontend/.env` | `VITE_AUTH_MODE` | Rafael | `firebase` |
| `frontend/.env` | `VITE_FIREBASE_API_KEY` | Rafael | chave do console |
| `frontend/.env` | `VITE_FIREBASE_AUTH_DOMAIN` | Rafael | domínio do console |
| `frontend/.env` | `VITE_FIREBASE_PROJECT_ID` | Rafael | id do projeto |
| `frontend/.env` | `VITE_FIREBASE_APP_ID` | Rafael | id do app web |

Nenhum desses arquivos é versionado: `.env` e `backend/secrets/` estão no `.gitignore`.

---

## 6. Roteiro de verificação do app em execução

1. `docker compose up -d postgres` → container `healthy`.
2. `cd backend; npm run dev` → API em `3001`.
3. `cd frontend; npm run dev` → app em `5173`.
4. Abrir `http://127.0.0.1:5173`.
5. Entrar (Google ou modo dev).
6. A lista deve mostrar 3 desafios com selo de status.
7. Selecionar **Primeiros movimentos**; o cenário 7 × 5, os comandos e o código inicial aparecem.
8. Clicar em **Executar programa**: o personagem chega ao objetivo e a mensagem de sucesso aparece.
9. O cartão passa a **Concluído** e o resumo mostra `1 de 3 desafios concluídos`.
10. Recarregar a página: a sessão e o progresso permanecem.
11. Escrever `andar()` no editor e executar: mensagem de erro com a linha 2.
12. Clicar em **Sair**: volta para a tela de login.

No modo definitivo, o passo 5 usa a conta Google e o item 10 comprova a persistência no PostgreSQL.

---

## 7. Comandos de qualidade

```powershell
# Back-end
cd backend
npm run test        # 64 testes de integração
npm run coverage    # cobertura (limites de 80%)

# Front-end
cd frontend
npm run test        # 38 testes do núcleo
npm run coverage
npm run build
npm run e2e             # 8 testes End-to-End (modo local)
npm run e2e:fullstack   # 2 testes End-to-End contra API + PostgreSQL
```

O `e2e:fullstack` sobe a API e o Vite automaticamente; exige o PostgreSQL em execução e `backend/.env` válido.

---

## 8. Problemas frequentes

| Sintoma | Causa | Correção |
|---|---|---|
| `password authentication failed for user "movecode"` | conexão caindo na porta 5433 (PostgreSQL nativo do Windows) | confirmar que `DATABASE_URL` usa `5440` e recriar o container: `docker compose down; docker compose up -d postgres` |
| `ECONNREFUSED 127.0.0.1:5440` | container parado | `docker compose up -d postgres` |
| `DATABASE_URL não configurada` | falta `backend/.env` | `Copy-Item backend/.env.example backend/.env` |
| Lista de desafios vazia | seed não executado | `cd backend; npm run seed` |
| `403 FORBIDDEN` com token `dev:` | `ALLOW_DEV_AUTH=false` | alinhar back-end e front-end no mesmo modo |
| `503 AUTH_UNAVAILABLE` | token não-dev sem service account | configurar `FIREBASE_SERVICE_ACCOUNT_PATH` |
| `auth/unauthorized-domain` | domínio não autorizado no Firebase | adicionar `127.0.0.1` e `localhost` em *Authorized domains* |
| `auth/invalid-api-key` | chave errada no `frontend/.env` | corrigir as chaves e reiniciar o Vite |
| `401 UNAUTHENTICATED` mesmo logado | modos diferentes entre front e back | `VITE_AUTH_MODE` e `AUTH_MODE` precisam coincidir |
| Progresso não aparece após reload | `VITE_API_MODE=local` | usar `api` para persistir no banco |

---

## 9. Pendências conhecidas

1. **Dependências do front-end**: `npm audit` reporta 4 avisos altos originados em `@grpc/grpc-js <= 1.13.5`, dependência transitiva do Firestore dentro do pacote `firebase`. A aplicação usa apenas Authentication. **Não execute `npm audit fix --force`** (rebaixa o Firebase para 9.14.0, mudança incompatível). Opções para a semana de recuperação: aguardar a atualização do Firebase ou fixar `@grpc/grpc-js >= 1.14.0` via `overrides` no `frontend/package.json`, revalidando `npm run build`, `npm run test` e `npm run e2e`.
2. **Revisão visual manual** em desktop: coberta por testes automáticos em 480 px e por inspeção de capturas, mas não substitui a conferência humana no telão da apresentação.
