const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

async function test() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ hasTouch: true });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const url = pathToFileURL(
      path.resolve(__dirname, "../../docs/Islefolk.html"),
    ).href;
    for (const [width, height] of [
      [1280, 760],
      [390, 844],
      [844, 390],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto(url);
      const [x, y] = await page.evaluate(() => {
        speed(0);
        draw();
        const town = w.towns[1];
        return [ox + town.x * scale, oy + (town.y - 26) * scale];
      });
      await page.touchscreen.tap(x, y);
      assert.equal(await page.evaluate("townFocus"), 1);
      assert.match(await page.innerText(".village"), /松丘/);
      assert.match(await page.innerText(".target"), /木屋/);
      await page.evaluate(() => {
        w.people[1].full = 10;
        refresh();
      });
      await page.locator(".village button").last().click();
      assert.equal(await page.evaluate("follow && selected===1"), true);
      const visible = await page.evaluate(() => {
        draw();
        const panel = $("side").getBoundingClientRect();
        const x = ox + w.people[1].x * scale,
          y = oy + w.people[1].y * scale;
        return (
          x > 0 &&
          y > 0 &&
          x < innerWidth &&
          y < innerHeight &&
          (x < panel.left || y < panel.top)
        );
      });
      assert(visible);
      await page.click("#tabs button:last-child");
      await page.evaluate("resetView();draw()");
      const client = await page.context().newCDPSession(page);
      const pinch = (type, gap) =>
        client.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: gap
            ? [-1, 1].map((i) => ({
                x: width / 2 + i * gap,
                y: 190,
                id: i + 2,
              }))
            : [],
        });
      await pinch("touchStart", 30);
      await pinch("touchMove", 64);
      await pinch("touchEnd");
      await page.waitForFunction("zoom > 1.9 && !follow");
      await client.detach();
      await page.locator("#tools button").last().click();
      await page.locator('[data-sail="0"]').click();
      assert.equal(await page.evaluate("w.voyages[0].trip.trade"), false);
      assert.equal(
        await page.evaluate('$("side").scrollWidth <= $("side").clientWidth'),
        true,
      );
    }
    page.on("dialog", (dialog) => dialog.accept());
    await page.setViewportSize({ width: 1280, height: 800 });
    const result = await page.evaluate(() => {
      init();
      speed(0);
      const advance = (n) => {
        for (let i = 0; i < n; i++) step();
      };
      const original = JSON.stringify(w);
      const legacy = JSON.parse(original);
      delete legacy.voyages;
      delete legacy.nextBirth;
      delete legacy.milestones;
      delete legacy.seaTrades;
      for (const a of legacy.people) {
        for (const k of [
          "born",
          "lifespan",
          "children",
          "generation",
          "parents",
        ])
          delete a[k];
      }
      localStorage.setItem("islefolk-v1", JSON.stringify({ w: legacy, seed }));
      advance(70);
      loadGame();
      const restored =
        w.t === 0 &&
        w.people.length === 100 &&
        w.voyages.length === 3 &&
        age(w.people[1]) >= 18;
      launch(0);
      advance(72);
      const found = w.voyages[0].charted && !w.voyages[1].charted;
      advance(72);
      const v = w.towns[0],
        wood = v.wood;
      const departed = launch(0) && v.wood === wood - 6 && !launch(0);
      advance(72);
      save();
      advance(72);
      const expected = JSON.stringify(w);
      loadGame();
      const resumed = w.voyages[0].trip?.trade && rate === 0;
      advance(71);
      const food = w.towns[0].food;
      step();
      const returned =
        JSON.stringify(w) === expected &&
        w.seaTrades === 1 &&
        w.towns[0].food >= food + 12;
      const child = w.people[100];
      const family =
        child.parents.every((id) => w.people[id].children.includes(child.id)) &&
        child.job === 8;
      advance(22 * 64);
      const grown = age(child) >= 18 && child.job !== 8;
      const alliance =
        w.era === 6 &&
        w.milestones.length === 7 &&
        w.voyages.every((s) => s.charted && s.rounds);
      advance(70 * 64);
      const mortality =
        w.people.slice(0, 100).every((a) => a.died && !a.hp) &&
        living.length > 0;
      const descendants = living.some((a) => a.generation >= 3);
      tab(5);
      draw();
      return {
        restored,
        found,
        departed,
        resumed,
        returned,
        family,
        grown,
        alliance,
        mortality,
        descendants,
      };
    });
    for (const [name, value] of Object.entries(result)) assert(value, name);
    await page.locator("#info .family button").first().click();
    await page.locator("#info .family button").first().click();
    assert(await page.evaluate("selected>=0 && page===1"));
    console.log(
      "Voyages, cargo, legacy saves, generations and civilization passed.",
    );

    assert.deepEqual(errors, []);
    console.log("Town selection, shortages, tracking and pinch passed.");
  } finally {
    await browser.close();
  }
}
test().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
