import { Exhibition, Film } from "./session.ts";
import {
  Practice,
  dt,
  beasts,
  levels,
  patterns,
  defaults,
  techniques,
  type Settings,
  type Result,
  clamp,
} from "./sim.ts";
import { createScene } from "./scene.ts";
declare const TEST_BUILD: boolean;
function element<T extends Element>(el: T | null) {
  if (!el) throw new Error("Missing UI element");
  return el;
}
const $ = (id: string) => element(document.getElementById(id));
const show = (id: string, on: boolean) => {
  $(id).hidden = !on;
};
const put = (id: string, text: string) => {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
};
function save(key: string, data: unknown) {
  try {
    localStorage.setItem("afterglow." + key, JSON.stringify(data));
  } catch {}
}
function load<T>(key: string, initial: T): T {
  try {
    return (
      JSON.parse(localStorage.getItem("afterglow." + key) ?? "null") ?? initial
    );
  } catch {
    return initial;
  }
}
const saved = load<Partial<Settings>>("cfg", {});
const cfg: Settings = {
  ...defaults,
  attack: -1,
  ...saved,
  level: saved.level ?? 2,
};
if (saved.level === undefined && cfg.attack === 0) cfg.attack = -1;
if (cfg.mode === 4) cfg.mode = 0;
function resultName(r: Result) {
  return (
    beasts[r.attack] +
    (patterns[r.attack]?.length > 1 && r.stage !== undefined
      ? " · " + (r.stage + 1)
      : "")
  );
}
let records: Result[] = load("records", []),
  run: Result[] = [],
  streak = 0;
const sim = new Practice(cfg, signal);
const film = new Film();
let exhibition: Exhibition | null = null,
  replay = -1;
let challenge = false,
  previousMode = cfg.mode;
let ending = false;
function isWatching() {
  return exhibition !== null || replay >= 0;
}

function setup() {
  try {
    return createScene(sim);
  } catch (e) {
    put("loading", "無法載入 3D 場景，請使用已啟用硬體加速的 Chrome。");
    throw e;
  }
}
const world = setup();
let playing = false,
  started = false,
  gamepad = false,
  tab = 0,
  elapsed = 0,
  remap = -1;
let ctx: AudioContext | undefined;
function unlock() {
  if (!cfg.sound) return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
}
let noise: AudioBuffer | undefined;
function tone(
  f: number,
  to: number,
  d: number,
  v: number,
  noisy = false,
  delay = 0,
) {
  if (!ctx || !cfg.sound) return;
  const t = ctx.currentTime + delay,
    g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  g.connect(ctx.destination);
  if (noisy) {
    const n = ctx.createBufferSource();
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const a = noise.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    }
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(f, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + d);
    n.buffer = noise;
    n.connect(filter).connect(g);
    n.start(t, Math.random(), d);
  } else {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + d);
    osc.connect(g);
    osc.start(t);
    osc.stop(t + d);
  }
}
let padDevice: Gamepad | undefined;
function rumble(duration: number, strong: number, weak: number) {
  if (!cfg.rumble || !gamepad || isWatching()) return;
  const actuator = padDevice?.vibrationActuator;
  if (!actuator?.playEffect) return;
  try {
    void actuator
      .playEffect("dual-rumble", {
        duration,
        startDelay: 0,
        strongMagnitude: Math.min(1, strong),
        weakMagnitude: Math.min(1, weak),
      })
      .catch(() => {});
  } catch {}
}
function signal(e: string, n = 0) {
  const active = exhibition?.sim ?? sim;
  world.signal(e, active);
  if (e === "result") {
    const r = active.result;
    if (!r) return;
    if (!exhibition) {
      records.push(r);
      records = records.slice(-1000);
      setTimeout(() => save("records", records), 0);
      run.push(r);
      streak = r.success ? streak + 1 : 0;
      stats();
    }
    put("mark", r.label);
    put(
      "lesson",
      r.success
        ? r.kind === "foresight"
          ? "回身命中，可接大迴旋"
          : active.hasFollowUp && active.cfg.guide
            ? "再納刀，準備第" + (active.stage + 2) + "擊"
            : ""
        : r.label === "太早"
          ? [
              "等前爪下落再出手",
              "等橫掃接近再出手",
              "等蓄力結束再出手",
              "等張口吼叫再出手",
              "等衝撞接近再出手",
              "觀察下一側的前爪",
              "等肩膀回到正面",
              "先別拔刀，等另一爪橫掃",
              "等巨獸落地前反擊",
              "看到壓低身體就準備迎擊",
            ][active.motion]
          : r.label === "太晚"
            ? "提早一點迎擊"
            : r.label === "納刀未完成"
              ? "提早接特殊納刀"
              : r.label.includes("派生")
                ? "先普攻或突刺，再接反擊"
                : r.label.includes("落空")
                  ? "往前靠近一步"
                  : r.label.includes("範圍")
                    ? "前進到爪擊範圍"
                    : "",
    );
    $("feedback")
      .getAnimations()
      .forEach((a) => {
        a.cancel();
      });
    $("feedback").animate(
      [
        { opacity: 0.25, transform: "translateX(12px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 145 },
    );
    $("mark").style.color = r.success ? "#ffe499" : "#ffd2b0";
    const v = r.delta;
    put(
      "diff",
      v === null
        ? ""
        : r.success
          ? "命中前 " + -v + " ms 出手"
          : (v < 0 ? "早了 " : "晚了 ") +
            Math.abs(v) +
            " ms　約 " +
            Math.round(Math.abs(v) * 0.06) +
            " 幀",
    );
    show("track", v !== null);
    if (v !== null) {
      const w = r.window * 100;
      element(document.querySelector<HTMLElement>("#track i")).style.width =
        w + "%";
      element(document.querySelector<HTMLElement>("#track b")).style.left =
        clamp(70 + v / 10 - (v < 0 && !r.success ? w : 0), 0, 100) + "%";
    }
  }
  if (e === "damage") {
    if (active.power < 1) rumble(48, active.power * 0.36, active.power * 0.71);
    tone(182, 42, 0.22, 0.18);
    tone(800, 180, 0.087, 0.13, true, 0.019);
    tone(2700, 145, 0.23, 0.24, true);
    put("damage", String(n));
    $("damage")
      .getAnimations()
      .forEach((a) => {
        a.cancel();
      });
    $("damage").animate(
      [
        { opacity: 1, transform: "scale(1.35)" },
        { opacity: 0, transform: "translateY(-55px)" },
      ],
      { duration: 720, fill: "forwards" },
    );
  }
  if (e === "counter") {
    rumble(108, 0.36, 0.97);
    for (const f of [882, 1321, 2648, 3650]) tone(f, f * 0.994, 0.88, 0.09);
    tone(5600, 440, 0.42, 0.46, true);
  }
  if (e === "release") {
    tone(
      n === 3 ? 208 : 1510,
      n === 3 ? 78 : 127,
      0.266,
      n === 3 ? 0.56 : 0.31,
      true,
    );
    if (n === 3) {
      tone(118, 48, 0.6, 0.245);
      tone(92, 64, 0.54, 0.125);
    }
  }
  if (e === "roar") {
    const scale = 1 / active.level.rate;
    tone(
      330 + n * 37,
      98,
      (n === 9 ? 0.35 : n === 2 ? 1.19 : 0.69) * scale,
      0.39,
      true,
    );
    if (n === 7) tone(1670, 210, 0.28 * scale, 0.2, true, 0.57 * scale);
    if (n === 8) tone(105, 390, 0.39 * scale, 0.17, true, 0.68 * scale);
    if (n === 6) tone(410, 86, 0.27 * scale, 0.19, true, 0.31 * scale);
    tone(82 + n * 5, 43, 0.76, 0.095);
  }
  if (e === "hurt") {
    const force = active.force;
    rumble(65 + force * 125, force * 0.86, 0.38);
    tone(156, 35, 0.31, 0.33 * force);
    tone(1950, 180, 0.13, 0.45, true);
    tone(376, 63, 0.53, 0.51 * force, true, 0.032);
    tone(722, 503, 0.147, 0.055, false, 0.021);
    tone(243, 59, 0.22, 0.22 * force, true, 0.19);
    if (active.motion === 3) tone(1655, 1502, 0.73, 0.054);
  }
  if (e === "ground") tone(325, 73, 0.35, 0.21, true);
  if (e === "swing") tone(420, n ? 1680 : 2160, n ? 0.136 : 0.204, 0.155, true);
  if (e === "draw") {
    tone(3520, 215, 0.244, 0.29, true);
    tone(1380, 1150, 0.135, 0.054);
  }
  if (e === "roll" || e === "round") tone(1340, 121, 0.355, 0.24, true);
  if (e === "sheathe") tone(2600, 740, 0.28, 0.104, true);
  if (e === "click") {
    tone(2300, 1790, 0.093, 0.06);
    tone(3700, 750, 0.066, 0.215, true);
    rumble(33, 0.045, 0.19);
  }
  if (e === "invalid") toast(sim.fault);
}
function toast(msg: string) {
  put("toast", msg);
  $("toast").animate(
    [{ opacity: 1 }, { opacity: 1, offset: 0.68 }, { opacity: 0 }],
    { duration: 1050, fill: "forwards" },
  );
}
const rate = (rs: Result[]) =>
  rs.length
    ? Math.round((rs.filter((r) => r.success).length / rs.length) * 100) + "%"
    : "—";
function stats() {
  put("rate", rate(run));
  put("streak", String(streak));
}
const keyNames = ["普攻", "突刺", "氣刃／大居合", "翻滾"];
const keys: string[] = load("keys", ["Mouse0", "Mouse2", "KeyR", "Space"]);
for (const fallback of ["KeyQ", "KeyE"]) {
  if (keys.length === 6) break;
  keys.push(
    keys.includes(fallback)
      ? (["KeyZ", "KeyX", "KeyV"].find((v) => !keys.includes(v)) ?? fallback)
      : fallback,
  );
}
keyNames.push("特殊納刀捷徑", "見切斬捷徑");
const names: Record<string, string> = {
  Mouse0: "左鍵",
  Mouse2: "右鍵",
  Mouse1: "中鍵",
  Space: "空白",
};
const key = (i: number) =>
  gamepad
    ? ["Y", "B", "RT", "A", "RT + A", "RT + B"][i]
    : (names[keys[i]] ?? keys[i].replace("Key", ""));
const icon = (i: number) => "<kbd>" + key(i) + "</kbd>";
let prevRecipe = "";
function hud(sim: Practice = currentView()) {
  const cfg = sim.cfg;
  const m = sim.move,
    hold = m === "hold",
    fc = cfg.mode === 1,
    combo = sim.canLink;
  const route = sim.chain
    ? icon(2) + " 氣刃大迴旋"
    : fc
      ? icon(1) +
        " 突刺<em>›</em>" +
        icon(2) +
        " + " +
        icon(1) +
        " 見切斬<em>›</em>" +
        icon(2) +
        " 大迴旋"
      : cfg.mode >= 2 && !hold && m !== "sheathe"
        ? icon(1) +
          " 突刺<em>›</em>" +
          icon(2) +
          " + " +
          icon(1) +
          " 見切<em>或</em>" +
          icon(2) +
          " + " +
          icon(3) +
          " 納刀"
        : (sim.auto
            ? ""
            : icon(0) +
              " 普攻<em>›</em>" +
              icon(2) +
              " + " +
              icon(3) +
              " 特殊納刀<em>›</em>") +
          icon(2) +
          " 大居合";
  const display = gamepad
    ? route
    : route
        .replace(
          icon(2) + " + " + icon(3),
          icon(2) + " + " + icon(3) + " / " + icon(4),
        )
        .replace(
          icon(2) + " + " + icon(1),
          icon(2) + " + " + icon(1) + " / " + icon(5),
        );
  if (!isWatching() && display !== prevRecipe) {
    $("recipe").innerHTML = display;
    prevRecipe = display;
  }
  const name =
    cfg.attack < 0 &&
    cfg.mode !== 4 &&
    (!started ||
      (!sim.warned && !sim.second) ||
      (!cfg.guide && !sim.resolved && replay < 0))
      ? "隨機出招"
      : beasts[sim.attack] +
        (sim.pattern.length > 1
          ? " " + (sim.stage + 1) + "/" + sim.pattern.length
          : "");
  put(
    "monster",
    name +
      "　/　" +
      (replay >= 0
        ? "0.35×"
        : exhibition
          ? exhibition.speed + "×"
          : sim.level.name + (cfg.speed === 1 ? "" : " · " + cfg.speed + "×")),
  );
  show("difficulty", !started);
  put("difficultyLabel", sim.level.name + " · " + sim.level.rate + "×");
  const watching = isWatching();
  show("review", started && !watching && film.available && !ending);
  show("numbers", !watching && started);
  show("banner", watching || (cfg.mode === 4 && started));
  put(
    "banner",
    exhibition
      ? "演武示範　" +
          (exhibition.phase + 1) +
          " / 3　" +
          exhibition.piece.title
      : replay >= 0
        ? "慢動作回看　" + Math.round((100 * replay) / film.duration) + "%"
        : cfg.mode === 4
          ? "五擊試煉　" +
            Math.min(5, run.length + (sim.finished ? 0 : 1)) +
            " / 5"
          : "",
  );
  const canCounter =
    !sim.resolved &&
    sim.left > 0 &&
    (hold || combo) &&
    sim.left <= (hold ? 0.175 : 0.34) * cfg.ease;
  $("guide").classList.toggle(
    "now",
    canCounter && (hold || fc || cfg.mode >= 2),
  );
  $("recipe").classList.toggle(
    "armed",
    cfg.guide && canCounter && (hold || fc || cfg.mode >= 2),
  );
  show("launch", !started);
  show("begin", !started);

  $("mode").toggleAttribute("disabled", watching);
  $("mode").classList.toggle("static", watching);
  if (watching) {
    put("modeTitle", exhibition ? exhibition.piece.title : "上一擊");
  }
  if (!watching) put("modeTitle", techniques[cfg.mode]);
  if (started && !watching) {
    const prompt =
      m === "hold"
        ? 2
        : combo
          ? fc
            ? 5
            : 4
          : m === "ready"
            ? fc
              ? 1
              : 0
            : sim.chain
              ? 2
              : -1;
    const label = prompt >= 0 ? key(prompt) : "";
    for (const el of $("recipe").querySelectorAll("kbd")) {
      const includesChord =
        gamepad &&
        (prompt === 4 || prompt === 5) &&
        label.split(" + ").includes(el.textContent ?? "");
      el.classList.toggle(
        "currentKey",
        cfg.guide && (el.textContent === label || includesChord),
      );
    }
  }
  $("power").style.width = sim.gauge + "%";
  put("tier", ["無刃", "白刃", "黃刃", "紅刃"][sim.tier]);
  $("tier").style.color = ["#fff4db", "#fff", "#ffdf67", "#ff8061"][sim.tier];
  show("feedback", started && sim.t - sim.last < 1.58 && sim.finished);
  show("assist", started && (cfg.guide || sim.chain || watching));
  show("guide", (cfg.guide || watching) && sim.left > 0 && sim.left <= 1.5);
  element(document.querySelector<HTMLElement>("#guide i")).style.width =
    (((!hold && (fc || (combo && cfg.mode >= 2)) ? 0.34 : 0.175) * cfg.ease) /
      1.5) *
      100 +
    "%";
  element(document.querySelector<HTMLElement>("#guide b")).style.left =
    clamp(1 - sim.left / 1.5) * 100 + "%";
  const text = sim.chain
    ? "按 " + key(2) + " 接氣刃大迴旋"
    : sim.resolved
      ? sim.pending
        ? "迴避成功，回身反擊中"
        : "準備下一擊"
      : hold
        ? "看準攻擊，按 " + key(2) + " 拔刀"
        : m === "sheathe"
          ? "特殊納刀中…"
          : combo
            ? fc
              ? "命中前按 " + key(2) + " + " + key(1) + " 見切"
              : cfg.mode === 0
                ? "按 " + key(2) + " + " + key(3) + " 特殊納刀"
                : "選擇見切或特殊納刀"
            : m === "ready"
              ? fc
                ? sim.left > 1
                  ? "觀察巨獸的起手動作"
                  : "突刺起手，準備見切"
                : cfg.mode === 0
                  ? "普攻起手，準備納刀"
                  : "普攻或突刺起手"
              : m === "hurt"
                ? "受擊"
                : "動作中";
  const queued = sim.buffer
    ? {
        roll: "翻滾",
        slash: "斬擊",
        spirit:
          sim.move === "sheathe"
            ? "大居合"
            : sim.move === "foresight"
              ? "大迴旋"
              : "氣刃斬",
        poke: "突刺",
        sheathe: "特殊納刀",
        foresight: "見切斬",
      }[sim.buffer]
    : null;
  put(
    "tip",
    m === "hurt"
      ? sim.age > 0.58
        ? "即將恢復"
        : sim.motion === 3
          ? "受吼叫影響"
          : sim.motion === 6
            ? "肩撞受擊"
            : sim.motion === 8
              ? "飛撲重擊"
              : sim.lateral
                ? "橫掃受擊"
                : "重擊倒退"
      : queued
        ? "已預輸入　" + queued
        : m === "sheathe"
          ? "特殊納刀中…"
          : hold
            ? "納刀完成　按 " + key(2) + " 拔刀"
            : m === "iai" && !sim.resolved
              ? "居合拔刀氣刃斬"
              : m === "foresight" && !sim.resolved
                ? "見切後撤"
                : text,
  );
  if (!watching && canCounter && (hold || fc || cfg.mode >= 2))
    put("tip", hold ? "現在拔刀　" + key(2) : "現在見切　" + key(5));
  else if (!watching && hold && !sim.resolved && sim.left > 0.175 * cfg.ease)
    put("tip", "納刀完成　等攻擊接近再拔刀");
  if (exhibition) {
    const e = exhibition;
    const name = e.lastInput;
    const action =
      name === "slash"
        ? key(0) + "　普攻"
        : name === "sheathe"
          ? key(4) + "　特殊納刀"
          : name === "poke"
            ? key(1) + "　突刺"
            : name === "foresight"
              ? key(5) + "　見切斬"
              : name === "spirit"
                ? key(2) + (e.phase === 1 ? "　氣刃大迴旋" : "　大居合")
                : "";
    put(
      "tip",
      action && sim.clock - e.lastEdge < 0.65
        ? action
        : hold
          ? "保持納刀，觀察前爪"
          : sim.finished
            ? "反擊命中"
            : sim.pending
              ? "回身反擊"
              : "觀察起手",
    );
  } else if (replay >= 0) {
    put(
      "tip",
      sim.resolved
        ? sim.pending
          ? "見切成功，等待回身命中"
          : sim.finished
            ? (sim.result?.label ?? "")
            : "命中瞬間"
        : "距離命中　" + Math.max(0, Math.round(sim.left * 1000)) + " ms",
    );
  }
  if (watching) {
    const caption = exhibition
      ? gamepad
        ? "A　自己練習　　B　返回"
        : "Enter　自己練習　　Esc　返回"
      : gamepad
        ? "LB　結束回看"
        : "V　結束回看";
    if ($("recipe").textContent !== caption) put("recipe", caption);
    prevRecipe = "";
  }
  $("tip").style.color =
    m === "hurt"
      ? "#ffae87"
      : hold || sim.chain
        ? "#a0f8d5"
        : queued
          ? "#ffdc89"
          : "";
  $("hurt").style.opacity = String(
    Math.max(0, 1 - sim.reactionAge / 0.41) ** 2 * sim.force * 0.88,
  );
  $("hurt").style.backgroundPosition =
    (sim.lateral < 0 ? "100%" : sim.lateral > 0 ? "0%" : "50%") + " 50%";
  show(
    "loadbar",
    started && cfg.guide && (m === "sheathe" || m === "hurt" || combo),
  );
  $("loadfill").style.transform =
    "scaleX(" +
    clamp(
      combo
        ? (sim.duration - sim.age) / (sim.duration - sim.linkAt)
        : sim.age / sim.duration,
    ) +
    ")";
  $("loadfill").style.background =
    m === "hurt" ? "#fd8456" : combo ? "#f3c677" : "#96e9d5";
}
function soundIcon() {
  $("sound").innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9H7L12 5V19L7 15H3Z"/><path d="' +
    (cfg.sound
      ? "M16 8Q20 12 16 16M19 5Q26 12 19 19"
      : "M16 9L22 15M22 9L16 15") +
    '"/></svg>';
}
const held = new Set<string>();
let comboUsed = false;
function clear() {
  held.clear();
  comboUsed = false;
  sim.mx = sim.mz = 0;
}
function begin(reset = false) {
  unlock();
  clear();
  if (reset || !started) {
    film.reset();
    sim.reset();
    world.center();
    run = [];
    streak = 0;
    elapsed = 0;
    stats();
  }
  started = true;
  last = performance.now();
  acc = 0;
  playing = true;
  show("veil", false);
  show("begin", false);
  show("launch", false);
  remap = -1;
}
function close() {
  if (started) begin();
  else {
    show("veil", false);
    remap = -1;
  }
}
function menu(i = 0) {
  if (isWatching()) endWatch();
  if (ending) return;
  clear();
  playing = false;
  tab = i;
  show("veil", true);
  remap = -1;
  panel();
}
function panel() {
  Array.from($("tabs").children).forEach((item, i) => {
    item.classList.toggle("sel", i === tab);
  });
  put("resume", started ? "繼續修練" : "開始修練");
  const body = $("panel");
  body.innerHTML = "";
  if (tab === 0) {
    function field<K extends keyof Settings>(
      label: string,
      k: K,
      values?: number[],
      labels?: string[],
    ) {
      const row = document.createElement("label");
      row.textContent = label;
      if (values) {
        const el = document.createElement("select");
        values.forEach((n, i) => {
          el.add(
            new Option(labels?.[i] ?? n + "×", String(n), false, n === cfg[k]),
          );
        });
        el.onchange = () => {
          cfg[k] = Number(el.value) as Settings[K];
          if (k === "mode" || k === "level") {
            if (k === "mode" && cfg.mode >= 2) cfg.attack = -1;
            run = [];
            elapsed = 0;
            streak = 0;
            stats();
          }
          if (k === "quality") {
            world.resize();
            world.render(sim.t + idle);
          } else if (k !== "speed" && k !== "shake") {
            film.reset();
            sim.reset();
            if (challenge) {
              run = [];
              elapsed = 0;
              streak = 0;
              stats();
            }
            world.center();
          }
          save("cfg", { ...cfg, mode: challenge ? previousMode : cfg.mode });
          panel();
        };
        row.append(el);
      } else {
        const check = document.createElement("input");
        check.type = "checkbox";
        check.checked = !!cfg[k];
        check.onchange = () => {
          cfg[k] = check.checked as Settings[K];
          if (k === "auto") {
            film.reset();
            sim.reset();
          }
          save("cfg", { ...cfg, mode: challenge ? previousMode : cfg.mode });
          panel();
        };
        row.append(check);
      }
      body.append(row);
    }
    if (challenge)
      body.innerHTML =
        "<h3>五擊試煉</h3><p>" +
        sim.level.trial.map((id) => beasts[id]).join(" → ") +
        "。每一擊都能用大居合或見切反擊。更換難度會重開試煉。</p>";
    else {
      field("練習模式", "mode", [0, 1, 2, 3], techniques);
      field(
        "巨獸招式",
        "attack",
        [-1, ...beasts.map((_, i) => i)],
        ["隨機出招", ...beasts],
      );
    }
    field("整體速度", "speed", [0.5, 0.75, 1, 1.25]);
    field(
      "魔物難度",
      "level",
      levels.map((_, i) => i),
      levels.map((l) => l.name + "　" + l.rate + "×"),
    );
    body.insertAdjacentHTML(
      "beforeend",
      "<p>難度只調整魔物的動作、間隔與招式組合。" +
        (challenge
          ? ""
          : "隨機出招含 " +
            sim.level.pool.length +
            " 組，選指定招式可反覆練同一招。") +
        "整體速度會一起改變獵人的速度。</p>",
    );
    field(
      "特殊納刀",
      "sheath",
      [0.38, 0.52, 0.7],
      ["快速  380 ms", "標準  520 ms", "緩慢  700 ms"],
    );
    field("反擊判定", "ease", [0.75, 1, 1.5], ["嚴格", "標準", "寬鬆"]);
    field("渲染解析度", "quality", [0.65, 0.85, 1], ["效能", "平衡", "細緻"]);
    if (cfg.mode === 0) field("自動納刀", "auto");
    field("時機條與操作提示", "guide");
    field("鏡頭震動", "shake", [0, 0.45, 1], ["關閉", "輕微", "標準"]);
    field("手把震動（支援時）", "rumble");
    body.insertAdjacentHTML(
      "beforeend",
      "<p>白線進入綠色區段時出招。下方短條顯示派生剩餘時間、納刀進度或受擊恢復。上一擊的判定條會標記輸入時間。數值是練習用近似值，標準大居合 175 ms、見切 340 ms。</p><p>專項與混合模式每輪自動歸位，自由模式保留站位。切換模式、招式或判定會重置當前動作。</p>",
    );
  } else if (tab === 1) {
    body.innerHTML =
      "<h3>大居合</h3><p>普攻後接特殊納刀（可用捷徑），放開組合鍵，等納刀完成。攻擊命中前重新按下氣刃鍵。納刀後按普攻則為小居合。</p><h3>見切斬</h3><p>等巨獸開始揮擊前先突刺，接著同按氣刃與突刺。見切消耗練氣，回身命中後按氣刃接大迴旋升刃。</p><h3>操作配置</h3>";
    keys.forEach((code, i) => {
      const row = document.createElement("div");
      row.className = "pair";
      row.innerHTML =
        keyNames[i] +
        "　／　" +
        ["Y", "B", "RT", "A", "RT + A", "RT + B"][i] +
        "<button>" +
        (i === remap
          ? "請按新按鍵"
          : (names[code] ?? code.replace("Key", ""))) +
        "</button>";
      element(row.querySelector("button")).onclick = () => {
        remap = i;
        panel();
      };
      body.append(row);
    });
    body.insertAdjacentHTML(
      "beforeend",
      "<p>RT + A　特殊納刀　／　RT + B　見切<br>WASD 或左搖桿移動，按住滑鼠中鍵拖曳或右搖桿轉動鏡頭。C 或按右搖桿回正。<br>Esc 或 ☰ 暫停，T 或 View 重練，F 全螢幕，M 靜音，Tab 查看紀錄。手把用方向鍵和 A 操作設定，B 返回。</p>",
    );
  } else {
    let best = 0,
      count = 0;
    for (const r of run) {
      count = r.success ? count + 1 : 0;
      best = Math.max(best, count);
    }
    const rows = [
      [
        "修練時間",
        Math.floor(elapsed / 60) + " 分 " + Math.floor(elapsed % 60) + " 秒",
      ],
      ["本次成功", run.filter((r) => r.success).length + " / " + run.length],
      ["最高連續成功", best],
      [
        "大居合成功率",
        rate(
          run.filter(
            (r) => r.kind === "iai" || (r.mode === 0 && r.kind === "ready"),
          ),
        ),
      ],
      [
        "見切成功率",
        rate(
          run.filter(
            (r) =>
              r.kind === "foresight" || (r.mode === 1 && r.kind === "ready"),
          ),
        ),
      ],
      [
        "太早 ／ 太晚",
        run.filter((r) => r.label === "太早").length +
          " ／ " +
          run.filter((r) => r.label === "太晚").length,
      ],
      [
        "派生或納刀失敗",
        run.filter((r) => /派生|未完成|練氣/.test(r.label)).length,
      ],
      ["本機近 " + records.length + " 次成功率", rate(records)],
    ];
    body.innerHTML =
      rows
        .map(
          ([k, v]) =>
            '<div class="pair">' + k + "<strong>" + v + "</strong></div>",
        )
        .join("") +
      "<h3>近期紀錄</h3>" +
      records
        .slice(-12)
        .reverse()
        .map(
          (r) =>
            '<div class="pair">' +
            resultName(r) +
            "<span>" +
            r.label +
            (r.delta === null ? "" : "　" + r.delta + " ms") +
            "</span></div>",
        )
        .join("") +
      '<p>最多保留最近 1,000 次結果。負值代表提前，正值代表延後。</p><button id="clear">清除本機紀錄</button>';
    $("clear").onclick = () => {
      if (confirm("清除本機與本次練習紀錄？")) {
        records = [];
        run = [];
        streak = 0;
        elapsed = 0;
        stats();
        save("records", []);
        panel();
      }
    };
  }
}
function adjustLevel(step: number) {
  if (started || !$("veil").hidden) return;
  cfg.level = (cfg.level + step + levels.length) % levels.length;
  save("cfg", cfg);
  sim.reset();
  hud(sim);
}
$("lower").onclick = () => adjustLevel(-1);
$("higher").onclick = () => adjustLevel(1);
$("begin").onclick = () => begin();
$("close").onclick = close;
$("resume").onclick = () => begin();
$("reset").onclick = () => begin(true);
$("mode").onclick = $("settings").onclick = () => menu();
$("stats").onclick = () => menu(2);
$("veil").onclick = (e) => {
  if (e.target === $("veil")) close();
};
Array.from($("tabs").children).forEach((el, i) => {
  el.addEventListener("click", () => menu(i));
});
$("sound").onclick = () => {
  cfg.sound = !cfg.sound;
  save("cfg", { ...cfg, mode: challenge ? previousMode : cfg.mode });
  unlock();
  soundIcon();
  tone(660, 660, 0.15, 0.08);
};
$("full").onclick = () => {
  if (document.fullscreenElement) void document.exitFullscreen();
  else
    document.documentElement
      .requestFullscreen()
      ?.catch(() => toast("請使用瀏覽器的全螢幕功能"));
};
function device(pad: boolean) {
  if (gamepad === pad) return;
  element($("watch").querySelector("kbd")).textContent = pad ? "X" : "P";
  element($("trial").querySelector("kbd")).textContent = pad ? "Y" : "G";
  element($("review").querySelector("kbd")).textContent = pad ? "LB" : "V";
  gamepad = pad;
  element($("begin").querySelector("kbd")).textContent = pad ? "A" : "Enter";
}
function bind(code: string) {
  if (remap < 0) return false;
  if (
    ["Escape", "Space", "Mouse0", "Mouse1", "Mouse2"].includes(code) ||
    /^(Key|Digit)/.test(code)
  ) {
    if (
      ![
        "Mouse1",
        "KeyW",
        "KeyA",
        "KeyS",
        "KeyD",
        "KeyT",
        "KeyM",
        "KeyF",
        "KeyC",
        "KeyP",
        "KeyG",
        "KeyV",
        "Escape",
      ].includes(code)
    ) {
      const i = keys.indexOf(code);
      if (i >= 0) keys[i] = keys[remap];
      keys[remap] = code;
      save("keys", keys);
    }
    remap = -1;
    panel();
  }
  return true;
}
function button(code: string, down: boolean) {
  if (!playing || isWatching() || ending) return;
  if (!gamepad) advance(performance.now());
  const index = keys.indexOf(code);
  if (!down) {
    held.delete(code);
    if (!held.has(keys[2]) || (!held.has(keys[3]) && !held.has(keys[1])))
      comboUsed = false;
    return;
  }
  held.add(code);
  if (index < 0) return;
  if (index === 0) {
    sim.input("slash");
    return;
  }
  if (index >= 4) {
    sim.input(index === 4 ? "sheathe" : "foresight");
    return;
  }
  const chord = held.has(keys[2]) && (held.has(keys[1]) || held.has(keys[3]));
  if (
    chord &&
    !comboUsed &&
    sim.move !== "hold" &&
    sim.move !== "sheathe" &&
    !sim.chain
  ) {
    comboUsed = true;
    sim.input(held.has(keys[3]) ? "sheathe" : "foresight");
    return;
  }
  if (!comboUsed)
    sim.input(index === 2 ? "spirit" : index === 1 ? "poke" : "roll");
}
window.onkeydown = (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (bind(e.code)) {
    e.preventDefault();
    return;
  }
  device(false);
  const k = e.code;
  if (ending) {
    if (k === "Enter") startTrial();
    else if (k === "Escape") home();
    return;
  }
  if (isWatching()) {
    if (["Escape", "KeyP", "KeyV", "Enter"].includes(k)) {
      const play = k === "Enter" && !!exhibition;
      endWatch();
      if (play) begin();
    }
    e.preventDefault();
    return;
  }
  if ($("veil").hidden) {
    if (!started && (k === "ArrowLeft" || k === "ArrowRight")) {
      e.preventDefault();
      adjustLevel(k === "ArrowLeft" ? -1 : 1);
      return;
    }
    if (k === "KeyP" && !started && !keys.includes(k)) {
      watch();
      return;
    }
    if (k === "KeyG" && !keys.includes(k) && !started) {
      startTrial();
      return;
    }
    if (k === "KeyV" && !keys.includes(k) && started) {
      review();
      return;
    }
  }
  if (k === "Escape") {
    if ($("veil").hidden) menu();
    else close();
    return;
  }
  if (!$("veil").hidden) return;
  e.preventDefault();
  if (k === "Enter" && !playing) begin();
  else if (k === "Tab") menu(2);
  else if (k === "KeyT") begin(true);
  else if (k === "KeyM") $("sound").click();
  else if (k === "KeyF") $("full").click();
  else if (k === "KeyC") world.center();
  else button(k, true);
};
window.onkeyup = (e) => button(e.code, false);
window.oncontextmenu = (e) => e.preventDefault();
window.onmousedown = (e) => {
  if (bind("Mouse" + e.button)) {
    e.preventDefault();
    return;
  }
  if (!(e.target instanceof HTMLCanvasElement)) return;
  device(false);
  e.preventDefault();
  button("Mouse" + e.button, true);
};
window.onmouseup = (e) => button("Mouse" + e.button, false);
window.onmousemove = (e) => {
  if (e.buttons & 4 && playing && !isWatching())
    world.pan(-e.movementX * 0.005, e.movementY * 0.009);
};
window.onblur = () => {
  if (playing) menu();
};
document.onvisibilitychange = () => {
  if (document.hidden && playing) menu();
};
let previous: boolean[] = [],
  padX = 0,
  padZ = 0;
function pad(seconds: number) {
  const p = Array.from(navigator.getGamepads?.() ?? []).find(
    (v) => v?.connected,
  );
  padX = padZ = 0;
  padDevice = p ?? undefined;
  if (!p) {
    if (previous.length) {
      previous = [];
      clear();
      device(false);
    }
    return;
  }
  const now = p.buttons.map((b, i) =>
    i === 7
      ? b.value > (previous[i] ? 0.135 : 0.31)
      : b.pressed || b.value > 0.4,
  );
  const press = (i: number) => now[i] && !previous[i];
  if (now.some((n, i) => n && !previous[i])) {
    device(true);
    unlock();
  }
  if (ending) {
    if (press(0)) startTrial();
    else if (press(1)) home();
  } else if (isWatching()) {
    if (press(0) && exhibition) {
      endWatch();
      begin();
    } else if (press(1) || press(4) || press(9)) endWatch();
  } else if (press(2) && !started && $("veil").hidden) watch();
  else if (press(3) && !started && $("veil").hidden) startTrial();
  else if (press(4) && playing) review();
  else if (press(9)) {
    if (playing) menu();
    else begin();
  } else if (!$("veil").hidden) {
    const controls = Array.from(
      document.querySelectorAll<HTMLElement>(
        "aside button, aside select, aside input",
      ),
    );
    const i = controls.indexOf(document.activeElement as HTMLElement);
    if (press(1)) close();
    else if (press(12) || press(13))
      controls[
        (i + (press(12) ? -1 : 1) + controls.length) % controls.length
      ].focus();
    else if (press(0) || press(14) || press(15)) {
      const el = controls[i];
      if (el instanceof HTMLSelectElement) {
        el.selectedIndex =
          (el.selectedIndex + (press(14) ? -1 : 1) + el.length) % el.length;
        el.dispatchEvent(new Event("change"));
        document
          .querySelectorAll<HTMLElement>(
            "aside button, aside select, aside input",
          )
          [i]?.focus();
      } else if (press(0)) {
        if (el) el.click();
        else begin();
      }
    }
  } else if (!playing) {
    if (press(14) || press(15)) adjustLevel(press(14) ? -1 : 1);
    else if (press(0)) begin();
  } else if (press(8)) begin(true);
  else {
    if (press(11)) world.center();
    const axis = (i: number) => (Math.abs(p.axes[i]) > 0.16 ? p.axes[i] : 0);
    padX = axis(0);
    padZ = axis(1);
    world.pan(-axis(2) * seconds * 2, axis(3) * seconds * 2);
    const mapping = [3, 1, 7, 0];
    mapping.forEach((b, i) => {
      if (!now[b] && previous[b]) button(keys[i], false);
    });
    if (
      press(7) &&
      (press(0) || press(1)) &&
      sim.move !== "hold" &&
      sim.move !== "sheathe"
    ) {
      held.add(keys[2]);
      button(keys[press(0) ? 3 : 1], true);
    } else
      mapping.forEach((b, i) => {
        if (press(b)) button(keys[i], true);
      });
  }
  previous = now;
}
let last = performance.now(),
  acc = 0,
  idle = 0;
function advance(now: number) {
  if (now <= last) return;
  const delta = Math.min(0.085, Math.max(0, (now - last) / 1000));
  last = now;

  if (replay >= 0) {
    replay += delta * 0.35;
    if (replay >= film.duration) endWatch();
    return;
  }
  if (exhibition) {
    acc += delta * exhibition.speed;
    while (acc >= dt) {
      acc -= dt;
      if (!exhibition.step()) {
        endWatch();
        return;
      }
    }
    return;
  }
  if (playing) {
    elapsed += delta;
    acc += delta * cfg.speed;

    const x = +held.has("KeyD") - +held.has("KeyA") + padX,
      z = +held.has("KeyS") - +held.has("KeyW") + padZ;
    const a = Math.atan2(sim.x, sim.z),
      d = Math.max(1, Math.hypot(x, z));
    sim.mx = (x * Math.cos(a) + z * Math.sin(a)) / d;
    sim.mz = (z * Math.cos(a) - x * Math.sin(a)) / d;
    while (acc >= dt) {
      sim.step();
      film.sample(sim);
      acc -= dt;
      if (challenge && run.length === 5 && sim.t - sim.last > 1.08) {
        complete();
        break;
      }
    }
  } else if (!started) idle += delta;
}
let lastPad = performance.now();
function frame() {
  const now = performance.now();
  advance(now);
  pad(Math.min(0.085, (now - lastPad) / 1000));
  lastPad = now;
  if ((playing || !started) && !ending) {
    const active = currentView();
    hud(active);
    world.render(
      active.t + idle,
      active,
      exhibition ? 1 : replay >= 0 ? 2 : !started ? 3 : 0,
    );
  }
  requestAnimationFrame(frame);
}
function currentView(): Practice {
  return exhibition?.sim ?? (replay >= 0 ? film.at(replay) : sim);
}
function home() {
  if (challenge) cfg.mode = previousMode;
  exhibition = null;
  challenge = false;
  ending = false;
  playing = false;
  started = false;
  replay = -1;
  remap = -1;
  clear();
  world.center();
  film.reset();
  sim.reset();
  acc = 0;
  run = [];
  elapsed = 0;
  streak = 0;
  stats();
  show("recap", false);
  show("veil", false);
  show("launch", true);
  show("begin", true);
  $("damage")
    .getAnimations()
    .forEach((a) => {
      a.cancel();
    });
  put("damage", "");
  show("damage", true);
}
function startTrial() {
  home();
  challenge = true;
  previousMode = cfg.mode;
  cfg.mode = 4;
  begin(true);
}
function watch() {
  home();
  unlock();
  exhibition = new Exhibition(signal);
  started = playing = true;
  last = performance.now();
  exhibition.sim.cfg.shake = cfg.shake;
}
function review() {
  if (!film.available || !playing || isWatching()) return;
  clear();
  replay = 0;
  acc = 0;
  show("damage", false);
}
function endWatch() {
  if (exhibition) {
    home();
    return;
  }
  replay = -1;
  last = performance.now();
  clear();
  show("damage", true);
}
function complete() {
  ending = true;
  playing = false;
  clear();
  const hits = run.filter((r) => r.success).length;
  let best = 0,
    c = 0;
  for (const r of run) {
    c = r.success ? c + 1 : 0;
    best = Math.max(best, c);
  }
  put(
    "grade",
    ["再接再厲", "初試鋒芒", "漸入佳境", "刀法純熟", "穩中有準", "五擊全破"][
      hits
    ],
  );
  put("scoreTitle", "五擊試煉　／　" + sim.level.name);
  put("detail", "反擊命中　" + hits + " / 5　　 最長連續　" + best + " 擊");
  $("breakdown").innerHTML = run
    .map(
      (r, i) =>
        '<div class="pair"><small>0' +
        (i + 1) +
        "　" +
        resultName(r) +
        '</small><span class="' +
        (r.success ? "win" : "lose") +
        '">' +
        r.label +
        (r.delta === null
          ? ""
          : "　" +
            (r.success ? "提前 " : r.delta < 0 ? "早 " : "晚 ") +
            Math.abs(r.delta) +
            " ms") +
        "</span></div>",
    )
    .join("");
  put("again", gamepad ? "再試一次　A" : "再試一次　Enter");
  put("home", gamepad ? "回到首頁　B" : "回到首頁　Esc");
  show("recap", true);
  tone(494, 494, 0.56, 0.08);
  tone(740, 740, 0.7, 0.06, false, 0.125);
}
$("home").onclick = $("toHome").onclick = home;
$("again").onclick = $("trial").onclick = $("fromTrial").onclick = startTrial;
$("review").onclick = review;
$("watch").onclick = $("fromMenu").onclick = watch;
if (TEST_BUILD) Object.assign(window, { sim, world, begin, menu, button });
soundIcon();
hud();
world.render(0);
show("loading", false);
requestAnimationFrame(frame);
