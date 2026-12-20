import { expect, type Page, test } from "@playwright/test";

const DEMO = { email: "demo@example.com", password: "password" };

async function signIn(page: Page) {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Email").fill(DEMO.email);
  await page.getByLabel("Mot de passe").fill(DEMO.password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Demo");
}

test("login, protected page, reload, logout", async ({ page }) => {
  await signIn(page);

  const visited: string[] = [];
  page.on("framenavigated", (frame) => frame === page.mainFrame() && visited.push(frame.url()));
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Demo");
  expect(visited.some((url) => url.includes("/login"))).toBe(false);

  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/login/);
});

test("csp header with nonce and no violations", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (msg) => {
    if (msg.text().includes("Content Security Policy")) violations.push(msg.text());
  });
  const response = await page.goto("/login");
  expect(response?.headers()["content-security-policy"]).toMatch(/'nonce-[^']+'/);
  await signIn(page);
  expect(violations).toEqual([]);
});

test("no token reachable from javascript", async ({ page }) => {
  await signIn(page);
  const exposed = await page.evaluate(
    () => JSON.stringify({ ...localStorage, ...sessionStorage }) + document.cookie,
  );
  expect(exposed).not.toContain("access-");
  expect(exposed).not.toContain("refresh-");
});

test("logout propagates to another tab", async ({ page, context }) => {
  await signIn(page);
  const other = await context.newPage();
  await other.goto("/");
  await expect(other.getByRole("heading", { level: 1 })).toHaveText("Demo");

  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(other).toHaveURL(/\/login/);
});
