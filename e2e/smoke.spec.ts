import { expect, test } from "@playwright/test";

test.describe("Elô Odonto smoke tests", () => {
  test("landing page displays institutional branding and CTAs", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: /Elô Odonto/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/Conectando o cuidado ao crescimento/i).first(),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /Entrar/i }).first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Criar clínica/i }).first(),
    ).toBeVisible();
  });

  test("login and signup pages render in pt-BR", async ({ page }) => {
    await page.goto("/login");
    await expect(
      page.getByRole("heading", { name: /Acessar sua clínica/i }),
    ).toBeVisible();

    await page.goto("/signup");
    await expect(
      page.getByRole("heading", { name: /Criar conta e clínica/i }),
    ).toBeVisible();
  });

  test("protected app route redirects unauthenticated users or shows configuration notice", async ({
    page,
  }) => {
    await page.goto("/app/clinica-demo");
    await expect(
      page.getByText(/Acessar sua clínica|Supabase não configurado/i).first(),
    ).toBeVisible();
  });
});
