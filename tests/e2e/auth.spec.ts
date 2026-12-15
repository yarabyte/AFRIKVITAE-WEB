import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

import { waitForOtp } from "./helpers/mailpit";

function uniqueEmail(prefix: string): string {
  return `${prefix}.${randomUUID().slice(0, 8)}@test.afrikvitae.local`;
}

async function completeCandidateSignup(page: Page, email: string, password: string) {
  await page.goto("/inscription?role=candidat");
  await expect(page.getByRole("heading", { name: "Créer votre compte" })).toBeVisible();

  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByLabel("Prénom").fill("Amina");
  await page.getByLabel("Nom", { exact: true }).fill("Nguema");

  await page.getByRole("combobox").click();
  await page.getByRole("option").first().click();

  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Continuer" }).click();

  await expect(page.getByRole("heading", { name: "Vérifiez votre e-mail" })).toBeVisible({
    timeout: 15_000,
  });

  const otp = await waitForOtp(email, { subjectIncludes: "vérification" });
  const inputs = page.getByRole("group", { name: "Code OTP" }).locator("input");
  await expect(inputs).toHaveCount(6);
  // Collage → auto-validation via onComplete.
  await inputs.first().fill(otp);

  await expect(page).toHaveURL(/\/espace-candidat\/profil/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "Compléter mon profil" })).toBeVisible({
    timeout: 15_000,
  });
}

test.describe.configure({ mode: "serial" });

test.describe("Authentification web", () => {
  test("inscription candidat complète (OTP Mailpit)", async ({ page }) => {
    const email = uniqueEmail("e2e.candidate");
    await completeCandidateSignup(page, email, "Secret123");
  });

  test("connexion / déconnexion", async ({ page }) => {
    const email = uniqueEmail("e2e.login");
    const password = "Secret123";
    await completeCandidateSignup(page, email, password);

    await page.getByTestId("sign-out").click();
    await expect(page).toHaveURL(/\/connexion/);

    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page).toHaveURL(/\/espace-candidat/, { timeout: 15_000 });
  });

  test("accès refusé à /admin pour un candidat", async ({ page }) => {
    const email = uniqueEmail("e2e.admin-deny");
    await completeCandidateSignup(page, email, "Secret123");

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/espace-candidat/);
  });
});
