const { test: base, expect } = require("@playwright/test");

// Keep acceptance tests deterministic and demonstrate the bundled font fallback.
const test = base.extend({
  startPath: ["/hw-06.html", { option: true }],
  page: async ({ page, startPath }, use) => {
    await page.route("https://fonts.googleapis.com/**", (route) =>
      route.fulfill({ contentType: "text/css", body: "" }),
    );
    await page.goto(startPath);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await use(page);
  },
});

module.exports = { test, expect };
