import { expect, test } from "@playwright/test";

test.describe("smoke", () => {
  test("healthcheck responde", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(body.service).toBe("legal-cockpit");
    expect(body.status).toMatch(/ok|degraded/);
    expect(typeof body.ready).toBe("boolean");
  });

  test("login renderiza", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("Entrar").first()).toBeVisible();
    await expect(page.getByLabel("E-mail")).toBeVisible();
  });

  test("offline page é pública", async ({ page }) => {
    await page.goto("/offline");
    await expect(page.getByText(/offline/i)).toBeVisible();
  });

  test("manifest e service worker estão publicados", async ({ request }) => {
    const manifest = await request.get("/manifest.json");
    expect(manifest.ok()).toBeTruthy();
    const json = await manifest.json();
    expect(json.short_name).toBe("Legal");

    const sw = await request.get("/sw.js");
    expect(sw.ok()).toBeTruthy();
    const text = await sw.text();
    expect(text).toContain("legal-cockpit");
  });
});
