# Aula: como executar o MoveCode

Este documento é uma **aula passo a passo**. Ao final, você terá o MoveCode rodando no seu computador, conseguirá entrar com uma conta Google, concluir um desafio e ver o progresso salvo.

- **Tempo estimado:** 15 a 20 minutos na primeira vez (a maior parte é download).
- **Nível:** nenhum conhecimento prévio do projeto é necessário.
- **Sistema usado na aula:** Windows 11 com PowerShell. No macOS/Linux os comandos são os mesmos, trocando apenas os detalhes de instalação das ferramentas.

> Se você quer apenas ver funcionando rápido, vá direto ao **Roteiro resumido** (seção 12) e volte aqui se algo der errado.

---

## 1. O que você vai montar

O MoveCode tem três peças que rodam juntas:

| Peça | O que é | Onde roda |
|---|---|---|
| **Front-end** | A tela que você vê (login, lista de desafios, cenário, editor) | navegador, `http://127.0.0.1:5173` |
| **API** | Recebe pedidos do front e responde com desafios e progresso | terminal, `http://127.0.0.1:3001` |
| **Banco de dados** | Guarda usuários, desafios e progresso | container Docker, `127.0.0.1:5440` |

Fluxo: o navegador pede `/api/...` ao front-end; o Vite repassa para a API; a API conversa com o PostgreSQL. O login é feito pelo Firebase (Google) no navegador e validado pela API.

```text
navegador (5173) ──/api──► API (3001) ──SQL──► PostgreSQL (5440)
       │
       └── popup do Google ──► Firebase Authentication
```

---

## 2. Antes de começar: instalar as ferramentas

Você precisa de quatro coisas instaladas.

### 2.1 Git

Baixe em <https://git-scm.com/downloads> e instale com as opções padrão.

### 2.2 Node.js (versão 24 ou superior)

Baixe em <https://nodejs.org/> a versão **LTS 24**. O instalador já inclui o `npm`.

> O projeto exige `node >= 24.14.0`. Versões antigas fazem a instalação falhar com aviso `EBADENGINE`.

### 2.3 Docker Desktop

Baixe em <https://www.docker.com/products/docker-desktop/> e instale.

**Importante:** depois de instalar, **abra o Docker Desktop** e espere o ícone da baleia ficar estável. Docker parado é a causa número 1 de erro nesta aula.

### 2.4 Conferir tudo

Abra o **PowerShell** (menu Iniciar → digite `powershell`) e execute:

```powershell
git --version
node -v
npm -v
docker --version
docker compose version
```

Resultado esperado (números podem variar, o importante é não dar erro):

```text
git version 2.53.0.windows.1
v24.14.0
11.9.0
Docker version 29.5.3, build d1c06ef
Docker Compose version v5.1.4
```

Se algum comando disser "não é reconhecido", feche e reabra o PowerShell. Se continuar, reinstale a ferramenta e reinicie o computador.

---

## 3. Passo 1 — Baixar o projeto

```powershell
cd C:\projetos
git clone https://github.com/ibusquim/oficina-de-integracao-2.git
cd oficina-de-integracao-2
```

O que você deve ver na pasta: `backend/`, `frontend/`, `docs/`, `docker-compose.yml`, `README.md`.

---

## 4. Passo 2 — Subir o banco de dados

Ainda na raiz do projeto:

```powershell
docker compose up -d postgres
docker compose ps
```

- `up -d` diz ao Docker para baixar a imagem do PostgreSQL (só na primeira vez) e iniciar em segundo plano.
- `ps` mostra o estado.

Resultado esperado:

```text
NAME                IMAGE                STATUS                    PORTS
movecode-postgres   postgres:16-alpine   Up (healthy)              0.0.0.0:5440->5432/tcp
```

Espere aparecer **`healthy`**. Se estiver `starting`, aguarde alguns segundos e rode `docker compose ps` de novo.

> **Por que 5440 e não 5432?** Porque muitos computadores já têm um PostgreSQL instalado usando a porta padrão; 5440 evita conflito. Na primeira execução o Docker também cria automaticamente o banco de testes `movecode_test`.

---

## 5. Passo 3 — Preparar e iniciar a API (back-end)

### 5.1 Instalar dependências

```powershell
cd backend
npm install
```

Aguarde o download (cerca de 300 pacotes). No final deve aparecer `found 0 vulnerabilities`.

### 5.2 Criar o arquivo de configuração

```powershell
Copy-Item .env.example .env
```

O arquivo `.env` guarda endereços e modos de autenticação. Ele **não vai para o GitHub** (contém configuração local). O conteúdo padrão já funciona para esta aula:

```dotenv
PORT=3001
NODE_ENV=development
DATABASE_URL=postgres://movecode:movecode@127.0.0.1:5440/movecode
DATABASE_URL_TEST=postgres://movecode:movecode@127.0.0.1:5440/movecode_test
AUTH_MODE=firebase
ALLOW_DEV_AUTH=false
FIREBASE_SERVICE_ACCOUNT_PATH=./secrets/firebase-service-account.json
```

Duas escolhas possíveis, explicadas na seção 7:

- **Login com Google:** mantenha `AUTH_MODE=firebase` e coloque a credencial em `backend/secrets/firebase-service-account.json`.
- **Entrar sem Google (modo dev):** troque para `AUTH_MODE=dev` e `ALLOW_DEV_AUTH=true`.

### 5.3 Criar as tabelas e os desafios

```powershell
npm run migrate
npm run seed
```

Resultado esperado:

```text
Migração aplicada: 001_init.sql
Migrações concluídas.
Seed concluído: 3 desafio(s) sincronizado(s).
```

- `migrate` cria as tabelas `usuarios`, `desafios`, `progresso` e o controle de migrações.
- `seed` insere os três desafios. Pode ser executado quantas vezes quiser: ele atualiza em vez de duplicar.

### 5.4 Iniciar a API

```powershell
npm run dev
```

Resultado esperado:

```text
MoveCode API em http://127.0.0.1:3001 (auth: firebase)
```

**Deixe este terminal aberto.** Ele é o servidor da API. Para conferir rapidamente, abra outro PowerShell e rode:

```powershell
curl.exe http://127.0.0.1:3001/api/health
```

Resposta esperada: `{"status":"ok","database":"up","authMode":"firebase","version":"0.2.0"}`.

---

## 6. Passo 4 — Preparar e iniciar o front-end

Abra **um segundo terminal PowerShell** (o primeiro continua com a API) e execute:

```powershell
cd C:\projetos\oficina-de-integracao-2\frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Resultado esperado:

```text
VITE v8.3.4  ready in 300 ms
➜  Local:   http://127.0.0.1:5173/
```

### O que deve estar no `frontend/.env`

Para a aula completa (API + login Google):

```dotenv
VITE_API_MODE=api
VITE_API_URL=/api
VITE_AUTH_MODE=firebase
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_APP_ID=...
```

Para testar sem Google, use:

```dotenv
VITE_API_MODE=api
VITE_API_URL=/api
VITE_AUTH_MODE=dev
```

> Se `VITE_AUTH_MODE=auto` (padrão do exemplo) e as quatro chaves estiverem vazias, a aplicação cai automaticamente no modo dev — ou seja, **sempre é possível abrir a aplicação**, mesmo sem Firebase configurado.

**Sempre que alterar `.env`, pare o Vite (`Ctrl+C`) e rode `npm run dev` novamente** — as variáveis `VITE_*` são lidas na inicialização.

---

## 7. Passo 5 — Abrir a aplicação e entrar

1. No navegador, abra **<http://127.0.0.1:5173>**.
2. Você deve ver a tela de entrada com o cartão "Entre para começar seus desafios".

### 7.1 Caminho A — Login com Google (modo definitivo)

Pré-requisitos (feitos uma vez pelo responsável do projeto):

1. Projeto criado no console do Firebase.
2. Provedor **Google** habilitado em *Authentication → Sign-in method*.
3. `localhost` e `127.0.0.1` listados em *Authentication → Settings → Authorized domains*.
4. Chaves web no `frontend/.env` e service account em `backend/secrets/firebase-service-account.json`.

Na tela:

1. Clique em **Entrar com Google**.
2. Escolha a conta na janela do Google.
3. Autorize o acesso.
4. A janela fecha e a aplicação entra.

O que acontece por trás: o Firebase devolve um *ID token*; o front envia esse token em cada chamada (`Authorization: Bearer ...`); a API valida com o `firebase-admin` e cria o usuário na tabela `usuarios` no primeiro acesso.

> Se aparecer no console do navegador `Cross-Origin-Opener-Policy policy would block the window.closed call`, **ignore**: é um aviso do SDK do Firebase sobre o popup e não impede o login.

### 7.2 Caminho B — Entrada em modo dev (sem Google)

Use quando não houver Firebase configurado.

1. No `backend/.env`: `AUTH_MODE=dev` e `ALLOW_DEV_AUTH=true` → reinicie a API.
2. No `frontend/.env`: `VITE_AUTH_MODE=dev` → reinicie o Vite.
3. Na tela de entrada, preencha **Nome** (ex.: `Aluno`) e **E-mail** (ex.: `aluno@exemplo.com`).
4. Clique em **Entrar em modo dev**.

O modo dev existe para desenvolvimento e testes automatizados. Em produção ele deve ficar desligado (`ALLOW_DEV_AUTH=false`).

---

## 8. Passo 6 — Jogar um desafio

1. Depois do login aparece a lista com **3 desafios**: *Primeiros movimentos* (7 × 5), *Desvio de obstáculos* (7 × 5) e *Corredor estreito* (9 × 7, um labirinto com 24 muros e uma única passagem).
2. O primeiro desafio já é carregado automaticamente no cenário.
3. Observe as partes da tela:
   - **Cenário**: robô (🤖), muros (🧱), bandeira (🏁) e a posição inicial (S).
   - **Comandos disponíveis**: a lista dos quatro comandos.
   - **Editor**: o programa em Portugol, com numeração de linhas.
   - **Passos da execução**: o registro do que foi executado.
4. Clique em **Executar programa** (ou `Ctrl+Enter`).
5. O robô se move célula por célula e a mensagem **"Parabéns! Você alcançou o objetivo do desafio."** aparece.
6. O selo do desafio muda para **Concluído** e o resumo passa a **"1 de 3 desafios concluídos"**.
7. **Recarregue a página (F5)**: a sessão continua e o desafio permanece concluído — prova de que o progresso está no PostgreSQL, não só na tela.

### 8.1 Programa de exemplo (desafio 1)

```portugol
inicio
    frente()
    frente()
    frente()
    direita()
    direita()
    direita()
    direita()
fim
```

### 8.2 Gabarito do labirinto (desafio 3)

```portugol
inicio
    direita()
    direita()
    direita()
    direita()
    direita()
    direita()
    frente()
    frente()
    esquerda()
    esquerda()
    frente()
    frente()
    frente()
    frente()
    direita()
    direita()
    direita()
    direita()
fim
```

No labirinto existe **um único caminho** até a bandeira; os outros trechos terminam em becos sem saída.

---

## 9. Passo 7 — Provocar erros de propósito (para entender o feedback)

| Situação | O que digitar | O que deve acontecer |
|---|---|---|
| Comando inexistente | `andar()` no lugar de `frente()` | mensagem de erro com o número da linha e o selo **Erro no código** |
| Falta de parênteses | `frente` | erro de sintaxe na linha correspondente |
| Bater no muro | qualquer movimento contra um 🧱 | execução interrompida com **Execução interrompida** |
| Sair da grade | vários `frente()` a partir do topo | mensagem de limite do cenário |

Use **Reiniciar cenário** para voltar ao início e limpar o registro.

---

## 10. Passo 8 — Rodar os testes automatizados

Com o banco no ar, em um terceiro terminal:

### 10.1 Back-end (API)

```powershell
cd C:\projetos\oficina-de-integracao-2\backend
npm run test
npm run coverage
```

Esperado: **64 testes aprovados** em 10 arquivos e cobertura acima de 80% (atualmente 93,72% de statements e 86,91% de branches). O relatório HTML fica em `backend/coverage/index.html`.

### 10.2 Front-end (núcleo + E2E)

```powershell
cd C:\projetos\oficina-de-integracao-2\frontend
npm run test          # 38 testes do interpretador e do motor
npm run coverage      # cobertura do núcleo (limite de 80%)
npm run build         # gera dist/
npm run e2e           # 9 testes de ponta a ponta no navegador
npm run e2e:fullstack # 2 testes de ponta a ponta contra API + PostgreSQL
```

Na primeira vez que rodar `npm run e2e`, o Playwright baixa o navegador de teste:

```powershell
npx playwright install chromium
```

`npm run e2e` sobe o Vite sozinho e não precisa da API. `npm run e2e:fullstack` sobe a própria API — por isso o PostgreSQL precisa estar rodando.

---

## 11. Passo 9 — Encerrar tudo

1. Em cada terminal com servidor, pressione `Ctrl+C`.
2. Para parar o banco sem apagar dados:

```powershell
cd C:\projetos\oficina-de-integracao-2
docker compose stop postgres
```

3. Para parar e remover o container (os dados continuam no volume):

```powershell
docker compose down
```

4. Para apagar também os dados (recomeça do zero na próxima vez):

```powershell
docker compose down -v
```

Na próxima aula, basta repetir: `docker compose up -d postgres`, `npm run dev` no `backend/` e `npm run dev` no `frontend/`.

---

## 12. Roteiro resumido (cola)

```powershell
# terminal 1 (raiz do projeto)
docker compose up -d postgres
cd backend
npm install
Copy-Item .env.example .env
npm run migrate
npm run seed
npm run dev
```

```powershell
# terminal 2
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Abra <http://127.0.0.1:5173> e clique em **Entrar com Google** (ou preencha nome/e-mail no modo dev).

---

## 13. Problemas comuns

| Mensagem / sintoma | Causa | Solução |
|---|---|---|
| `docker: command not found` | Docker Desktop não instalado | instalar e abrir o Docker Desktop |
| `failed to connect to the docker API ... daemon is running` | Docker Desktop fechado | abrir o Docker Desktop e esperar estabilizar |
| `password authentication failed for user "movecode"` | conexão caindo em outro PostgreSQL do computador | confirmar `DATABASE_URL` com porta **5440**; `docker compose down; docker compose up -d postgres` |
| `ECONNREFUSED 127.0.0.1:5440` | container parado | `docker compose up -d postgres` |
| `DATABASE_URL não configurada` | faltou criar `backend/.env` | `Copy-Item backend\.env.example backend\.env` |
| Lista de desafios vazia | seed não executado | `cd backend; npm run seed` |
| `502 Bad Gateway` no navegador ao entrar | a API não estava no ar | subir o `backend` e recarregar a página |
| `401 UNAUTHENTICATED` depois de logar | modos diferentes entre front e back | `VITE_AUTH_MODE` e `AUTH_MODE` precisam combinar |
| `403 FORBIDDEN` no modo dev | `ALLOW_DEV_AUTH=false` | usar `AUTH_MODE=dev` + `ALLOW_DEV_AUTH=true` e reiniciar |
| `503 AUTH_UNAVAILABLE` | token do Google sem service account configurada | colocar o JSON em `backend/secrets/` |
| `auth/unauthorized-domain` | domínio não autorizado no Firebase | adicionar `localhost` e `127.0.0.1` |
| `auth/invalid-api-key` | chave errada no `frontend/.env` | corrigir e reiniciar o Vite |
| Tela de login não some após entrar | página em cache antigo | `Ctrl+F5` |
| Progresso não persiste ao recarregar | `VITE_API_MODE=local` | usar `VITE_API_MODE=api` |
| Porta 5173 ou 3001 ocupada | outra instância rodando | fechar o outro terminal ou usar `--port 5174` |

---

## 14. Checklist final da aula

- [ ] `docker compose ps` mostra `movecode-postgres` como `healthy`
- [ ] `npm run migrate` e `npm run seed` concluíram sem erro
- [ ] API responde `{"status":"ok","database":"up"}`
- [ ] Aplicação abre em `http://127.0.0.1:5173`
- [ ] Login funcionou (Google ou modo dev)
- [ ] 3 desafios listados com selo de status
- [ ] Desafio concluído com mensagem de sucesso
- [ ] Progresso mantido após recarregar a página
- [ ] `npm run test` (back-end e front-end) e `npm run e2e` aprovados

---

## 15. Glossário rápido

| Termo | Significado |
|---|---|
| **Portugol simplificado** | subconjunto da linguagem Portugol usado pelo MoveCode (`inicio`, comandos, `fim`) |
| **Núcleo** | interpretador + motor de movimentação, sem interface |
| **ID token** | credencial temporária emitida pelo Firebase após o login |
| **Service account** | credencial do servidor que permite à API validar tokens |
| **Modo dev** | autenticação simulada, apenas para desenvolvimento |
| **Migração** | arquivo SQL versionado que cria/atualiza tabelas |
| **Seed** | carga inicial de dados (os desafios) que pode ser reaplicada |
| **E2E** | teste de ponta a ponta, com navegador real |

---

## 16. Próximos documentos

- [Arquitetura](arquitetura.md) — como o sistema é organizado por dentro
- [Estratégia de testes](testes.md) — o que cada suíte cobre
- [Requisitos](requisitos.md) — o que o sistema deve fazer
- [Aderência à proposta](aderencia-proposta.md) — conformidade com a proposta da disciplina
