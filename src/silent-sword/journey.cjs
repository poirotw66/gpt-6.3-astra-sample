const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const assert = require("node:assert/strict");

async function test() {
  const browser = await chromium.launch({ channel: "chrome" });
  const url = pathToFileURL(
    path.resolve(__dirname, "../../docs/SilentSword.html"),
  ).href;
  try {
    const page = await browser.newPage({
      viewport: { width: 1152, height: 656 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      window.requestAnimationFrame = () => 0;
      let seed = 3300;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    });
    await page.goto(url);
    await page.evaluate(async () => {
      const sheets = [...walks, ...floors, ...yards, leaderSheet, skillSheet];
      await Promise.all(sheets.map((img) => img.decode()));
      if (new Set(sheets.map((img) => img.src)).size !== sheets.length)
        throw Error("Missing artwork");
      mute = true;
    });
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [844, 390],
      [1152, 656],
    ]) {
      await page.setViewportSize({ width, height });
      assert.equal(
        await page.evaluate("document.documentElement.scrollWidth"),
        width,
      );
      await page.click("#party");
      assert(
        await page.evaluate("$('panel').scrollWidth <= $('panel').clientWidth"),
      );
      await page.keyboard.press("Escape");
    }
    for (let hero = 0; hero < 3; hero++) {
      for (let world = 0; world < 3; world++) {
        const result = await page.evaluate(
          ([hero, world]) => {
            record.hero = hero;
            record.world = world;
            start();
            const initial = skills.indexOf(1);
            const recipe = combos[hero];
            let i = 0;
            while (mode === "play" && t < 180) {
              const a = t * 0.86;
              joy = { dx: 100 * C(a), dy: 100 * S(a), x: 200, y: 200 };
              if (boss?.rush && D(boss, p) < 155) dash();
              tick(1 / 64);
              if (mode === "pick") {
                const best = [
                  recipe.main,
                  recipe.side,
                  4,
                  1,
                  0,
                  6,
                  2,
                  3,
                  5,
                ].find(
                  (n) => options.includes(n) && skills[n] < (n === 4 ? 2 : 3),
                );
                pick(Math.max(0, options.indexOf(best)));
              }
              if (i++ % 64 === 0) draw();
            }
            return [
              initial,
              mode === "end" && p.hp > 0 && boss?.hp <= 0,
              guards,
              record.wins[world],
            ];
          },
          [hero, world],
        );
        assert.deepEqual(result, [[0, 3, 2][hero], true, 2, hero + 1]);
      }
    }
    console.log("All nine hero and arena combinations completed");
    const combat = await page.evaluate(() => {
      record.hero = 0;
      record.world = 0;
      start();
      en = [];
      skills = [1, 1, 1, 1, 1, 1, 0];
      for (let i = 0; i < 3; i++) {
        options = [combos[i].main];
        set("pick");
        pick(0);
        if (!fused(i)) throw Error("Fusion did not activate");
      }
      const foe = spawn(1, 0, 60);
      foe.hp = 500;
      const blade = shoot(p, 0, 640, 10);
      blade.bloom = true;
      resolveShot(blade, foe);
      const stars = shots.filter((q) => q.star).length;
      resolveShot(shoot(p, 0, 410, 10), foe);
      p.hp = 50;
      shoot(p, 0, 130, 10, true);
      palm();
      draw();
      return [
        stars,
        foe.ice,
        p.hp,
        shots.some((q) => q.evil),
        sparks.length > 0,
      ];
    });
    assert.deepEqual(combat, [8, 1.2, 53, false, true]);
    const weather = await page.evaluate(() => {
      const values = [];
      for (let i = 0; i < 3; i++) {
        record.world = i;
        start();
        t = 11.99;
        en = [];
        next = 999;
        loot = [{ x: 250, y: 0 }];
        const enemy = spawn(1, 0, 200);
        enemy.speed = 100;
        p.hp = 50;
        tick(0.016);
        if (i === 0) values.push(!!loot[0].pull);
        if (i === 1) values.push(Math.round((200 - enemy.x) * 100));
        if (i === 2) {
          Object.assign(p, flower);
          tick(0.016);
          values.push(p.hp > 50);
        }
      }
      return values;
    });
    assert.deepEqual(weather, [true, 80, true]);
    await page.reload();
    await page.click("#training");
    const before = await page.evaluate("record.jade");
    await page.click('[data-lesson="0"]');
    await page.click('[data-lesson="1"]');
    await page.click('[data-lesson="2"]');
    await page.click(".go");
    await page.locator('[data-group="hero"]').nth(1).click();
    await page.locator('[data-group="world"]').nth(2).click();
    await page.click(".go");
    await page.reload();
    await page.click(".main");
    assert.deepEqual(
      await page.evaluate(
        "dash();[p.max,cd[3],record.jade,record.levels,record.hero,record.world,record.wins]",
      ),
      [110, 2.3, before - 15, [1, 1, 1], 1, 2, [3, 3, 3]],
    );
    await page.evaluate(() => {
      const icons = document.createElement("div");
      icons.innerHTML =
        arts.map((_, i) => upgrade(i, 0)).join("") + recipeBook();
      document.body.append(icons);
      const positions = Array.from(
        icons.querySelectorAll(".sigil"),
        (node) => getComputedStyle(node).backgroundPosition,
      );
      icons.remove();
      if (new Set(positions).size !== 10) throw Error("Missing skill icons");
      skills = [1, 1, 2, 2, 1, 1, 1];
      const hud = [];
      const original = g.drawImage;
      g.drawImage = function (img, x, y, ...args) {
        if (img === skillSheet && this === g)
          hud.push((5 * x) / img.naturalWidth + (10 * y) / img.naturalHeight);
        return original.call(this, img, x, y, ...args);
      };
      draw();
      options = [0, 1, 2];
      mode = "pick";
      pick(0);
      draw();
      g.drawImage = original;
      if (hud.join() !== "0,1,9,8,4,5,6,7,1,9,8,4,5,6")
        throw Error("Unexpected skill icons before or after fusion");
    });
    await page.evaluate('localStorage.setItem(recordKey,"invalid")');
    await page.reload();
    assert.deepEqual(await page.evaluate("record.levels"), [0, 0, 0]);
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new Error("Storage unavailable");
      };
    });
    await page.reload();
    await page.click(".main");
    await page.evaluate("kills=70;end(false);end(false)");
    assert.equal(await page.evaluate("record.jade===7&&!saved"), true);
    assert.deepEqual(errors, []);
    console.log(
      "Images, fusion, impact, weather, training, persistence and storage failures passed",
    );
  } finally {
    await browser.close();
  }
}
test().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
