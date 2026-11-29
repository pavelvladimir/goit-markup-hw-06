const fs = require("node:fs");
const { test, expect } = require("./support");

test.use({ startPath: "/hw-02/" });

test("HW02.1 · one stylesheet imports exactly the seven assignment modules", async ({ page }) => {
  await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(1);
  await expect(page.locator('link[rel="stylesheet"]')).toHaveAttribute("href", "./css/main.css");
  await expect(page.locator("style, [style], script")).toHaveCount(0);
  const modules = ["common", "header", "hero", "features", "team", "portfolio", "footer"];
  const css = (name) => fs.readFileSync("hw-02/css/" + name + ".css", "utf8");
  expect(css("main").trim().split(/\r?\n/)).toEqual(modules.map((name) => '@import "./' + name + '.css";'));
  expect(css("common")).toContain('@import "./vendor/modern-normalize.min.css"');
  const styles = modules.map(css).join("\n");
  const fontRequests = styles.match(/https:\/\/fonts\.googleapis\.com\/[^"]+/g);
  expect(fontRequests).toHaveLength(1);
  expect(fontRequests[0]).toContain("family=Raleway:wght@700&family=Roboto:wght@400;500;700");
  expect(styles).not.toMatch(/!important|line-height:\s*[\d.]+px/);
});

test("HW02.2 · in-page navigation, semantic cards and all ten local photos work", async ({ page }) => {
  expect(await page.locator("main > section").evaluateAll((sections) => sections.map((s) => s.id))).toEqual([
    "hero",
    "features",
    "team",
    "portfolio",
  ]);
  const nav = page.getByRole("navigation");
  for (const name of ["Features", "Team", "Portfolio"]) {
    await nav.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp("/hw-02/#" + name.toLowerCase() + "$"));
    await expect(page.locator("#" + name.toLowerCase())).toBeInViewport();
  }
  await expect(page.locator("#team li > h3")).toHaveText([
    "Mark Guerrero",
    "Tom Ford",
    "Camila Garcia",
    "Daniel Wilson",
  ]);
  await expect(page.locator("#portfolio li > h3")).toHaveText([
    "Banking App",
    "Cashless Payment",
    "Meditation App",
    "Taxi Service",
    "Screen Illustrations",
    "Online Courses",
  ]);
  await expect(page.locator("#portfolio li > p")).toHaveText([
    "App",
    "Marketing",
    "App",
    "Marketing",
    "Design",
    "Marketing",
  ]);
  for (const [section, count, width, height] of [
    ["team", 4, 264, 260],
    ["portfolio", 6, 360, 300],
  ]) {
    const photos = page.locator("#" + section + " > ul > li > img");
    await expect(photos).toHaveCount(count);
    for (const [i, photo] of (await photos.all()).entries()) {
      await expect(photo).toHaveAttribute("src", "./images/" + section + "-" + (i + 1) + ".jpg");
      await expect(photo).toHaveAttribute("alt", /\S/);
      await expect(photo).toHaveAttribute("width", String(width));
      await expect(photo).toHaveAttribute("height", String(height));
      expect(await photo.evaluate((img) => [img.naturalWidth, img.naturalHeight])).toEqual([width, height]);
    }
  }
});

test("HW02.3 · module two typography, colours and single-column layout", async ({ page }) => {
  await expect(page.locator("body")).toHaveCSS("font-family", /Roboto.*sans-serif/);
  await expect(page.locator("body")).toHaveCSS("color", "rgb(67, 68, 85)");
  for (const logo of await page.locator("header > a, footer > a").all()) {
    await expect(logo).toHaveAttribute("href", "./index.html");
    await expect(logo).toHaveCSS("font-family", /Raleway/);
    await expect(logo.locator("span")).toHaveText("Web");
    await expect(logo.locator("span")).toHaveCSS("color", "rgb(77, 90, 229)");
  }
  await expect(page.locator("#hero")).toHaveCSS("background-color", "rgb(46, 47, 66)");
  await expect(page.locator("#hero")).toHaveCSS("background-image", "none");
  await expect(page.locator("h1")).toHaveCSS("font-size", "56px");
  await expect(page.locator("#features h2")).toBeVisible();
  await expect(page.locator("#features h2")).not.toHaveAttribute("class");
  await expect(page.locator("#team h2")).toHaveCSS("font-size", "36px");
  await expect(page.locator("#portfolio h3").first()).toHaveCSS("font-size", "20px");
  await expect(page.locator("#portfolio h3").first()).toHaveCSS("font-weight", "500");
  await expect(page.locator("#team")).toHaveCSS("background-color", "rgb(244, 244, 253)");
  for (const id of ["team", "portfolio"]) {
    const positions = await page.locator("#" + id + " li > img").evaluateAll((images) =>
      images.map((image) => {
        const { x, y, bottom } = image.getBoundingClientRect();
        return { x, y, bottom };
      }),
    );
    for (const [i, position] of positions.slice(1).entries()) {
      expect(position.x).toBe(positions[0].x);
      expect(position.y).toBeGreaterThanOrEqual(positions[i].bottom);
    }
  }
});

test("HW02.4 · links and the order button respond to mouse and keyboard", async ({ page, browserName }) => {
  const ocean = "rgb(64, 75, 191)";
  const button = page.getByRole("button", { name: "Order Service" });
  await expect(button).toHaveCSS("cursor", "pointer");
  const groups = [
    [page.locator("header a"), "color", ocean],
    [button, "background-color", ocean],
    [page.locator("footer a"), "color", "rgb(255, 255, 255)"],
  ];
  for (const [group, property, activeColor] of groups) {
    for (const control of await group.all()) {
      await control.hover();
      await expect(control).toHaveCSS(property, activeColor);
      await page.mouse.move(1000, 0);
      // WebKit on macOS uses Option+Tab to include links in keyboard navigation.
      await page.keyboard.press(browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab");
      await expect(control).toBeFocused();
      await expect(control).toHaveCSS(property, activeColor);
    }
  }
});
