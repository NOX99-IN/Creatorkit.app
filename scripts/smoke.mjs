import { chromium, expect } from "@playwright/test";
import { readFile, mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const baseURL = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({
  baseURL,
  viewport: { width: 1440, height: 960 },
  permissions: ["clipboard-read", "clipboard-write"],
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const stamp = Date.now(),
  title = `Studio test ${stamp}`,
  email = `studio-test-${stamp}@example.com`,
  password = `Test-studio-${stamp}!`;
const state = async () => {
  const r = await context.request.get("/api/workspace");
  assert.equal(r.status(), 200);
  return (await r.json()).workspace;
};
const nav = async (n) => {
  await page
    .locator(".sidebar")
    .getByRole("link", { name: n, exact: true })
    .click();
};
const dialog = () => page.getByRole("dialog").last();
const close = () =>
  dialog().getByRole("button", { name: "Close dialog", exact: true }).click();
const field = (n, v) => dialog().locator(`[name="${n}"]`).fill(v);
const saved = async (n) => {
  await dialog().getByRole("button", { name: n, exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
};
const log = (m) => console.log("PASS", m);
const localDay = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
try {
  await mkdir(".checks", { recursive: true });
  await page.goto("/app");
  await expect(
    page.getByRole("heading", { name: "Workspace overview", exact: true }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  const demo = await state();
  assert(demo.profile.isDemo);
  assert.equal(demo.analytics.length, 0);
  assert(demo.content.length > 0);
  log("private demo bootstraps with real content and no fabricated analytics");
  await page.screenshot({ path: ".checks/desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(350);
  await page.screenshot({ path: ".checks/mobile.png", fullPage: true });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  assert((await page.locator(".sidebar").boundingBox()).x < -220);
  await page.getByRole("button", { name: "Open navigation" }).click();
  await nav("Calendar");
  await expect(
    page.getByRole("heading", { name: "Content calendar" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.waitForTimeout(350);
  await nav("Overview");
  log("mobile navigation, sizing, and desktop layout");
  await page
    .locator(".status-tabs")
    .getByRole("button", { name: "Drafts", exact: true })
    .click();
  assert(
    (await page.locator(".content-card .status-badge").allTextContents()).every(
      (v) => v === "Draft",
    ),
  );
  await page.getByRole("button", { name: "New content", exact: true }).click();
  await field("title", title);
  await field("description", "A persisted end-to-end test.");
  await dialog().locator('[name="status"]').selectOption("Scheduled");
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  await field("publishDate", localDay(today));
  await dialog().locator('[name="platform"]').selectOption("YouTube");
  await saved("Create content");
  await nav("Content planner");
  await page
    .getByRole("textbox", { name: "Search content", exact: true })
    .fill(title);
  await page.getByRole("button", { name: title, exact: true }).click();
  await field("description", "Updated and persisted.");
  await saved("Save changes");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Content planner", exact: true }),
  ).toBeVisible();
  assert.equal(
    (await state()).content.find((c) => c.title === title).description,
    "Updated and persisted.",
  );
  log("content create, edit, filter, and refresh persistence");
  await nav("Calendar");
  const ev = page.locator(".calendar-event").filter({ hasText: title });
  const dest = page
    .locator(".cal-cell")
    .filter({
      has: page.getByRole("button", {
        name: `Add content on ${localDay(tomorrow)}`,
        exact: true,
      }),
    });
  await ev.dragTo(dest);
  await expect
    .poll(
      async () =>
        (await state()).content.find((c) => c.title === title)?.publishDate,
    )
    .toBe(localDay(tomorrow));
  await page.getByRole("button", { name: "Week", exact: true }).click();
  await expect(page.locator(".calendar-grid.week-mode .cal-cell")).toHaveCount(
    7,
  );
  log("calendar drag-and-drop and weekly view");
  await nav("Script manager");
  await page.getByRole("button", { name: "New script", exact: true }).click();
  await field("title", title + " script");
  await field("folder", "Production");
  await field("hook", "An opening worth watching.");
  await field("body", "First scene, second scene, conclusion.");
  await dialog().locator('[name="isTemplate"]').check();
  await saved("Create script");
  const script = page
    .locator(".library-card")
    .filter({
      has: page.getByRole("button", { name: title + " script", exact: true }),
    });
  await script.getByRole("button", { name: "Use template" }).click();
  await field("title", title + " from template");
  await saved("Create script");
  assert.equal(
    (await state()).scripts.find((s) => s.title === title + " from template")
      .hook,
    "An opening worth watching.",
  );
  log("script folders, saving, and reusable templates");
  await nav("Hashtag manager");
  await page
    .getByRole("button", { name: "New collection", exact: true })
    .click();
  await field("title", title + " tags");
  await field("category", "Studio tests");
  await field("tags", "#creator #workflow #filmmaking");
  await saved("Create collection");
  await page
    .locator(".library-card")
    .filter({
      has: page.getByRole("button", { name: title + " tags", exact: true }),
    })
    .getByRole("button", { name: "Copy hashtags" })
    .click();
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    "#creator #workflow #filmmaking",
  );
  log("hashtag collection CRUD and one-click clipboard copy");
  await nav("Media library");
  const image = await readFile("public/icons/icon-192.png");
  await page
    .locator('input[type="file"]')
    .setInputFiles({
      name: title + ".png",
      mimeType: "image/png",
      buffer: image,
    });
  await expect(
    page.locator("button.library-title").filter({ hasText: title + ".png" }),
  ).toBeVisible();
  await page
    .locator("button.library-title")
    .filter({ hasText: title + ".png" })
    .click();
  await field("folder", "Brand kit");
  await saved("Save changes");
  const imageId = (await state()).assets.find(
    (a) => a.name === title + ".png",
  ).id;
  assert.equal(
    (await context.request.get(`/api/media/${imageId}`)).status(),
    200,
  );
  log("validated image upload, private preview, and folders");
  await nav("Analytics");
  await expect(
    page.getByRole("heading", { name: "Your performance story starts here" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Log performance", exact: true })
    .first()
    .click();
  await field("title", title + " results");
  await field("views", "200");
  await field("likes", "16");
  await field("comments", "4");
  await field("followers", "3");
  await saved("Save entry");
  await expect(
    page.getByText("10.0% engagement", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".performance-chart svg")).toBeVisible();
  log("manual metrics, interactive chart, and calculated engagement");
  await nav("Settings");
  await page.getByLabel("Display name", { exact: true }).fill("Test Creator");
  await page.getByLabel("Creator bio").fill("A saved creator profile.");
  await page
    .locator('input[type="file"]')
    .setInputFiles({
      name: "Profile test.png",
      mimeType: "image/png",
      buffer: image,
    });
  await expect(page.locator(".profile-photo .avatar")).toHaveAttribute(
    "src",
    /\/api\/media\//,
  );
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect
    .poll(async () => (await state()).profile.name)
    .toBe("Test Creator");
  await page.getByRole("button", { name: "Appearance", exact: true }).click();
  await page.getByRole("button", { name: "Daylight", exact: true }).click();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  log("profile, avatar, and persisted light/dark settings");
  await page.keyboard.press("Control+k");
  await page
    .getByRole("textbox", { name: "Search all workspace records" })
    .fill(title + " tags");
  await page
    .getByRole("textbox", { name: "Search all workspace records" })
    .press("Enter");
  await expect(
    dialog().getByRole("heading", { name: "Edit collection" }),
  ).toBeVisible();
  await dialog()
    .getByRole("button", { name: "Delete collection", exact: true })
    .click();
  await dialog()
    .getByRole("button", { name: "Delete item", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  assert(!(await state()).collections.some((c) => c.title === title + " tags"));
  log("keyboard search and confirmed permanent deletion");
  const other = await browser.newContext({ baseURL });
  const otherState = await other.request.post("/api/session", {
    data: { action: "demo" },
  });
  assert.equal(otherState.status(), 200);
  const isolated = (await otherState.json()).workspace;
  assert.notEqual(isolated.profile.id, demo.profile.id);
  assert(!isolated.content.some((c) => c.title === title));
  assert.equal(
    (await other.request.get(`/api/media/${imageId}`)).status(),
    404,
  );
  const target = (await state()).content.find((c) => c.title === title);
  assert.equal(
    (
      await other.request.post("/api/workspace", {
        data: { action: "delete", entity: "content", id: target.id },
      })
    ).status(),
    404,
  );
  await other.close();
  log("separate sessions cannot read assets or change each other’s content");
  await page.goto("/signup");
  await page.getByLabel("Your name", { exact: true }).fill("Studio Owner");
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.locator('[name="password"]').fill(password);
  await page
    .getByRole("button", { name: "Create my workspace", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Workspace overview" }),
  ).toBeVisible();
  let owner = await state();
  assert(!owner.profile.isDemo);
  assert.equal(owner.content.length, 0);
  assert.equal(owner.assets.length, 0);
  assert.equal(owner.analytics.length, 0);
  log("email/password signup opens an empty private account");
  await page.getByRole("button", { name: "New content", exact: true }).click();
  await field("title", "A private account idea");
  await saved("Create content");
  await nav("Settings");
  await page
    .getByRole("button", { name: "Account security", exact: true })
    .click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome back." }),
  ).toBeVisible();
  assert.equal((await context.request.get("/api/workspace")).status(), 401);
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.locator('[name="password"]').fill(password);
  await page.getByRole("button", { name: "Sign in to CreatorKit" }).click();
  await expect(
    page.getByRole("heading", { name: "Workspace overview" }),
  ).toBeVisible();
  assert.equal((await state()).content[0].title, "A private account idea");
  log("logout revokes the session; sign-in restores saved data");
  assert.deepEqual(errors, []);
  console.log("PASS no uncaught browser errors");
} catch (e) {
  console.error("FAIL", e.message);
  await page.screenshot({ path: ".checks/failure.png", fullPage: true });
  console.error("Page:", (await page.locator("body").innerText()).slice(-2200));
  process.exitCode = 1;
} finally {
  await browser.close();
}
