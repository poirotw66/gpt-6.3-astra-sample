export const techniques = [
  "大居合",
  "見切斬",
  "混合挑戰",
  "自由練習",
  "五擊試煉",
];
export const levels = [
  { name: "入門", rate: 0.85, pool: [0, 1, 3, 4], trial: [0, 1, 2, 5] },
  {
    name: "標準",
    rate: 1,
    pool: [0, 1, 2, 3, 4, 5, 6, 8],
    trial: [0, 1, 2, 5],
  },
  {
    name: "進階",
    rate: 1.2,
    pool: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    trial: [9, 7, 8, 5],
  },
  {
    name: "高手",
    rate: 1.4,
    pool: [2, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    trial: [7, 6, 11],
  },
  { name: "極限", rate: 1.6, pool: [5, 7, 9, 10, 11, 12], trial: [10, 12] },
];
// Each step consists of a motion and an interval from the preceding impact.
export const patterns: [number, number][][] = [
  [[0, 0]],
  [[1, 0]],
  [[2, 0]],
  [[3, 0]],
  [[4, 0]],
  [
    [5, 0],
    [5, 1.76],
  ],
  [[6, 0]],
  [[7, 0]],
  [[8, 0]],
  [[9, 0]],
  [
    [9, 0],
    [8, 2.28],
  ],
  [
    [1, 0],
    [6, 1.88],
    [0, 2.23],
  ],
  [
    [7, 0],
    [9, 1.64],
    [2, 2.78],
  ],
];
export const beasts = [
  "雙爪重砸",
  "迅爪橫掃",
  "延遲重砸",
  "震谷咆哮",
  "突進衝撞",
  "左右連爪",
  "側步肩撞",
  "虛晃反爪",
  "躍空飛撲",
  "掠地快爪",
  "掃地飛撲",
  "橫掃三連",
  "佯攻三連",
];
export const defaults = {
  mode: 0,
  attack: 0,
  level: 1,
  speed: 1,
  sheath: 0.52,
  ease: 1,
  auto: false,
  guide: true,
  sound: true,
  quality: 1,
  shake: 1,
  rumble: true,
};
export type Settings = typeof defaults;
export type Input =
  "slash" | "poke" | "spirit" | "roll" | "sheathe" | "foresight";
export type Move =
  Input | "ready" | "hold" | "iai" | "light" | "round" | "hurt";
export const length: Record<Move, number> = {
  ready: Infinity,
  slash: 1.08,
  poke: 1.02,
  spirit: 1.08,
  roll: 0.69,
  sheathe: 0.52,
  hold: 4,
  iai: 0.98,
  light: 0.8,
  round: 1.03,
  hurt: 0.78,
  foresight: 1.13,
};
export const windup = [
  1.55, 1.03, 2.18, 1.37, 1.48, 1.05, 1.17, 1.91, 1.58, 0.79,
];
export const hitTime: Partial<Record<Move, number>> = {
  slash: 0.208,
  poke: 0.117,
  spirit: 0.225,
  light: 0.16,
  round: 0.26,
  iai: 0.12,
  foresight: 0.59,
};
export const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
export const dt = 1 / 120;
type Attempt = { kind: Move; time: number; valid: boolean; window: number };
export type Result = {
  label: string;
  success: boolean;
  delta: number | null;
  kind: Move;
  attack: number;
  level: number;
  stage: number;
  mode: number;
  time: number;
  window: number;
};
export type Signal = (effect: string, n?: number) => void;
export const reach: Record<number, number> = {
  0: 5.95,
  1: 5.75,
  2: 6.05,
  3: 9,
  4: 6.7,
  5: 5.85,
  6: 6.32,
  7: 5.76,
  8: 6.65,
  9: 5.65,
};
export class Practice {
  cfg: Settings;
  t = 0;
  impact = 0;
  attack = 0;
  sequence = 0;
  target = 0;
  facing = 0;
  stage = 0;
  bag: number[] = [];
  get second() {
    return this.stage > 0;
  }
  get pattern() {
    return patterns[this.attack];
  }
  get hasFollowUp() {
    return this.stage + 1 < this.pattern.length;
  }
  get motion() {
    return this.pattern[this.stage][0];
  }
  mirror = 1;
  get side() {
    return (this.motion === 5 && this.second) ||
      this.motion === 7 ||
      this.motion === 9
      ? -this.mirror
      : this.mirror;
  }
  get level() {
    return levels[this.cfg.level];
  }
  get motionLeft() {
    return this.left * this.level.rate;
  }
  get air() {
    if (this.motion !== 8) return 0;
    const f = clamp(1 - this.motionLeft / 0.83);
    return 4 * f * (1 - f);
  }
  get flank() {
    if (this.motion !== 6) return 0;
    return (
      this.mirror *
      1.52 *
      smooth((1.17 - this.motionLeft) / 0.55) *
      (1 - smooth((0.52 - this.motionLeft) / 0.54))
    );
  }
  pickAttack() {
    if (this.cfg.mode === 4)
      return this.level.trial[this.sequence % this.level.trial.length];
    if (this.cfg.attack >= 0) return this.cfg.attack;
    if (!this.bag.length) this.bag = [...this.level.pool];
    const choices = this.bag.filter(
      (id) => id !== this.attack || this.sequence === 0,
    );
    const id = choices[Math.floor(Math.random() * choices.length)];
    this.bag.splice(this.bag.indexOf(id), 1);
    return id;
  }
  x = 0;
  z = 5;
  mx = 0;
  mz = 0;
  walk = 0;
  pace = 0;
  move: Move = "ready";
  since = 0;
  hit = false;
  connected = false;
  chain = false;
  gauge = 65;
  tier = 0;
  resolved = false;
  pending = false;
  finished = false;
  result: Result | null = null;
  attempt: Attempt | null = null;
  fault = "";
  buffer: Input | null = null;
  freeze = 0;
  clock = 0;
  startedMove = 0;
  struck = -10;
  struckMove: Move = "ready";
  recoil = 0;
  lateral = 0;
  force = 0;
  lastDamage = -10;
  power = 0;
  serial = 0;
  slashSide = 1;
  lastSlash = -10;
  carry = 0;
  crossStep = 0;
  canCorrect = false;
  get reactionAge() {
    return this.clock - this.struck;
  }
  get linkAt() {
    return this.move === "poke" ? 0.125 : this.move === "round" ? 0.34 : 0.225;
  }
  get drop() {
    return this.move === "hurt"
      ? this.force *
          smooth(this.reactionAge / 0.128) *
          (1 - smooth((this.age - 0.19) / 0.4))
      : 0;
  }
  get shove() {
    const previous = this.crossStep * (1 - smooth(this.age / 0.32));
    if (this.move === "iai") {
      const across =
        smooth((this.age - 0.032) / 0.201) *
        (1 - smooth((this.age - 0.532) / 0.44));
      return previous - across * 1.48;
    }
    return previous + this.stagger;
  }
  get stagger() {
    return this.move === "hurt"
      ? this.lateral *
          (1 - Math.exp(-this.age * 15)) *
          (1 - smooth((this.age - 0.26) / 0.5))
      : 0;
  }
  get blend() {
    return smooth(this.age / (this.move === "iai" ? 0.064 : 0.105));
  }
  get offset() {
    return this.carry * (1 - this.blend) + this.displacement;
  }

  warned = false;
  released = false;
  flash = 0;
  last = -5;
  late = false;
  emit: Signal;
  constructor(settings: Settings = { ...defaults }, signal: Signal = () => {}) {
    this.cfg = settings;
    this.emit = signal;
    this.reset();
  }
  get age() {
    return this.t - this.since;
  }
  get left() {
    return this.impact - this.t;
  }
  get duration() {
    return this.move === "sheathe" ? this.cfg.sheath : length[this.move];
  }
  get combo() {
    return ["slash", "poke", "spirit", "light", "round"].includes(this.move);
  }
  get canLink() {
    return (
      this.combo && this.age + 1e-8 >= this.linkAt && this.age < this.duration
    );
  }
  get window() {
    return (this.move === "foresight" ? 0.34 : 0.175) * this.cfg.ease;
  }
  get dist() {
    return Math.hypot(this.x, this.z);
  }
  get auto() {
    return this.cfg.mode === 0 && this.cfg.auto;
  }
  get lunge() {
    const u = this.motionLeft;
    const distance =
      this.motion === 4
        ? 1.58
        : this.motion === 6
          ? 1.82
          : this.motion === 8
            ? 1.08
            : 0;
    const start = this.motion === 8 ? 0.83 : this.motion === 6 ? 0.46 : 0.56;
    return (
      distance * smooth((start - u) / start) * (1 - smooth((-u - 0.11) / 0.6))
    );
  }
  get displacement() {
    if (this.move === "slash" || this.move === "spirit" || this.move === "poke")
      return (
        -(this.move === "poke" ? 0.31 : 0.24) *
        smooth(this.age / (this.move === "poke" ? 0.12 : 0.224)) *
        (1 - smooth((this.age - 0.26) / 0.4))
      );
    if (this.move === "foresight")
      return (
        1.18 * (smooth(this.age / 0.24) - smooth((this.age - 0.32) / 0.26)) -
        0.36 *
          smooth((this.age - 0.45) / 0.15) *
          (1 - smooth((this.age - 0.75) / 0.36))
      );
    if (this.move === "iai")
      return (
        -0.52 * smooth(this.age / 0.21) * (1 - smooth((this.age - 0.62) / 0.36))
      );
    if (this.move === "hurt")
      return (
        this.recoil *
        (1 - Math.exp(-this.age * 14)) *
        (1 - smooth((this.age - 0.285) / 0.49))
      );
    if (this.move === "round")
      return (
        -0.55 * smooth(this.age / 0.33) * (1 - smooth((this.age - 0.68) / 0.35))
      );
    return 0;
  }
  reset() {
    this.struck = this.lastDamage = this.lastSlash = -10;
    this.clock = 0;
    this.since = 0;
    this.move = "ready";
    this.carry = this.crossStep = 0;
    this.force = this.lateral = this.recoil = 0;
    this.canCorrect = false;
    this.t = 0;
    this.tier = 0;
    this.sequence = 0;
    this.bag = [];
    this.flash = 0;
    this.last = -5;
    this.freeze = 0;
    this.result = null;
    this.gauge = 65;
    this.x = 0;
    this.z = 5;
    this.facing = 0;
    this.walk = 0;
    this.next(false);
  }
  next(second: boolean) {
    this.stage = second ? this.stage + 1 : 0;
    this.resolved = false;
    this.pending = false;
    this.finished = false;
    this.attempt = null;
    this.fault = "";
    this.warned = false;
    this.released = false;
    this.late = false;
    if (second) {
      if (this.auto) this.set("hold");
      // Leave room for a second manual sheath, even at the fastest setting.
      this.impact += Math.max(
        1.32,
        this.pattern[this.stage][1] / this.level.rate,
      );
      this.target = Math.atan2(this.x, this.z);
      return;
    }
    this.attack = this.pickAttack();
    this.mirror =
      this.cfg.attack < 0 && this.cfg.mode !== 4 && Math.random() < 0.5
        ? -1
        : 1;
    this.sequence++;
    if (this.cfg.mode !== 3) {
      this.x = 0;
      this.z = 5;
      this.gauge = Math.max(65, this.gauge);
    }
    this.target = Math.atan2(this.x, this.z);
    const rest =
      this.cfg.attack < 0 && this.cfg.mode !== 4 ? Math.random() * 0.48 : 0;
    this.impact =
      this.t +
      Math.max(
        this.auto ? 0.65 : 1.22,
        (windup[this.motion] + (this.auto ? 0.52 : 1.19) + rest) /
          this.level.rate,
      );
    if (this.auto) this.set("hold");
    else if (this.sequence === 1) this.set("ready");
    else if (this.move === "hold") this.since = this.t;
  }
  set(m: Move) {
    this.crossStep = this.shove;
    this.carry = this.offset;
    this.serial++;
    this.startedMove = this.clock;
    this.canCorrect =
      this.canLink && (m === "spirit" || m === "poke" || m === "roll");
    this.move = m;
    if (m === "slash") {
      this.slashSide = this.t - this.lastSlash < 0.81 ? -this.slashSide : 1;
      this.lastSlash = this.t;
    }
    if (m === "slash" || m === "poke" || m === "spirit")
      this.emit("swing", m === "poke" ? 1 : 0);
    if (m === "hold" && this.t > 0) this.emit("click");
    this.since = this.t;
    this.hit = false;
    this.buffer = null;
    this.connected = false;
    this.chain = false;
    if (m === "sheathe" && this.attempt && !this.attempt.valid)
      this.attempt = null;
    if (m === "sheathe" || m === "roll" || m === "round" || m === "hurt")
      this.emit(m);
    if (m === "iai" || m === "foresight") {
      if (!this.resolved)
        this.attempt = {
          kind: m,
          time: this.t,
          valid: true,
          window: this.window,
        };
      if (m === "foresight") this.gauge = 0;
      this.emit("draw");
    }
  }
  invalid(reason: string, kind: Move) {
    this.fault = reason;
    if (!this.resolved && !this.attempt)
      this.attempt = { kind, time: this.t, valid: false, window: 0 };
    this.emit("invalid");
  }
  input(k: Input) {
    const m = this.move;
    // Capture late edges against impact time even during the hit pause.
    if (m === "hurt") {
      if (
        this.late &&
        !this.finished &&
        this.reactionAge <= 0.32 &&
        ((this.struckMove === "hold" && k === "spirit") ||
          (this.struckMove !== "hold" && k === "foresight"))
      ) {
        this.attempt = {
          kind: k === "spirit" ? "iai" : "foresight",
          time: this.t,
          valid: true,
          window: (k === "spirit" ? 0.175 : 0.34) * this.cfg.ease,
        };
        this.finish(
          "太晚",
          false,
          Math.max(1, Math.round(this.reactionAge * 1000)),
        );
      } else if (
        this.duration - this.age <= 0.13 &&
        k !== "sheathe" &&
        k !== "foresight"
      )
        this.buffer = k;
      return;
    }
    const special = k === "sheathe" || k === "foresight";
    // The first edge starts the animation immediately. A chord can replace
    // its startup only if the preceding attack was still linkable.
    if (
      special &&
      this.canCorrect &&
      this.clock - this.startedMove <= 0.084 &&
      !this.hit
    ) {
      if (k === "foresight" && this.gauge < 10)
        return this.invalid("練氣不足", k);
      return this.set(k);
    }
    if (m === "hold") {
      if (k === "spirit") return this.set("iai");
      if (k === "slash") return this.set("light");
      if (k === "roll") return this.set("roll");
      return;
    }
    if (m === "foresight" && k === "spirit") {
      if (this.chain && this.freeze <= 0) return this.set("round");
      if (this.chain || (this.pending && this.age >= 0.38)) this.buffer = k;
      return;
    }
    if (m === "iai" && this.connected && k === "sheathe") {
      if (this.age >= 0.305 && this.freeze <= 0) return this.set(k);
      this.buffer = k;
      return;
    }
    if (m === "sheathe" && (k === "spirit" || k === "slash")) {
      if (this.duration - this.age <= 0.118) {
        this.buffer = k;
        return;
      }
      if (k === "spirit") this.invalid("納刀未完成", "iai");
      return;
    }
    if (this.combo) {
      const earliest =
        special || k === "roll"
          ? this.linkAt
          : Math.max(this.linkAt, this.move === "poke" ? 0.24 : 0.327);
      if (this.age + 1e-8 < earliest) {
        if (this.age >= 0.024 && earliest - this.age <= 0.185) {
          if (
            (this.buffer !== "foresight" && this.buffer !== "sheathe") ||
            special
          )
            this.buffer = k;
          return;
        }
        if (special) this.invalid("錯過派生時機", k);
        return;
      }
      if (k === "foresight" && this.gauge < 10)
        return this.invalid("練氣不足", k);
      return this.set(k);
    }
    if (m === "ready") {
      if (special) return this.invalid("錯過派生時機", k);
      return this.set(k);
    }
    if (this.duration - this.age <= 0.14 && !special) {
      this.buffer = k;
      return;
    }
    if (special) this.invalid("錯過派生時機", k);
  }
  finish(label: string, success = false, delta: number | null = null) {
    if (this.finished) return;
    this.finished = true;
    this.pending = false;
    this.last = this.t;
    this.result = {
      label,
      success,
      delta,
      kind: this.attempt?.kind ?? "ready",
      time: Date.now(),
      attack: this.attack,
      stage: this.stage,
      level: this.cfg.level,
      mode: this.cfg.mode,
      window: this.attempt?.window || 0,
    };
    this.emit("result");
  }
  contact() {
    this.resolved = true;

    const a = this.attempt;
    const lateral = Math.abs(
      this.x * Math.cos(this.target) - this.z * Math.sin(this.target),
    );
    const front =
      this.x * Math.sin(this.target) + this.z * Math.cos(this.target);
    const range =
      this.motion === 3
        ? this.dist <= 9
        : front > 1.2 &&
          front <= reach[this.motion] &&
          lateral <
            [2, 3.3, 2, 9, 1.8, 3.1, 1.94, 3.26, 2.43, 3.25][this.motion];
    if (!range) {
      this.emit("ground");
      return this.finish("已離開攻擊範圍");
    }
    if (
      a?.valid &&
      this.move === a.kind &&
      this.impact - a.time <= a.window + 1e-6
    ) {
      this.pending = true;
      this.flash = 0.24;
      this.freeze = 0.065;
      this.emit("counter");
      if (this.move === "iai") this.damage();
      return;
    }
    if (this.move === "roll" && this.age < 0.29) return this.finish("翻滾迴避");
    this.late = this.move === "hold" || this.canLink;
    const sheathing = this.move === "sheathe";
    this.struckMove = this.move;
    this.struck = this.clock;
    this.force = [1, 0.57, 1.16, 0.34, 1.05, 0.64, 1.04, 0.76, 1.24, 0.52][
      this.motion
    ];
    this.lateral =
      this.motion === 6
        ? -0.57 * this.mirror
        : [1, 5, 7, 9].includes(this.motion)
          ? -0.83 * this.side
          : 0;
    this.recoil = [0.88, 0.38, 1.06, 0.18, 1.23, 0.45, 0.94, 0.42, 1.18, 0.32][
      this.motion
    ];
    this.freeze = [
      0.066, 0.034, 0.083, 0.025, 0.075, 0.042, 0.061, 0.041, 0.085, 0.032,
    ][this.motion];
    this.set("hurt");
    if (sheathing) this.finish("納刀未完成");
    else if (a?.valid)
      this.finish(
        "太早",
        false,
        Math.round((a.time + a.window - this.impact) * 1000),
      );
    else if (a) this.finish(this.fault || "錯過派生時機");
    else if (!this.late) this.finish("未反擊");
  }
  damage() {
    this.hit = true;
    const m = this.move;
    const counter = this.pending && (m === "foresight" || m === "iai");
    const range =
      (m === "foresight" ? 5.55 : m === "iai" ? 5.85 : 5.43) + this.lunge;
    if (this.dist > range) {
      if (counter) this.finish("閃過・回斬落空");
      return;
    }
    if (m === "round" || (m === "iai" && counter))
      this.tier = Math.min(3, this.tier + 1);
    if (counter && m === "foresight") {
      this.gauge = 100;
      this.chain = true;
    } else if (m === "round") this.gauge = 20;
    else this.gauge = clamp(this.gauge + (m === "spirit" ? -15 : 16), 0, 100);
    this.lastDamage = this.t;
    this.power = counter ? 1 : m === "round" ? 0.67 : m === "poke" ? 0.2 : 0.37;
    this.emit(
      "damage",
      Math.round(
        (counter ? (m === "iai" ? 186 : 94) : m === "round" ? 105 : 32) *
          (1 + 0.12 * this.tier),
      ),
    );
    if (counter && this.attempt) {
      this.connected = true;
      this.freeze = 0.087;
      this.flash = 0.26;
      this.finish(
        m === "iai" ? "居合成功" : "見切成功",
        true,
        Math.round((this.attempt.time - this.impact) * 1000),
      );
    }
  }
  step() {
    this.clock += dt;
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    this.t += dt;
    this.flash = Math.max(0, this.flash - dt);
    if (this.age + 1e-8 >= this.duration) {
      const key = this.buffer;
      this.set(this.move === "sheathe" ? "hold" : "ready");
      if (key) this.input(key);
    }
    if (
      this.buffer &&
      (this.canLink || this.chain || (this.connected && this.age >= 0.305))
    ) {
      const key = this.buffer;
      this.buffer = null;
      this.input(key);
    }
    const speed =
      this.move === "ready"
        ? 3.35
        : this.move === "roll"
          ? 5.5 * (1 - smooth((this.age - 0.28) / 0.34))
          : this.combo && this.age > 0.44
            ? 1.85
            : 0;
    const vx = this.mx * speed,
      vz = this.mz * speed;
    this.walk += (Math.hypot(vx, vz) - this.walk) * 0.12;
    this.pace += this.walk * dt * 4.3;
    this.x += vx * dt;
    this.z += vz * dt;
    const d = this.dist || 1,
      rad = clamp(d, 3.7, 8.2) / d;
    this.x *= rad;
    this.z *= rad;
    if (this.motionLeft > 0.66) this.target = Math.atan2(this.x, this.z);
    this.facing +=
      Math.atan2(
        Math.sin(this.target - this.facing),
        Math.cos(this.target - this.facing),
      ) * 0.11;
    if (!this.warned && this.motionLeft <= windup[this.motion]) {
      this.warned = true;
      this.emit("roar", this.motion);
    }
    if (
      !this.released &&
      this.motionLeft <=
        [0.304, 0.223, 0.198, 0.26, 0.382, 0.221, 0.37, 0.24, 0.295, 0.19][
          this.motion
        ]
    ) {
      this.released = true;
      this.emit("release", this.motion);
    }
    if (!this.resolved && this.left <= 1e-6) this.contact();
    const hit = hitTime[this.move];
    if (
      !this.hit &&
      hit !== undefined &&
      this.age >= hit &&
      (this.move !== "iai" || this.age > this.window)
    )
      this.damage();
    if (
      this.resolved &&
      !this.finished &&
      !this.pending &&
      this.reactionAge > 0.32
    )
      this.finish("未輸入反擊");
    if (this.hasFollowUp && this.finished && this.motionLeft < -0.72) {
      this.next(true);
      return;
    }
    if (
      this.motionLeft < -1.58 &&
      this.finished &&
      !(this.move === "round" && this.age < 0.8)
    )
      this.next(false);
  }
}
