import { chromium } from "@playwright/test";

const browser = await chromium.launch({ headless: true });
try {
  for (const [name, viewport] of Object.entries({
    desktop: { width: 1440, height: 1024 },
    mobile: { width: 390, height: 844 },
  })) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    const errors = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("http://127.0.0.1:3001", { waitUntil: "networkidle" });
    await page.screenshot({ path: `design-qa-${name}.png`, fullPage: true });
    await page.getByRole("button", { name: "Plan Your Visit" }).first().click();
    await page.waitForURL("**/plan-a-visit");
    if (name === "mobile") {
      await page.getByRole("button", { name: "Toggle Navigation Menu" }).click();
      await page.getByRole("button", { name: "PRAYER REQUEST", exact: true }).waitFor({ state: "visible" });
    }
    console.log(`${name}: ${errors.length ? errors.join(" | ") : "no console errors"}`);
  }
} finally {
  await browser.close();
}
