// Run after build:bus with Chrome and playwright-core installed.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { readFileSync } = require("node:fs");

// Check the production bundle against every route in the portal menu.
async function checkPortal() {
  const root = path.resolve(__dirname, "..");
  const source = readFileSync(path.join(root, "src/screens.ts"), "utf8");
  const routes = [...source.matchAll(/^\s*"(\/[^"]+)":\s*\[\s*"([^"]+)"/gm)];
  assert.ok(routes.length >= 30);
  // Keep the demo login test isolated from live Supabase credentials.
  process.env.VITE_BUS_MODE = "demo";
  process.env.VITE_BUS_TEST = "isolated";
  const demoPassword = randomUUID();
  process.env.VITE_BUS_TEST_PASSWORD = demoPassword;
  const { build, preview } = await import("vite");
  const config = {root, build:{outDir:"node_modules/.bus-demo-test"}, logLevel:"error"};
  await build(config);
  const server = await preview({ ...config, preview: { host: "127.0.0.1", port: 0 } });
  const baseURL = server.resolvedUrls.local[0];
  let browser;
  try {
    browser = await chromium.launch({ channel: "chrome" });
    const errors = [];
    for (const width of [1440, 390]) {
      const page = await browser.newPage({ baseURL, viewport: { width, height: 850 } });
      page.setDefaultTimeout(4000);
      page.on("pageerror", error => errors.push(error.message));
      page.on("response", response => {
        if (response.url().startsWith(baseURL) && response.status() >= 400)
          errors.push(response.status() + " " + response.url());
      });
      // Try a bad password before signing in with the demo account.
      await page.goto("/login");
      await page.fill("input[type=email]", "atheef@busbox.lk");
      await page.fill("input[type=password]", randomUUID());
      await page.click("form button.primary");
      await page.getByText("Incorrect email or password.").waitFor();
      await page.fill("input[type=password]", demoPassword);
      await page.click("form button.primary");
      await page.waitForURL("**/dashboard");
      for (const [, route, title] of routes) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        await page.getByText(title, { exact: true }).first().waitFor({ state: "attached" });
        await page.evaluate(() => document.fonts.ready.then(() => true));
        assert.equal(new URL(page.url()).pathname, route);
        if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
          errors.push(width + "px overflow on " + route);
      }
      console.log(width, routes.length, "routes checked");
      await page.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    await server.close();
  }
}

checkPortal().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
