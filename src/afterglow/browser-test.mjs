import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1080, height: 680 },
  });
  const problems = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(m.text());
  });
  await page.addInitScript(() => {
    let draw;
    window.requestAnimationFrame = (fn) => {
      draw = fn;
      return 1;
    };
    let time = 0;
    performance.now = () => time;
    window.advance = (ms) => {
      while (ms > 0) {
        const step = Math.min(80, ms);
        ms -= step;
        time += step;
        draw(time);
      }
    };
    window.delay = (ms) => {
      time += ms;
    };
    window.pressed = [];
    window.vibrations = [];
    navigator.getGamepads = () => [
      {
        connected: true,
        vibrationActuator: {
          playEffect: (name, settings) => {
            window.vibrations.push([name, settings]);
            return Promise.resolve("complete");
          },
        },
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, (_, i) => ({
          pressed: window.pressed.includes(i),
          value: window.pressed.includes(i) ? 1 : 0,
        })),
      },
    ];
  });
  await page.goto(pathToFileURL(resolve("Afterglow.html")).href);
  const advance = (duration, buttons = []) =>
    page.evaluate(
      ([ms, buttons]) => {
        window.pressed = buttons;
        window.advance(ms);
      },
      [duration, buttons],
    );
  const text = (id) => page.locator("#" + id).innerText();
  await advance(16);
  assert.match(await text("monster"), /隨機出招/);
  assert.match(await text("difficultyLabel"), /進階 · 1.2/);
  await advance(16, [15]);
  assert.match(await text("difficultyLabel"), /高手/);
  await advance(16);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  assert.match(await text("difficultyLabel"), /標準/);
  await page.keyboard.press("Escape");
  assert.equal(
    await page.locator("select").nth(1).locator("option").count(),
    14,
  );
  await page.locator("select").nth(1).selectOption("0");
  await page.keyboard.press("Escape");
  console.log("PASS difficulty, randomized start, pad and keyboard selection");
  await page.keyboard.press("Enter");
  await page.mouse.click(435, 398);
  await advance(400);
  await page.keyboard.down("r");
  await page.keyboard.press("Space");
  await page.keyboard.up("r");
  await advance(2230);
  assert.match(await text("tip"), /拔刀/);
  await page.keyboard.press("r");
  await advance(244);
  assert.equal(await text("mark"), "居合成功");
  assert.equal(await text("rate"), "100%");
  console.log("PASS keyboard + mouse Iai");
  await page.keyboard.press("Escape");
  assert.ok(await page.locator("#veil").isVisible());
  await advance(200);
  assert.equal(await text("streak"), "1");
  await page.locator("select").nth(0).selectOption("1");
  await page.locator("select").nth(2).selectOption("0.5");
  await page.locator("#reset").dispatchEvent("click");
  await advance(4000);
  await page.mouse.click(450, 320, { button: "right" });
  await advance(1040);
  await page.keyboard.down("r");
  await page.mouse.click(450, 320, { button: "right" });
  await page.keyboard.up("r");
  await advance(1680);
  assert.equal(await text("mark"), "見切成功");
  await page.keyboard.press("r");
  await advance(900);
  assert.equal(await text("tier"), "白刃");
  console.log("PASS pause, speed, foresight, roundslash");
  await page.keyboard.press("Tab");
  assert.match(await text("panel"), /本機近 2 次成功率/);
  await page.locator("#tabs button").first().dispatchEvent("click");
  await page.locator("select").nth(0).selectOption("0");
  await page.locator("select").nth(2).selectOption("1");
  await page.locator("#reset").dispatchEvent("click");
  await advance(16, [3]);
  await advance(384, [3]);
  await advance(16);
  await advance(16, [7, 0]);
  await advance(2200);
  assert.match(await text("tip"), /RT/);
  await advance(20, [7]);
  await advance(250);
  assert.equal(await text("mark"), "居合成功");
  await advance(16, [8]);
  await advance(2000);
  await advance(16, [1]);
  await advance(104, [1]);
  await advance(360);
  await advance(32, [1, 7]);
  await advance(900);
  assert.equal(await text("mark"), "見切成功");
  await advance(400, [7]);
  assert.equal(await text("tier"), "白刃");
  await advance(16, [9]);
  assert.ok(await page.locator("#veil").isVisible());
  await advance(16, [1]);
  assert.ok(!(await page.locator("#veil").isVisible()));
  console.log("PASS simulated Xbox Y, RT+A, RT, B, RT+B, RT, View, Menu");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  assert.ok(await page.locator("#veil").isVisible());
  assert.ok(
    await page.evaluate(() =>
      window.vibrations.some(([, v]) => v.weakMagnitude >= 0.9),
    ),
  );
  await page.reload();
  await advance(32);
  await page.keyboard.press("Tab");
  assert.match(await text("panel"), /本機近 4 次成功率/);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Enter");
  await page.mouse.click(420, 322);
  await advance(84);
  await page.keyboard.press("q");
  await advance(16);
  assert.match(await text("tip"), /預輸入/);
  await advance(248);
  assert.match(await text("tip"), /納刀中/);
  await advance(700);
  assert.match(await text("tip"), /拔刀/);
  await advance(1698);
  await page.evaluate(() => window.delay(24));
  assert.match(await text("tip"), /重擊/);
  await page.keyboard.press("r");
  await advance(16);
  assert.match(await text("mark"), /太晚/);
  assert.match(await text("diff"), /晚了 [12][0-9] ms/);
  await page.keyboard.press("t");
  await advance(2180);
  await page.mouse.click(420, 322, { button: "right" });
  await advance(16);
  assert.notEqual(await text("tip"), "普攻起手，準備納刀");
  await advance(338);
  await page.keyboard.press("e");
  await advance(16);
  assert.match(await text("tip"), /後撤/);
  await advance(855);
  assert.equal(await text("mark"), "見切成功");
  await advance(16, [8]);
  await advance(16, [3]);
  await advance(420);
  await advance(16, [7]);
  await advance(50, [7, 0]);
  await advance(660);
  assert.match(await text("tip"), /拔刀/);
  await advance(1640);
  assert.match(await text("tip"), /重擊/);
  assert.ok(
    await page.evaluate(() =>
      window.vibrations.some(([, v]) => v.strongMagnitude >= 0.8),
    ),
  );
  console.log(
    "PASS keyboard shortcuts, between-frame timings, staggered pad chord, distinct rumble requests",
  );

  await advance(890);
  assert.ok(await page.locator("#review").isVisible());
  const history = () =>
    page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("afterglow.records") ?? "[]").length,
    );
  const count = await history();
  await page.keyboard.press("v");
  await advance(1200);
  assert.match(await text("banner"), /回看/);
  await page.keyboard.press("v");
  await advance(30);
  assert.equal(await history(), count);
  await page.keyboard.press("Escape");
  await page.locator("#toHome").dispatchEvent("click");
  await advance(50);
  await page.keyboard.press("p");
  await advance(3400);
  assert.match(await text("banner"), /演武示範/);
  await advance(16600);
  assert.ok(await page.locator("#launch").isVisible());
  assert.equal(await history(), count);
  console.log("PASS showcase and replay do not write practice results");
  await page.keyboard.press("g");
  await advance(20400);
  assert.ok(await page.locator("#recap").isVisible());
  assert.equal(await page.locator("#breakdown .pair").count(), 5);
  assert.equal(await history(), count + 5);
  assert.match(await text("detail"), /0 \/ 5/);
  await page.keyboard.press("Enter");
  await advance(32);
  assert.ok(!(await page.locator("#recap").isVisible()));
  assert.match(await text("banner"), /1 \/ 5/);
  await page.keyboard.press("Escape");
  await page.locator("#toHome").dispatchEvent("click");
  await advance(32, [2]);
  assert.match(await text("banner"), /演武示範/);
  await advance(32, [1]);
  await advance(32, [3]);
  assert.match(await text("banner"), /五擊試煉/);
  console.log(
    "PASS five contacts, scorecard, restart, pad showcase and pad trial",
  );

  await advance(16);
  await page.keyboard.press("t");
  // Play the five attacks using only public input and browser time.
  for (const duration of [2740, 2220, 3370, 2240]) {
    await advance(270);
    await page.mouse.click(520, 343);
    await advance(282);
    await page.keyboard.press("q");
    await advance(duration - 660);
    await page.keyboard.press("r");
    await advance(660);
    assert.equal(await text("mark"), "居合成功");
    if (duration !== 2240) await advance(1125);
  }
  await page.keyboard.press("q");
  await advance(1180);
  await page.keyboard.press("r");
  await advance(1550);
  assert.ok(await page.locator("#recap").isVisible());
  assert.match(await text("detail"), /5 \/ 5/);
  assert.equal(await text("grade"), "五擊全破");
  console.log("PASS five counters using public keyboard and mouse input");
  await page.keyboard.press("Escape");
  await advance(16);
  await page.locator("#higher").dispatchEvent("click");
  await page.locator("#higher").dispatchEvent("click");
  await page.locator("#higher").dispatchEvent("click");
  await page.reload();
  await advance(16);
  assert.match(await text("difficultyLabel"), /極限/);
  await page.keyboard.press("g");
  let time = 0;
  for (const [at, key] of [
    [150, "click"],
    [350, "q"],
    [1130, "r"],
    [1750, "q"],
    [2660, "r"],
    [4200, "click"],
    [4560, "q"],
    [5670, "r"],
    [6260, "q"],
    [7100, "r"],
    [7680, "q"],
    [8940, "r"],
  ]) {
    await advance(at - time);
    if (key === "click") await page.mouse.click(520, 343);
    else await page.keyboard.press(key);
    time = at;
  }
  await advance(1550);
  assert.ok(await page.locator("#recap").isVisible());
  assert.match(await text("scoreTitle"), /極限/);
  assert.match(await text("breakdown"), /掃地飛撲 · 2/);
  assert.match(await text("breakdown"), /佯攻三連 · 3/);
  assert.match(await text("detail"), /5 \/ 5/);
  console.log("PASS saved difficulty and five manual counters on extreme");
  assert.deepEqual(problems, []);
  console.log("PASS focus loss, local history, no browser errors");
} finally {
  await browser.close();
}
