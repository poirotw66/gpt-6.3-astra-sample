import { test } from "node:test";
import assert from "node:assert/strict";
import { Practice, defaults, dt } from "./src/sim.ts";
function create(options = {}) {
  return new Practice({ ...defaults, ...options });
}
function wait(s, n) {
  for (let i = 0; i < Math.round(n / dt); i++) s.step();
}
function left(s, n) {
  let steps = 0;
  while (s.left > n + 1e-6) {
    s.step();
    assert.ok(++steps < 1200);
  }
}
function prepare(s) {
  s.input("slash");
  wait(s, 0.36);
  s.input("sheathe");
  wait(s, 0.56);
  assert.equal(s.move, "hold");
}
for (let a = 0; a < 6; a++)
  test("Iai counter against attack " + a, () => {
    const s = create({ attack: a });
    prepare(s);
    left(s, 0.12);
    const lead = s.left;
    s.input("spirit");
    left(s, -0.1);
    assert.equal(s.result.label, "居合成功");
    assert.equal(s.tier, 1);
    assert.equal(s.result.delta, Math.round(-lead * 1000));
    assert.ok(lead <= 0.120001 && lead > 0.12 - dt);
  });
test("Foresight consumes gauge and roundslash requires a successful return", () => {
  const s = create({ mode: 1 });
  left(s, 0.62);
  s.input("poke");
  left(s, 0.24);
  s.input("foresight");
  assert.equal(s.gauge, 0);
  left(s, -0.5);
  assert.ok(s.chain);
  assert.equal(s.gauge, 100);
  assert.ok(s.result.success);
  s.input("spirit");
  wait(s, 0.4);
  assert.equal(s.tier, 1);
});
test("Early offset measured from nearest boundary", () => {
  const s = create({ auto: true });
  left(s, 0.3);
  const early = s.left - 0.175;
  s.input("spirit");
  left(s, 0);
  assert.equal(s.result.label, "太早");
  assert.equal(s.result.delta, Math.round(-early * 1000));
  assert.ok(early <= 0.125001 && early > 0.125 - dt);
});
test("Late input while hit is recorded", () => {
  const s = create({ auto: true });
  left(s, 0);
  wait(s, 0.08);
  s.input("spirit");
  assert.equal(s.result.label, "太晚");
  assert.ok(Math.abs(s.result.delta - 80) <= 9);
});
test("Cannot bypass recovery or enter a counter from idle", () => {
  const s = create();
  s.input("foresight");
  assert.equal(s.move, "ready");
  s.input("poke");
  s.input("sheathe");
  assert.equal(s.move, "poke");
  left(s, 0);
  assert.equal(s.result.label, "錯過派生時機");
});
test("Sheathe startup is vulnerable", () => {
  const s = create();
  left(s, 0.55);
  s.input("slash");
  wait(s, 0.35);
  s.input("sheathe");
  left(s, 0);
  assert.equal(s.result.label, "納刀未完成");
});
test("Buffered draw cannot be repeated", () => {
  const s = create();
  s.input("slash");
  wait(s, 0.2);
  s.input("sheathe");
  wait(s, 0.52);
  s.input("spirit");
  wait(s, 0.1);
  assert.equal(s.move, "iai");
});
test("Return can miss even after successful evasion", () => {
  const s = create({ mode: 3 });
  s.z = 5.77;
  left(s, 0.66);
  s.input("poke");
  left(s, 0.18);
  s.input("foresight");
  left(s, -0.6);
  assert.equal(s.result.label, "閃過・回斬落空");
  assert.ok(!s.chain);
});
test("Only one result per impact and two impacts per double swipe", () => {
  const s = create({ attack: 5 });
  let n = 0;
  s.emit = (e) => {
    if (e === "result") n++;
  };
  wait(s, 4.8);
  assert.equal(n, 2);
  s.reset();
  assert.equal(s.result, null);
  assert.ok(!s.resolved);
});
test("Out of range is distinct from late input", () => {
  const s = create({ mode: 3 });
  s.z = 7;
  left(s, -0.1);
  assert.equal(s.result.label, "已離開攻擊範圍");
});
test("Difficulty presets modify counter duration", () => {
  for (const ease of [0.75, 1.5]) {
    const s = create({ auto: true, ease });
    left(s, 0.2);
    s.input("spirit");
    left(s, 0);
    assert.equal(s.result.success, ease > 1);
  }
});
test("One manual chain can deflect both follow-up strikes", () => {
  const s = create({ attack: 5 });
  prepare(s);
  left(s, 0.105);
  s.input("spirit");
  left(s, -0.46);
  assert.equal(s.tier, 1);
  s.input("sheathe");
  wait(s, 0.6);
  assert.equal(s.move, "hold");
  assert.ok(s.second);
  left(s, 0.115);
  s.input("spirit");
  left(s, -0.07);
  assert.equal(s.tier, 2);
});
test("Invalid early draw can recover on the same sheathe", () => {
  const s = create();
  s.input("slash");
  wait(s, 0.31);
  s.input("sheathe");
  wait(s, 0.1);
  s.input("spirit");
  assert.equal(s.fault, "納刀未完成");
  left(s, 0.11);
  s.input("spirit");
  left(s, 0);
  assert.ok(s.result.success);
});
test("Held counter readiness expires and reset restores resources", () => {
  const s = create({ mode: 3 });
  s.tier = 3;
  s.gauge = 0;
  s.x = 2;
  s.reset();
  assert.equal(s.x, 0);
  assert.equal(s.gauge, 65);
  assert.equal(s.tier, 0);
  s.impact = 10;
  prepare(s);
  wait(s, 4.1);
  assert.equal(s.move, "ready");
});
test("A 75 ms buffered sheathe follows the actual strike exactly once", () => {
  const events = [];
  const s = create();
  s.emit = (e) => events.push(e);
  s.input("slash");
  wait(s, 0.075);
  s.input("sheathe");
  assert.equal(s.buffer, "sheathe");
  wait(s, 0.21);
  assert.equal(s.move, "sheathe");
  assert.deepEqual(
    events.filter((e) => e === "damage" || e === "sheathe"),
    ["damage", "sheathe"],
  );
});
test("Chord corrects either initial press without waiting on single inputs", () => {
  for (const first of ["spirit", "roll", "poke"]) {
    const s = create();
    s.input("slash");
    wait(s, 0.38);
    s.input(first);
    assert.equal(s.move, first);
    wait(s, 0.067);
    const move = first === "poke" ? "foresight" : "sheathe";
    s.input(move);
    assert.equal(s.move, move);
  }
});
test("Incoming contact during a buffered attack interrupts and clears that action", () => {
  const s = create();
  left(s, 0.16);
  s.input("slash");
  wait(s, 0.07);
  s.input("sheathe");
  left(s, 0);
  assert.equal(s.move, "hurt");
  assert.equal(s.buffer, null);
  wait(s, 1);
  assert.equal(s.move, "ready");
});
test("Side swipes shove in opposite directions and slams recoil further", () => {
  const s = create({ attack: 5 });
  left(s, 0);
  wait(s, 0.2);
  assert.ok(s.shove < -0.5);
  const glancing = s.offset;
  wait(s, 0.6);
  assert.ok(s.second);
  left(s, 0);
  wait(s, 0.2);
  assert.ok(s.shove > 0.5);
  const heavy = create({ attack: 2 });
  left(heavy, 0);
  wait(heavy, 0.2);
  assert.ok(heavy.offset > 2 * glancing);
  wait(heavy, 0.8);
  assert.equal(heavy.offset, 0);
});
test("Hit pause preserves a late press without executing it on recovery", () => {
  const s = create({ auto: true });
  left(s, 0);
  wait(s, 0.025);
  assert.ok(s.freeze > 0);
  s.input("spirit");
  assert.equal(s.result.delta, 25);
  wait(s, 1);
  assert.equal(s.move, "ready");
});
test("A follow-up entered during Iai hit stop is retained across reset", () => {
  const s = create();
  prepare(s);
  left(s, 0.111);
  s.input("spirit");
  left(s, 0);
  assert.ok(s.freeze > 0);
  s.input("sheathe");
  wait(s, 0.46);
  assert.equal(s.move, "sheathe");
  wait(s, 1.46);
  assert.equal(s.move, "hold");
});
test("Foresight can buffer roundslash just before the returning blade hits", () => {
  const s = create();
  left(s, 0.58);
  s.input("poke");
  left(s, 0.21);
  s.input("foresight");
  left(s, -0.22);
  s.input("spirit");
  wait(s, 0.67);
  assert.equal(s.tier, 1);
});
test("No duplicate impact sound or damage on successful counters", () => {
  const s = create({ auto: true });
  const log = [];
  s.emit = (e) => log.push(e);
  left(s, 0.09);
  s.input("spirit");
  wait(s, 1.2);
  assert.equal(log.filter((e) => e === "damage").length, 1);
  assert.equal(log.filter((e) => e === "hurt" || e === "impact").length, 0);
});

import { Exhibition, Film } from "./src/session.ts";
test("Showcase uses four successful contacts and no manual state rewards", () => {
  const hits = [];
  const x = new Exhibition((e) => {
    if (e === "result") hits.push(x.sim.result);
  });
  let ticks = 0;
  while (x.step()) assert.ok(++ticks < 2400);
  assert.equal(x.score, 4);
  assert.deepEqual(
    hits.map((r) => r.kind),
    ["iai", "foresight", "iai", "iai"],
  );
  assert.ok(hits.every((r) => r.delta <= 0 && r.delta >= -r.window * 1000));
  assert.equal(x.sim.tier, 3);
});
test("A replay is sampled from the last contact and never mutates live combat", () => {
  const s = create({ auto: true }),
    film = new Film();
  for (let i = 0; i < 370; i++) {
    if (s.move === "hold" && s.left <= 0.12) s.input("spirit");
    s.step();
    film.sample(s);
  }
  const t = s.t;
  assert.ok(film.available);
  assert.ok(film.clip.some((f) => f.move === "hold" && !f.resolved));
  assert.ok(film.clip.some((f) => f.move === "iai" && f.finished));
  assert.equal(film.at(film.duration).result.success, true);
  assert.equal(s.t, t);
  film.reset();
  assert.equal(film.duration, 0);
});
test("Five-contact trial ends with a two-sided combo even with random and auto preferences", () => {
  const moves = [];
  const s = create({ mode: 4, auto: true, attack: -1 });
  s.emit = (e) => {
    if (e === "result") moves.push(s.attack);
  };
  assert.equal(s.move, "ready");
  for (let i = 0; i < 3000 && moves.length < 5; i++) s.step();
  assert.deepEqual(moves, [0, 1, 2, 5, 5]);
});
test("All speed and counter-window presets reach a legal return on time", () => {
  for (const ease of [0.75, 1, 1.5])
    for (const speed of [0.5, 0.75, 1, 1.25]) {
      const s = create({ ease, speed });
      left(s, 0.63);
      s.input("poke");
      left(s, 0.21);
      s.input("foresight");
      left(s, -0.61);
      assert.equal(s.result.label, "見切成功");
    }
});
test("Both double-swipe recordings preserve their own impact without delaying the second telegraph", () => {
  const s = create({ attack: 5, auto: true }),
    film = new Film();
  const sides = new Set();
  for (let i = 0; i < 600; i++) {
    if (s.move === "hold" && s.left <= 0.119) s.input("spirit");
    s.step();
    film.sample(s);
    if (film.available) sides.add(film.at(film.duration).second);
  }
  assert.equal(sides.size, 2);
});
test("Counter footwork carries into the follow-up without moving the training anchor", () => {
  const s = create({ auto: true });
  left(s, 0.12);
  s.input("spirit");
  left(s, -0.24);
  assert.ok(s.shove < -1.4);
  const before = s.shove;
  s.input("sheathe");
  assert.equal(s.shove, before);
  wait(s, 0.55);
  assert.ok(Math.abs(s.shove) < 0.001);
  assert.equal(s.x, 0);
  assert.equal(s.z, 5);
});

import { levels, patterns, beasts, windup } from "./src/sim.ts";
for (const [level, config] of levels.entries()) {
  test(
    "Shuffled pool coverage without back-to-back repeats at level " + level,
    () => {
      const s = create({ level, attack: -1 });
      let previous = -1;
      for (let pass = 0; pass < 6; pass++) {
        const seen = new Set();
        for (let i = 0; i < config.pool.length; i++) {
          assert.notEqual(s.attack, previous);
          seen.add(s.attack);
          previous = s.attack;
          s.next(false);
        }
        assert.deepEqual(seen, new Set(config.pool));
      }
    },
  );
  test("Five hits and one release per hit at level " + level, () => {
    const s = create({ mode: 4, level, attack: -1, auto: true });
    const releases = [],
      hits = [];
    s.emit = (e, n) => {
      if (e === "release") releases.push(n);
      if (e === "result") {
        assert.ok(Number.isFinite(s.force + s.recoil + s.lateral + s.freeze));
        hits.push(s.motion);
      }
    };
    while (s.sequence <= config.trial.length && s.clock < 27) s.step();
    const expected = config.trial.flatMap((id) => patterns[id].map(([n]) => n));
    assert.equal(expected.length, 5);
    assert.deepEqual(hits, expected);
    assert.deepEqual(releases, hits);
  });
  for (const kind of ["iai", "foresight"]) {
    test(
      "Every pattern allows successive manual " +
        kind +
        " counters at level " +
        level,
      () => {
        for (let attack = 0; attack < beasts.length; attack++) {
          const s = create({ attack, level, sheath: 0.7, ease: 0.75 });
          const hits = [];
          s.emit = (e) => {
            if (e === "result") hits.push(s.result);
          };
          if (kind === "iai") {
            s.input("slash");
            wait(s, 0.28);
            s.input("sheathe");
          }
          for (const [stage, [motion]] of patterns[attack].entries()) {
            const detail = JSON.stringify({ kind, level, attack, stage });
            assert.equal(s.motion, motion, detail);
            if (kind === "foresight") {
              left(s, 0.28);
              s.input("poke");
            }
            left(s, 0.1);
            assert.equal(s.move, kind === "iai" ? "hold" : "poke", detail);
            s.input(kind === "iai" ? "spirit" : "foresight");
            left(s, -0.01);
            if (kind === "iai" && s.hasFollowUp) s.input("sheathe");
            for (
              let i = 0;
              i < 200 && s.stage === stage && s.sequence === 1;
              i++
            )
              s.step();
            assert.equal(hits[stage]?.success, true, detail);
            assert.equal(hits[stage].stage, stage, detail);
          }
          assert.equal(hits.length, patterns[attack].length);
        }
      },
    );
  }
}
test("Monster acceleration leaves player timing intact and shortens telegraphs", () => {
  for (let attack = 0; attack < 10; attack++) {
    let previous = Infinity;
    for (const level of levels.keys()) {
      const s = create({ level, attack });
      while (!s.warned) s.step();
      assert.ok(Math.abs(s.left - windup[attack] / s.level.rate) <= dt);
      assert.ok(s.left < previous);
      previous = s.left;
      assert.equal(s.window, 0.175);
      s.set("foresight");
      assert.equal(s.window, 0.34);
      s.set("sheathe");
      assert.equal(s.duration, 0.52);
    }
  }
});
test("Fast triple saves each impact including the feint without phantom hits", () => {
  const s = create({ level: 4, attack: 12 }),
    film = new Film(),
    seen = new Set();
  let contacts = 0;
  s.emit = (e) => {
    if (e === "result") contacts++;
  };
  while (s.sequence === 1 && s.clock < 10) {
    s.step();
    film.sample(s);
    if (film.available) seen.add(film.at(film.duration).stage);
  }
  assert.equal(contacts, 3);
  assert.deepEqual([...seen], [0, 1, 2]);
});
