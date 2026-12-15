import { chromium } from "@playwright/test";

const routes = [
  "/",
  "/about",
  "/watch",
  "/grow",
  "/ministries",
  "/events",
  "/gallery",
  "/plan-a-visit",
  "/prayer",
  "/give",
  "/contact",
];

const browser = await chromium.launch({ headless: true });
let failed = false;
try {
  for (const route of routes) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1024 } });
    const errors = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto(`http://127.0.0.1:3001${route}`, { waitUntil: "networkidle" });
    const heading = await page.locator("h1").first().textContent().catch(() => "");
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(250);
    const visibleMain = await page.locator("#main-content").isVisible().catch(() => false);
    const ok = response?.ok() && visibleMain && !errors.length && Boolean(heading?.trim());
    failed ||= !ok;
    console.log(`${ok ? "PASS" : "FAIL"} ${route} — ${heading?.trim() || "missing h1"}${errors.length ? ` — ${errors.join(" | ")}` : ""}`);
    await page.close();
  }
} finally {
  await browser.close();
}

if (failed) process.exitCode = 1;
