import { expect, test } from "@playwright/test";

const EMAIL = "aluno.fullstack@movecode.local";

test.beforeEach(async ({ page }) => {
  // Aponta o front-end para a API real, ignorando o frontend/.env.
  await page.addInitScript(() => {
    window.__MOVECODE_ENV__ = {
      authMode: "dev",
      apiMode: "api",
      apiUrl: "http://127.0.0.1:3001/api"
    };
  });
});

async function signIn(page) {
  await page.goto("/");

  await page.locator("#dev-name").fill("Aluno Full Stack");
  await page.locator("#dev-email").fill(EMAIL);
  await page.locator("#dev-submit").click();

  await expect(page.locator("#app-root")).toBeVisible();
}

test("progresso é persistido na API e sobrevive ao recarregamento", async ({ page }) => {
  await signIn(page);

  await page
    .locator('.challenge-card__button[data-challenge-id="introducao-01"]')
    .click();

  await page.locator("#run-button").click();
  await expect(page.locator("#status-pill")).toHaveText("Desafio concluído", {
    timeout: 20000
  });

  await page.reload();

  await expect(page.locator("#app-root")).toBeVisible({ timeout: 20000 });
  await expect(
    page.locator(
      '.challenge-card[data-challenge-id="introducao-01"] .challenge-card__badge'
    )
  ).toHaveText("Concluído", { timeout: 20000 });
});

test("lista de desafios vem da API", async ({ page }) => {
  await signIn(page);

  await expect(page.locator("#challenge-list .challenge-card")).toHaveCount(3);
  await expect(page.locator("#challenges-status")).toHaveText("");
});
