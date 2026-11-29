# MoveCode

Ferramenta web educacional para o ensino de lógica de programação: o aluno escreve um programa em **Portugol simplificado** e um personagem se movimenta por uma grade até o objetivo, com login Google e progresso salvo no servidor.

Projeto da disciplina **ES47C/IF66K — Oficina de Integração 2** (UTFPR), vinculado ao projeto de extensão **ELLP — Ensino Lúdico de Lógica e Programação**.

---

## Sumário

- [O que o sistema faz](#o-que-o-sistema-faz)
- [Desafios disponíveis](#desafios-disponíveis)
- [Linguagem Portugol do MoveCode](#linguagem-portugol-do-movecode)
- [Tecnologias](#tecnologias)
- [Arquitetura](#arquitetura)
- [Como executar](#como-executar)
- [Testes automatizados](#testes-automatizados)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Documentação](#documentação)
- [Equipe](#equipe)
- [Licença](#licença)

---

## O que o sistema faz

1. O visitante entra com a **conta Google** (Firebase Authentication).
2. Escolhe um **desafio** na lista, que mostra o status de cada um (pendente/concluído).
3. Escreve um programa em **Portugol** no editor com numeração de linhas.
4. Executa o programa: o personagem anda pelo cenário, passo a passo.
5. Recebe **feedback** claro: sucesso, objetivo não alcançado, erro de sintaxe (com a linha) ou movimento inválido (muro/limite).
6. Ao alcançar a bandeira, o **progresso é registrado** no PostgreSQL e permanece após recarregar a página.

Recursos de apoio: lista de comandos disponíveis, legenda do cenário, registro dos passos executados, atalho `Ctrl+Enter` para executar, `Tab` com quatro espaços e layout adaptado para telas estreitas (testado em 480 px).

## Desafios disponíveis

| id | Nome | Grade | Característica |
|---|---|---|---|
| `introducao-01` | Primeiros movimentos | 7 × 5 | 4 obstáculos e rota simples |
| `desvio-01` | Desvio de obstáculos | 7 × 5 | escada de blocos a contornar |
| `corredor-01` | Corredor estreito | 9 × 7 | labirinto com 24 muros e **uma única passagem** (18 movimentos, com becos sem saída) |

## Linguagem Portugol do MoveCode

Todo programa começa com `inicio`, tem ao menos um comando e termina com `fim`. Um comando por linha.

| Comando | Ação |
|---|---|
| `frente()` | uma célula para cima (`y - 1`) |
| `tras()` | uma célula para baixo (`y + 1`) |
| `direita()` | uma célula para a direita (`x + 1`) |
| `esquerda()` | uma célula para a esquerda (`x - 1`) |

Exemplo:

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

Regras: comandos são sensíveis a maiúsculas/minúsculas; parênteses são obrigatórios; comentários, variáveis, laços e condicionais não fazem parte desta versão. A especificação completa está em [docs/requisitos.md](docs/requisitos.md).

## Tecnologias

| Camada | Tecnologias |
|---|---|
| Front-end | HTML, CSS, JavaScript (ES Modules), Vite |
| Núcleo do jogo | JavaScript puro (interpretador e motor, sem DOM) |
| API | Node.js 24, Express, `pg`, `cors`, `dotenv` |
| Banco de dados | PostgreSQL 16 (Docker Compose) |
| Autenticação | Firebase Authentication (Google) + `firebase-admin` |
| Testes | Vitest (unitário e integração), Supertest, Playwright (E2E) |
| Processo | Git, GitHub (issues, PRs, Projects) |

## Arquitetura

Arquitetura cliente-servidor em quatro blocos: interface, núcleo puro do jogo (interpretador + motor), API REST e persistência/identidade. O navegador executa a lógica do jogo; o servidor cuida de dados e de validar a identidade.

```text
navegador (5173) ──/api (proxy)──► API Express (3001) ──SQL──► PostgreSQL (5440)
        │                                  │
        └── popup Google ──► Firebase Auth ◄┘ (verificação de ID token)
```

O diagrama completo, as camadas, o modelo de dados e as decisões arquiteturais estão em [docs/arquitetura.md](docs/arquitetura.md).

## Como executar

O guia completo, em formato de aula passo a passo (instalação, banco, API, front-end, login e testes), está em **[docs/execucao.md](docs/execucao.md)**.

Resumo:

```powershell
# 1. banco de dados (raiz do projeto)
docker compose up -d postgres

# 2. API
cd backend
npm install
Copy-Item .env.example .env
npm run migrate
npm run seed
npm run dev          # http://127.0.0.1:3001
```

```powershell
# 3. front-end (outro terminal)
cd frontend
npm install
Copy-Item .env.example .env
npm run dev          # http://127.0.0.1:5173
```

Abra <http://127.0.0.1:5173> e entre com a conta Google.

**Sem Firebase configurado?** A aplicação funciona em modo de desenvolvimento: no `backend/.env` use `AUTH_MODE=dev` e `ALLOW_DEV_AUTH=true`; no `frontend/.env` use `VITE_AUTH_MODE=dev`. A tela de login passa a pedir nome e e-mail.

### Pré-requisitos

- Node.js `>= 24.14.0` (versão de referência em [`.nvmrc`](.nvmrc))
- npm 11
- Docker Desktop em execução
- Git

## Testes automatizados

| Suíte | Ferramenta | Testes | Cobertura |
|---|---|---|---|
| Núcleo do jogo (interpretador + motor) | Vitest | 38 | 100% stmts · 98,66% branches |
| API (rotas, validação, auth, repositórios) | Vitest + Supertest + PostgreSQL | 64 | 93,72% stmts · 86,91% branches |
| Ponta a ponta (modo local) | Playwright | 9 | — |
| Ponta a ponta (API + banco) | Playwright | 2 | — |

```powershell
cd backend  && npm run test && npm run coverage
cd frontend && npm run test && npm run coverage && npm run build
cd frontend && npm run e2e && npm run e2e:fullstack
```

Os limites de cobertura (80% em statements, branches, functions e lines) estão configurados no Vitest dos dois projetos: se a cobertura cair, o comando falha. A estratégia completa está em [docs/testes.md](docs/testes.md).

## Estrutura do repositório

```text
oficina-de-integracao-2/
├── docker-compose.yml        # PostgreSQL 16 (porta 5440) + banco de testes
├── docker/init/              # script que cria o banco movecode_test
├── backend/                  # API REST Express + PostgreSQL + Firebase Admin
│   ├── src/app.js            # montagem do Express
│   ├── src/server.js         # bootstrap (migra, faz seed, sobe o servidor)
│   ├── src/auth/             # verificação Firebase e modo dev
│   ├── src/db/               # pool, migrações e seed
│   ├── src/repositories/     # acesso a dados
│   ├── src/routes/           # endpoints da API
│   ├── src/validation/       # validação de desafios
│   └── src/__tests__/        # testes de integração
├── frontend/                 # interface Vite
│   ├── index.html            # login, lista de desafios, cenário e editor
│   ├── src/app.js            # orquestração de sessão e desafios
│   ├── src/core/             # interpretador e motor (puros, com testes)
│   ├── src/services/         # env, authProvider e apiClient
│   ├── src/ui/               # authView, challengeListView, controller, renderBoard
│   ├── src/data/             # desafios locais
│   └── e2e/                  # testes Playwright
└── docs/                     # requisitos, arquitetura, testes, cronograma, execução
```

## Documentação

| Documento | Conteúdo |
|---|---|
| [Como executar](docs/execucao.md) | aula passo a passo para instalar, rodar e logar |
| [Arquitetura](docs/arquitetura.md) | diagramas, camadas, modelo de dados, contrato da API |
| [Requisitos](docs/requisitos.md) | requisitos funcionais, não funcionais, regras de negócio |
| [Testes](docs/testes.md) | estratégia, arquivos de teste, cobertura e lacunas |
| [Tecnologias](docs/tecnologias.md) | escolhas e justificativas |
| [Cronograma](docs/cronograma.md) | fases, sprints e reviews |
| [Aderência à proposta](docs/aderencia-proposta.md) | conformidade com a proposta da disciplina |

## Equipe

| Integrante | Responsabilidades |
|---|---|
| Igor Busquim | interpretador Portugol, motor de movimentação, API REST, PostgreSQL, autenticação, testes de integração |
| Rafael Spitzer | interface, cenário e editor, integração com a API, lista de desafios, progresso, melhorias de UI, testes E2E |

O histórico preserva a autoria individual (`git shortlog -sne`, consolidado por [`.mailmap`](.mailmap)).

## Licença

Distribuído sob a licença MIT. Consulte [LICENSE](LICENSE).
