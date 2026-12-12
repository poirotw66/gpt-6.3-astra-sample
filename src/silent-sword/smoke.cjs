const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const assert = require("node:assert/strict");

async function test() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      viewport: { width: 1152, height: 656 },
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() => {
      window.requestAnimationFrame = () => 0;
    });
    await page.goto(
      pathToFileURL(path.resolve(__dirname, "../../docs/SilentSword.html"))
        .href,
    );
    await page.click(".main");
    await page.evaluate(async () => {
      await Promise.all(
        [walkSheet, yardSheet, cast, floorImg].map((img) => img.decode()),
      );
      mute = true;
    });
    for (const [key, row, face] of [
      ["w", 1, 1],
      ["s", 0, 1],
      ["a", 2, -1],
      ["d", 2, 1],
    ]) {
      await page.keyboard.down(key);
      assert.deepEqual(
        await page.evaluate(() => {
          const frames = new Set();
          for (let i = 0; i < 25; i++) {
            tick(0.016);
            draw();
            frames.add(p.stride);
          }
          return [p.row, p.face, frames.size];
        }),
        [row, face, 3],
      );
      await page.keyboard.up(key);
      assert.deepEqual(
        await page.evaluate("tick(.016); [p.row,p.face,p.stride]"),
        [row, face, 1],
      );
    }
    await page.mouse.move(350, 330);
    await page.mouse.down();
    await page.mouse.move(355, 230);
    await page.evaluate("tick(.016)");
    await page.keyboard.press("Space");
    assert.equal(
      await page.evaluate("tick(.016); draw(); fx.some(f=>f.ghost&&f.row===1)"),
      true,
    );
    await page.mouse.up();
    for (const width of [1152, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 656 });
      await page.evaluate("resize()");
      for (const wave of [1, 2]) {
        const result = await page.evaluate((wave) => {
          start();
          en = [];
          next = 999;
          cd[0] = 999;
          t = 30 * wave - 0.01;
          for (let i = 0; i < 70; i++) tick(0.016);
          draw();
          const guard = en.find((e) => e.guard);
          const id = guard.cast.id;
          for (let i = 0; i < 42; i++) tick(0.016);
          const released = wave === 1 ? guard.rush > 0 : shots.length === 9;
          loot = [
            { x: 800, y: 800 },
            { x: 800, y: 800, heal: true },
          ];
          hit(guard, 999);
          tick(0.016);
          return [id, released, !!loot[0].pull, !!loot[1].pull];
        }, wave);
        assert.deepEqual(result, [3 - wave, true, true, false]);
      }
      await page.evaluate("start();xp=need;level()");
      assert.equal(await page.locator(".choice").count(), 3);
      await page.locator(".choice").first().click();
      assert.equal(
        await page.evaluate('mode==="play"&&skills.reduce((a,b)=>a+b)===2'),
        true,
      );
      for (const fury of [false, true]) {
        const result = await page.evaluate((rage) => {
          start();
          t = 89.99;
          en = [];
          next = 999;
          cd[0] = 999;
          tick(0.016);
          if (rage) boss.hp = boss.max / 2;
          function untilReady(condition) {
            for (let i = 0; i < 350; i++) {
              if (condition()) return;
              tick(0.016);
            }
            throw Error("Boss sequence timed out");
          }
          untilReady(() => boss.cast);
          draw();
          const marks = zones.length;
          untilReady(() => !boss.cast);
          const impact = p.hp;
          untilReady(() => boss.cast?.id === 1);
          draw();
          untilReady(() => !boss.cast);
          const projectiles = shots.length;
          untilReady(() => boss.cast?.id === 2);
          draw();
          const target = at(boss, boss.cast.a, boss.cast.length);
          Object.assign(p, at(p, boss.cast.a + pi / 2, 130));
          const before = p.hp;
          untilReady(() => boss.rush);
          untilReady(() => !boss.rush);
          const dodged = before === p.hp && D(target, boss) < 0.01;
          hit(boss, 9999);
          tick(0.016);
          const ended = mode === "end";
          start();
          return [
            marks,
            impact,
            projectiles,
            dodged,
            ended,
            boss,
            zones.length,
          ];
        }, fury);
        assert.deepEqual(result, [
          fury ? 5 : 3,
          74,
          fury ? 18 : 12,
          true,
          true,
          null,
          0,
        ]);
      }
    }
    assert.deepEqual(errors, []);
    console.log("Movement, dash, boss phases, victory and restart passed.");
  } finally {
    await browser.close();
  }
}
test().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
