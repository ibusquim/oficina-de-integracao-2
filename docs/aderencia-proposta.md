# Aderência à proposta do professor

Referência: **Proposta de Projeto — ES47C/IF66K Oficina de Integração 2 (Prof. Antonio Carlos Fernandes da Silva)**.

Este documento confronta cada exigência da proposta com a evidência existente no repositório, para a avaliação de sprint review e para a etapa de recuperação.

---

## 1. Escolha da proposta (uma das quatro)

| Opção da proposta | Situação |
|---|---|
| Blocos que geram Portugol/C | não escolhida |
| Tradução Arduino → blocos | não escolhida |
| Personagem com controle por botões/setas | não escolhida |
| **Personagem controlado por código em Portugol** | **escolhida** |

**Evidência:** [`README.md`](../README.md:1), [`docs/requisitos.md`](../docs/requisitos.md:42) (sintaxe Portugol), [`frontend/src/core/interpreter.js`](../frontend/src/core/interpreter.js:1), [`frontend/src/core/engine.js`](../frontend/src/core/engine.js:1).

**Status:** atende.

---

## 2. Exigência transversal: cadastro de usuário e login com Google

| Item | Evidência | Status |
|---|---|---|
| Cadastro implícito no primeiro login (upsert por `firebase_uid`) | [`backend/src/repositories/userRepository.js`](../backend/src/repositories/userRepository.js:16), [`backend/src/middleware/createRequireAuth.js`](../backend/src/middleware/createRequireAuth.js:1) | atende |
| Login com Google (Firebase Authentication) | [`frontend/src/services/authProvider.js`](../frontend/src/services/authProvider.js:1) | atende |
| Verificação de token no servidor | [`backend/src/auth/firebaseVerifier.js`](../backend/src/auth/firebaseVerifier.js:1) | atende |
| Modo de desenvolvimento sem credenciais (fallback) | `AUTH_MODE=dev` / `ALLOW_DEV_AUTH`, desligado por padrão | atende (extra) |

Observação: o cadastro não tem tela própria porque o provedor Google é a fonte de identidade — o usuário é criado automaticamente na tabela `usuarios`. Isso é compatível com "cadastro dos usuários e login com o google".

**Status:** atende.

---

## 3. Fase de planejamento — artefatos exigidos

A proposta pede um repositório com: README, arquivos de configuração do ambiente, definição dos testes automatizados e diagrama de arquitetura; além dos requisitos funcionais.

| Artefato | Evidência | Status |
|---|---|---|
| README | [`README.md`](../README.md:1) (instalação, execução, testes, links) | atende |
| Configuração do ambiente | [`.nvmrc`](../.nvmrc:1), [`docker-compose.yml`](../docker-compose.yml:1), [`backend/.env.example`](../backend/.env.example:1), [`frontend/.env.example`](../frontend/.env.example:1), [`frontend/vite.config.js`](../frontend/vite.config.js:1), [`frontend/vitest.config.js`](../frontend/vitest.config.js:1), [`backend/vitest.config.js`](../backend/vitest.config.js:1) | atende |
| Definição dos testes automatizados | [`docs/testes.md`](../docs/testes.md:1) + suítes implementadas | atende |
| Diagrama de arquitetura | [`docs/arquitetura.md`](../docs/arquitetura.md:19) (diagrama em texto) | atende |
| Requisitos funcionais | [`docs/requisitos.md`](../docs/requisitos.md:17) (RF01–RF16, RNF, RN) e issues #1–#5 | atende |
| Cronograma | [`docs/cronograma.md`](../docs/cronograma.md:1) | atende |
| Tecnologias | [`docs/tecnologias.md`](../docs/tecnologias.md:1) | atende |

Risco baixo: a proposta menciona "repositório dos requisitos funcionais". Os requisitos estão versionados em `docs/requisitos.md` **no mesmo repositório** e rastreados pelas issues #1–#5. Se o professor exigir repositório separado, basta criar um repositório espelho com esse arquivo.

**Status:** atende.

---

## 4. Implementação — Scrum, sprints, issues e Kanban

| Exigência | Evidência | Status |
|---|---|---|
| Metodologia Scrum com **dois sprints** | [`docs/cronograma.md`](../docs/cronograma.md:16) (Sprint 1), [:54](../docs/cronograma.md:54) (Sprint 2) | atende |
| Sprint review ao final de cada sprint | seções "Sprint 1 Review" e "Sprint 2 Review" no cronograma | atende |
| Backlog derivado do planejamento | 21 issues, todas fechadas: #1–#5 (planejamento), #6–#11 (Sprint 1), #15, #17–#23, #25, #29 (Sprint 2) | atende |
| Funcionalidades documentadas como **issues** | issues com rótulos `sprint-1`, `sprint2`/`sprint-2`, `igor`, `rafael`, `core`, `tests`, `frontend` | atende |
| Issues resolvidas com **commits** no GitHub | PRs #12, #13, #14, #16, #24, #26, #28, #30, #31 com merge na `main`; issues fechadas por `Closes #…` | atende |
| Kanban | GitHub Projects **habilitado** no repositório; quadro não verificável por linha de comando sem o escopo `read:project` | **verificar** |

Ação recomendada: abrir a aba **Projects** do repositório e confirmar que o quadro (Backlog / A fazer / Em andamento / Concluído) reflete as issues dos dois sprints. O board pode ser criado a partir da própria lista de issues, arrastando os cartões.

**Status:** atende, com 1 item a confirmar.

---

## 5. Teste de Software e cobertura

| Exigência | Evidência | Números |
|---|---|---|
| Scripts de teste automatizados para as funcionalidades | [`frontend/src/core/__tests__/`](../frontend/src/core/__tests__/interpreter.test.js:1), [`backend/src/__tests__/`](../backend/src/__tests__/auth.test.js:1), [`frontend/e2e/local-flow.spec.js`](../frontend/e2e/local-flow.spec.js:1) | 38 + 64 + 11 testes |
| Estratégias apropriadas por camada | unitários (Vitest), integração de API (Supertest), ponta a ponta (Playwright) | [`docs/testes.md`](../docs/testes.md:1) |
| Métrica de cobertura | `npm run coverage` nos dois projetos | core 98,66% branches; backend 86,91% branches |
| Limites mínimos configurados | thresholds de 80% em statements, branches, functions e lines | [`frontend/vitest.config.js`](../frontend/vitest.config.js:17), [`backend/vitest.config.js`](../backend/vitest.config.js:19) |

Lacuna identificada: a cobertura do front-end mede **apenas `src/core/**`**. Os módulos `src/services/` (`apiClient`, `authProvider`, `env`) e `src/ui/` são exercitados pelos testes E2E, mas não aparecem no relatório de cobertura.

Ação recomendada (semana de recuperação): incluir testes unitários para `env.js`, `apiClient.js` (modo `local` e tratamento de erro HTTP) e `authProvider.js` (modo `dev`), ampliando o `include` da cobertura.

**Status:** atende, com lacuna de cobertura no front-end de serviços/UI.

---

## 6. Arquitetura

| Exigência | Evidência | Status |
|---|---|---|
| Implementação conforme arquitetura de planejamento | [`docs/arquitetura.md`](../docs/arquitetura.md:1) prevê front-end, interpretador, motor, back-end, banco e autenticação; todos existem | atende |
| Separação interface × lógica (testabilidade) | núcleo puro em [`frontend/src/core/`](../frontend/src/core/engine.js:1), sem DOM | atende |
| Back-end com API REST + PostgreSQL | [`backend/src/app.js`](../backend/src/app.js:1), [`backend/src/db/migrations/001_init.sql`](../backend/src/db/migrations/001_init.sql:1) | atende |
| Autenticação Firebase | [`backend/src/auth/`](../backend/src/auth/createTokenVerifier.js:1) | atende |

### 6.1 Aderência às disciplinas integradas

| Disciplina | Como aparece no projeto |
|---|---|
| Banco de Dados | modelagem relacional (usuarios, desafios, progresso), migrações versionadas, SQL parametrizado, restrições e chaves estrangeiras |
| Programação Web (Front) | Vite, ES Modules, renderização de grade, estados de UI, acessibilidade |
| Programação Web (Back) | API REST Express, middlewares, autenticação por token, CORS |
| Teste de Software | testes unitários, de integração e E2E; cobertura com limites |
| Gerência de Configuração | Git/GitHub, branches por funcionalidade, PRs com revisão, `.gitignore`, versionamento exato de dependências, `.mailmap` |
| Arquitetura de Software | separação em camadas, núcleo independente de DOM, repositórios isolando SQL, contratos de API documentados |
| Gerenciamento de Projeto | backlog em issues por sprint, cronograma, quadros e critérios de aceite |
| POO 1 e 2 | uso de módulos ES, fábricas (`createApp`, `createUserRepository`) e injeção de dependência (verificadores e repositórios testáveis). **Não há hierarquia de classes** — é o ponto mais frágil frente à proposta |

Ação recomendada: registrar explicitamente esse mapeamento na apresentação e, se o professor exigir, extrair uma camada de domínio com classes (`Desafio`, `Progresso`, `Jogador`) na recuperação.

**Status:** atende, com ressalva de ênfase em orientação a objetos.

---

## 7. Avaliação individual por autoria

| Item | Evidência | Status |
|---|---|---|
| Contribuições individuais rastreáveis | autoria preservada nos squash merges (`git log --format="%an"`): Rafael Spitzer e Igor Busquim aparecem como autores dos respectivos PRs | atende |
| Identidades duplicadas no histórico | havia 4 nomes para 2 pessoas; corrigido com [`.mailmap`](../.mailmap:1) | atende |

Para conferir: `git shortlog -sne` (agora consolida em 2 linhas).

**Status:** atende.

---

## 8. Entregas fora do repositório (dependem dos alunos)

| Exigência | Status |
|---|---|
| Reuniões com o professor no mínimo a cada 2 semanas | ação humana (não rastreável no código) |
| Vídeo de até 5 minutos por sprint (execução + testes + funcionalidades) | **pendente** — gravar ao final de cada sprint |
| Ajustes solicitados após a avaliação inicial (semana de recuperação, 1 semana) | previsto em [`docs/cronograma.md`](../docs/cronograma.md:75) |

---

## 9. Resumo

| Grupo de exigência | Situação |
|---|---|
| Proposta escolhida e respeitada | atende |
| Cadastro + login Google | atende |
| Artefatos do planejamento | atende |
| Scrum, 2 sprints, issues resolvidas por commits | atende |
| Kanban | confirmar o quadro no GitHub Projects |
| Testes e cobertura | atende; ampliar cobertura do front-end (services/UI) |
| Arquitetura e disciplinas integradas | atende; POO é o ponto a reforçar |
| Autoria individual | atende (`.mailmap` incluído) |
| Vídeo de 5 min por sprint | pendente (ação humana) |

## 10. Checklist para a semana de recuperação

- [ ] Criar/confirmar o Kanban no GitHub Projects com as colunas Backlog, A fazer, Em andamento, Concluído
- [ ] Gravar o vídeo de 5 minutos (execução, testes, funcionalidades)
- [ ] Testes unitários para `frontend/src/services/**` e ampliar o `include` da cobertura
- [ ] Reforçar POO: extrair camada de domínio com classes, se exigido pelo professor
- [ ] Adicionar pipeline de CI (GitHub Actions) executando testes do back-end e do front-end
- [ ] Tratar os avisos do `npm audit` (`@grpc/grpc-js`) sem `--force`
