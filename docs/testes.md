# Estratégia de Testes

Documento atualizado conforme a implementação atual (Sprint 2 concluída).

## 1. Objetivo

Garantir que as regras de negócio do MoveCode — interpretação do Portugol, movimentação, progresso e autenticação — sejam verificadas automaticamente, com cobertura medida e limites que quebram a execução quando caem abaixo da meta.

## 2. Pirâmide adotada

```text
        ┌───────────────────────────────┐
        │  E2E (Playwright)             │  11 testes
        │  navegador real + app completo│
        ├───────────────────────────────┤
        │  Integração (Vitest+Supertest)│  64 testes
        │  rotas + PostgreSQL real      │
        ├───────────────────────────────┤
        │  Unitários (Vitest)           │  38 testes
        │  interpretador e motor        │
        └───────────────────────────────┘
```

| Camada | Ferramenta | O que valida | Não valida |
|---|---|---|---|
| Unitário | Vitest (ambiente `node`) | sintaxe Portugol, conversão em instruções, mensagens de erro com linha, movimentação, colisão, limites, objetivo | interface, HTTP, banco |
| Integração | Vitest + Supertest + PostgreSQL real | status HTTP, contratos de resposta, validação de payload, autenticação, persistência e isolamento por usuário | navegador |
| E2E | Playwright (Chromium) | login, lista de desafios, execução com animação, mensagens de erro, progresso, layout estreito | unidade isolada |

## 3. Testes unitários — núcleo do jogo

Arquivos:

- `frontend/src/core/__tests__/interpreter.test.js` — **15 testes**: comandos válidos, linhas vazias, numeração original, quebras de linha do Windows, programa vazio, ausência de `inicio`/`fim`, comandos desconhecidos, parênteses obrigatórios, diferença entre maiúsculas e minúsculas, `inicio` repetido, `fim` no meio.
- `frontend/src/core/__tests__/engine.test.js` — **23 testes**: os quatro movimentos, ordem de execução, limites da grade, colisão com obstáculo, preservação da última posição válida, interrupção no primeiro erro, chegada ao objetivo, cenário já concluído, instrução desconhecida, imutabilidade dos argumentos, validação de cenário.

Comandos:

```powershell
cd frontend
npm run test          # 38 testes
npm run coverage      # relatório + limites
```

Cobertura atual do núcleo: **100% statements · 98,66% branches · 100% functions · 100% lines** (limite de 80% em todas as métricas, configurado em `frontend/vitest.config.js`).

## 4. Testes de integração — API

Arquivos em `backend/src/__tests__/`:

| Arquivo | Testes | Cobre |
|---|---|---|
| `health.test.js` | 3 | `/api/health` com banco disponível e indisponível, rota inexistente (404) |
| `auth.test.js` | 6 | ausência/invalidade de token, criação do usuário no primeiro acesso, idempotência, atualização de nome, JSON malformado |
| `challengeValidation.test.js` | 14 | validação de payload por campo (id, título, descrição, dificuldade, dimensões, posições, obstáculos, comandos) e resolução do verificador de token (dev habilitado/desabilitado) |
| `challenges.test.js` | 10 | listagem com `completed`, detalhe, 404, cadastro (201), validação (400), conflito de id (409), atualização, remoção (204/404) |
| `progress.test.js` | 10 | conclusão, idempotência com incremento de tentativas, preservação de `completedAt`, reflexo em `/challenges`, resumo, isolamento por usuário, validações e 404 |
| `repositories.test.js` | 4 | busca por id, contagem, preservação de foto, falha do pool, atualização de desafio inexistente |
| `firebaseVerifier.test.js` | 7 | mapeamento da identidade, valores padrão, cache do cliente, 401 para token inválido, 503 sem credencial (sem vazar caminho), leitura da service account |
| `config.test.js` | 3 | leitura de booleanos, lista de origens e valores derivados |
| `devVerifier.test.js` | 4 | token dev válido, nome padrão, prefixo inválido, token incompleto |
| `errorHandling.test.js` | 3 | 500 sem detalhes internos, 404 em rota desconhecida, 400 em JSON malformado |

Infraestrutura de teste:

- `helpers/globalSetup.js` aplica as migrações no banco `movecode_test` e limpa as tabelas antes da suíte.
- `helpers/setup.js` fecha o pool ao final.
- `helpers/db.js` faz `TRUNCATE ... RESTART IDENTITY CASCADE` entre casos e insere desafios auxiliares.
- `helpers/app.js` cria a API real com um verificador de token de teste (`Bearer test:<uid>:<email>:<nome>`), sem depender do Firebase.
- `fileParallelism: false` evita disputa de dados entre arquivos.

Comandos:

```powershell
docker compose up -d postgres     # na raiz
cd backend
npm run test                      # 64 testes
npm run coverage                  # limites de 80%
```

Cobertura atual do back-end: **93,72% statements · 86,91% branches · 98,18% functions · 93,72% lines**.

## 5. Testes End-to-End — Playwright

### 5.1 Modo local (sem API)

`frontend/e2e/local-flow.spec.js` — **9 testes**, sobe o Vite em `4173` e injeta `window.__MOVECODE_ENV__ = { authMode: "dev", apiMode: "local" }`:

1. login em modo dev abre a lista de desafios;
2. fluxo de sucesso conclui o desafio e atualiza o progresso;
3. erro de sintaxe é apresentado com a linha;
4. movimento inválido interrompe a execução;
5. reiniciar restaura o cenário e o registro;
6. troca de desafio carrega novo cenário (valida dimensões `7 × 5` → `9 × 7`);
7. editor exibe números de linha e acompanha o conteúdo (inclusive rolagem);
8. sair retorna à tela de login;
9. layout estreito (480 px) não cria rolagem horizontal.

### 5.2 Modo full-stack (API + PostgreSQL)

`frontend/e2e/full-stack/progress-persistence.spec.js` — **2 testes**, sobe a própria API com `AUTH_MODE=dev` e o Vite em `4174` (modo `api`):

1. progresso é persistido na API e sobrevive ao recarregamento;
2. lista de desafios vem da API.

Comandos:

```powershell
cd frontend
npx playwright install chromium   # primeira execução
npm run e2e                       # 9 testes (não exige back-end)
npm run e2e:fullstack             # 2 testes (exige PostgreSQL no ar)
```

## 6. Cobertura e metas

| Projeto | Escopo medido | Meta | Resultado atual |
|---|---|---|---|
| `frontend` | `src/core/**` | 80% em statements, branches, functions e lines | 100 / 98,66 / 100 / 100 |
| `backend` | `src/**` (exceto `server.js`, `db/migrate.js`, `db/seed.js` e testes) | 80% em statements, branches, functions e lines | 93,72 / 86,91 / 98,18 / 93,72 |

Os limites estão declarados nos arquivos de configuração do Vitest: se a cobertura cair, `npm run coverage` falha e impede o merge.

## 7. Rastreabilidade requisito → teste

| Requisito | Onde é verificado |
|---|---|
| RF01/RF02 — cadastro e login | `auth.test.js`, `firebaseVerifier.test.js`, E2E de login |
| RF03/RF04/RF05 — desafios, cenário e comandos | `challenges.test.js`, E2E de lista e troca de desafio |
| RF06/RF07 — edição e execução | `interpreter.test.js`, E2E de execução |
| RF08/RF09 — interpretação e ordem | `interpreter.test.js`, `engine.test.js` |
| RF10/RF11 — validação de sintaxe e exibição de erro | `interpreter.test.js`, E2E de erro de sintaxe |
| RF12 — validação de movimento | `engine.test.js`, E2E de movimento inválido |
| RF13/RF14 — conclusão e resultado | `engine.test.js`, E2E de sucesso |
| RF15/RF16 — registro e visualização de progresso | `progress.test.js`, E2E full-stack |
| RNF02/RNF03 — usabilidade e feedback | E2E de layout 480 px e mensagens |
| RNF05 — testabilidade | cobertura configurada nos dois projetos |
| RNF06 — segurança | verificação de token no servidor; 503 sem vazar caminho interno |

## 8. Lacunas conhecidas e plano de recuperação

1. **Cobertura do front-end limitada ao núcleo.** `src/services/**` (`env.js`, `authProvider.js`, `apiClient.js`) e `src/ui/**` são exercitados apenas por E2E e não aparecem na métrica.
   - Ação: criar testes unitários para `env.js` (resolução de modos com e sem chaves), `apiClient.js` (modo `local`, `saveProgress`, tratamento de erro HTTP e 204) e `authProvider.js` (modo `dev`), ampliando o `include` da cobertura.
2. **Sem pipeline de CI.** Os testes rodam localmente por comando manual.
   - Ação: workflow do GitHub Actions com serviço PostgreSQL para o back-end e `playwright test` para o front.
3. **Sem teste automatizado de performance.** RNF04 é atendido por característica do núcleo (execução síncrona e leve), sem medição automatizada.
4. **Dependências com avisos de segurança.** `npm audit` reporta 4 avisos altos vindos de `@grpc/grpc-js` (transitivo do Firestore, não usado pela aplicação, que só utiliza Authentication).
   - Ação: aguardar atualização do Firebase ou fixar `@grpc/grpc-js >= 1.14.0` via `overrides`, revalidando build, testes e E2E. **Não usar `npm audit fix --force`** (rebaixa o Firebase para 9.14.0).

## 9. Referências

- [Arquitetura](arquitetura.md)
- [Como executar](execucao.md)
- [Requisitos](requisitos.md)
- [Aderência à proposta](aderencia-proposta.md)
