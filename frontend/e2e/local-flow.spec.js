import { expect, test } from "@playwright/test";

const DEV_EMAIL = "aluno.e2e@movecode.local";
const DEV_NAME = "Aluno E2E";

test.beforeEach(async ({ page }) => {
  // Modos injetados explicitamente: o teste não depende do frontend/.env.
  await page.addInitScript(() => {
    window.__MOVECODE_ENV__ = { authMode: "dev", apiMode: "local" };
  });
});

async function signIn(page) {
  await page.goto("/");

  await expect(page.locator("#login-view")).toBeVisible();
  await expect(page.locator("#dev-sign-in-form")).toBeVisible();
  await expect(page.locator("#google-sign-in")).toBeHidden();
  await expect(page.locator("#user-area")).toBeHidden();
  await expect(page.locator("#app-root")).toBeHidden();

  await page.locator("#dev-name").fill(DEV_NAME);
  await page.locator("#dev-email").fill(DEV_EMAIL);
  await page.locator("#dev-submit").click();

  await expect(page.locator("#app-root")).toBeVisible();
  await expect(page.locator("#login-view")).toBeHidden();
  await expect(page.locator("#user-area")).toBeVisible();
  await expect(page.locator("#dev-sign-in-form")).not.toHaveAttribute("hidden");
  await expect(page.locator("#challenge-list .challenge-card")).toHaveCount(3);
}

test("login em modo dev abre a lista de desafios", async ({ page }) => {
  await signIn(page);

  await expect(page.locator("#user-name")).toHaveText(DEV_NAME);
  await expect(page.locator("#progress-summary")).toHaveText(
    "0 de 3 desafios concluídos"
  );
});

test("fluxo de sucesso conclui o desafio e atualiza o progresso", async ({ page }) => {
  await signIn(page);

  await page
    .locator('.challenge-card__button[data-challenge-id="introducao-01"]')
    .click();

  await expect(page.locator("#challenge-title")).toHaveText(
    "Primeiros movimentos"
  );
  await expect(page.locator("#board-size")).toHaveText("7 × 5");

  await page.locator("#run-button").click();

  await expect(page.locator("#status-pill")).toHaveText("Desafio concluído", {
    timeout: 15000
  });
  await expect(page.locator("#result-message")).toContainText("Parabéns");
  await expect(page.locator("#execution-log li")).toHaveCount(7);
  await expect(page.locator("#progress-summary")).toHaveText(
    "1 de 3 desafios concluídos"
  );

  const cardConcluido = page.locator(
    '.challenge-card[data-challenge-id="introducao-01"] .challenge-card__badge'
  );

  await expect(cardConcluido).toHaveText("Concluído");
});

test("erro de sintaxe é apresentado com a linha", async ({ page }) => {
  await signIn(page);

  await page
    .locator('.challenge-card__button[data-challenge-id="introducao-01"]')
    .click();

  await page.locator("#code-editor").fill("inicio\n    andar()\nfim");
  await page.locator("#run-button").click();

  await expect(page.locator("#status-pill")).toHaveText("Erro no código");
  await expect(page.locator("#result-message")).toContainText("Linha 2");
  await expect(page.locator("#progress-summary")).toHaveText(
    "0 de 3 desafios concluídos"
  );
});

test("movimento inválido interrompe a execução", async ({ page }) => {
  await signIn(page);

  await page
    .locator('.challenge-card__button[data-challenge-id="introducao-01"]')
    .click();

  await page
    .locator("#code-editor")
    .fill("inicio\n    frente()\n    frente()\n    frente()\n    frente()\n    frente()\nfim");

  await page.locator("#run-button").click();

  await expect(page.locator("#status-pill")).toHaveText(
    "Execução interrompida"
  );
  await expect(page.locator("#result-message")).toContainText("limites");
});

test("reiniciar restaura o cenário e o registro", async ({ page }) => {
  await signIn(page);

  await page
    .locator('.challenge-card__button[data-challenge-id="introducao-01"]')
    .click();

  await page.locator("#run-button").click();
  await expect(page.locator("#status-pill")).toHaveText("Desafio concluído", {
    timeout: 15000
  });

  await page.locator("#reset-button").click();

  await expect(page.locator("#status-pill")).toHaveText("Pronto");
  await expect(page.locator("#execution-log li")).toHaveCount(0);
  await expect(page.locator("#result-message")).toBeHidden();
});

test("troca de desafio carrega novo cenário", async ({ page }) => {
  await signIn(page);

  await page
    .locator('.challenge-card__button[data-challenge-id="introducao-01"]')
    .click();
  await expect(page.locator("#board-size")).toHaveText("7 × 5");

  await page
    .locator('.challenge-card__button[data-challenge-id="corredor-01"]')
    .click();

  await expect(page.locator("#challenge-title")).toHaveText("Corredor estreito");
  await expect(page.locator("#board-size")).toHaveText("9 × 7");
});

test("editor exibe números de linha e acompanha o conteúdo", async ({ page }) => {
  await signIn(page);

  await page
    .locator('.challenge-card__button[data-challenge-id="introducao-01"]')
    .click();

  const lineNumbers = page.locator("#line-numbers");
  const initialNumbers = await lineNumbers.textContent();

  expect(initialNumbers).toBe("1\n2\n3\n4\n5\n6\n7\n8\n9");

  await page.locator("#code-editor").fill("inicio\n    andar()\nfim");

  expect(await lineNumbers.textContent()).toBe("1\n2\n3");

  const longProgram = [
    "inicio",
    ...Array.from({ length: 30 }, () => "    frente()"),
    "fim"
  ].join("\n");

  await page.locator("#code-editor").fill(longProgram);

  const scrollTop = await page.locator("#code-editor").evaluate((editor) => {
    editor.scrollTop = 120;
    editor.dispatchEvent(new Event("scroll"));
    return editor.scrollTop;
  });

  await expect
    .poll(() =>
      page.locator("#line-numbers").evaluate((gutter) => gutter.scrollTop)
    )
    .toBe(scrollTop);
});

test("sair retorna à tela de login", async ({ page }) => {
  await signIn(page);

  await page.locator("#sign-out-button").click();

  await expect(page.locator("#login-view")).toBeVisible();
  await expect(page.locator("#app-root")).toBeHidden();
  await expect(page.locator("#user-area")).toBeHidden();
  await expect(page.locator("#dev-sign-in-form")).toBeVisible();
  await expect(page.locator("#google-sign-in")).toBeHidden();
});

test("layout estreito não cria rolagem horizontal", async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 900 });
  await signIn(page);

  await expect(page.locator("#challenge-list .challenge-card")).toHaveCount(3);

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
  );

  expect(overflow).toBeLessThanOrEqual(1);
});
